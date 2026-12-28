/**
 * BI Visão Científica — Motor Analítico Fallback em Node.js / TypeScript
 * Acionado automaticamente quando o binário python3 não está disponível no host
 * (por exemplo, imagens Node.js mínimas de produção).
 */

type DataRow = Record<string, unknown>;

function toFloat(value: unknown): number | null {
  if (value === null || value === undefined || typeof value === 'boolean') {
    return null;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string') {
    let s = value.trim();
    if (!s) return null;
    s = s.replace(/R\$/g, '').replace(/%/g, '').replace(/\s+/g, '');
    if (s.includes(',') && s.includes('.')) {
      if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
        s = s.replace(/\./g, '').replace(',', '.');
      } else {
        s = s.replace(/,/g, '');
      }
    } else if (s.includes(',')) {
      s = s.replace(',', '.');
    }
    const v = Number(s);
    return Number.isFinite(v) ? v : null;
  }
  return null;
}

function roundNum(v: number, digits = 4): number {
  const factor = 10 ** digits;
  return Math.round(v * factor) / factor;
}

function mean(vals: number[]): number {
  if (vals.length === 0) return 0;
  let total = 0;
  for (let i = 0; i < vals.length; i++) total += vals[i];
  return total / vals.length;
}

function sampleVariance(vals: number[]): number {
  if (vals.length < 2) return 0;
  const m = mean(vals);
  let sumSq = 0;
  for (let i = 0; i < vals.length; i++) {
    const d = vals[i] - m;
    sumSq += d * d;
  }
  return sumSq / (vals.length - 1);
}

function sampleStd(vals: number[]): number {
  return Math.sqrt(sampleVariance(vals));
}

function median(sortedVals: number[]): number {
  const n = sortedVals.length;
  if (n === 0) return 0;
  const mid = Math.floor(n / 2);
  return n % 2 === 0 ? (sortedVals[mid - 1] + sortedVals[mid]) / 2 : sortedVals[mid];
}

function quantile(sortedVals: number[], q: number): number {
  if (sortedVals.length === 0) return 0;
  if (sortedVals.length === 1) return sortedVals[0];
  const pos = (sortedVals.length - 1) * q;
  const low = Math.floor(pos);
  const high = Math.ceil(pos);
  if (low === high) return sortedVals[Math.trunc(pos)];
  return sortedVals[low] * (high - pos) + sortedVals[high] * (pos - low);
}

function pearsonR(xs: number[], ys: number[]): number {
  const n = xs.length;
  if (n < 2 || ys.length !== n) return 0;
  const mx = mean(xs);
  const my = mean(ys);
  let num = 0;
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    num += dx * dy;
    sx += dx * dx;
    sy += dy * dy;
  }
  const denom = Math.sqrt(sx) * Math.sqrt(sy);
  if (denom === 0) return 0;
  return Math.max(-1, Math.min(1, num / denom));
}

function rankValues(vals: number[]): number[] {
  const indexed = vals.map((v, i) => ({ i, v })).sort((a, b) => a.v - b.v);
  const ranks = new Array<number>(vals.length).fill(0);
  let i = 0;
  while (i < indexed.length) {
    let j = i;
    while (j + 1 < indexed.length && indexed[j + 1].v === indexed[i].v) {
      j++;
    }
    const avgRank = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) {
      ranks[indexed[k].i] = avgRank;
    }
    i = j + 1;
  }
  return ranks;
}

function spearmanRho(xs: number[], ys: number[]): number {
  if (xs.length < 2 || ys.length !== xs.length) return 0;
  return pearsonR(rankValues(xs), rankValues(ys));
}

// Aproximação numérica de erf (Abramowitz & Stegun 7.1.26)
function erf(x: number): number {
  const sign = x >= 0 ? 1 : -1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t) *
      Math.exp(-ax * ax);
  return sign * y;
}

