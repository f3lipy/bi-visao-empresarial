#!/usr/bin/env python3
"""
BI Visão Científica — Motor Analítico em Python 3 & Executor SQL / PL/SQL
Desenvolvido por // F3LIPY // Contato: F3LIPY@PROTON.ME
Licença: MIT Open Source
"""

from __future__ import annotations

import ast
import collections
import contextlib
import io
import itertools
import json
import math
import re
import sqlite3
import statistics
import sys
from typing import Any


# ---------------------------------------------------------------------------
# Utilitários Numéricos e Estatísticos (Python Puro)
# ---------------------------------------------------------------------------

def to_float(value: Any) -> float | None:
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
        # Trata formato brasileiro 1.234,56 vs 1234.56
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


def quantile(sorted_vals: list[float], q: float) -> float:
    if not sorted_vals:
        return 0.0
    if len(sorted_vals) == 1:
        return sorted_vals[0]
    pos = (len(sorted_vals) - 1) * q
    low = math.floor(pos)
    high = math.ceil(pos)
    if low == high:
        return sorted_vals[int(pos)]
    return sorted_vals[low] * (high - pos) + sorted_vals[high] * (pos - low)


def pearson_r(xs: list[float], ys: list[float]) -> float:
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


def rank_values(vals: list[float]) -> list[float]:
    indexed = sorted(enumerate(vals), key=lambda pair: pair[1])
    ranks = [0.0] * len(vals)
    i = 0
    while i < len(indexed):
        j = i
        while j + 1 < len(indexed) and indexed[j + 1][1] == indexed[i][1]:
            j += 1
        avg_rank = (i + j) / 2.0 + 1.0
        for k in range(i, j + 1):
            ranks[indexed[k][0]] = avg_rank
        i = j + 1
    return ranks


def spearman_rho(xs: list[float], ys: list[float]) -> float:
    if len(xs) < 2 or len(ys) != len(xs):
        return 0.0
    return pearson_r(rank_values(xs), rank_values(ys))


def descriptive_stats(rows: list[dict[str, Any]], numeric_cols: list[str]) -> list[dict[str, Any]]:
    summaries: list[dict[str, Any]] = []
    for col in numeric_cols:
        vals = [v for r in rows if (v := to_float(r.get(col))) is not None]
        if not vals:
            continue
        vals_sorted = sorted(vals)
        n = len(vals_sorted)
        mean_v = statistics.fmean(vals_sorted)
        median_v = statistics.median(vals_sorted)
        std_v = statistics.stdev(vals_sorted) if n > 1 else 0.0
        var_v = std_v ** 2
        q1 = quantile(vals_sorted, 0.25)
        q3 = quantile(vals_sorted, 0.75)
        iqr = q3 - q1
        low_fence = q1 - 1.5 * iqr
        high_fence = q3 + 1.5 * iqr
        outliers = sum(1 for v in vals_sorted if v < low_fence or v > high_fence)

        skew = 0.0
        kurt = 0.0
        if n >= 3 and std_v > 0:
            m3 = sum(((v - mean_v) / std_v) ** 3 for v in vals_sorted) / n
            skew = m3
        if n >= 4 and std_v > 0:
            m4 = sum(((v - mean_v) / std_v) ** 4 for v in vals_sorted) / n
            kurt = m4 - 3.0

        summaries.append({
            "column": col,
            "count": n,
            "missing": len(rows) - n,
            "mean": round(mean_v, 4),
            "median": round(median_v, 4),
            "stdDev": round(std_v, 4),
            "variance": round(var_v, 4),
            "min": round(vals_sorted[0], 4),
            "q1": round(q1, 4),
            "q3": round(q3, 4),
            "iqr": round(iqr, 4),
            "max": round(vals_sorted[-1], 4),
            "skewness": round(skew, 4),
            "kurtosis": round(kurt, 4),
            "outliers": outliers,
        })
    return summaries


def build_histogram(rows: list[dict[str, Any]], col: str, bins: int | None = None) -> list[dict[str, Any]]:
    vals = [v for r in rows if (v := to_float(r.get(col))) is not None]
    if not vals:
        return []
    mn, mx = min(vals), max(vals)
    if mn == mx:
        return [{"bin": f"{mn:.2f}", "count": len(vals), "from": mn, "to": mx}]
    k = bins or max(5, min(14, round(1 + math.log2(len(vals)))))
    step = (mx - mn) / k
    counts = [0] * k
    for v in vals:
        idx = min(k - 1, max(0, int((v - mn) / step)))
        counts[idx] += 1
    result = []
    for i in range(k):
        a = mn + i * step
        b = a + step
        result.append({
            "bin": f"{a:.2f}–{b:.2f}",
            "count": counts[i],
            "from": round(a, 4),
            "to": round(b, 4),
        })
    return result


