import type { NotebookResponse } from './types';

interface PyodideInstance {
  globals: {
    set: (key: string, value: unknown) => void;
    delete: (key: string) => void;
  };
  runPythonAsync: (code: string) => Promise<unknown>;
}

declare global {
  interface Window {
    loadPyodide?: (options: { indexURL: string }) => Promise<PyodideInstance>;
  }
}

const PYODIDE_VERSION = 'v0.27.5';
const PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/${PYODIDE_VERSION}/full/`;
const PYODIDE_SCRIPT_URL = `${PYODIDE_INDEX_URL}pyodide.js`;

let pyodidePromise: Promise<PyodideInstance> | null = null;

function loadPyodideScript(): Promise<void> {
  if (typeof window.loadPyodide === 'function') {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[data-pyodide-version="${PYODIDE_VERSION}"]`
    );
    if (existing) {
      if (typeof window.loadPyodide === 'function') {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Falha ao carregar script do Pyodide.')),
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = PYODIDE_SCRIPT_URL;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.dataset.pyodideVersion = PYODIDE_VERSION;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error('Não foi possível baixar o runtime Python WebAssembly (verifique sua conexão).'));
    };
    document.head.appendChild(script);
  });
}

async function getPyodide(): Promise<PyodideInstance> {
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      await loadPyodideScript();
      if (typeof window.loadPyodide !== 'function') {
        throw new Error('Runtime Pyodide indisponível após carregamento.');
      }
      return window.loadPyodide({ indexURL: PYODIDE_INDEX_URL });
    })().catch((err) => {
      pyodidePromise = null;
      throw err;
    });
  }
  return pyodidePromise;
}