function normalCdf(z: number): number {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

function descriptiveStats(rows: DataRow[], numericCols: string[]) {
  const summaries = [];
  for (const col of numericCols) {
    const vals: number[] = [];
    for (const r of rows) {
      const v = toFloat(r[col]);
      if (v !== null) vals.push(v);
    }
    if (vals.length === 0) continue;
    const sorted = [...vals].sort((a, b) => a - b);
    const n = sorted.length;
    const meanV = mean(sorted);
    const medianV = median(sorted);
    const stdV = n > 1 ? sampleStd(sorted) : 0;
    const varV = stdV * stdV;
    const q1 = quantile(sorted, 0.25);
    const q3 = quantile(sorted, 0.75);
    const iqr = q3 - q1;
    const lowFence = q1 - 1.5 * iqr;
    const highFence = q3 + 1.5 * iqr;
    let outliers = 0;
    for (const v of sorted) {
      if (v < lowFence || v > highFence) outliers++;
    }

    let skew = 0;
    let kurt = 0;
    if (n >= 3 && stdV > 0) {
      let m3 = 0;
      for (const v of sorted) m3 += ((v - meanV) / stdV) ** 3;
      skew = m3 / n;
    }
    if (n >= 4 && stdV > 0) {
      let m4 = 0;
      for (const v of sorted) m4 += ((v - meanV) / stdV) ** 4;
      kurt = m4 / n - 3;
    }

    summaries.push({
      column: col,
      count: n,
      missing: rows.length - n,
      mean: roundNum(meanV),
      median: roundNum(medianV),
      stdDev: roundNum(stdV),
      variance: roundNum(varV),
      min: roundNum(sorted[0]),
      q1: roundNum(q1),
      q3: roundNum(q3),
      iqr: roundNum(iqr),
      max: roundNum(sorted[n - 1]),
      skewness: roundNum(skew),
      kurtosis: roundNum(kurt),
      outliers,
    });
  }
  return summaries;
}

function buildHistogram(rows: DataRow[], col: string) {
  const vals: number[] = [];
  for (const r of rows) {
    const v = toFloat(r[col]);
    if (v !== null) vals.push(v);
  }
  if (vals.length === 0) return [];
  const mn = Math.min(...vals);
  const mx = Math.max(...vals);
  if (mn === mx) {
    return [{ bin: mn.toFixed(2), count: vals.length, from: mn, to: mx }];
  }
  const k = Math.max(5, Math.min(14, Math.round(1 + Math.log2(vals.length))));
  const step = (mx - mn) / k;
  const counts = new Array<number>(k).fill(0);
  for (const v of vals) {
    const idx = Math.min(k - 1, Math.max(0, Math.floor((v - mn) / step)));
    counts[idx]++;
  }
  const out = [];
  for (let i = 0; i < k; i++) {
    const a = mn + i * step;
    const b = a + step;
    out.push({
      bin: `${a.toFixed(2)}–${b.toFixed(2)}`,
      count: counts[i],
      from: roundNum(a),
      to: roundNum(b),
    });
  }
  return out;
}

function buildCorrelationMatrix(rows: DataRow[], numericCols: string[]) {
  const cols = numericCols.slice(0, 10);
  const pearson: number[][] = [];
  const spearman: number[][] = [];
  for (const c1 of cols) {
    const pRow: number[] = [];
    const sRow: number[] = [];
    for (const c2 of cols) {
      if (c1 === c2) {
        pRow.push(1);
        sRow.push(1);
      } else {
        const xs: number[] = [];
        const ys: number[] = [];
        for (const r of rows) {
          const v1 = toFloat(r[c1]);
          const v2 = toFloat(r[c2]);
          if (v1 !== null && v2 !== null) {
            xs.push(v1);
            ys.push(v2);
          }
        }
        if (xs.length < 2) {
          pRow.push(0);
          sRow.push(0);
        } else {
          pRow.push(roundNum(pearsonR(xs, ys)));
          sRow.push(roundNum(spearmanRho(xs, ys)));
        }
      }
    }
    pearson.push(pRow);
    spearman.push(sRow);
  }
  return { columns: cols, pearson, spearman };
}

function solveLinearSystem(a: number[][], b: number[]): number[] | null {
  const n = b.length;
  const aug = a.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(aug[r][col]) > Math.abs(aug[pivot][col])) {
        pivot = r;
      }
    }
    if (Math.abs(aug[pivot][col]) < 1e-12) return null;
    const tmp = aug[col];
    aug[col] = aug[pivot];
    aug[pivot] = tmp;
    const div = aug[col][col];
    for (let j = col; j <= n; j++) aug[col][j] /= div;
    for (let r = 0; r < n; r++) {
      if (r !== col && aug[r][col] !== 0) {
        const factor = aug[r][col];
        for (let j = col; j <= n; j++) {
          aug[r][j] -= factor * aug[col][j];
        }
      }
    }
  }
  return aug.map((row) => row[n]);
}