def build_correlation_matrix(rows: list[dict[str, Any]], numeric_cols: list[str]) -> dict[str, Any]:
    cols = numeric_cols[:10]
    pearson_mat: list[list[float]] = []
    spearman_mat: list[list[float]] = []
    for c1 in cols:
        p_row: list[float] = []
        s_row: list[float] = []
        for c2 in cols:
            if c1 == c2:
                p_row.append(1.0)
                s_row.append(1.0)
            else:
                pairs = [
                    (v1, v2)
                    for r in rows
                    if (v1 := to_float(r.get(c1))) is not None and (v2 := to_float(r.get(c2))) is not None
                ]
                if len(pairs) < 2:
                    p_row.append(0.0)
                    s_row.append(0.0)
                else:
                    xs = [p[0] for p in pairs]
                    ys = [p[1] for p in pairs]
                    p_row.append(round(pearson_r(xs, ys), 4))
                    s_row.append(round(spearman_rho(xs, ys), 4))
        pearson_mat.append(p_row)
        spearman_mat.append(s_row)
    return {"columns": cols, "pearson": pearson_mat, "spearman": spearman_mat}


def solve_linear_system(a: list[list[float]], b: list[float]) -> list[float] | None:
    """Eliminacao de Gauss-Jordan com pivoteamento parcial em Python puro."""
    n = len(b)
    aug = [a[i][:] + [b[i]] for i in range(n)]
    for col in range(n):
        pivot = max(range(col, n), key=lambda r: abs(aug[r][col]))
        if abs(aug[pivot][col]) < 1e-12:
            return None
        aug[col], aug[pivot] = aug[pivot], aug[col]
        div = aug[col][col]
        for j in range(col, n + 1):
            aug[col][j] /= div
        for r in range(n):
            if r != col and aug[r][col] != 0.0:
                factor = aug[r][col]
                for j in range(col, n + 1):
                    aug[r][j] -= factor * aug[col][j]
    return [aug[i][n] for i in range(n)]


def normal_cdf(z: float) -> float:
    return 0.5 * (1.0 + math.erf(z / math.sqrt(2.0)))


def run_ols_regression(
    rows: list[dict[str, Any]],
    target: str,
    features: list[str],
) -> dict[str, Any]:
    clean_features = [f for f in features if f != target][:6]
    if not clean_features:
        return {"error": "Selecione ao menos uma variável preditora (X) diferente do alvo (Y)."}

    samples: list[tuple[list[float], float, int]] = []
    for idx, r in enumerate(rows):
        y = to_float(r.get(target))
        if y is None:
            continue
        xs: list[float] = []
        valid = True
        for f in clean_features:
            xv = to_float(r.get(f))
            if xv is None:
                valid = False
                break
            xs.append(xv)
        if valid:
            samples.append((xs, y, idx + 1))

    n = len(samples)
    p = len(clean_features)
    if n < p + 2:
        return {"error": f"Amostras válidas insuficientes ({n}) para {p} preditor(es)."}

    # Matriz de design X com coluna de intercepto 1
    design = [[1.0] + s[0] for s in samples]
    y_vec = [s[1] for s in samples]
    m = p + 1

    # X^T * X e X^T * y
    xtx = [[0.0] * m for _ in range(m)]
    xty = [0.0] * m
    for i in range(n):
        row_x = design[i]
        yi = y_vec[i]
        for j in range(m):
            xty[j] += row_x[j] * yi
            for k in range(m):
                xtx[j][k] += row_x[j] * row_x[k]

    # Regularizacao minima de Ridge apenas para evitar singularidade exata
    for j in range(1, m):
        xtx[j][j] += 1e-10

    beta = solve_linear_system(xtx, xty)
    if beta is None:
        return {"error": "Matriz colinear: não foi possível inverter X^T X para estas variáveis."}

    preds = [sum(beta[j] * design[i][j] for j in range(m)) for i in range(n)]
    residuals = [y_vec[i] - preds[i] for i in range(n)]
    y_mean = sum(y_vec) / n
    sst = sum((yi - y_mean) ** 2 for yi in y_vec)
    sse = sum(res ** 2 for res in residuals)
    r2 = 1.0 - (sse / sst) if sst > 0 else 0.0
    adj_r2 = 1.0 - (1.0 - r2) * (n - 1) / max(1, (n - p - 1))
    rmse = math.sqrt(sse / n)
    mae = sum(abs(res) for res in residuals) / n

    primary_x = clean_features[0]
    points = [
        {
            "row": samples[i][2],
            "x": round(samples[i][0][0], 4),
            "actual": round(y_vec[i], 4),
            "predicted": round(preds[i], 4),
            "residual": round(residuals[i], 4),
        }
        for i in range(min(n, 250))
    ]
    if p == 1:
        points.sort(key=lambda pt: pt["x"])

    return {
        "target": target,
        "features": clean_features,
        "primaryFeature": primary_x,
        "n": n,
        "intercept": round(beta[0], 6),
        "coefficients": [
            {"feature": clean_features[i], "coef": round(beta[i + 1], 6)}
            for i in range(p)
        ],
        "r2": round(r2, 4),
        "adjustedR2": round(adj_r2, 4),
        "rmse": round(rmse, 4),
        "mae": round(mae, 4),
        "points": points,
    }


