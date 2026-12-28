import React, { useRef, useState } from 'react';
import { Download, Plus, Trash2, Upload } from 'lucide-react';
import { parseDelimitedText, parseJsonToTable } from '../utils/dataEngine';
import type { ScientificDataset } from './types';

interface CientificaDatasetsProps {
  datasets: ScientificDataset[];
  activeDatasetId: string;
  canEdit: boolean;
  onSelectDataset: (id: string) => void;
  onAddDataset: (ds: ScientificDataset) => void;
  onDeleteDataset: (id: string) => void;
}

export const CientificaDatasets: React.FC<CientificaDatasetsProps> = ({
  datasets,
  activeDatasetId,
  canEdit,
  onSelectDataset,
  onAddDataset,
  onDeleteDataset,
}) => {
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('Ciência de Dados');
  const [rawText, setRawText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const activeDs = datasets.find((d) => d.id === activeDatasetId) ?? datasets[0] ?? null;

  const ingestContent = (fileNameHint: string, content: string) => {
    setError(null);
    const trimmed = content.trim();
    if (!trimmed) {
      setError('Cole dados CSV/TSV/JSON ou selecione um arquivo válido.');
      return;
    }

    try {
      const tableName = (name.trim() || fileNameHint || 'Base Científica').slice(0, 80);
      const { table, error: parseError } =
        trimmed.startsWith('[') || trimmed.startsWith('{')
          ? parseJsonToTable(trimmed, tableName)
          : parseDelimitedText(trimmed, tableName);

      if (parseError || table.rows.length === 0 || table.columns.length === 0) {
        setError(parseError || 'Nenhum registro tabular válido foi encontrado.');
        return;
      }

      const newDs: ScientificDataset = {
        id: `sci_${Date.now()}`,
        name: tableName,
        domain: domain.trim() || 'Ciência de Dados',
        description: `Base importada com ${table.rows.length} observações e ${table.columns.length} variáveis.`,
        columns: table.columns.map((c) => c.key),
        rows: table.rows.map((r) => {
          const cleanRow: Record<string, string | number | null> = {};
          for (const col of table.columns) {
            const val = r[col.key];
            if (typeof val === 'number' || typeof val === 'string') {
              cleanRow[col.key] = val;
            } else {
              cleanRow[col.key] = val == null ? null : String(val);
            }
          }
          return cleanRow;
        }),
        createdAt: new Date().toISOString(),
      };

      onAddDataset(newDs);
      setName('');
      setRawText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao interpretar os dados informados.');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const baseName = file.name.replace(/\.(csv|tsv|json|txt)$/i, '');
    ingestContent(baseName, text);
    e.target.value = '';
  };

  const exportCsv = () => {
    if (!activeDs) return;
    const header = activeDs.columns.join(';');
    const lines = activeDs.rows.map((r) =>
      activeDs.columns
        .map((c) => `"${String(r[c] ?? '').replace(/"/g, '""')}"`)
        .join(';')
    );
    const csv = '\uFEFF' + [header, ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDs.name.toLowerCase().replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-semibold text-slate-950 tracking-tight">
            Bases Científicas &amp; Importação
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Carregue arquivos CSV, TSV ou JSON para alimentar automaticamente o motor Python e as tabelas do console PL/SQL.
          </p>
        </div>
        {activeDs && (
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3.5 py-2 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-cyan-700" />
            <span>Exportar CSV</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Saved Datasets List & Import Form */}
        <div className="lg:col-span-5 space-y-5">
          <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Bases Disponíveis ({datasets.length})
            </h2>
            {datasets.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">
                Nenhuma base cadastrada ainda. Importe um arquivo CSV/JSON abaixo para iniciar.
              </p>
            ) : (
              <div className="space-y-2">
                {datasets.map((ds) => {
                  const selected = ds.id === activeDs?.id;
                  return (
                    <div
                      key={ds.id}
                      className={`p-3 rounded-md border flex items-center justify-between gap-2 transition-colors ${
                        selected
                          ? 'border-cyan-600 bg-cyan-50/60'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectDataset(ds.id)}
                        className="text-left min-w-0 flex-1"
                      >
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {ds.name}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                          {ds.domain} · {ds.rows.length} linhas · {ds.columns.length} cols
                        </div>
                      </button>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onDeleteDataset(ds.id)}
                          aria-label={`Remover ${ds.name}`}
                          className="p-1.5 text-slate-400 hover:text-rose-700 rounded transition-colors shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Importar Nova Base
              </h2>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,.tsv,.json,.txt"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-800 whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5 text-cyan-700" />
                <span>Selecionar arquivo</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Nome da base
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Experimento Catalisador B"
                  className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:border-cyan-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Área científica
                </label>
                <input
                  type="text"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  placeholder="Ex.: Química, Saúde, IoT"
                  className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:border-cyan-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Colar CSV, TSV ou JSON
              </label>
              <textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                rows={5}
                placeholder={'amostra;grupo;temperatura;rendimento\nA1;Controle;62,5;78,4\nA2;Catalisador;68,1;89,2'}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-md focus:outline-none focus:border-cyan-600"
              />
            </div>

            {error && (
              <div className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded px-3 py-2">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={() => ingestContent('Base Importada', rawText)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-cyan-700 hover:bg-cyan-800 text-white text-xs font-semibold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Importar e analisar em Python</span>
            </button>
          </section>
        </div>

        {/* Right: Active Dataset Preview */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Pré-visualização Tabular
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeDs ? activeDs.description : 'Selecione ou importe uma base para visualizar seus registros.'}
              </p>
            </div>
          </div>

          {activeDs ? (
            <div className="overflow-x-auto max-h-[520px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-mono text-slate-600">
                    {activeDs.columns.map((col) => (
                      <th key={col} className="py-2.5 px-3 whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {activeDs.rows.slice(0, 80).map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      {activeDs.columns.map((col) => (
                        <td key={col} className="py-2 px-3 whitespace-nowrap text-slate-800">
                          {row[col] === null || row[col] === undefined ? '—' : String(row[col])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-16 text-center text-xs text-slate-400">
              Sem dados carregados no momento.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