function runOlsRegression(rows: DataRow[], target: string, features: string[]) {
  const cleanFeatures = features.filter((f) => f !== target).slice(0, 6);
  if (cleanFeatures.length === 0) {
    return { error: 'Selecione ao menos uma variável preditora (X) diferente do alvo (Y).' };
  }
  const samples: { xs: number[]; y: number; row: number }[] = [];
  for (let idx = 0; idx < rows.length; idx++) {
    const r = rows[idx];
    const y = toFloat(r[target]);
    if (y === null) continue;
    const xs: number[] = [];
    let valid = true;
    for (const f of cleanFeatures) {
      const xv = toFloat(r[f]);
      if (xv === null) {
        valid = false;
        break;
      }
      xs.push(xv);
    }
    if (valid) samples.push({ xs, y, row: idx + 1 });
  }

  const n = samples.length;
  const p = cleanFeatures.length;
  if (n < p + 2) {
    return { error: `Amostras válidas insuficientes (${n}) para ${p} preditor(es).` };
  }

  const design = samples.map((s) => [1, ...s.xs]);
  const yVec = samples.map((s) => s.y);
  const m = p + 1;
  const xtx = Array.from({ length: m }, () => new Array<number>(m).fill(0));
  const xty = new Array<number>(m).fill(0);

  for (let i = 0; i < n; i++) {
    const rowX = design[i];
    const yi = yVec[i];
    for (let j = 0; j < m; j++) {
      xty[j] += rowX[j] * yi;
      for (let k = 0; k < m; k++) {
        xtx[j][k] += rowX[j] * rowX[k];
      }
    }
  }
  for (let j = 1; j < m; j++) xtx[j][j] += 1e-10;

  const beta = solveLinearSystem(xtx, xty);
  if (!beta) {
    return { error: 'Matriz colinear: não foi possível inverter X^T X para estas variáveis.' };
  }

  const preds = design.map((rowX) => rowX.reduce((acc, v, j) => acc + beta[j] * v, 0));
  const residuals = yVec.map((y, i) => y - preds[i]);
  const yMean = mean(yVec);
  let sst = 0;
  let sse = 0;
  let absSum = 0;
  for (let i = 0; i < n; i++) {
    sst += (yVec[i] - yMean) ** 2;
    sse += residuals[i] ** 2;
    absSum += Math.abs(residuals[i]);
  }
  const r2 = sst > 0 ? 1 - sse / sst : 0;
  const adjR2 = 1 - ((1 - r2) * (n - 1)) / Math.max(1, n - p - 1);
  const rmse = Math.sqrt(sse / n);
  const mae = absSum / n;

  const points = samples.slice(0, 250).map((s, i) => ({
    row: s.row,
    x: roundNum(s.xs[0]),
    actual: roundNum(yVec[i]),
    predicted: roundNum(preds[i]),
    residual: roundNum(residuals[i]),
  }));
  if (p === 1) points.sort((a, b) => a.x - b.x);

  return {
    target,
    features: cleanFeatures,
    primaryFeature: cleanFeatures[0],
    n,
    intercept: roundNum(beta[0], 6),
    coefficients: cleanFeatures.map((f, i) => ({ feature: f, coef: roundNum(beta[i + 1], 6) })),
    r2: roundNum(r2),
    adjustedR2: roundNum(adjR2),
    rmse: roundNum(rmse),
    mae: roundNum(mae),
    points,
  };
}

function runKmeans(rows: DataRow[], xCol: string, yCol: string, kInput = 3, labelCol?: string) {
  const k = Math.max(2, Math.min(6, Math.trunc(kInput)));
  const pts: { row: number; label: string; x: number; y: number }[] = [];
  for (let idx = 0; idx < rows.length; idx++) {
    const r = rows[idx];
    const xv = toFloat(r[xCol]);
    const yv = toFloat(r[yCol]);
    if (xv !== null && yv !== null) {
      const label = labelCol && r[labelCol] !== undefined ? String(r[labelCol]) : `Obs #${idx + 1}`;
      pts.push({ row: idx + 1, label, x: xv, y: yv });
    }
  }
  const n = pts.length;
  if (n < k) {
    return {
      error: `São necessários ao menos ${k} registros numéricos válidos para ${k} clusters.`,
    };
  }
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const mx = mean(xs);
  const my = mean(ys);
  const sxRaw = n > 1 ? sampleStd(xs) : 1;
  const syRaw = n > 1 ? sampleStd(ys) : 1;
  const sx = sxRaw > 1e-12 ? sxRaw : 1;
  const sy = syRaw > 1e-12 ? syRaw : 1;

  const normPts: [number, number][] = pts.map((p) => [(p.x - mx) / sx, (p.y - my) / sy]);
  const sortedIdx = Array.from({ length: n }, (_, i) => i).sort(
    (a, b) => normPts[a][0] + normPts[a][1] - (normPts[b][0] + normPts[b][1])
  );
  let centroids: [number, number][] = [normPts[sortedIdx[0]]];
  while (centroids.length < k) {
    let farthest = 0;
    let bestDist = -1;
    for (let i = 0; i < n; i++) {
      let minD = Infinity;
      for (const [cx, cy] of centroids) {
        const d = (normPts[i][0] - cx) ** 2 + (normPts[i][1] - cy) ** 2;
        if (d < minD) minD = d;
      }
      if (minD > bestDist) {
        bestDist = minD;
        farthest = i;
      }
    }
    centroids.push(normPts[farthest]);
  }

  const assignments = new Array<number>(n).fill(0);
  for (let iter = 0; iter < 35; iter++) {
    let changed = false;
    for (let i = 0; i < n; i++) {
      let bestC = 0;
      let bestD = Infinity;
      for (let c = 0; c < k; c++) {
        const d = (normPts[i][0] - centroids[c][0]) ** 2 + (normPts[i][1] - centroids[c][1]) ** 2;
        if (d < bestD) {
          bestD = d;
          bestC = c;
        }
      }
      if (assignments[i] !== bestC) {
        assignments[i] = bestC;
        changed = true;
      }
    }
    const nextCentroids: [number, number][] = [];
    for (let c = 0; c < k; c++) {
      let sumX = 0;
      let sumY = 0;
      let count = 0;
      for (let i = 0; i < n; i++) {
        if (assignments[i] === c) {
          sumX += normPts[i][0];
          sumY += normPts[i][1];
          count++;
        }
      }
      nextCentroids.push(count > 0 ? [sumX / count, sumY / count] : centroids[c]);
    }
    centroids = nextCentroids;
    if (!changed) break;
  }

  let inertia = 0;
  for (let i = 0; i < n; i++) {
    const c = assignments[i];
    inertia += (normPts[i][0] - centroids[c][0]) ** 2 + (normPts[i][1] - centroids[c][1]) ** 2;
  }

  const clusters = [];
  for (let c = 0; c < k; c++) {
    const members = pts.filter((_, i) => assignments[i] === c);
    if (members.length > 0) {
      clusters.push({
        cluster: `Cluster ${c + 1}`,
        clusterIndex: c,
        count: members.length,
        centroidX: roundNum(mean(members.map((m) => m.x))),
        centroidY: roundNum(mean(members.map((m) => m.y))),
      });
    }
  }

  return {
    xCol,
    yCol,
    k,
    n,
    inertia: roundNum(inertia),
    clusters,
    points: pts.slice(0, 300).map((p, i) => ({
      row: p.row,
      label: p.label,
      x: roundNum(p.x),
      y: roundNum(p.y),
      cluster: assignments[i],
      clusterName: `Cluster ${assignments[i] + 1}`,
    })),
  };
}

