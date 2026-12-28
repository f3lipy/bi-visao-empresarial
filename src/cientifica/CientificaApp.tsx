import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Calculator,
  Code2,
  Database,
  FlaskConical,
  LayoutDashboard,
  LogIn,
  LogOut,
  RotateCcw,
  Scale,
  Terminal,
  UserPlus,
} from 'lucide-react';
import type { AuthMode, AuthSession } from '../types/auth';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { createBlankCientificaWorkspace, createDemoCientificaWorkspace } from './data';
import type {
  CientificaView,
  CientificaWorkspace,
  PythonAnalyzeResponse,
  ScientificDataset,
} from './types';
import { CientificaOverview } from './CientificaOverview';
import { CientificaModeling } from './CientificaModeling';
import { CientificaPlsql } from './CientificaPlsql';
import { CientificaNotebook } from './CientificaNotebook';
import { CientificaDatasets } from './CientificaDatasets';

interface CientificaAppProps {
  session: AuthSession | null;
  isDemo: boolean;
  onBackToEmpresarial: () => void;
  onOpenJuridico: () => void;
  onOpenContabil: () => void;
  onRequestAuth: (mode?: AuthMode) => void;
  onSignOut?: () => void;
}

function getCientificaStorageKey(userId: string): string {
  return `bi_visao_cientifica_user_${userId}_v1`;
}

function isValidCientificaWorkspace(parsed: unknown): parsed is CientificaWorkspace {
  if (!parsed || typeof parsed !== 'object') return false;
  const candidate = parsed as CientificaWorkspace;
  return (
    Array.isArray(candidate.datasets) &&
    typeof candidate.activeDatasetId === 'string' &&
    typeof candidate.plsqlScript === 'string' &&
    typeof candidate.notebookCode === 'string'
  );
}

