import 'dotenv/config';
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import { runAnalyzeFallback, runPlsqlFallback } from './server/cientificaFallback.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const PYTHON_DIR = path.resolve(__dirname, 'python');
const PYTHON_ENGINE_PATH = path.resolve(PYTHON_DIR, 'cientifica_engine.py');
const PLSQL_PACKAGE_PATH = path.resolve(PYTHON_DIR, 'plsql_analytics.sql');

const ALLOWED_ACTIONS = new Set(['analyze', 'plsql', 'notebook']);

const PYTHON_CANDIDATES = [
  process.env.PYTHON_BIN,
  'python3',
  '/usr/bin/python3',
  '/usr/local/bin/python3',
  '/opt/homebrew/bin/python3',
  'python3.12',
  'python3.11',
  'python3.10',
  'python',
].filter((candidate): candidate is string => Boolean(candidate && candidate.trim()));

let resolvedPythonBin: string | null | undefined = undefined;

function detectPython3Binary(): Promise<string | null> {
  if (resolvedPythonBin !== undefined) {
    return Promise.resolve(resolvedPythonBin);
  }
  if (!existsSync(PYTHON_ENGINE_PATH)) {
    resolvedPythonBin = null;
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const tryCandidate = (index: number) => {
      if (index >= PYTHON_CANDIDATES.length) {
        resolvedPythonBin = null;
        resolve(null);
        return;
      }
      const bin = PYTHON_CANDIDATES[index];
      execFile(bin, ['--version'], { timeout: 2500 }, (err, stdout, stderr) => {
        const versionText = `${stdout || ''}${stderr || ''}`;
        if (!err && /Python\s+3\./i.test(versionText)) {
          resolvedPythonBin = bin;
          resolve(bin);
          return;
        }
        tryCandidate(index + 1);
      });
    };
    tryCandidate(0);
  });
}

interface RateBucket {
  count: number;
  resetAt: number;
}
const rateBuckets = new Map<string, RateBucket>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) return false;
  bucket.count += 1;
  return true;
}

class PythonUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PythonUnavailableError';
  }
}