function runWelchTest(rows: DataRow[], groupCol: string, valueCol: string) {
  const groups = new Map<string, number[]>();
  for (const r of rows) {
    const g = String(r[groupCol] ?? '').trim();
    const v = toFloat(r[valueCol]);
    if (g && v !== null) {
      const list = groups.get(g) ?? [];
      list.push(v);
      groups.set(g, list);
    }
  }
  const sortedGroups = Array.from(groups.entries()).sort((a, b) => b[1].length - a[1].length);
  if (sortedGroups.length < 2) {
    return {
      error: 'A coluna categórica precisa ter pelo menos 2 grupos distintos com dados numéricos.',
    };
  }
  const [g1Name, g1Vals] = sortedGroups[0];
  const [g2Name, g2Vals] = sortedGroups[1];
  if (g1Vals.length < 2 || g2Vals.length < 2) {
    return {
      error: 'Cada grupo precisa ter no mínimo 2 observações para o teste de Welch.',
    };
  }
  const m1 = mean(g1Vals);
  const m2 = mean(g2Vals);
  const v1 = sampleVariance(g1Vals);
  const v2 = sampleVariance(g2Vals);
  const n1 = g1Vals.length;
  const n2 = g2Vals.length;
  const se = Math.sqrt(v1 / n1 + v2 / n2);
  const tStat = se > 1e-12 ? (m1 - m2) / se : 0;
  const pApprox = 2 * (1 - normalCdf(Math.abs(tStat)));

  return {
    groupColumn: groupCol,
    valueColumn: valueCol,
    groupA: { name: g1Name, n: n1, mean: roundNum(m1), stdDev: roundNum(Math.sqrt(v1)) },
    groupB: { name: g2Name, n: n2, mean: roundNum(m2), stdDev: roundNum(Math.sqrt(v2)) },
    tStatistic: roundNum(tStat),
    pValueApprox: roundNum(pApprox, 6),
    significantAt05: pApprox < 0.05,
  };
}