def run_kmeans(
    rows: list[dict[str, Any]],
    x_col: str,
    y_col: str,
    k: int = 3,
    label_col: str | None = None,
) -> dict[str, Any]:
    k = max(2, min(6, int(k)))
    pts: list[dict[str, Any]] = []
    for idx, r in enumerate(rows):
        xv = to_float(r.get(x_col))
        yv = to_float(r.get(y_col))
        if xv is not None and yv is not None:
            pts.append({
                "row": idx + 1,
                "label": str(r.get(label_col, f"Obs #{idx + 1}")) if label_col else f"Obs #{idx + 1}",
                "x": xv,
                "y": yv,
            })

    n = len(pts)
    if n < k:
        return {"error": f"São necessários ao menos {k} registros numéricos válidos para {k} clusters."}

    # Normalizacao Z-score interna para distancia euclidiana equilibrada
    xs = [p["x"] for p in pts]
    ys = [p["y"] for p in pts]
    mx, my = statistics.fmean(xs), statistics.fmean(ys)
    sx = statistics.stdev(xs) if n > 1 else 1.0
    sy = statistics.stdev(ys) if n > 1 else 1.0
    sx = sx if sx > 1e-12 else 1.0
    sy = sy if sy > 1e-12 else 1.0

    norm_pts = [((p["x"] - mx) / sx, (p["y"] - my) / sy) for p in pts]

    # Inicializacao deterministica K-Means++ (sem random nao reprodutivel)
    sorted_idx = sorted(range(n), key=lambda i: norm_pts[i][0] + norm_pts[i][1])
    centroids = [norm_pts[sorted_idx[0]]]
    while len(centroids) < k:
        dists = [
            min((nx - cx) ** 2 + (ny - cy) ** 2 for cx, cy in centroids)
            for nx, ny in norm_pts
        ]
        farthest = max(range(n), key=lambda i: dists[i])
        centroids.append(norm_pts[farthest])

    assignments = [0] * n
    for _ in range(35):
        changed = False
        for i, (nx, ny) in enumerate(norm_pts):
            best_c = min(
                range(k),
                key=lambda c: (nx - centroids[c][0]) ** 2 + (ny - centroids[c][1]) ** 2,
            )
            if assignments[i] != best_c:
                assignments[i] = best_c
                changed = True
        new_centroids: list[tuple[float, float]] = []
        for c in range(k):
            members = [norm_pts[i] for i in range(n) if assignments[i] == c]
            if members:
                new_centroids.append((
                    sum(m[0] for m in members) / len(members),
                    sum(m[1] for m in members) / len(members),
                ))
            else:
                new_centroids.append(centroids[c])
        centroids = new_centroids
        if not changed:
            break

    inertia = sum(
        (norm_pts[i][0] - centroids[assignments[i]][0]) ** 2
        + (norm_pts[i][1] - centroids[assignments[i]][1]) ** 2
        for i in range(n)
    )

    cluster_summary = []
    for c in range(k):
        members_orig = [pts[i] for i in range(n) if assignments[i] == c]
        if members_orig:
            cluster_summary.append({
                "cluster": f"Cluster {c + 1}",
                "clusterIndex": c,
                "count": len(members_orig),
                "centroidX": round(sum(m["x"] for m in members_orig) / len(members_orig), 4),
                "centroidY": round(sum(m["y"] for m in members_orig) / len(members_orig), 4),
            })

    points_out = [
        {
            "row": pts[i]["row"],
            "label": pts[i]["label"],
            "x": round(pts[i]["x"], 4),
            "y": round(pts[i]["y"], 4),
            "cluster": assignments[i],
            "clusterName": f"Cluster {assignments[i] + 1}",
        }
        for i in range(min(n, 300))
    ]

    return {
        "xCol": x_col,
        "yCol": y_col,
        "k": k,
        "n": n,
        "inertia": round(inertia, 4),
        "clusters": cluster_summary,
        "points": points_out,
    }