async function runPythonEngine(
  payload: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const pythonBin = await detectPython3Binary();
  if (!pythonBin) {
    throw new PythonUnavailableError('Interpretador Python 3 não encontrado neste servidor.');
  }

  return new Promise((resolve, reject) => {
    const child = execFile(
      pythonBin,
      [PYTHON_ENGINE_PATH],
      {
        cwd: PYTHON_DIR,
        timeout: 8000,
        maxBuffer: 4 * 1024 * 1024,
      },
      (err, stdout, stderr) => {
        if (err) {
          if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
            resolvedPythonBin = undefined;
            reject(
              new PythonUnavailableError('Interpretador Python 3 não encontrado neste servidor.')
            );
            return;
          }
          const message = err.killed
            ? 'Tempo limite excedido na execução Python (8s).'
            : stderr?.trim() || err.message;
          reject(new Error(message));
          return;
        }
        try {
          const parsed = JSON.parse(stdout) as Record<string, unknown>;
          resolve({ engineMode: 'python3', ...parsed });
        } catch {
          reject(new Error('Resposta inválida retornada pelo motor Python.'));
        }
      }
    );

    if (child.stdin) {
      child.stdin.write(JSON.stringify(payload));
      child.stdin.end();
    }
  });
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/cientifica/plsql-package', async (_req: Request, res: Response) => {
    try {
      if (!PLSQL_PACKAGE_PATH.startsWith(PYTHON_DIR + path.sep)) {
        res.status(400).json({ error: 'Caminho de pacote inválido.' });
        return;
      }
      const sql = await fs.readFile(PLSQL_PACKAGE_PATH, 'utf8');
      res.json({ sql });
    } catch {
      res.status(404).json({ error: 'Pacote PL/SQL não encontrado.' });
    }
  });

  app.post('/api/cientifica/execute', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`cientifica:${ip}`, 60, 60_000)) {
      res.status(429).json({
        error: 'Muitas execuções em sequência. Aguarde alguns segundos e tente novamente.',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      res.status(400).json({ error: 'Payload inválido.' });
      return;
    }

    const action = typeof body.action === 'string' ? body.action.trim() : '';
    if (!ALLOWED_ACTIONS.has(action)) {
      res.status(400).json({ error: 'Ação científica inválida.' });
      return;
    }

    const rows = Array.isArray(body.rows) ? body.rows.slice(0, 2000) : [];
    const columns = Array.isArray(body.columns)
      ? body.columns.filter((c): c is string => typeof c === 'string').slice(0, 40)
      : [];

    const sanitizedPayload: Record<string, unknown> = {
      action,
      rows,
      columns,
    };

    if (action === 'analyze') {
      if (Array.isArray(body.numericColumns)) {
        sanitizedPayload.numericColumns = body.numericColumns
          .filter((c): c is string => typeof c === 'string')
          .slice(0, 20);
      }
      for (const key of [
        'histogramColumn',
        'targetColumn',
        'clusterX',
        'clusterY',
        'labelColumn',
        'groupColumn',
        'valueColumn',
      ] as const) {
        if (typeof body[key] === 'string') {
          sanitizedPayload[key] = body[key];
        }
      }
      if (Array.isArray(body.featureColumns)) {
        sanitizedPayload.featureColumns = body.featureColumns
          .filter((c): c is string => typeof c === 'string')
          .slice(0, 6);
      }
      if (typeof body.clusterK === 'number' && Number.isFinite(body.clusterK)) {
        sanitizedPayload.clusterK = Math.max(2, Math.min(6, Math.round(body.clusterK)));
      }
    } else if (action === 'plsql') {
      if (typeof body.script !== 'string' || body.script.length > 15_000) {
        res.status(400).json({ error: 'Script SQL/PL-SQL inválido ou muito extenso.' });
        return;
      }
      sanitizedPayload.script = body.script;
    } else if (action === 'notebook') {
      if (typeof body.code !== 'string' || body.code.length > 12_000) {
        res.status(400).json({ error: 'Código Python inválido ou muito extenso.' });
        return;
      }
      sanitizedPayload.code = body.code;
    }

    try {
      const result = await runPythonEngine(sanitizedPayload);
      res.json(result);
    } catch (err) {
      if (err instanceof PythonUnavailableError) {
        if (action === 'analyze') {
          res.json(runAnalyzeFallback(sanitizedPayload));
          return;
        }
        if (action === 'plsql') {
          const fallbackRes = await runPlsqlFallback(
            rows as Record<string, unknown>[],
            columns,
            String(sanitizedPayload.script ?? '')
          );
          res.json(fallbackRes);
          return;
        }
        res.status(503).json({
          code: 'PYTHON_UNAVAILABLE',
          error:
            'O ambiente de hospedagem atual não possui o interpretador Python 3 instalado para executar scripts customizados no Notebook. As análises estatísticas, modelagem e o console SQL/PL-SQL continuam funcionando normalmente pelo motor integrado Node.js.',
        });
        return;
      }
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Falha ao executar o motor analítico.',
      });
    }
  });

  const httpServer = http.createServer(app);

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: !disableHmr,
        ws: disableHmr ? false : { server: httpServer },
      },
      appType: 'spa',
    });

    if (disableHmr) {
      // Vite 8 injects /@vite/client and connects its HMR WebSocket even when hmr/ws are false.
      app.get('/@vite/client', async (_req: Request, res: Response, next) => {
        try {
          const result = await vite.transformRequest('/@vite/client');
          if (!result) {
            next();
            return;
          }
          const patched = result.code
            .replace(
              'transport.connect(createHMRHandler(handleMessage));',
              '/* HMR disabled by DISABLE_HMR=true */'
            )
            .replace(
              'else throw new SendBeforeConnectError("send was called before connect");',
              'else return;'
            )
            .replace(
              'else throw new SendBeforeConnectError("invoke was called before connect");',
              'else return;'
            );
          res.type('text/javascript').set('Cache-Control', 'no-cache').send(patched);
        } catch (err) {
          next(err);
        }
      });
    }

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`BI Visão server running on http://localhost:${PORT}`);
  });
}

void createApp();
