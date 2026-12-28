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
import { Database, RefreshCw } from 'lucide-react';
import type { PythonAnalyzeResponse, ScientificDataset } from './types';

interface CientificaOverviewProps {
  dataset: ScientificDataset | null;
  analysis: PythonAnalyzeResponse | null;
  loading: boolean;
  error: string | null;
  histogramColumn: string;
  onChangeHistogramColumn: (col: string) => void;
  onRefreshAnalysis: () => void;
  onOpenDatasets: () => void;
}

function getCorrelationCellStyle(value: number): { bg: string; text: string } {
  if (value >= 0.7) return { bg: 'bg-cyan-700', text: 'text-white' };
  if (value >= 0.35) return { bg: 'bg-cyan-100', text: 'text-cyan-950' };
  if (value <= -0.7) return { bg: 'bg-amber-700', text: 'text-white' };
  if (value <= -0.35) return { bg: 'bg-amber-100', text: 'text-amber-950' };
  return { bg: 'bg-slate-50', text: 'text-slate-700' };
}

export const CientificaOverview: React.FC<CientificaOverviewProps> = ({
  dataset,
  analysis,
  loading,
  error,
  histogramColumn,
  onChangeHistogramColumn,
  onRefreshAnalysis,
  onOpenDatasets,
}) => {
  const [corrMethod, setCorrMethod] = useState<'pearson' | 'spearman'>('pearson');

  if (!dataset || dataset.rows.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-10 text-center max-w-xl mx-auto mt-8">
        <div className="w-11 h-11 rounded-md bg-cyan-50 border border-cyan-200 text-cyan-700 flex items-center justify-center mx-auto">
          <Database className="w-5 h-5" />
        </div>
        <h2 className="font-display text-lg font-semibold text-slate-900 mt-4">
          Nenhuma base científica carregada
        </h2>
        <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
          Importe um arquivo CSV, TSV ou JSON (ou cole dados de experimento) para executar estatística descritiva, correlações, regressão e consultas PL/SQL no motor Python.
        </p>
        <button
          type="button"
          onClick={onOpenDatasets}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
        >
          Importar ou gerenciar bases
        </button>
      </div>
    );
  }

  const totalOutliers = (analysis?.stats ?? []).reduce((acc, s) => acc + s.outliers, 0);
  const corrCols = analysis?.correlation.columns ?? [];
  const corrMatrix =
    corrMethod === 'pearson'
      ? analysis?.correlation.pearson ?? []
      : analysis?.correlation.spearman ?? [];

  return (
    <div className="space-y-6">
      {/* Header Summary Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-semibold text-slate-950 tracking-tight">
            {dataset.name}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
            <span>{dataset.domain}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{dataset.rows.length} observações</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{dataset.columns.length} variáveis</span>
            {analysis?.pythonVersion && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-cyan-800">
                  {analysis.engineMode === 'node-fallback'
                    ? `Motor Analítico ${analysis.pythonVersion}`
                    : `Python ${analysis.pythonVersion}`}
                </span>
              </>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onRefreshAnalysis}
          disabled={loading}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3.5 py-2 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 transition-colors disabled:opacity-50 whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-cyan-700 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Processando...' : 'Recalcular análise'}</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="px-4 py-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-800"
        >
          {error}
        </div>
      )}

      {/* 4 Precision Telemetry KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-[11px] font-medium text-slate-500">Observações</div>
          <div className="mt-1.5 text-2xl font-mono font-bold tabular-nums text-slate-950">
            {analysis?.rowCount ?? dataset.rows.length}
          </div>
          <div className="mt-1 text-[11px] font-mono text-slate-500">
            {dataset.columns.length} colunas totais
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-[11px] font-medium text-slate-500">Variáveis Numéricas</div>
          <div className="mt-1.5 text-2xl font-mono font-bold tabular-nums text-slate-950">
            {analysis?.numericColumns.length ?? 0}
          </div>
          <div className="mt-1 text-[11px] font-mono text-cyan-700">
            Detecção automática
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-[11px] font-medium text-slate-500">Outliers (Tukey 1,5·IQR)</div>
          <div className="mt-1.5 text-2xl font-mono font-bold tabular-nums text-slate-950">
            {totalOutliers}
          </div>
          <div className="mt-1 text-[11px] font-mono text-slate-500">
            {totalOutliers > 0 ? 'Requer auditoria' : 'Distribuição regular'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-[11px] font-medium text-slate-500">R² do Modelo Ativo</div>
          <div className="mt-1.5 text-2xl font-mono font-bold tabular-nums text-slate-950">
            {typeof analysis?.regression?.r2 === 'number'
              ? analysis.regression.r2.toFixed(4)
              : '—'}
          </div>
          <div className="mt-1 text-[11px] font-mono text-slate-500">
            {analysis?.regression?.target ? `Alvo: ${analysis.regression.target}` : 'Regressão OLS'}
          </div>
        </div>
      </div>

      {/* Descriptive Statistics Table (Python computed) */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Estatística Descritiva Completa
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Cálculo exato em Python (média, mediana, desvio padrão amostral, quartis, assimetria e curtose).
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-600">
                <th className="py-2.5 px-4 whitespace-nowrap">Variável</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">N</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Média</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Mediana</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Desvio Padrão</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Mínimo</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">IQR</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Máximo</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Assimetria</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Outliers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {(analysis?.stats ?? []).map((st) => (
                <tr key={st.column} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-2.5 px-4 font-mono font-medium text-slate-900 whitespace-nowrap">
                    {st.column}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {st.count}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                    {st.mean.toLocaleString('pt-BR', { maximumFractionDigits: 4 })}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {st.median.toLocaleString('pt-BR', { maximumFractionDigits: 4 })}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {st.stdDev.toLocaleString('pt-BR', { maximumFractionDigits: 4 })}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                    {st.min.toLocaleString('pt-BR', { maximumFractionDigits: 4 })}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                    {st.iqr.toLocaleString('pt-BR', { maximumFractionDigits: 4 })}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                    {st.max.toLocaleString('pt-BR', { maximumFractionDigits: 4 })}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {st.skewness.toFixed(3)}
                  </td>
                  <td
                    className={`py-2.5 px-4 text-right font-mono tabular-nums font-semibold ${
                      st.outliers > 0 ? 'text-amber-700' : 'text-slate-500'
                    }`}
                  >
                    {st.outliers}
                  </td>
                </tr>
              ))}
              {(!analysis?.stats || analysis.stats.length === 0) && (
                <tr>
                  <td colSpan={10} className="py-6 px-4 text-center text-xs text-slate-500">
                    {loading
                      ? 'Calculando métricas estatísticas em Python...'
                      : 'Nenhuma coluna numérica encontrada neste dataset.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Distribution Histogram + Correlation Heatmap */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Histograma de Frequência
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Faixas calculadas pela regra de Sturges</p>
            </div>
            {(analysis?.numericColumns.length ?? 0) > 0 && (
              <select
                value={histogramColumn || analysis?.histogramColumn || ''}
                onChange={(e) => onChangeHistogramColumn(e.target.value)}
                aria-label="Selecionar variável do histograma"
                className="px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-md bg-white text-slate-800 focus:outline-none focus:border-cyan-600"
              >
                {analysis?.numericColumns.map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="h-[260px] w-full">
            {(analysis?.histogram?.length ?? 0) > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analysis?.histogram} margin={{ top: 8, right: 8, left: -12, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="bin"
                    tick={{ fontSize: 10, fill: '#475569' }}
                    angle={-20}
                    textAnchor="end"
                    height={48}
                  />
                  <YAxis tick={{ fontSize: 10, fill: '#475569' }} allowDecimals={false} />
                  <Tooltip
                    formatter={(val: unknown) => [`${val} registro(s)`, 'Frequência']}
                    contentStyle={{ fontSize: 12, borderRadius: 6, borderColor: '#E2E8F0' }}
                  />
                  <Bar dataKey="count" fill="#0891B2" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Sem dados numéricos para exibir distribuição.
              </div>
            )}
          </div>
        </section>

        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Matriz de Correlação ({corrMethod === 'pearson' ? 'Pearson r' : 'Spearman ρ'})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Ciano indica associação positiva; âmbar indica associação inversa.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => setCorrMethod('pearson')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                  corrMethod === 'pearson'
                    ? 'bg-white text-slate-950 font-semibold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Pearson
              </button>
              <button
                type="button"
                onClick={() => setCorrMethod('spearman')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                  corrMethod === 'spearman'
                    ? 'bg-white text-slate-950 font-semibold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Spearman
              </button>
            </div>
          </div>

          {corrCols.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-0.5 text-[11px]">
                <thead>
                  <tr>
                    <th className="p-2 text-left font-mono text-slate-500" />
                    {corrCols.map((col) => (
                      <th
                        key={col}
                        className="p-2 text-center font-mono font-semibold text-slate-700 truncate max-w-[96px]"
                        title={col}
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {corrCols.map((rowCol, rIdx) => (
                    <tr key={rowCol}>
                      <td className="p-2 font-mono font-semibold text-slate-700 whitespace-nowrap">
                        {rowCol}
                      </td>
                      {corrCols.map((colName, cIdx) => {
                        const val = corrMatrix[rIdx]?.[cIdx] ?? 0;
                        const style = getCorrelationCellStyle(val);
                        return (
                          <td
                            key={colName}
                            className={`p-2 text-center font-mono tabular-nums rounded-sm ${style.bg} ${style.text}`}
                          >
                            {val.toFixed(2)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-slate-400">
              São necessárias ao menos 2 variáveis numéricas para gerar a matriz.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