export function runAnalyzeFallback(payload: Record<string, unknown>): Record<string, unknown> {
  const rows = Array.isArray(payload.rows) ? (payload.rows as DataRow[]) : [];
  const columns = Array.isArray(payload.columns)
    ? payload.columns.filter((c): c is string => typeof c === 'string')
    : [];
  let numericCols = Array.isArray(payload.numericColumns)
    ? payload.numericColumns.filter((c): c is string => typeof c === 'string')
    : [];

  if (numericCols.length === 0 && rows.length > 0) {
    const sample = rows.slice(0, 30);
    numericCols = columns.filter((c) => {
      let hits = 0;
      for (const r of sample) {
        if (toFloat(r[c]) !== null) hits++;
      }
      return hits >= Math.max(1, sample.length * 0.6);
    });
  }

  const histCol = typeof payload.histogramColumn === 'string' ? payload.histogramColumn : '';
  const targetCol = typeof payload.targetColumn === 'string' ? payload.targetColumn : '';
  const featureCols = Array.isArray(payload.featureColumns)
    ? payload.featureColumns.filter((c): c is string => typeof c === 'string')
    : [];
  const clusterX = typeof payload.clusterX === 'string' ? payload.clusterX : '';
  const clusterY = typeof payload.clusterY === 'string' ? payload.clusterY : '';
  const clusterK = typeof payload.clusterK === 'number' ? payload.clusterK : 3;
  const labelCol = typeof payload.labelColumn === 'string' ? payload.labelColumn : undefined;
  const groupCol = typeof payload.groupColumn === 'string' ? payload.groupColumn : '';
  const valueCol = typeof payload.valueColumn === 'string' ? payload.valueColumn : '';

  const chosenHist = numericCols.includes(histCol) ? histCol : numericCols[0] ?? null;

  return {
    engineMode: 'node-fallback',
    pythonVersion: `Node.js ${process.version}`,
    rowCount: rows.length,
    numericColumns: numericCols,
    stats: descriptiveStats(rows, numericCols),
    correlation: buildCorrelationMatrix(rows, numericCols),
    histogramColumn: chosenHist,
    histogram: chosenHist ? buildHistogram(rows, chosenHist) : [],
    regression:
      targetCol && featureCols.length > 0 ? runOlsRegression(rows, targetCol, featureCols) : null,
    clustering:
      clusterX && clusterY ? runKmeans(rows, clusterX, clusterY, clusterK, labelCol) : null,
    hypothesis: groupCol && valueCol ? runWelchTest(rows, groupCol, valueCol) : null,
  };
}

// ---------------------------------------------------------------------------
// Executor SQL/PL-SQL Fallback via Node 22 built-in node:sqlite (read-only)
// ---------------------------------------------------------------------------

interface SqliteStatementLike {
  run: (...params: unknown[]) => unknown;
  all: (...params: unknown[]) => Record<string, unknown>[];
}

interface SqliteDatabaseLike {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatementLike;
  function: (name: string, fn: (...args: unknown[]) => unknown) => void;
  close: () => void;
}

function sanitizeIdentifier(name: string, fallback: string): string {
  let cleaned = name.trim().replace(/[^a-zA-Z0-9_]/g, '_');
  if (!cleaned || /^\d/.test(cleaned)) cleaned = `col_${cleaned}`;
  return cleaned.slice(0, 48) || fallback;
}

function isReadOnlySql(sql: string): boolean {
  const withoutStrings = sql
    .replace(/'([^']|'')*'/g, "''")
    .replace(/"([^"]|"")*"/g, '""')
    .replace(/--[^\n]*/g, ' ');
  const trimmed = withoutStrings.trim().replace(/;+$/, '').trim();
  if (!trimmed || trimmed.includes(';')) return false;
  if (!/^(SELECT|WITH)\b/i.test(trimmed)) return false;
  if (
    /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|ATTACH|DETACH|PRAGMA|VACUUM|REPLACE|REINDEX)\b/i.test(
      trimmed
    )
  ) {
    return false;
  }
  return true;
}

// Avaliador seguro de expressões PL/SQL simples (sem eval / new Function)
function evalPlsqlExpr(expr: string, env: Record<string, unknown>): unknown {
  const parts = splitTopLevelConcat(expr);
  if (parts.length > 1) {
    return parts
      .map((p) => {
        const val = evalSingleAtom(p, env);
        return val === null || val === undefined ? '' : String(val);
      })
      .join('');
  }
  return evalSingleAtom(expr, env);
}