def run_welch_test(
    rows: list[dict[str, Any]],
    group_col: str,
    value_col: str,
) -> dict[str, Any]:
    groups: dict[str, list[float]] = collections.defaultdict(list)
    for r in rows:
        g = str(r.get(group_col, "")).strip()
        v = to_float(r.get(value_col))
        if g and v is not None:
            groups[g].append(v)

    sorted_groups = sorted(groups.items(), key=lambda kv: len(kv[1]), reverse=True)
    if len(sorted_groups) < 2:
        return {"error": "A coluna categórica precisa ter pelo menos 2 grupos distintos com dados numéricos."}

    (g1_name, g1_vals), (g2_name, g2_vals) = sorted_groups[0], sorted_groups[1]
    if len(g1_vals) < 2 or len(g2_vals) < 2:
        return {"error": "Cada grupo precisa ter no mínimo 2 observações para o teste de Welch."}

    m1, m2 = statistics.fmean(g1_vals), statistics.fmean(g2_vals)
    v1, v2 = statistics.variance(g1_vals), statistics.variance(g2_vals)
    n1, n2 = len(g1_vals), len(g2_vals)
    se = math.sqrt(v1 / n1 + v2 / n2)
    t_stat = (m1 - m2) / se if se > 1e-12 else 0.0
    p_approx = 2.0 * (1.0 - normal_cdf(abs(t_stat)))

    return {
        "groupColumn": group_col,
        "valueColumn": value_col,
        "groupA": {"name": g1_name, "n": n1, "mean": round(m1, 4), "stdDev": round(math.sqrt(v1), 4)},
        "groupB": {"name": g2_name, "n": n2, "mean": round(m2, 4), "stdDev": round(math.sqrt(v2), 4)},
        "tStatistic": round(t_stat, 4),
        "pValueApprox": round(p_approx, 6),
        "significantAt05": p_approx < 0.05,
    }


# ---------------------------------------------------------------------------
# Executor SQLite (Read-Only) + Interpretador de Blocos PL/SQL
# ---------------------------------------------------------------------------

def sanitize_identifier(name: str, fallback: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9_]", "_", name.strip())
    if not cleaned or cleaned[0].isdigit():
        cleaned = f"col_{cleaned}"
    return cleaned[:48] or fallback


def build_sqlite_from_dataset(
    rows: list[dict[str, Any]],
    columns: list[str],
) -> tuple[sqlite3.Connection, list[dict[str, str]]]:
    conn = sqlite3.connect(":memory:")
    conn.row_factory = sqlite3.Row

    # Registrar funcoes cientificas extras no SQLite para consultas SQL/PL-SQL
    conn.create_function("SQRT", 1, lambda x: math.sqrt(x) if x is not None and x >= 0 else None)
    conn.create_function("POWER", 2, lambda a, b: math.pow(a, b) if a is not None and b is not None else None)
    conn.create_function("LOGN", 1, lambda x: math.log(x) if x is not None and x > 0 else None)

    col_map: list[dict[str, str]] = []
    used_names: set[str] = {"id_registro"}
    for idx, orig in enumerate(columns[:30]):
        sql_name = sanitize_identifier(orig, f"col_{idx + 1}").lower()
        while sql_name in used_names:
            sql_name = f"{sql_name}_{idx + 1}"
        used_names.add(sql_name)

        sample_vals = [r.get(orig) for r in rows[:40] if r.get(orig) not in (None, "")]
        num_hits = sum(1 for v in sample_vals if to_float(v) is not None)
        col_type = "REAL" if sample_vals and num_hits >= len(sample_vals) * 0.7 else "TEXT"
        col_map.append({"original": orig, "sql": sql_name, "type": col_type})

    defs = ["id_registro INTEGER PRIMARY KEY"] + [f'"{c["sql"]}" {c["type"]}' for c in col_map]
    conn.execute(f"CREATE TABLE dados_cientificos ({', '.join(defs)})")

    if rows and col_map:
        placeholders = ", ".join(["?"] * (1 + len(col_map)))
        col_names_sql = '"id_registro", ' + ", ".join(f'"{c["sql"]}"' for c in col_map)
        insert_sql = f"INSERT INTO dados_cientificos ({col_names_sql}) VALUES ({placeholders})"
        batch = []
        for idx, r in enumerate(rows[:2000], start=1):
            vals: list[Any] = [idx]
            for c in col_map:
                raw = r.get(c["original"])
                if c["type"] == "REAL":
                    fv = to_float(raw)
                    vals.append(fv)
                else:
                    vals.append(None if raw is None else str(raw))
            batch.append(tuple(vals))
        conn.executemany(insert_sql, batch)
        conn.commit()

    # Ativa authorizer estritamente READ-ONLY antes de executar SQL/PL-SQL do usuario
    allowed_actions = {
        sqlite3.SQLITE_SELECT,
        sqlite3.SQLITE_READ,
        sqlite3.SQLITE_FUNCTION,
    }

    def readonly_authorizer(action: int, arg1: str | None, arg2: str | None, dbname: str | None, source: str | None) -> int:
        if action in allowed_actions:
            return sqlite3.SQLITE_OK
        return sqlite3.SQLITE_DENY

    conn.set_authorizer(readonly_authorizer)
    return conn, col_map


def eval_plsql_expr(expr: str, env: dict[str, Any]) -> Any:
    e = expr.strip()
    # Substitui concatenação Oracle '||' por concatenacao Python ou soma segura
    parts = [p.strip() for p in re.split(r"\|\|", e)]
    if len(parts) > 1:
        evaluated = [eval_single_plsql_atom(p, env) for p in parts]
        return "".join("" if v is None else str(v) for v in evaluated)
    return eval_single_plsql_atom(e, env)


