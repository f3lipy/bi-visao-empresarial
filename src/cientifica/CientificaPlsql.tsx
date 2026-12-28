import React, { useEffect, useState } from 'react';
import { Copy, Play, Terminal } from 'lucide-react';
import type { PlsqlResponse, ScientificDataset } from './types';

interface CientificaPlsqlProps {
  dataset: ScientificDataset | null;
  script: string;
  onChangeScript: (next: string) => void;
  numericColumns: string[];
}

function sanitizeSqlCol(name: string): string {
  let cleaned = name.trim().replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase();
  if (!cleaned || /^\d/.test(cleaned)) cleaned = `col_${cleaned}`;
  return cleaned.slice(0, 48);
}

export const CientificaPlsql: React.FC<CientificaPlsqlProps> = ({
  dataset,
  script,
  onChangeScript,
  numericColumns,
}) => {
  const [subTab, setSubTab] = useState<'console' | 'package'>('console');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<PlsqlResponse | null>(null);
  const [packageSql, setPackageSql] = useState<string>('');
  const [copiedPkg, setCopiedPkg] = useState(false);

  useEffect(() => {
    if (subTab === 'package' && !packageSql) {
      fetch('/api/cientifica/plsql-package')
        .then((r) => r.json())
        .then((d: { sql?: string }) => {
          if (d.sql) setPackageSql(d.sql);
        })
        .catch(() => {
          setPackageSql('-- Não foi possível carregar o pacote PL/SQL do servidor.');
        });
    }
  }, [subTab, packageSql]);

  const handleRun = async (scriptOverride?: string) => {
    const code = scriptOverride ?? script;
    if (!code.trim() || running) return;
    setRunning(true);
    try {
      const res = await fetch('/api/cientifica/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'plsql',
          rows: dataset?.rows ?? [],
          columns: dataset?.columns ?? [],
          script: code,
        }),
      });
      const data = (await res.json()) as PlsqlResponse;
      setResult(data);
    } catch {
      setResult({ error: 'Falha de comunicação com o executor PL/SQL em Python.' });
    } finally {
      setRunning(false);
    }
  };

  const firstNum = sanitizeSqlCol(numericColumns[0] ?? dataset?.columns[1] ?? 'id_registro');
  const catCol = sanitizeSqlCol(
    dataset?.columns.find((c) => !numericColumns.includes(c)) ?? dataset?.columns[0] ?? 'id_registro'
  );

  const presets = [
    {
      label: 'Bloco PL/SQL (Cursor + IF)',
      code: `DECLARE
  V_TOTAL NUMBER;
  V_MEDIA NUMBER;
  V_MAX   NUMBER;
BEGIN
  SELECT COUNT(*), ROUND(AVG("${firstNum}"), 2), MAX("${firstNum}")
    INTO V_TOTAL, V_MEDIA, V_MAX
    FROM dados_cientificos;

  DBMS_OUTPUT.PUT_LINE('Registros na tabela dados_cientificos: ' || V_TOTAL);
  DBMS_OUTPUT.PUT_LINE('Media de ${firstNum}: ' || V_MEDIA || ' | Maximo: ' || V_MAX);

  IF V_TOTAL > 0 THEN
    FOR REC IN (
      SELECT "${catCol}" AS categoria,
             COUNT(*) AS qtd,
             ROUND(AVG("${firstNum}"), 2) AS media_val
        FROM dados_cientificos
       GROUP BY "${catCol}"
       ORDER BY media_val DESC
       LIMIT 10
    ) LOOP
      DBMS_OUTPUT.PUT_LINE('Grupo [' || REC.categoria || '] -> n=' || REC.qtd || ' | Media=' || REC.media_val);
    END LOOP;
  END IF;
EXCEPTION
  WHEN NO_DATA_FOUND THEN
    DBMS_OUTPUT.PUT_LINE('Nenhum dado encontrado na tabela.');
END;`,
    },
    {
      label: 'SQL Ranking (Window Function)',
      code: `SELECT id_registro,
       "${catCol}",
       ROUND("${firstNum}", 3) AS valor_observado,
       ROUND(AVG("${firstNum}") OVER (PARTITION BY "${catCol}"), 3) AS media_grupo,
       DENSE_RANK() OVER (ORDER BY "${firstNum}" DESC) AS ranking_global
  FROM dados_cientificos
 ORDER BY ranking_global ASC
 LIMIT 20;`,
    },
    {
      label: 'Detecção Z-Score SQL',
      code: `WITH stats AS (
  SELECT AVG("${firstNum}") AS media,
         SQRT(AVG("${firstNum}" * "${firstNum}") - AVG("${firstNum}") * AVG("${firstNum}")) AS dp
    FROM dados_cientificos
)
SELECT d.id_registro,
       d."${catCol}",
       ROUND(d."${firstNum}", 3) AS valor,
       ROUND((d."${firstNum}" - s.media) / CASE WHEN s.dp = 0 THEN 1 ELSE s.dp END, 3) AS z_score
  FROM dados_cientificos d
  CROSS JOIN stats s
 ORDER BY ABS((d."${firstNum}" - s.media) / CASE WHEN s.dp = 0 THEN 1 ELSE s.dp END) DESC
 LIMIT 15;`,
    },
  ];

  const handleCopyPackage = async () => {
    if (!packageSql) return;
    try {
      await navigator.clipboard.writeText(packageSql);
      setCopiedPkg(true);
      setTimeout(() => setCopiedPkg(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-semibold text-slate-950 tracking-tight">
            Console Analítico PL/SQL & SQL Relacional
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Base carregada dinamicamente na tabela em memória <code className="font-mono text-cyan-800">dados_cientificos</code> (Python SQLite + Interpretador PL/SQL somente leitura).
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSubTab('console')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
              subTab === 'console'
                ? 'bg-white text-slate-950 font-semibold shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Console Interativo
          </button>
          <button
            type="button"
            onClick={() => setSubTab('package')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
              subTab === 'package'
                ? 'bg-white text-slate-950 font-semibold shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pacote Oracle PL/SQL (.sql)
          </button>
        </div>
      </div>

      {subTab === 'console' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left Editor */}
          <div className="xl:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {presets.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      onChangeScript(p.code);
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
                <span>{running ? 'Executando...' : 'Executar PL/SQL'}</span>
              </button>
            </div>

            <textarea
              value={script}
              onChange={(e) => onChangeScript(e.target.value)}
              spellCheck={false}
              aria-label="Editor SQL e PL/SQL"
              className="w-full h-[320px] p-4 font-mono text-xs leading-relaxed bg-[#0B111B] text-cyan-100 focus:outline-none resize-y"
            />

            {dataset && dataset.columns.length > 0 && (
              <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-[11px] font-mono text-slate-600">
                Colunas em <strong className="text-slate-800">dados_cientificos</strong>:{' '}
                {dataset.columns.map((c) => sanitizeSqlCol(c)).join(', ')}
              </div>
            )}
          </div>

          {/* Right Terminal + Result Table */}
          <div className="xl:col-span-6 space-y-4">
            <div className="bg-[#0B111B] border border-slate-800 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-800 flex items-center gap-2 text-xs font-mono text-slate-300">
                <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                <span>DBMS_OUTPUT &amp; Log de Execução</span>
              </div>
              <div className="p-4 font-mono text-xs text-slate-200 space-y-1 max-h-[200px] overflow-y-auto">
                {result?.error ? (
                  <div className="text-rose-400">{result.error}</div>
                ) : result?.dbmsOutput && result.dbmsOutput.length > 0 ? (
                  result.dbmsOutput.map((line, i) => (
                    <div key={i} className="leading-relaxed">
                      {line}
                    </div>
                  ))
                ) : (
                  <div className="text-slate-500">
                    Clique em Executar PL/SQL ou selecione um modelo acima para rodar na tabela em memória.
                  </div>
                )}
              </div>
            </div>

            {result?.rows && result.rows.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">Resultado Tabular</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {result.rowCount} linha(s)
                  </span>
                </div>
                <div className="overflow-x-auto max-h-[280px]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-mono text-slate-600">
                        {(result.columns ?? []).map((col) => (
                          <th key={col} className="py-2 px-3 whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                      {result.rows.map((r, rIdx) => (
                        <tr key={rIdx} className="hover:bg-slate-50">
                          {(result.columns ?? []).map((col) => (
                            <td key={col} className="py-2 px-3 whitespace-nowrap text-slate-800">
                              {r[col] === null || r[col] === undefined ? 'NULL' : String(r[col])}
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
      ) : (
        <div className="bg-[#0B111B] border border-slate-800 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
            <div className="text-xs font-mono text-cyan-300">
              python/plsql_analytics.sql — PKG_VISAO_CIENTIFICA (Oracle PL/SQL)
            </div>
            <button
              type="button"
              onClick={() => void handleCopyPackage()}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-xs text-slate-200"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copiedPkg ? 'Copiado!' : 'Copiar PL/SQL'}</span>
            </button>
          </div>
          <pre className="p-4 font-mono text-xs text-slate-200 overflow-x-auto max-h-[520px] leading-relaxed">
            {packageSql || '-- Carregando arquivo PL/SQL...'}
          </pre>
        </div>
      )}
    </div>
  );
};
