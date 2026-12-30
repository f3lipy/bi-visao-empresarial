import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Play, Terminal } from 'lucide-react';
import type { NotebookResponse, ScientificDataset } from './types';
import { isPyodideLoaded, runNotebookInPyodide } from './pyodideRunner';

interface CientificaNotebookProps {
  dataset: ScientificDataset | null;
  code: string;
  onChangeCode: (next: string) => void;
  numericColumns: string[];
}

export const CientificaNotebook: React.FC<CientificaNotebookProps> = ({
  dataset,
  code,
  onChangeCode,
  numericColumns,
}) => {
  const [running, setRunning] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [result, setResult] = useState<NotebookResponse | null>(null);

  const handleRun = async (codeOverride?: string) => {
    const script = codeOverride ?? code;
    if (!script.trim() || running) return;
    setRunning(true);
    setStatusNote(null);
    try {
      const res = await fetch('/api/cientifica/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'notebook',
          rows: dataset?.rows ?? [],
          columns: dataset?.columns ?? [],
          code: script,
        }),
      });
      const data = (await res.json()) as NotebookResponse;

      if (data.code === 'PYTHON_UNAVAILABLE' || res.status === 503) {
        setStatusNote(
          isPyodideLoaded()
            ? 'Executando Python 3 (WebAssembly) no navegador...'
            : 'Inicializando Python 3 (WebAssembly) no navegador pela primeira vez...'
        );
        try {
          const wasmResult = await runNotebookInPyodide(
            script,
            dataset?.rows ?? [],
            dataset?.columns ?? []
          );
          setResult(wasmResult);
        } catch (wasmErr) {
          setResult({
            error:
              wasmErr instanceof Error
                ? wasmErr.message
                : 'Não foi possível inicializar o runtime Python WebAssembly.',
          });
        } finally {
          setStatusNote(null);
        }
        return;
      }

      setResult({ engineMode: 'python3', ...data });
    } catch {
      setResult({ error: 'Falha de conexão com o runtime Python.' });
    } finally {
      setRunning(false);
    }
  };

  const targetCol = numericColumns[0] ?? dataset?.columns[1] ?? 'valor';
  const secondCol = numericColumns[1] ?? targetCol;

  const presets = [
    {
      label: 'Z-Score & Outliers',
      code: `# Auditoria de Outliers via Z-Score em Python
vals = [v for r in rows if (v := to_float(r.get("${targetCol}"))) is not None]
if len(vals) >= 2:
    mu = statistics.mean(vals)
    sd = statistics.stdev(vals)
    print(f"Variável: ${targetCol} | Média={mu:.4f} | Desvio={sd:.4f}")
    for i, r in enumerate(rows[:20], start=1):
        v = to_float(r.get("${targetCol}"))
        if v is None:
            continue
        z = (v - mu) / sd if sd > 0 else 0.0
        result_table.append({"obs": i, "valor": round(v, 3), "z_score": round(z, 3)})
        result_chart.append({"label": f"#{i}", "value": round(z, 3)})
else:
    print("Importe ao menos 2 valores numéricos na coluna ${targetCol}.")`,
    },
    {
      label: 'Monte Carlo (Bootstrap)',
      code: `# Simulação determinística de intervalo de confiança (quantis)
vals = sorted([v for r in rows if (v := to_float(r.get("${targetCol}"))) is not None])
if vals:
    n = len(vals)
    p10 = vals[max(0, int(0.10 * (n - 1)))]
    p50 = statistics.median(vals)
    p90 = vals[min(n - 1, int(0.90 * (n - 1)))]
    print(f"Distribuição ${targetCol} (n={n}): P10={p10:.3f} | Mediana={p50:.3f} | P90={p90:.3f}")
    result_chart.extend([
        {"label": "P10", "value": round(p10, 3)},
        {"label": "Mediana (P50)", "value": round(p50, 3)},
        {"label": "Média", "value": round(statistics.mean(vals), 3)},
        {"label": "P90", "value": round(p90, 3)},
    ])
else:
    print("Sem dados numéricos em ${targetCol}.")`,
    },
    {
      label: 'Correlação & Razão',
      code: `# Correlação de Pearson entre ${targetCol} e ${secondCol}
pares = [
    (x, y) for r in rows
    if (x := to_float(r.get("${targetCol}"))) is not None
    and (y := to_float(r.get("${secondCol}"))) is not None
]
if len(pares) >= 2:
    xs = [p[0] for p in pares]
    ys = [p[1] for p in pares]
    r_val = pearson_r(xs, ys)
    print(f"Pearson r(${targetCol}, ${secondCol}) = {r_val:.5f} (n={len(pares)})")
    for idx, (x, y) in enumerate(pares[:12], start=1):
        ratio = y / x if x != 0 else 0.0
        result_table.append({"obs": idx, "x": round(x, 3), "y": round(y, 3), "razao_y_x": round(ratio, 4)})
        result_chart.append({"label": f"#{idx}", "value": round(ratio, 3)})
else:
    print("Pares insuficientes para correlação.")`,
    },
  ];

  const tableKeys =
    result?.resultTable && result.resultTable.length > 0
      ? Object.keys(result.resultTable[0])
      : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-semibold text-slate-950 tracking-tight">
            Notebook Python 3 (Sandbox Analítico)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Execute scripts Python diretamente sobre <code className="font-mono text-cyan-800">rows</code> e <code className="font-mono text-cyan-800">columns</code>, preenchendo <code className="font-mono">result_table</code> ou <code className="font-mono">result_chart</code>.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {presets.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    onChangeCode(p.code);
                    void handleRun(p.code);
                  }}
                  className="px-2.5 py-1 text-[11px] font-medium rounded border border-slate-200 bg-white hover:border-cyan-600 hover:text-cyan-900 text-slate-700 transition-colors"
                >
                  {p.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void handleRun()}
              disabled={running}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-cyan-700 hover:bg-cyan-800 text-white text-xs font-semibold disabled:opacity-50 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{running ? 'Executando...' : 'Rodar Python'}</span>
            </button>
          </div>

          <textarea
            value={code}
            onChange={(e) => onChangeCode(e.target.value)}
            spellCheck={false}
            aria-label="Editor de script Python"
            className="w-full h-[360px] p-4 font-mono text-xs leading-relaxed bg-[#0B111B] text-emerald-100 focus:outline-none resize-y"
          />

          <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-[11px] font-mono text-slate-600">
            Variáveis disponíveis: rows, columns, math, statistics, collections, itertools, to_float, pearson_r
          </div>
        </div>

        <div className="xl:col-span-6 space-y-4">
          <div className="bg-[#0B111B] border border-slate-800 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2 text-xs font-mono text-slate-300">
              <div className="flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                <span>Saída Python (stdout)</span>
              </div>
              {result?.engineMode && (
                <span className="text-[11px] text-cyan-300">
                  {result.engineMode === 'pyodide-wasm'
                    ? 'Python 3 (WebAssembly)'
                    : 'Python 3 (Servidor)'}
                </span>
              )}
            </div>
            <pre className="p-4 font-mono text-xs text-slate-200 whitespace-pre-wrap max-h-[200px] overflow-y-auto leading-relaxed">
              {statusNote
                ? statusNote
                : result?.error
                ? result.error
                : result?.stdout ||
                  'Clique em Rodar Python ou escolha um script pronto ao lado.'}
            </pre>
          </div>

          {result?.resultChart && result.resultChart.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs font-semibold text-slate-900 mb-3">
                Gráfico gerado por result_chart
              </div>
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={result.resultChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#475569' }} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#06B6D4" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {result?.resultTable && result.resultTable.length > 0 && tableKeys.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900">Tabela gerada por result_table</span>
                <span className="font-mono tabular-nums text-slate-500">
                  {result.resultTable.length} linha(s)
                </span>
              </div>
              <div className="overflow-x-auto max-h-[220px]">
                <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600">
                      {tableKeys.map((k) => (
                        <th key={k} className="py-2 px-3 whitespace-nowrap">
                          {k}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {result.resultTable.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        {tableKeys.map((k) => (
                          <td key={k} className="py-1.5 px-3 whitespace-nowrap text-slate-800">
                            {String(row[k] ?? '')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