def eval_single_plsql_atom(expr: str, env: dict[str, Any]) -> Any:
    e = expr.strip()
    if (e.startswith("'") and e.endswith("'")) or (e.startswith('"') and e.endswith('"')):
        return e[1:-1]

    # Funcoes escalares PL/SQL comuns: ROUND(a, b), ABS(a), NVL(a, b), UPPER(a), LOWER(a)
    expr_py = re.sub(r"\bNVL\s*\(", "nvl(", e, flags=re.IGNORECASE)
    expr_py = re.sub(r"\bROUND\s*\(", "round(", expr_py, flags=re.IGNORECASE)
    expr_py = re.sub(r"\bABS\s*\(", "abs(", expr_py, flags=re.IGNORECASE)
    expr_py = re.sub(r"\bSQRT\s*\(", "sqrt(", expr_py, flags=re.IGNORECASE)
    expr_py = re.sub(r"\bUPPER\s*\(", "upper(", expr_py, flags=re.IGNORECASE)
    expr_py = re.sub(r"\bLOWER\s*\(", "lower(", expr_py, flags=re.IGNORECASE)
    expr_py = re.sub(r"\bTO_CHAR\s*\(", "str(", expr_py, flags=re.IGNORECASE)
    expr_py = re.sub(r"\bNULL\b", "None", expr_py, flags=re.IGNORECASE)
    expr_py = re.sub(r"\bTRUE\b", "True", expr_py, flags=re.IGNORECASE)
    expr_py = re.sub(r"\bFALSE\b", "False", expr_py, flags=re.IGNORECASE)
    expr_py = re.sub(r"\bAND\b", " and ", expr_py, flags=re.IGNORECASE)
    expr_py = re.sub(r"\bOR\b", " or ", expr_py, flags=re.IGNORECASE)
    expr_py = re.sub(r"\bNOT\b", " not ", expr_py, flags=re.IGNORECASE)
    expr_py = re.sub(r"<>", "!=", expr_py)
    expr_py = re.sub(r"(?<![!<>=])=(?!=)", "==", expr_py)

    safe_scope: dict[str, Any] = {
        **env,
        "nvl": lambda a, b: b if a is None else a,
        "round": lambda a, d=0: round(float(a), int(d)),
        "abs": abs,
        "sqrt": math.sqrt,
        "upper": lambda s: str(s).upper(),
        "lower": lambda s: str(s).lower(),
        "str": lambda v: "" if v is None else str(v),
    }
    tree = ast.parse(expr_py, mode="eval")
    validate_safe_ast(tree, extra_names=set(safe_scope.keys()))
    return eval(compile(tree, "<plsql>", "eval"), {"__builtins__": {}}, safe_scope)


