export type CientificaView = 'overview' | 'modeling' | 'plsql' | 'notebook' | 'datasets';

export interface ScientificDataset {
  id: string;
  name: string;
  domain: string;
  description: string;
  columns: string[];
  rows: Record<string, string | number | null>[];
  createdAt: string;
}

export interface DescriptiveStat {
  column: string;
  count: number;
  missing: number;
  mean: number;
  median: number;
  stdDev: number;
  variance: number;
  min: number;
  q1: number;
  q3: number;
  iqr: number;
  max: number;
  skewness: number;
  kurtosis: number;
  outliers: number;
}

export interface HistogramBin {
  bin: string;
  count: number;
  from: number;
  to: number;
}

export interface CorrelationMatrix {
  columns: string[];
  pearson: number[][];
  spearman: number[][];
}

export interface RegressionResult {
  error?: string;
  target?: string;
  features?: string[];
  primaryFeature?: string;
  n?: number;
  intercept?: number;
  coefficients?: { feature: string; coef: number }[];
  r2?: number;
  adjustedR2?: number;
  rmse?: number;
  mae?: number;
  points?: {
    row: number;
    x: number;
    actual: number;
    predicted: number;
    residual: number;
  }[];
}

export interface ClusteringResult {
  error?: string;
  xCol?: string;
  yCol?: string;
  k?: number;
  n?: number;
  inertia?: number;
  clusters?: {
    cluster: string;
    clusterIndex: number;
    count: number;
    centroidX: number;
    centroidY: number;
  }[];
  points?: {
    row: number;
    label: string;
    x: number;
    y: number;
    cluster: number;
    clusterName: string;
  }[];
}

export interface HypothesisResult {
  error?: string;
  groupColumn?: string;
  valueColumn?: string;
  groupA?: { name: string; n: number; mean: number; stdDev: number };
  groupB?: { name: string; n: number; mean: number; stdDev: number };
  tStatistic?: number;
  pValueApprox?: number;
  significantAt05?: boolean;
}

export interface PythonAnalyzeResponse {
  error?: string;
  engineMode?: 'python3' | 'node-fallback';
  pythonVersion?: string;
  rowCount: number;
  numericColumns: string[];
  stats: DescriptiveStat[];
  correlation: CorrelationMatrix;
  histogramColumn: string | null;
  histogram: HistogramBin[];
  regression: RegressionResult | null;
  clustering: ClusteringResult | null;
  hypothesis: HypothesisResult | null;
}

export interface PlsqlResponse {
  error?: string;
  engineMode?: 'python3' | 'node-fallback';
  mode?: 'sql' | 'plsql';
  columns?: string[];
  rows?: Record<string, unknown>[];
  rowCount?: number;
  dbmsOutput?: string[];
  tableColumns?: { original: string; sql: string; type: string }[];
}

export interface NotebookResponse {
  error?: string;
  code?: string;
  engineMode?: 'python3' | 'pyodide-wasm';
  stdout?: string;
  resultTable?: Record<string, unknown>[];
  resultChart?: { label: string; value: number }[];
}

export interface CientificaWorkspace {
  datasets: ScientificDataset[];
  activeDatasetId: string;
  plsqlScript: string;
  notebookCode: string;
  updatedAt: string;
}
