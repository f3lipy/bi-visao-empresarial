import React from 'react';
import {
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { Play } from 'lucide-react';
import type { PythonAnalyzeResponse, ScientificDataset } from './types';

interface CientificaModelingProps {
  dataset: ScientificDataset | null;
  analysis: PythonAnalyzeResponse | null;
  loading: boolean;
  targetColumn: string;
  featureColumn: string;
  clusterX: string;
  clusterY: string;
  clusterK: number;
  groupColumn: string;
  valueColumn: string;
  onChangeParams: (patch: {
    targetColumn?: string;
    featureColumn?: string;
    clusterX?: string;
    clusterY?: string;
    clusterK?: number;
    groupColumn?: string;
    valueColumn?: string;
  }) => void;
  onRunModels: () => void;
}

const CLUSTER_COLORS = ['#0891B2', '#D97706', '#0F766E', '#7C3AED', '#DC2626', '#1E293B'];

export const CientificaModeling: React.FC<CientificaModelingProps> = ({
  dataset,
  analysis,
  loading,
  targetColumn,
  featureColumn,
  clusterX,
  clusterY,
  clusterK,
  groupColumn,
  valueColumn,
  onChangeParams,
  onRunModels,
}) => {
  if (!dataset || dataset.rows.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-slate-500 max-w-lg mx-auto mt-8">
        Carregue ou importe uma base científica com variáveis numéricas para treinar regressões OLS, clusterização K-Means e testes de hipótese em Python.
      </div>
    );
  }

  const numCols = analysis?.numericColumns ?? [];
  const catCols = dataset.columns.filter((c) => !numCols.includes(c));
  const reg = analysis?.regression;
  const clu = analysis?.clustering;
  const hyp = analysis?.hypothesis;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-semibold text-slate-950 tracking-tight">
            Regressão OLS, Clusterização K-Means & Teste de Hipótese
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Modelagem matemática executada integralmente no motor Python 3 (eliminação de Gauss-Jordan, K-Means++ e Welch t-test).
          </p>
        </div>
        <button
          type="button"
          onClick={onRunModels}
          disabled={loading}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto px-4 py-2 rounded-md bg-cyan-700 hover:bg-cyan-800 text-white text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap"
        >
          <Play className="w-3.5 h-3.5" />
          <span>{loading ? 'Treinando em Python...' : 'Executar modelos'}</span>
        </button>
      </div>

      {/* SECTION 1: OLS Linear Regression */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              01. Regressão Linear (Mínimos Quadrados Ordinários)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Estime a equação linear e avalie qualidade do ajuste ($R^2$, RMSE e MAE).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs text-slate-600 flex items-center gap-1.5">
              <span>Alvo (Y):</span>
              <select
                value={targetColumn}
                onChange={(e) => onChangeParams({ targetColumn: e.target.value })}
                className="px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md bg-white text-slate-900"
              >
                {numCols.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs text-slate-600 flex items-center gap-1.5">
              <span>Preditor (X):</span>
              <select
                value={featureColumn}
                onChange={(e) => onChangeParams({ featureColumn: e.target.value })}
                className="px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md bg-white text-slate-900"
              >
                {numCols.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {reg?.error ? (
          <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3.5 py-2.5">
            {reg.error}
          </div>
        ) : reg && reg.points ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="border border-slate-200 rounded-md p-3 bg-slate-50/70">
                  <div className="text-[11px] text-slate-500">R²</div>
                  <div className="text-xl font-mono font-bold tabular-nums text-slate-950 mt-1">
                    {reg.r2?.toFixed(4)}
                  </div>
                </div>
                <div className="border border-slate-200 rounded-md p-3 bg-slate-50/70">
                  <div className="text-[11px] text-slate-500">RMSE</div>
                  <div className="text-xl font-mono font-bold tabular-nums text-slate-950 mt-1">
                    {reg.rmse?.toFixed(4)}
                  </div>
                </div>
                <div className="border border-slate-200 rounded-md p-3 bg-slate-50/70">
                  <div className="text-[11px] text-slate-500">MAE</div>
                  <div className="text-xl font-mono font-bold tabular-nums text-slate-950 mt-1">
                    {reg.mae?.toFixed(4)}
                  </div>
                </div>
                <div className="border border-slate-200 rounded-md p-3 bg-slate-50/70">
                  <div className="text-[11px] text-slate-500">Amostras (n)</div>
                  <div className="text-xl font-mono font-bold tabular-nums text-slate-950 mt-1">
                    {reg.n}
                  </div>
                </div>
              </div>

              <div className="border border-slate-200 rounded-md p-3.5 text-xs space-y-1.5">
                <div className="font-semibold text-slate-800">Equação Estimada</div>
                <div className="font-mono text-cyan-800 break-all leading-relaxed">
                  {reg.target} = {reg.intercept?.toFixed(4)}{' '}
                  {(reg.coefficients ?? [])
                    .map((c) => `${c.coef >= 0 ? '+' : '-'} ${Math.abs(c.coef).toFixed(4)}·${c.feature}`)
                    .join(' ')}
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={reg.points} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="x"
                    name={reg.primaryFeature}
                    tick={{ fontSize: 10, fill: '#475569' }}
                  />
                  <YAxis tick={{ fontSize: 10, fill: '#475569' }} />
                  <Tooltip
                    contentStyle={{ fontSize: 12, borderRadius: 6, borderColor: '#E2E8F0' }}
                  />
                  <Scatter name="Observado" dataKey="actual" fill="#0F172A" />
                  <Line
                    name="Reta Prevista (OLS)"
                    type="monotone"
                    dataKey="predicted"
                    stroke="#06B6D4"
                    strokeWidth={2.2}
                    dot={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : null}
      </section>

      {/* SECTION 2: K-Means Clustering & Welch t-Test */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                02. Segmentação K-Means++
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Normalização Z-score automática e cálculo determinístico de centróides.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={clusterX}
                onChange={(e) => onChangeParams({ clusterX: e.target.value })}
                aria-label="Eixo X do cluster"
                className="px-2 py-1 text-xs font-mono border border-slate-200 rounded-md bg-white"
              >
                {numCols.map((c) => (
                  <option key={c} value={c}>
                    X: {c}
                  </option>
                ))}
              </select>
              <select
                value={clusterY}
                onChange={(e) => onChangeParams({ clusterY: e.target.value })}
                aria-label="Eixo Y do cluster"
                className="px-2 py-1 text-xs font-mono border border-slate-200 rounded-md bg-white"
              >
                {numCols.map((c) => (
                  <option key={c} value={c}>
                    Y: {c}
                  </option>
                ))}
              </select>
              <select
                value={clusterK}
                onChange={(e) => onChangeParams({ clusterK: Number(e.target.value) })}
                aria-label="Número de clusters K"
                className="px-2 py-1 text-xs font-mono border border-slate-200 rounded-md bg-white"
              >
                {[2, 3, 4, 5].map((kv) => (
                  <option key={kv} value={kv}>
                    K = {kv}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {clu?.error ? (
            <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3.5 py-2.5">
              {clu.error}
            </div>
          ) : clu && clu.points ? (
            <>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 10, right: 12, bottom: 10, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis type="number" dataKey="x" name={clu.xCol} tick={{ fontSize: 10, fill: '#475569' }} />
                    <YAxis type="number" dataKey="y" name={clu.yCol} tick={{ fontSize: 10, fill: '#475569' }} />
                    <ZAxis range={[55, 55]} />
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                    {(clu.clusters ?? []).map((cInfo) => (
                      <Scatter
                        key={cInfo.clusterIndex}
                        name={cInfo.cluster}
                        data={clu.points?.filter((pt) => pt.cluster === cInfo.clusterIndex)}
                        fill={CLUSTER_COLORS[cInfo.clusterIndex % CLUSTER_COLORS.length]}
                      />
                    ))}
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums text-slate-600 pt-1 border-t border-slate-100">
                <span>Inércia SSE: {clu.inertia?.toFixed(3)}</span>
                {clu.clusters?.map((cInfo) => (
                  <span key={cInfo.cluster}>
                    {cInfo.cluster}: n={cInfo.count} ({cInfo.centroidX.toFixed(1)}, {cInfo.centroidY.toFixed(1)})
                  </span>
                ))}
              </div>
            </>
          ) : null}
        </section>

        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="border-b border-slate-200 pb-3.5 space-y-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                03. Teste t de Welch (Comparação de Grupos)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Verifica se há diferença estatística entre os dois maiores grupos categóricos.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={groupColumn}
                onChange={(e) => onChangeParams({ groupColumn: e.target.value })}
                aria-label="Coluna categórica de grupo"
                className="px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md bg-white flex-1 min-w-[130px]"
              >
                {catCols.length > 0 ? (
                  catCols.map((c) => (
                    <option key={c} value={c}>
                      Grupo: {c}
                    </option>
                  ))
                ) : (
                  <option value="">Sem coluna categórica</option>
                )}
              </select>
              <select
                value={valueColumn}
                onChange={(e) => onChangeParams({ valueColumn: e.target.value })}
                aria-label="Métrica do teste t"
                className="px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md bg-white flex-1 min-w-[130px]"
              >
                {numCols.map((c) => (
                  <option key={c} value={c}>
                    Métrica: {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {hyp?.error ? (
            <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3.5 py-2.5">
              {hyp.error}
            </div>
          ) : hyp && hyp.groupA && hyp.groupB ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="border border-slate-200 rounded-md p-3 bg-slate-50/70">
                  <div className="text-xs font-semibold text-slate-800 truncate">{hyp.groupA.name}</div>
                  <div className="text-lg font-mono font-bold tabular-nums text-slate-950 mt-1">
                    {hyp.groupA.mean.toFixed(3)}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500">
                    n={hyp.groupA.n} · DP={hyp.groupA.stdDev.toFixed(3)}
                  </div>
                </div>
                <div className="border border-slate-200 rounded-md p-3 bg-slate-50/70">
                  <div className="text-xs font-semibold text-slate-800 truncate">{hyp.groupB.name}</div>
                  <div className="text-lg font-mono font-bold tabular-nums text-slate-950 mt-1">
                    {hyp.groupB.mean.toFixed(3)}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500">
                    n={hyp.groupB.n} · DP={hyp.groupB.stdDev.toFixed(3)}
                  </div>
                </div>
              </div>

              <div className="border border-slate-200 rounded-md p-3.5 flex items-center justify-between gap-2 text-xs font-mono tabular-nums">
                <div>
                  <span className="text-slate-500">t = </span>
                  <strong className="text-slate-950">{hyp.tStatistic?.toFixed(4)}</strong>
                </div>
                <div>
                  <span className="text-slate-500">p-valor ≈ </span>
                  <strong className="text-slate-950">{hyp.pValueApprox?.toFixed(6)}</strong>
                </div>
              </div>

              <div
                className={`rounded-md px-3.5 py-2.5 text-xs font-medium border ${
                  hyp.significantAt05
                    ? 'bg-teal-50 border-teal-200 text-teal-900'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                {hyp.significantAt05
                  ? '● Diferença estatisticamente significativa ao nível α = 0,05 (rejeita H₀).'
                  : '▲ Diferença não significativa ao nível α = 0,05 (sem evidência para rejeitar H₀).'}
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-400 py-8 text-center">
              Selecione uma coluna categórica e uma métrica numérica para comparar os grupos.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