def execute_plsql_block(
    conn: sqlite3.Connection,
    script: str,
) -> dict[str, Any]:
    cleaned = re.sub(r"--[^\n]*", "", script).strip()
    output_lines: list[str] = []
    last_rows: list[dict[str, Any]] = []
    last_columns: list[str] = []
    env: dict[str, Any] = {}

    # Verifica se e bloco DECLARE ... BEGIN ... END ou BEGIN ... END
    block_match = re.match(
        r"^(?:DECLARE\s+(?P<decl>[\s\S]*?))?\bBEGIN\b(?P<body>[\s\S]*?)\bEND\s*;?\s*(?:/\s*)?$",
        cleaned,
        flags=re.IGNORECASE,
    )

    if not block_match:
        # Executa consulta SQL analitica direta (SELECT / WITH)
        stmt = cleaned.rstrip(";").strip()
        if not re.match(r"^(SELECT|WITH)\b", stmt, flags=re.IGNORECASE):
            return {
                "error": "Informe uma consulta SELECT / WITH ou um bloco PL/SQL completo (DECLARE ... BEGIN ... END;)."
            }
        cur = conn.execute(stmt)
        cols = [d[0] for d in (cur.description or [])]
        fetched = cur.fetchmany(250)
        rows_out = [dict(zip(cols, r)) for r in fetched]
        return {
            "mode": "sql",
            "columns": cols,
            "rows": rows_out,
            "rowCount": len(rows_out),
            "dbmsOutput": [f"Consulta executada com sucesso ({len(rows_out)} registro(s) retornados)."],
        }

    decl_part = (block_match.group("decl") or "").strip()
    body_part = block_match.group("body").strip()

    # Parseia declaracoes simples: V_VAR TIPO := VALOR;
    if decl_part:
        for decl_stmt in [s.strip() for s in decl_part.split(";") if s.strip()]:
            m_decl = re.match(
                r"^([a-zA-Z_][a-zA-Z0-9_]*)\s+[a-zA-Z0-9_(),.\s%]+?(?::=\s*([\s\S]+))?$",
                decl_stmt,
            )
            if m_decl:
                var_name = m_decl.group(1)
                init_expr = m_decl.group(2)
                env[var_name] = eval_plsql_expr(init_expr, env) if init_expr else None

    # Separa bloco EXCEPTION WHEN ... se existir
    exc_split = re.split(r"\bEXCEPTION\b", body_part, maxsplit=1, flags=re.IGNORECASE)
    main_body = exc_split[0].strip()
    exc_body = exc_split[1].strip() if len(exc_split) > 1 else ""

    def run_statements(stmts_text: str) -> None:
        nonlocal last_rows, last_columns
        # Tokeniza blocos estruturais: FOR ... LOOP ... END LOOP; IF ... END IF; e instrucoes terminadas em ;
        pos = 0
        text = stmts_text.strip()
        while pos < len(text):
            while pos < len(text) and text[pos].isspace():
                pos += 1
            if pos >= len(text):
                break

            rest = text[pos:]
            # 1) FOR var IN (SELECT ...) LOOP ... END LOOP;
            m_for_cur = re.match(
                r"^FOR\s+([a-zA-Z_][a-zA-Z0-9_]*)\s+IN\s*\(\s*(SELECT[\s\S]*?)\s*\)\s*LOOP\b",
                rest,
                flags=re.IGNORECASE,
            )
            if m_for_cur:
                rec_name = m_for_cur.group(1)
                sub_sql = m_for_cur.group(2)
                after_loop_start = pos + m_for_cur.end()
                end_loop_m = re.search(r"\bEND\s+LOOP\s*;", text[after_loop_start:], flags=re.IGNORECASE)
                if not end_loop_m:
                    raise ValueError("Bloco FOR ... LOOP sem END LOOP;")
                inner_body = text[after_loop_start : after_loop_start + end_loop_m.start()]
                pos = after_loop_start + end_loop_m.end()

                cur = conn.execute(sub_sql)
                cols = [d[0] for d in (cur.description or [])]
                fetched = cur.fetchmany(200)
                last_columns = cols
                last_rows = [dict(zip(cols, r)) for r in fetched]
                for row_dict in last_rows:
                    class RecProxy:
                        def __init__(self, d: dict[str, Any]):
                            self._d = d
                        def __getattr__(self, k: str) -> Any:
                            for dk, dv in self._d.items():
                                if dk.lower() == k.lower():
                                    return dv
                            raise AttributeError(k)
                    env[rec_name] = RecProxy(row_dict)
                    run_statements(inner_body)
                continue

            # 2) FOR var IN a..b LOOP ... END LOOP;
            m_for_range = re.match(
                r"^FOR\s+([a-zA-Z_][a-zA-Z0-9_]*)\s+IN\s+(-?\d+)\s*\.\.\s*(-?\d+)\s*LOOP\b",
                rest,
                flags=re.IGNORECASE,
            )
            if m_for_range:
                var_n = m_for_range.group(1)
                a_i, b_i = int(m_for_range.group(2)), int(m_for_range.group(3))
                if abs(b_i - a_i) > 500:
                    raise ValueError("Intervalo de loop FOR excede 500 iterações permitidas.")
                after_loop_start = pos + m_for_range.end()
                end_loop_m = re.search(r"\bEND\s+LOOP\s*;", text[after_loop_start:], flags=re.IGNORECASE)
                if not end_loop_m:
                    raise ValueError("Bloco FOR ... LOOP sem END LOOP;")
                inner_body = text[after_loop_start : after_loop_start + end_loop_m.start()]
                pos = after_loop_start + end_loop_m.end()
                for val_i in range(a_i, b_i + 1):
                    env[var_n] = val_i
                    run_statements(inner_body)
                continue

            # 3) IF cond THEN ... [ELSIF cond THEN ...] [ELSE ...] END IF;
            m_if = re.match(r"^IF\s+([\s\S]*?)\s+THEN\b", rest, flags=re.IGNORECASE)
            if m_if:
                after_if = pos + m_if.end()
                end_if_m = re.search(r"\bEND\s+IF\s*;", text[after_if:], flags=re.IGNORECASE)
                if not end_if_m:
                    raise ValueError("Bloco IF sem END IF;")
                if_block = text[after_if : after_if + end_if_m.start()]
                pos = after_if + end_if_m.end()

                branches = re.split(r"\bELSIF\b", if_block, flags=re.IGNORECASE)
                else_branch = ""
                last_b = branches[-1]
                else_split = re.split(r"\bELSE\b", last_b, maxsplit=1, flags=re.IGNORECASE)
                if len(else_split) > 1:
                    branches[-1] = else_split[0]
                    else_branch = else_split[1]

                executed = False
                conds_and_bodies: list[tuple[str, str]] = [(m_if.group(1), branches[0])]
                for b in branches[1:]:
                    mb = re.match(r"^([\s\S]*?)\s+THEN\b([\s\S]*)$", b.strip(), flags=re.IGNORECASE)
                    if mb:
                        conds_and_bodies.append((mb.group(1), mb.group(2)))
                for cond_s, b_body in conds_and_bodies:
                    if bool(eval_plsql_expr(cond_s, env)):
                        run_statements(b_body)
                        executed = True
                        break
                if not executed and else_branch.strip():
                    run_statements(else_branch)
                continue

            # 4) Instrucao terminada em ';'
            semi_idx = text.find(";", pos)
            if semi_idx == -1:
                break
            stmt = text[pos:semi_idx].strip()
            pos = semi_idx + 1
            if not stmt:
                continue

            # DBMS_OUTPUT.PUT_LINE(...)
            m_out = re.match(r"^DBMS_OUTPUT\.PUT_LINE\s*\(([\s\S]+)\)$", stmt, flags=re.IGNORECASE)
            if m_out:
                val = eval_plsql_expr(m_out.group(1), env)
                output_lines.append("" if val is None else str(val))
                continue

            # SELECT ... INTO vars FROM ...
            m_sel_into = re.match(
                r"^SELECT\s+([\s\S]+?)\s+INTO\s+([\s\S]+?)\s+(FROM\s+[\s\S]+)$",
                stmt,
                flags=re.IGNORECASE,
            )
            if m_sel_into:
                select_cols = m_sel_into.group(1).strip()
                into_vars = [v.strip() for v in m_sel_into.group(2).split(",")]
                from_tail = m_sel_into.group(3).strip()
                sql_to_run = f"SELECT {select_cols} {from_tail}"
                cur = conn.execute(sql_to_run)
                row = cur.fetchone()
                if row is None:
                    raise LookupError("NO_DATA_FOUND")
                cols = [d[0] for d in (cur.description or [])]
                last_columns = cols
                last_rows = [dict(zip(cols, row))]
                for i, vname in enumerate(into_vars):
                    if i < len(row):
                        env[vname] = row[i]
                continue

            # Atribuicao: V := EXPR
            m_assign = re.match(r"^([a-zA-Z_][a-zA-Z0-9_]*)\s*:=\s*([\s\S]+)$", stmt)
            if m_assign:
                env[m_assign.group(1)] = eval_plsql_expr(m_assign.group(2), env)
                continue

            if stmt.upper() in {"NULL", "COMMIT", "RETURN"}:
                continue

            raise ValueError(f"Instrução PL/SQL não reconhecida: {stmt[:80]}")

    try:
        run_statements(main_body)
    except Exception as exc:
        if exc_body:
            if "ZERO_DIVIDE" in exc_body.upper() and isinstance(exc, ZeroDivisionError):
                output_lines.append(f"[EXCEPTION ZERO_DIVIDE] {exc}")
            elif "NO_DATA_FOUND" in exc_body.upper() and isinstance(exc, LookupError):
                output_lines.append("[EXCEPTION NO_DATA_FOUND] Nenhum registro encontrado.")
            elif "OTHERS" in exc_body.upper():
                m_other = re.search(r"\bWHEN\s+OTHERS\s+THEN\b([\s\S]*)$", exc_body, flags=re.IGNORECASE)
                if m_other:
                    run_statements(m_other.group(1))
        else:
            return {"error": f"Erro na execução PL/SQL: {exc}", "dbmsOutput": output_lines}

    return {
        "mode": "plsql",
        "columns": last_columns,
        "rows": last_rows,
        "rowCount": len(last_rows),
        "dbmsOutput": output_lines or ["Bloco PL/SQL executado com sucesso."],
    }