function loadCientificaWorkspace(
  session: AuthSession | null,
  isDemo: boolean
): CientificaWorkspace {
  if (!session || isDemo) {
    return createDemoCientificaWorkspace();
  }
  try {
    const raw = localStorage.getItem(getCientificaStorageKey(session.userId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidCientificaWorkspace(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read errors cleanly
  }
  return createBlankCientificaWorkspace();
}

const VIEW_META: Record<CientificaView, { label: string }> = {
  overview: { label: 'Laboratório & KPIs' },
  modeling: { label: 'Regressão & ML' },
  plsql: { label: 'Console PL/SQL' },
  notebook: { label: 'Notebook Python' },
  datasets: { label: 'Bases & Dados' },
};

const NAV_ITEMS: { id: CientificaView; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', icon: LayoutDashboard },
  { id: 'modeling', icon: Activity },
  { id: 'plsql', icon: Code2 },
  { id: 'notebook', icon: Terminal },
  { id: 'datasets', icon: Database },
];

function inferDatasetColumns(ds: ScientificDataset | null): {
  numeric: string[];
  categorical: string[];
} {
  if (!ds || ds.rows.length === 0) return { numeric: [], categorical: [] };
  const sample = ds.rows.slice(0, 25);
  const numeric: string[] = [];
  const categorical: string[] = [];
  for (const col of ds.columns) {
    const hits = sample.filter((r) => {
      const v = r[col];
      if (typeof v === 'number' && Number.isFinite(v)) return true;
      if (typeof v === 'string') {
        const cleaned = v.replace(/[R$%\s.]/g, '').replace(',', '.');
        return cleaned !== '' && Number.isFinite(Number(cleaned));
      }
      return false;
    }).length;
    if (hits >= Math.max(1, sample.length * 0.6)) numeric.push(col);
    else categorical.push(col);
  }
  return { numeric, categorical };
}

export const CientificaApp: React.FC<CientificaAppProps> = ({
  session,
  isDemo,
  onBackToEmpresarial,
  onOpenJuridico,
  onOpenContabil,
  onRequestAuth,
  onSignOut,
}) => {
  const effectiveDemo = !session || isDemo;
  const ownerKey = session ? `${session.userId}:${isDemo ? 'demo' : 'real'}` : 'guest:demo';

  const [workspaceOwnerKey, setWorkspaceOwnerKey] = useState<string>(ownerKey);
  const [workspace, setWorkspace] = useState<CientificaWorkspace>(() =>
    loadCientificaWorkspace(session, isDemo)
  );
  const [activeView, setActiveView] = useState<CientificaView>('overview');
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [analysis, setAnalysis] = useState<PythonAnalyzeResponse | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  const [histogramColumn, setHistogramColumn] = useState('');
  const [targetColumn, setTargetColumn] = useState('');
  const [featureColumn, setFeatureColumn] = useState('');
  const [clusterX, setClusterX] = useState('');
  const [clusterY, setClusterY] = useState('');
  const [clusterK, setClusterK] = useState(3);
  const [groupColumn, setGroupColumn] = useState('');
  const [valueColumn, setValueColumn] = useState('');

  const activeDataset =
    workspace.datasets.find((d) => d.id === workspace.activeDatasetId) ??
    workspace.datasets[0] ??
    null;

  // Reset isolated workspace when user switches account or logs out
  useEffect(() => {
    if (workspaceOwnerKey === ownerKey) return;
    setWorkspace(loadCientificaWorkspace(session, isDemo));
    setWorkspaceOwnerKey(ownerKey);
    setActiveView('overview');
  }, [ownerKey, workspaceOwnerKey, session, isDemo]);

  // Persist strictly for real authenticated users (never demo/guest)
  useEffect(() => {
    if (!session || isDemo || workspaceOwnerKey !== ownerKey) return;
    try {
      localStorage.setItem(getCientificaStorageKey(session.userId), JSON.stringify(workspace));
    } catch {
      // Ignore quota exceeded
    }
  }, [workspace, session, isDemo, workspaceOwnerKey, ownerKey]);

  // Sync default column selections when active dataset changes
  useEffect(() => {
    const { numeric, categorical } = inferDatasetColumns(activeDataset);
    setHistogramColumn(numeric[0] ?? '');
    setTargetColumn(numeric[numeric.length - 1] ?? numeric[0] ?? '');
    setFeatureColumn(numeric[0] ?? '');
    setClusterX(numeric[0] ?? '');
    setClusterY(numeric[1] ?? numeric[0] ?? '');
    setGroupColumn(categorical[1] ?? categorical[0] ?? '');
    setValueColumn(numeric[numeric.length - 1] ?? numeric[0] ?? '');
  }, [activeDataset?.id]);

  const showNotice = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const runPythonAnalysis = useCallback(async () => {
    if (!activeDataset || activeDataset.rows.length === 0) {
      setAnalysis(null);
      setAnalyzeError(null);
      return;
    }

    const { numeric } = inferDatasetColumns(activeDataset);
    const chosenTarget = targetColumn || numeric[numeric.length - 1] || numeric[0] || '';
    const chosenFeature =
      (featureColumn && featureColumn !== chosenTarget ? featureColumn : numeric[0]) || '';
    const chosenCX = clusterX || numeric[0] || '';
    const chosenCY = clusterY || numeric[1] || numeric[0] || '';
    const chosenHist = histogramColumn || numeric[0] || '';
    const chosenVal = valueColumn || chosenTarget || '';

    setAnalyzing(true);
    setAnalyzeError(null);
    try {
      const res = await fetch('/api/cientifica/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'analyze',
          rows: activeDataset.rows,
          columns: activeDataset.columns,
          numericColumns: numeric,
          histogramColumn: chosenHist,
          targetColumn: chosenTarget,
          featureColumns: chosenFeature && chosenFeature !== chosenTarget ? [chosenFeature] : [],
          clusterX: chosenCX,
          clusterY: chosenCY,
          clusterK,
          labelColumn: activeDataset.columns[0] ?? '',
          groupColumn,
          valueColumn: chosenVal,
        }),
      });
      const data = (await res.json()) as PythonAnalyzeResponse;
      if (!res.ok || data.error) {
        setAnalyzeError(data.error ?? 'Erro ao processar análise no motor Python.');
      } else {
        setAnalysis(data);
      }
    } catch {
      setAnalyzeError('Falha de conexão ao consultar o motor Python.');
    } finally {
      setAnalyzing(false);
    }
  }, [
    activeDataset,
    histogramColumn,
    targetColumn,
    featureColumn,
    clusterX,
    clusterY,
    clusterK,
    groupColumn,
    valueColumn,
  ]);

  useEffect(() => {
    void runPythonAnalysis();
  }, [runPythonAnalysis]);

  const handleAddDataset = (ds: ScientificDataset) => {
    setWorkspace((prev) => ({
      ...prev,
      datasets: [ds, ...prev.datasets],
      activeDatasetId: ds.id,
      updatedAt: new Date().toISOString(),
    }));
    setActiveView('overview');
    showNotice(`Base "${ds.name}" importada e processada em Python.`);
  };

  const handleDeleteDataset = (id: string) => {
    setWorkspace((prev) => {
      const remaining = prev.datasets.filter((d) => d.id !== id);
      return {
        ...prev,
        datasets: remaining,
        activeDatasetId:
          prev.activeDatasetId === id ? remaining[0]?.id ?? '' : prev.activeDatasetId,
        updatedAt: new Date().toISOString(),
      };
    });
    showNotice('Base removida.');
  };

  const handleResetWorkspace = () => {
    if (effectiveDemo) {
      setWorkspace(createDemoCientificaWorkspace());
      showNotice('Bases científicas de demonstração restauradas.');
    } else {
      setWorkspace(createBlankCientificaWorkspace());
      showNotice('Módulo científico reiniciado em branco.');
    }
  };

  const userInitials = session
    ? session.name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('')
    : '';

  return (
    <div
      className="min-h-dvh w-full flex flex-col bg-[#F8FAFC] text-slate-900"
      onClick={() => {
        if (showAccountMenu) setShowAccountMenu(false);
      }}
    >
      {/* Top Header */}
      <header className="sticky top-0 z-30 h-14 bg-[#07090E] text-white border-b border-slate-800 px-3 sm:px-5 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-md bg-cyan-600 text-white flex items-center justify-center shrink-0">
            <FlaskConical className="w-4 h-4 stroke-[2.2]" />
          </span>
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-display font-bold text-sm sm:text-[15px] tracking-tight whitespace-nowrap truncate">
              BI Visão Científica
            </span>
            <span className="hidden sm:inline text-slate-600" aria-hidden="true">
              /
            </span>
            <span className="hidden sm:inline text-xs font-medium text-cyan-300 truncate">
              {VIEW_META[activeView].label}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {workspace.datasets.length > 1 && (
            <select
              value={activeDataset?.id ?? ''}
              onChange={(e) =>
                setWorkspace((prev) => ({
                  ...prev,
                  activeDatasetId: e.target.value,
                  updatedAt: new Date().toISOString(),
                }))
              }
              aria-label="Base científica ativa"
              className="hidden md:block max-w-[200px] px-2.5 py-1 text-xs rounded border border-slate-700 bg-slate-900 text-slate-200 focus:outline-none focus:border-cyan-500 truncate"
            >
              {workspace.datasets.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          )}

          <PWAInstallButton
            variant="header"
            className="border-slate-700 bg-slate-900 hover:bg-slate-800 text-cyan-300"
          />

          <button
            type="button"
            onClick={onBackToEmpresarial}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap"
          >
            <BarChart3 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="hidden sm:inline">BI Empresarial</span>
            <span className="sm:hidden">BI</span>
          </button>

          {session ? (
            <div className="relative pl-1.5 border-l border-slate-800">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowAccountMenu((prev) => !prev);
                }}
                aria-haspopup="menu"
                aria-expanded={showAccountMenu}
                title={session.name}
                className="w-8 h-8 rounded-md bg-cyan-600/20 border border-cyan-500/40 text-cyan-200 text-[11px] font-semibold font-display flex items-center justify-center hover:bg-cyan-600/30 transition-colors overflow-hidden"
              >
                {session.photoURL ? (
                  <img
                    src={session.photoURL}
                    alt={session.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  userInitials || 'U'
                )}
              </button>
              {showAccountMenu && (
                <div
                  role="menu"
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-0 mt-2 w-60 bg-white text-slate-900 border border-slate-200 rounded-md shadow-xl py-1.5 z-50"
                >
                  <div className="px-3.5 py-2 border-b border-slate-100">
                    <div className="text-xs font-semibold truncate">{session.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">{session.email}</div>
                    <div className="text-[11px] text-cyan-700 font-medium mt-0.5">
                      {session.roleLabel}
                    </div>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowAccountMenu(false);
                      handleResetWorkspace();
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                    <span>{effectiveDemo ? 'Restaurar bases demo' : 'Limpar bases científicas'}</span>
                  </button>
                  <PWAInstallButton
                    variant="menu"
                    onAction={() => setShowAccountMenu(false)}
                  />
                  {onSignOut && (
                    <>
                      <div className="my-1 border-t border-slate-100" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setShowAccountMenu(false);
                          onSignOut();
                        }}
                        className="w-full px-3.5 py-2 text-left text-xs text-rose-700 hover:bg-rose-50 flex items-center gap-2 font-medium"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sair da conta</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onRequestAuth('login')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-cyan-600 hover:bg-cyan-700 text-xs font-semibold text-white transition-colors whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Entrar</span>
            </button>
          )}
        </div>
      </header>

      {/* Ephemeral Demo Banner */}
      {effectiveDemo && (
        <div className="bg-cyan-50 border-b border-cyan-200 px-4 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-cyan-950">
          <p>
            <strong className="font-semibold">Modo demonstração científico:</strong>{' '}
            bases de ensaio e telemetria carregadas em memória —{' '}
            <strong className="font-semibold">alterações não são salvas</strong> ao sair.
          </p>
          {!session && (
            <button
              type="button"
              onClick={() => onRequestAuth('register')}
              className="inline-flex items-center gap-1.5 self-start sm:self-auto px-2.5 py-1 rounded border border-cyan-400 bg-white text-cyan-900 hover:bg-cyan-100 font-semibold whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Criar conta para salvar</span>
            </button>
          )}
        </div>
      )}

      {/* Body Layout */}
      <div className="flex-1 flex flex-col md:flex-row min-w-0">
        {/* Desktop / Tablet Sidebar */}
        <aside className="hidden md:flex w-[205px] lg:w-[224px] bg-[#07090E] text-slate-300 flex-col shrink-0 border-r border-slate-800">
          <nav aria-label="Navegação científica" className="flex-1 p-3 space-y-1">
            {NAV_ITEMS.map(({ id, icon: Icon }) => {
              const active = activeView === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveView(id)}
                  className={`w-full px-3 py-2.5 rounded-md flex items-center gap-2.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900 border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{VIEW_META[id].label}</span>
                </button>
              );
            })}
          </nav>

          {/* Module switchers */}
          <div className="p-3 border-t border-slate-800 space-y-1.5">
            <button
              type="button"
              onClick={onOpenJuridico}
              className="w-full px-3 py-2 rounded-md flex items-center gap-2.5 text-xs font-medium text-slate-300 hover:text-amber-300 hover:bg-slate-900 transition-colors"
            >
              <Scale className="w-4 h-4 shrink-0" />
              <span className="truncate">BI Jurídica</span>
            </button>
            <button
              type="button"
              onClick={onOpenContabil}
              className="w-full px-3 py-2 rounded-md flex items-center gap-2.5 text-xs font-medium text-slate-300 hover:text-teal-300 hover:bg-slate-900 transition-colors"
            >
              <Calculator className="w-4 h-4 shrink-0" />
              <span className="truncate">BI Contábil</span>
            </button>
            <button
              type="button"
              onClick={onBackToEmpresarial}
              className="w-full px-3 py-2.5 rounded-md flex items-center gap-2.5 text-xs font-medium text-slate-200 bg-slate-900 hover:bg-slate-800 border border-slate-800 transition-colors"
            >
              <BarChart3 className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="truncate">Empresarial</span>
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 pb-8">
          <div className="max-w-[1320px] mx-auto">
            {activeView === 'overview' && (
              <CientificaOverview
                dataset={activeDataset}
                analysis={analysis}
                loading={analyzing}
                error={analyzeError}
                histogramColumn={histogramColumn}
                onChangeHistogramColumn={setHistogramColumn}
                onRefreshAnalysis={() => void runPythonAnalysis()}
                onOpenDatasets={() => setActiveView('datasets')}
              />
            )}

            {activeView === 'modeling' && (
              <CientificaModeling
                dataset={activeDataset}
                analysis={analysis}
                loading={analyzing}
                targetColumn={targetColumn}
                featureColumn={featureColumn}
                clusterX={clusterX}
                clusterY={clusterY}
                clusterK={clusterK}
                groupColumn={groupColumn}
                valueColumn={valueColumn}
                onChangeParams={(patch) => {
                  if (patch.targetColumn !== undefined) setTargetColumn(patch.targetColumn);
                  if (patch.featureColumn !== undefined) setFeatureColumn(patch.featureColumn);
                  if (patch.clusterX !== undefined) setClusterX(patch.clusterX);
                  if (patch.clusterY !== undefined) setClusterY(patch.clusterY);
                  if (patch.clusterK !== undefined) setClusterK(patch.clusterK);
                  if (patch.groupColumn !== undefined) setGroupColumn(patch.groupColumn);
                  if (patch.valueColumn !== undefined) setValueColumn(patch.valueColumn);
                }}
                onRunModels={() => void runPythonAnalysis()}
              />
            )}

            {activeView === 'plsql' && (
              <CientificaPlsql
                dataset={activeDataset}
                script={workspace.plsqlScript}
                numericColumns={analysis?.numericColumns ?? []}
                onChangeScript={(plsqlScript) =>
                  setWorkspace((prev) => ({
                    ...prev,
                    plsqlScript,
                    updatedAt: new Date().toISOString(),
                  }))
                }
              />
            )}

            {activeView === 'notebook' && (
              <CientificaNotebook
                dataset={activeDataset}
                code={workspace.notebookCode}
                numericColumns={analysis?.numericColumns ?? []}
                onChangeCode={(notebookCode) =>
                  setWorkspace((prev) => ({
                    ...prev,
                    notebookCode,
                    updatedAt: new Date().toISOString(),
                  }))
                }
              />
            )}

            {activeView === 'datasets' && (
              <CientificaDatasets
                datasets={workspace.datasets}
                activeDatasetId={activeDataset?.id ?? ''}
                canEdit={true}
                onSelectDataset={(id) =>
                  setWorkspace((prev) => ({
                    ...prev,
                    activeDatasetId: id,
                    updatedAt: new Date().toISOString(),
                  }))
                }
                onAddDataset={handleAddDataset}
                onDeleteDataset={handleDeleteDataset}
              />
            )}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navegação científica móvel"
        className="md:hidden sticky bottom-0 z-30 bg-[#07090E] text-slate-300 border-t border-slate-800 grid grid-cols-5 shrink-0 pb-[env(safe-area-inset-bottom)]"
      >
        {NAV_ITEMS.map(({ id, icon: Icon }) => {
          const active = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveView(id)}
              className={`py-2.5 px-1 flex flex-col items-center justify-center gap-1 text-[10px] font-medium whitespace-nowrap ${
                active ? 'text-cyan-300 font-semibold' : 'text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-full">
                {id === 'overview'
                  ? 'Lab'
                  : id === 'modeling'
                  ? 'Modelos'
                  : id === 'plsql'
                  ? 'PL/SQL'
                  : id === 'notebook'
                  ? 'Python'
                  : 'Bases'}
              </span>
            </button>
          );
        })}
      </nav>

      {toast && (
        <div
          role="status"
          className="fixed bottom-16 md:bottom-5 left-1/2 -translate-x-1/2 z-50 bg-slate-950 border border-cyan-500/40 text-white text-xs font-medium px-4 py-2 rounded-md shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
};