function splitTopLevelConcat(expr: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inSingle = false;
  let depth = 0;
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (ch === "'" && expr[i - 1] !== '\\') {
      inSingle = !inSingle;
      cur += ch;
    } else if (!inSingle && ch === '(') {
      depth++;
      cur += ch;
    } else if (!inSingle && ch === ')') {
      depth = Math.max(0, depth - 1);
      cur += ch;
    } else if (!inSingle && depth === 0 && ch === '|' && expr[i + 1] === '|') {
      out.push(cur.trim());
      cur = '';
      i++;
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function splitTopLevelArgs(argStr: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inSingle = false;
  let depth = 0;
  for (let i = 0; i < argStr.length; i++) {
    const ch = argStr[i];
    if (ch === "'") {
      inSingle = !inSingle;
      cur += ch;
    } else if (!inSingle && ch === '(') {
      depth++;
      cur += ch;
    } else if (!inSingle && ch === ')') {
      depth = Math.max(0, depth - 1);
      cur += ch;
    } else if (!inSingle && depth === 0 && ch === ',') {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function evalSingleAtom(raw: string, env: Record<string, unknown>): unknown {
  const e = raw.trim();
  if (!e) return '';
  if ((e.startsWith("'") && e.endsWith("'")) || (e.startsWith('"') && e.endsWith('"'))) {
    return e.slice(1, -1);
  }
  if (/^NULL$/i.test(e)) return null;
  if (/^TRUE$/i.test(e)) return true;
  if (/^FALSE$/i.test(e)) return false;
  if (/^-?\d+(\.\d+)?$/.test(e)) return Number(e);

  // Comparações simples (>, <, >=, <=, =, <>)
  const cmpMatch = e.match(/^(.+?)\s*(>=|<=|<>|!=|=|>|<)\s*(.+)$/);
  if (cmpMatch && !e.startsWith('(')) {
    const l = evalSingleAtom(cmpMatch[1], env);
    const r = evalSingleAtom(cmpMatch[3], env);
    const op = cmpMatch[2];
    const ln = Number(l);
    const rn = Number(r);
    const bothNum = Number.isFinite(ln) && Number.isFinite(rn) && l !== '' && r !== '';
    switch (op) {
      case '>':
        return bothNum ? ln > rn : String(l) > String(r);
      case '<':
        return bothNum ? ln < rn : String(l) < String(r);
      case '>=':
        return bothNum ? ln >= rn : String(l) >= String(r);
      case '<=':
        return bothNum ? ln <= rn : String(l) <= String(r);
      case '=':
        return bothNum ? ln === rn : String(l) === String(r);
      case '<>':
      case '!=':
        return bothNum ? ln !== rn : String(l) !== String(r);
    }
  }

  // Chamadas de funções PL/SQL comuns
  const fnMatch = e.match(/^([A-Za-z_][A-Za-z0-9_]*)\(([\s\S]*)\)$/);
  if (fnMatch) {
    const fnName = fnMatch[1].toUpperCase();
    const args = splitTopLevelArgs(fnMatch[2]).map((a) => evalPlsqlExpr(a, env));
    switch (fnName) {
      case 'ROUND': {
        const val = Number(args[0]);
        const dec = args.length > 1 ? Math.trunc(Number(args[1])) : 0;
        return Number.isFinite(val) ? roundNum(val, dec) : null;
      }
      case 'ABS':
        return Math.abs(Number(args[0]));
      case 'SQRT':
        return Math.sqrt(Math.max(0, Number(args[0])));
      case 'NVL':
        return args[0] === null || args[0] === undefined ? args[1] : args[0];
      case 'UPPER':
        return String(args[0] ?? '').toUpperCase();
      case 'LOWER':
        return String(args[0] ?? '').toLowerCase();
      case 'TO_CHAR':
        return args[0] === null || args[0] === undefined ? '' : String(args[0]);
      default:
        break;
    }
  }

  // Variável ou atributo de registro (REC.coluna)
  const keyLower = e.toLowerCase();
  if (keyLower in env) return env[keyLower];
  const dotMatch = e.match(/^([A-Za-z_][A-Za-z0-9_]*)\.([A-Za-z_][A-Za-z0-9_]*)$/);
  if (dotMatch) {
    const obj = env[dotMatch[1].toLowerCase()];
    if (obj && typeof obj === 'object') {
      const rec = obj as Record<string, unknown>;
      const colKey = dotMatch[2].toLowerCase();
      for (const k of Object.keys(rec)) {
        if (k.toLowerCase() === colKey) return rec[k];
      }
    }
  }
  return e;
}

function executeSimpleStatements(
  db: SqliteDatabaseLike,
  body: string,
  env: Record<string, unknown>,
  output: string[],
  state: { columns: string[]; rows: Record<string, unknown>[] }
): void {
  let remaining = body.trim();
  let guard = 0;

  while (remaining && guard++ < 80) {
    remaining = remaining.replace(/^;+/, '').trim();
    if (!remaining) break;

    // IF ... THEN ... END IF;
    const ifMatch = remaining.match(
      /^IF\s+([\s\S]*?)\s+THEN\s+([\s\S]*?)\bEND\s+IF\s*;([\s\S]*)$/i
    );
    if (ifMatch) {
      const cond = Boolean(evalPlsqlExpr(ifMatch[1], env));
      if (cond) {
        executeSimpleStatements(db, ifMatch[2], env, output, state);
      }
      remaining = ifMatch[3];
      continue;
    }

    // FOR rec IN (SELECT ...) LOOP ... END LOOP;
    const forCurMatch = remaining.match(
      /^FOR\s+([A-Za-z_][A-Za-z0-9_]*)\s+IN\s*\(\s*([\s\S]*?)\s*\)\s+LOOP\s+([\s\S]*?)\bEND\s+LOOP\s*;([\s\S]*)$/i
    );
    if (forCurMatch) {
      const varName = forCurMatch[1].toLowerCase();
      const sql = forCurMatch[2].trim().replace(/;+$/, '');
      if (!isReadOnlySql(sql)) {
        throw new Error('Consulta somente leitura inválida dentro do cursor PL/SQL.');
      }
      const rows = db.prepare(sql).all().slice(0, 100);
      if (rows.length > 0) {
        state.columns = Object.keys(rows[0]);
        state.rows = rows;
      }
      for (const row of rows) {
        env[varName] = row;
        executeSimpleStatements(db, forCurMatch[3], env, output, state);
      }
      remaining = forCurMatch[4];
      continue;
    }

    // Próximo comando delimitado por ';'
    const semiIdx = remaining.indexOf(';');
    const stmt = (semiIdx >= 0 ? remaining.slice(0, semiIdx) : remaining).trim();
    remaining = semiIdx >= 0 ? remaining.slice(semiIdx + 1) : '';
    if (!stmt) continue;

    // DBMS_OUTPUT.PUT_LINE(...)
    const dbmsMatch = stmt.match(/^DBMS_OUTPUT\.PUT_LINE\s*\(([\s\S]*)\)$/i);
    if (dbmsMatch) {
      output.push(String(evalPlsqlExpr(dbmsMatch[1], env) ?? ''));
      continue;
    }

    // Atribuição :=
    const assignMatch = stmt.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*:=\s*([\s\S]+)$/);
    if (assignMatch) {
      env[assignMatch[1].toLowerCase()] = evalPlsqlExpr(assignMatch[2], env);
      continue;
    }

    // SELECT ... INTO var1, var2 FROM ...
    const selectIntoMatch = stmt.match(
      /^SELECT\s+([\s\S]+?)\s+INTO\s+([\s\S]+?)\s+FROM\s+([\s\S]+)$/i
    );
    if (selectIntoMatch) {
      const sql = `SELECT ${selectIntoMatch[1]} FROM ${selectIntoMatch[3]}`;
      if (!isReadOnlySql(sql)) {
        throw new Error('Consulta SELECT INTO inválida ou não permitida.');
      }
      const rows = db.prepare(sql).all();
      if (rows.length === 0) {
        throw new Error('NO_DATA_FOUND');
      }
      const firstRow = rows[0];
      const keys = Object.keys(firstRow);
      const targets = selectIntoMatch[2].split(',').map((t) => t.trim().toLowerCase());
      targets.forEach((t, idx) => {
        env[t] = idx < keys.length ? firstRow[keys[idx]] : null;
      });
      state.columns = keys;
      state.rows = rows.slice(0, 250);
      continue;
    }

    // SELECT / WITH direto
    if (/^(SELECT|WITH)\b/i.test(stmt)) {
      if (!isReadOnlySql(stmt)) {
        throw new Error('Apenas consultas SELECT/WITH somente leitura são permitidas.');
      }
      const rows = db.prepare(stmt).all().slice(0, 250);
      state.columns = rows.length > 0 ? Object.keys(rows[0]) : [];
      state.rows = rows;
    }
  }
}

export async function runPlsqlFallback(
  rows: DataRow[],
  columns: string[],
  script: string
): Promise<Record<string, unknown>> {
  if (!script.trim()) {
    return { error: 'Escreva um comando SQL ou bloco PL/SQL para executar.' };
  }

  let DatabaseSync: new (path: string) => SqliteDatabaseLike;
  try {
    const modName = 'node:sqlite';
    const mod = (await import(modName)) as {
      DatabaseSync?: new (path: string) => SqliteDatabaseLike;
    };
    if (!mod.DatabaseSync) throw new Error('DatabaseSync indisponível');
    DatabaseSync = mod.DatabaseSync;
  } catch {
    return {
      error:
        'Motor SQL/PL-SQL indisponível neste ambiente (requer Python 3 ou Node.js 22+ com node:sqlite).',
    };
  }

  const db = new DatabaseSync(':memory:');
  try {
    db.function('SQRT', (x: unknown) => {
      const v = Number(x);
      return Number.isFinite(v) && v >= 0 ? Math.sqrt(v) : null;
    });
    db.function('POWER', (a: unknown, b: unknown) => {
      const x = Number(a);
      const y = Number(b);
      return Number.isFinite(x) && Number.isFinite(y) ? x ** y : null;
    });
    db.function('LOGN', (x: unknown) => {
      const v = Number(x);
      return Number.isFinite(v) && v > 0 ? Math.log(v) : null;
    });

    const colMap: { original: string; sql: string; type: string }[] = [];
    const used = new Set<string>(['id_registro']);
    for (let idx = 0; idx < Math.min(columns.length, 30); idx++) {
      const orig = columns[idx];
      let sqlName = sanitizeIdentifier(orig, `col_${idx + 1}`).toLowerCase();
      while (used.has(sqlName)) sqlName = `${sqlName}_${idx + 1}`;
      used.add(sqlName);

      const sampleVals = rows
        .slice(0, 40)
        .map((r) => r[orig])
        .filter((v) => v !== null && v !== undefined && v !== '');
      let numHits = 0;
      for (const v of sampleVals) {
        if (toFloat(v) !== null) numHits++;
      }
      const colType =
        sampleVals.length > 0 && numHits >= sampleVals.length * 0.7 ? 'REAL' : 'TEXT';
      colMap.push({ original: orig, sql: sqlName, type: colType });
    }

    const defs = [
      'id_registro INTEGER PRIMARY KEY',
      ...colMap.map((c) => `"${c.sql}" ${c.type}`),
    ];
    db.exec(`CREATE TABLE dados_cientificos (${defs.join(', ')})`);

    if (rows.length > 0 && colMap.length > 0) {
      const placeholders = new Array(1 + colMap.length).fill('?').join(', ');
      const colNamesSql = `"id_registro", ${colMap.map((c) => `"${c.sql}"`).join(', ')}`;
      const insertStmt = db.prepare(
        `INSERT INTO dados_cientificos (${colNamesSql}) VALUES (${placeholders})`
      );
      const limit = Math.min(rows.length, 2000);
      for (let i = 0; i < limit; i++) {
        const r = rows[i];
        const params: unknown[] = [i + 1];
        for (const c of colMap) {
          const raw = r[c.original];
          if (c.type === 'REAL') {
            params.push(toFloat(raw));
          } else {
            params.push(raw === null || raw === undefined ? null : String(raw));
          }
        }
        insertStmt.run(...params);
      }
    }

    const cleaned = script.replace(/--[^\n]*/g, '').trim();
    const blockMatch = cleaned.match(
      /^(?:DECLARE\s+([\s\S]*?))?\bBEGIN\b([\s\S]*?)\bEND\s*;?\s*(?:\/\s*)?$/i
    );

    if (!blockMatch) {
      const sql = cleaned.replace(/;+$/, '').trim();
      if (!isReadOnlySql(sql)) {
        return {
          error:
            'Apenas consultas SELECT / WITH somente leitura ou blocos PL/SQL (DECLARE ... BEGIN ... END;) são permitidos.',
          tableColumns: colMap,
        };
      }
      const fetched = db.prepare(sql).all().slice(0, 250);
      const cols = fetched.length > 0 ? Object.keys(fetched[0]) : [];
      return {
        engineMode: 'node-fallback',
        mode: 'sql',
        columns: cols,
        rows: fetched,
        rowCount: fetched.length,
        dbmsOutput: [],
        tableColumns: colMap,
      };
    }

    const declPart = blockMatch[1] ?? '';
    let bodyPart = blockMatch[2] ?? '';
    let exceptionPart = '';
    const excSplit = bodyPart.match(/^([\s\S]*?)\bEXCEPTION\b([\s\S]*)$/i);
    if (excSplit) {
      bodyPart = excSplit[1];
      exceptionPart = excSplit[2];
    }

    const env: Record<string, unknown> = {};
    for (const line of declPart.split(';')) {
      const l = line.trim();
      if (!l) continue;
      const m = l.match(/^([A-Za-z_][A-Za-z0-9_]*)\s+\w+(?:\([^)]*\))?(?:\s*:=\s*([\s\S]+))?$/);
      if (m) {
        env[m[1].toLowerCase()] = m[2] ? evalPlsqlExpr(m[2], env) : null;
      }
    }

    const dbmsOutput: string[] = [];
    const state: { columns: string[]; rows: Record<string, unknown>[] } = {
      columns: [],
      rows: [],
    };
    try {
      executeSimpleStatements(db, bodyPart, env, dbmsOutput, state);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (exceptionPart && msg === 'NO_DATA_FOUND') {
        const ndfMatch = exceptionPart.match(/WHEN\s+NO_DATA_FOUND\s+THEN\s+([\s\S]*?)(?=WHEN|$)/i);
        if (ndfMatch) {
          executeSimpleStatements(db, ndfMatch[1], env, dbmsOutput, state);
        }
      } else if (exceptionPart) {
        const othMatch = exceptionPart.match(/WHEN\s+OTHERS\s+THEN\s+([\s\S]*?)(?=WHEN|$)/i);
        if (othMatch) {
          executeSimpleStatements(db, othMatch[1], env, dbmsOutput, state);
        } else {
          return { error: `Erro PL/SQL: ${msg}`, dbmsOutput, tableColumns: colMap };
        }
      } else {
        return { error: `Erro PL/SQL: ${msg}`, dbmsOutput, tableColumns: colMap };
      }
    }

    return {
      engineMode: 'node-fallback',
      mode: 'plsql',
      columns: state.columns,
      rows: state.rows,
      rowCount: state.rows.length,
      dbmsOutput,
      tableColumns: colMap,
    };
  } catch (err) {
    return {
      error: `Erro na execução SQL/PL-SQL: ${err instanceof Error ? err.message : String(err)}`,
    };
  } finally {
    db.close();
  }
}