# ---------------------------------------------------------------------------
# Executor Python Notebook Sandbox (AST Allowlist Estrito)
# ---------------------------------------------------------------------------

ALLOWED_AST_NODES = (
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

FORBIDDEN_NAMES = {
    "__import__", "open", "exec", "eval", "compile", "globals", "locals",
    "vars", "dir", "getattr", "setattr", "delattr", "input", "breakpoint",
    "exit", "quit", "memoryview", "type", "object",
}

ALLOWED_ATTR_PREFIX_BLOCK = "_"


def validate_safe_ast(tree: ast.AST, extra_names: set[str] | None = None) -> None:
    for node in ast.walk(tree):
        if not isinstance(node, ALLOWED_AST_NODES):
            raise ValueError(f"Construção Python não permitida no ambiente seguro: {type(node).__name__}")
        if isinstance(node, ast.Name) and node.id in FORBIDDEN_NAMES:
            raise ValueError(f"Identificador restrito no sandbox: {node.id}")
        if isinstance(node, ast.Attribute) and node.attr.startswith(ALLOWED_ATTR_PREFIX_BLOCK):
            raise ValueError(f"Acesso a atributo interno bloqueado: {node.attr}")


def run_python_notebook(
    code: str,
    rows: list[dict[str, Any]],
    columns: list[str],
) -> dict[str, Any]:
    if len(code) > 12_000:
        return {"error": "Script excede o limite de 12.000 caracteres."}

    try:
        tree = ast.parse(code, mode="exec")
        validate_safe_ast(tree)
    except (SyntaxError, ValueError) as exc:
        return {"error": str(exc)}

    safe_builtins = {
        "abs": abs,
        "all": all,
        "any": any,
        "bool": bool,
        "dict": dict,
        "enumerate": enumerate,
        "filter": filter,
        "float": float,
        "int": int,
        "isinstance": isinstance,
        "len": len,
        "list": list,
        "map": map,
        "max": max,
        "min": min,
        "pow": pow,
        "print": print,
        "range": range,
        "round": round,
        "set": set,
        "sorted": sorted,
        "str": str,
        "sum": sum,
        "tuple": tuple,
        "zip": zip,
    }

    # Pre-copia dados limpos para o ambiente Python
    env: dict[str, Any] = {
        "__builtins__": safe_builtins,
        "rows": json.loads(json.dumps(rows[:2000])),
        "columns": list(columns),
        "math": math,
        "statistics": statistics,
        "collections": collections,
        "itertools": itertools,
        "to_float": to_float,
        "pearson_r": pearson_r,
        "result_table": [],
        "result_chart": [],
    }

    stdout_buf = io.StringIO()
    try:
        with contextlib.redirect_stdout(stdout_buf):
            exec(compile(tree, "<notebook>", "exec"), env, env)
    except Exception as exc:
        return {
            "error": f"Erro na execução Python: {exc}",
            "stdout": stdout_buf.getvalue(),
        }

    rt = env.get("result_table")
    rc = env.get("result_chart")
    safe_table = rt[:200] if isinstance(rt, list) else []
    safe_chart = rc[:200] if isinstance(rc, list) else []

    return {
        "stdout": stdout_buf.getvalue().strip() or "Script Python executado com sucesso (sem saída de texto).",
        "resultTable": safe_table,
        "resultChart": safe_chart,
    }


# ---------------------------------------------------------------------------
# Ponto de Entrada CLI via STDIN -> STDOUT JSON
# ---------------------------------------------------------------------------

def main() -> int:
    try:
        raw = sys.stdin.read()
        payload = json.loads(raw) if raw.strip() else {}
    except Exception as exc:
        sys.stdout.write(json.dumps({"error": f"JSON inválido: {exc}"}))
        return 1

    action = payload.get("action")
    rows = payload.get("rows") or []
    columns = payload.get("columns") or []
    if not isinstance(rows, list):
        rows = []
    if not isinstance(columns, list):
        columns = []

    if action == "analyze":
        numeric_cols = payload.get("numericColumns") or []
        hist_col = payload.get("histogramColumn")
        target_col = payload.get("targetColumn")
        feature_cols = payload.get("featureColumns") or []
        cluster_x = payload.get("clusterX")
        cluster_y = payload.get("clusterY")
        cluster_k = payload.get("clusterK", 3)
        label_col = payload.get("labelColumn")
        group_col = payload.get("groupColumn")
        value_col = payload.get("valueColumn")

        if not numeric_cols and rows:
            numeric_cols = [
                c for c in columns
                if sum(1 for r in rows[:30] if to_float(r.get(c)) is not None) >= max(1, len(rows[:30]) * 0.6)
            ]

        stats = descriptive_stats(rows, numeric_cols)
        corr = build_correlation_matrix(rows, numeric_cols)
        chosen_hist = hist_col if hist_col in numeric_cols else (numeric_cols[0] if numeric_cols else None)
        histogram = build_histogram(rows, chosen_hist) if chosen_hist else []

        regression = None
        if target_col and feature_cols:
            regression = run_ols_regression(rows, target_col, feature_cols)

        clustering = None
        if cluster_x and cluster_y:
            clustering = run_kmeans(rows, cluster_x, cluster_y, int(cluster_k), label_col)

        hypothesis = None
        if group_col and value_col:
            hypothesis = run_welch_test(rows, group_col, value_col)

        out = {
            "pythonVersion": sys.version.split()[0],
            "rowCount": len(rows),
            "numericColumns": numeric_cols,
            "stats": stats,
            "correlation": corr,
            "histogramColumn": chosen_hist,
            "histogram": histogram,
            "regression": regression,
            "clustering": clustering,
            "hypothesis": hypothesis,
        }
        sys.stdout.write(json.dumps(out, ensure_ascii=False))
        return 0

    if action == "plsql":
        script = str(payload.get("script") or "")
        if not script.strip():
            sys.stdout.write(json.dumps({"error": "Escreva um comando SQL ou bloco PL/SQL para executar."}))
            return 0
        conn, col_map = build_sqlite_from_dataset(rows, columns)
        try:
            res = execute_plsql_block(conn, script)
            res["tableColumns"] = col_map
            sys.stdout.write(json.dumps(res, ensure_ascii=False))
        finally:
            conn.close()
        return 0

    if action == "notebook":
        code = str(payload.get("code") or "")
        if not code.strip():
            sys.stdout.write(json.dumps({"error": "Escreva código Python para executar."}))
            return 0
        res = run_python_notebook(code, rows, columns)
        sys.stdout.write(json.dumps(res, ensure_ascii=False))
        return 0

    sys.stdout.write(json.dumps({"error": "Ação desconhecida."}))
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