const PYODIDE_RUNNER_SCRIPT = `
import ast
import collections
import contextlib
import io
import itertools
import json
import math
import statistics

def _to_float(value):
    if value is None or isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        v = float(value)
        return v if math.isfinite(v) else None
    if isinstance(value, str):
        s = value.strip()
        if not s:
            return None
        s = s.replace("R$", "").replace("%", "").replace(" ", "")
        if "," in s and "." in s:
            if s.rfind(",") > s.rfind("."):
                s = s.replace(".", "").replace(",", ".")
            else:
                s = s.replace(",", "")
        elif "," in s:
            s = s.replace(",", ".")
        try:
            v = float(s)
            return v if math.isfinite(v) else None
        except ValueError:
            return None
    return None

def _pearson_r(xs, ys):
    n = len(xs)
    if n < 2 or len(ys) != n:
        return 0.0
    mx = sum(xs) / n
    my = sum(ys) / n
    num = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    dx = math.sqrt(sum((x - mx) ** 2 for x in xs))
    dy = math.sqrt(sum((y - my) ** 2 for y in ys))
    if dx == 0.0 or dy == 0.0:
        return 0.0
    return max(-1.0, min(1.0, num / (dx * dy)))

_ALLOWED_AST_NODES = (
    ast.Module, ast.Expression, ast.Expr, ast.Assign, ast.AugAssign, ast.AnnAssign,
    ast.NamedExpr,
    ast.Name, ast.Load, ast.Store, ast.Constant,
    ast.List, ast.Tuple, ast.Dict, ast.Set,
    ast.BinOp, ast.UnaryOp, ast.BoolOp, ast.Compare, ast.IfExp,
    ast.Add, ast.Sub, ast.Mult, ast.Div, ast.FloorDiv, ast.Mod, ast.Pow,
    ast.UAdd, ast.USub, ast.Not, ast.And, ast.Or,
    ast.Eq, ast.NotEq, ast.Lt, ast.LtE, ast.Gt, ast.GtE, ast.Is, ast.IsNot, ast.In, ast.NotIn,
    ast.Subscript, ast.Slice, ast.Attribute, ast.Call, ast.keyword,
    ast.ListComp, ast.DictComp, ast.SetComp, ast.GeneratorExp, ast.comprehension,
    ast.For, ast.If, ast.Break, ast.Continue, ast.Pass, ast.Return, ast.FunctionDef,
    ast.arguments, ast.arg, ast.JoinedStr, ast.FormattedValue,
)

_FORBIDDEN_NAMES = {
    "__import__", "open", "exec", "eval", "compile", "globals", "locals",
    "vars", "dir", "getattr", "setattr", "delattr", "input", "breakpoint",
    "exit", "quit", "memoryview", "type", "object",
}

def _run_sandbox(code, rows_json, columns_json):
    if len(code) > 12000:
        return json.dumps({"error": "Script excede o limite de 12.000 caracteres."}, ensure_ascii=False)
    try:
        tree = ast.parse(code, mode="exec")
        for node in ast.walk(tree):
            if not isinstance(node, _ALLOWED_AST_NODES):
                raise ValueError(f"Construção Python não permitida no ambiente seguro: {type(node).__name__}")
            if isinstance(node, ast.Name) and node.id in _FORBIDDEN_NAMES:
                raise ValueError(f"Identificador restrito no sandbox: {node.id}")
            if isinstance(node, ast.Attribute) and node.attr.startswith("_"):
                raise ValueError(f"Acesso a atributo interno bloqueado: {node.attr}")
    except (SyntaxError, ValueError) as exc:
        return json.dumps({"error": str(exc)}, ensure_ascii=False)

    safe_builtins = {
        "abs": abs, "all": all, "any": any, "bool": bool, "dict": dict,
        "enumerate": enumerate, "filter": filter, "float": float, "int": int,
        "isinstance": isinstance, "len": len, "list": list, "map": map,
        "max": max, "min": min, "pow": pow, "print": print, "range": range,
        "round": round, "set": set, "sorted": sorted, "str": str, "sum": sum,
        "tuple": tuple, "zip": zip,
    }
    rows = json.loads(rows_json)[:2000]
    columns = json.loads(columns_json)
    env = {
        "__builtins__": safe_builtins,
        "rows": rows,
        "columns": columns,
        "math": math,
        "statistics": statistics,
        "collections": collections,
        "itertools": itertools,
        "to_float": _to_float,
        "pearson_r": _pearson_r,
        "result_table": [],
        "result_chart": [],
    }
    stdout_buf = io.StringIO()
    try:
        with contextlib.redirect_stdout(stdout_buf):
            exec(compile(tree, "<notebook>", "exec"), env, env)
    except Exception as exc:
        return json.dumps(
            {"error": f"Erro na execução Python: {exc}", "stdout": stdout_buf.getvalue()},
            ensure_ascii=False,
        )

    rt = env.get("result_table")
    rc = env.get("result_chart")
    safe_table = rt[:200] if isinstance(rt, list) else []
    safe_chart = rc[:200] if isinstance(rc, list) else []
    return json.dumps(
        {
            "stdout": stdout_buf.getvalue().strip() or "Script Python executado com sucesso (sem saída de texto).",
            "resultTable": safe_table,
            "resultChart": safe_chart,
        },
        ensure_ascii=False,
    )

_run_sandbox(_BI_CODE, _BI_ROWS_JSON, _BI_COLS_JSON)
`;

export function isPyodideLoaded(): boolean {
  return pyodidePromise !== null;
}

export async function runNotebookInPyodide(
  code: string,
  rows: Record<string, string | number | null>[],
  columns: string[]
): Promise<NotebookResponse> {
  const pyodide = await getPyodide();
  pyodide.globals.set('_BI_CODE', code);
  pyodide.globals.set('_BI_ROWS_JSON', JSON.stringify(rows.slice(0, 2000)));
  pyodide.globals.set('_BI_COLS_JSON', JSON.stringify(columns));
  try {
    const raw = await pyodide.runPythonAsync(PYODIDE_RUNNER_SCRIPT);
    const parsed = JSON.parse(String(raw ?? '{}')) as NotebookResponse;
    return {
      ...parsed,
      engineMode: 'pyodide-wasm',
    };
  } finally {
    pyodide.globals.delete('_BI_CODE');
    pyodide.globals.delete('_BI_ROWS_JSON');
    pyodide.globals.delete('_BI_COLS_JSON');
  }
}
