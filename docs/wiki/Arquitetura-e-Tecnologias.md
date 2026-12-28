# Arquitetura e Tecnologias

A **Suíte BI Visão** segue uma arquitetura *full-stack* enxuta baseada em **React 19 + Vite 8** no cliente e **Express + TypeScript** no servidor, com integração ao **Firebase** (autenticação e perfil de usuário) e um motor computacional híbrido **Python 3 / Node.js fallback** para o módulo científico.

---

## Visão Geral da Arquitetura

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                     Camada de Interface (React 19 SPA)                       │
│  AuthScreen (4 variantes) │ Empresarial │ Científica │ Jurídica │ Contábil   │
│  ReportCanvas / DataView / ModelView │ PWAInstallButton                      │
└──────────────────────────┬──────────────────────────────────┬────────────────┘
                           │                                  │
       ┌───────────────────▼────────────────────┐  ┌──────────▼───────────────┐
       │      Servidor Express (server.ts)      │  │ Firebase Auth & Firestore│
       │ • Vite Middleware (dev) / dist/ (prod) │  │ • Google & Email/Senha   │
       │ • GET  /api/cientifica/plsql-package   │  │ • /users/{uid}           │
       │ • POST /api/cientifica/execute         │  │   owner-only             │
       │   ├─ primário: python3 (stdlib)        │  │ • firestore.rules        │
       │   └─ fallback: Node.js + node:sqlite   │  └──────────────────────────┘
       └────────────────────────────────────────┘
```

---

## Pilha Tecnológica

| Camada | Tecnologia | Versão | Papel |
| --- | --- | --- | --- |
| **Interface** | React | `^19.0.1` | Componentes funcionais, hooks e roteamento por hash |
| **Linguagem** | TypeScript | `^7.0.2` | Tipagem estática ponta a ponta (cliente e servidor) |
| **Build / Dev** | Vite | `^8.3.0` | Empacotador, dev server em middleware e code-splitting |
| **Estilização** | Tailwind CSS | `^4.3.3` | Utilitários CSS via `@tailwindcss/vite` |
| **Gráficos** | Recharts | `^3.11.3` | Visualizações SVG interativas e responsivas |
| **Ícones** | Lucide React | `^0.546.0` | Iconografia linear consistente |
| **Servidor** | Express + TSX | `^4.21.2` / `^4.21.0` | Servidor HTTP/API e ponte para motor científico |
| **Ciência de Dados** | Python 3 (stdlib) | `3.11+` | Motor estatístico, regressão OLS, K-Means++, Welch, AST Notebook e PL/SQL |
| **Fallback Analítico** | Node.js + `node:sqlite` | `22+` | Motor equivalente em TypeScript acionado quando `python3` não está instalado |
| **Banco / Auth** | Firebase | `^13.5.1` | Login Google, E-mail/Senha e perfil em `/users/{uid}` |
| **PWA** | `vite-plugin-pwa` (Workbox) | `^2.0.0` | Manifesto Web App e pré-cache estratégico |
| **Auditoria** | ESLint + `@firebase/eslint-plugin-security-rules` | `^10.17.0` | Verificação estática das regras do Firestore |

---

## Endpoints da API (`server.ts`)

| Método | Rota | Descrição | Proteções |
| --- | --- | --- | --- |
| `GET` | `/api/cientifica/plsql-package` | Retorna o conteúdo SQL completo de `python/plsql_analytics.sql` (`PKG_VISAO_CIENTIFICA`) | Confinamento de caminho dentro de `python/` |
| `POST` | `/api/cientifica/execute` | Executa ações científicas: `analyze`, `plsql` ou `notebook` | Rate limit (`60 req/min` por IP), payload máx. `1 MB`, limite de `2000` linhas / `40` colunas, timeout `8s` |

### Detecção Automática de Motor em `POST /api/cientifica/execute`

1. O servidor verifica a variável `PYTHON_BIN` (opcional) e candidatos padrão (`python3`, `/usr/bin/python3`, `/usr/local/bin/python3`, `/opt/homebrew/bin/python3`, `python3.12`, `python3.11`, `python3.10`, `python`).
2. Se encontrado **e** `python/cientifica_engine.py` existir, executa Python via `execFile` (sem invocação de shell) e retorna `engineMode: "python3"`.
3. Se ausente (ex.: imagem Node.js mínima em produção):
   - `analyze` e `plsql` são atendidos por `server/cientificaFallback.ts` (`engineMode: "node-fallback"`) usando algoritmos idênticos e `node:sqlite`.
   - `notebook` responde HTTP `503` (`code: "PYTHON_UNAVAILABLE"`) com mensagem orientativa clara.

---

## Estrutura de Diretórios

```text
.
├── server.ts                         # Servidor Express + Vite (dev) e API /api/cientifica/*
├── server/
│   └── cientificaFallback.ts         # Motor fallback em TypeScript + node:sqlite (analyze e plsql)
├── python/
│   ├── cientifica_engine.py          # Engine Python 3 puro (stdlib): estatística, ML, AST e PL/SQL
│   └── plsql_analytics.sql           # DDL, pacote Oracle PKG_VISAO_CIENTIFICA e trigger de auditoria
├── src/
│   ├── App.tsx                       # Shell principal e roteamento por hash (#/, #/cientifica, #/juridico, #/contabil)
│   ├── firebase.ts                   # Inicialização Firebase e sincronização de perfil verificado
│   ├── components/                   # AuthScreen (4 variantes), ReportCanvas, VisualRenderer, Inspector, DataView, ModelView, Modais e PWAInstallButton
│   ├── cientifica/                   # Módulo BI Visão Científica (Overview, Modeling, Plsql, Notebook, Datasets)
│   ├── juridico/                     # Módulo BI Visão Jurídica (Overview, Agenda, Deadlines, Cases, Clients, Profile)
│   ├── contabil/                     # Módulo BI Visão Contábil (Overview, Obligations, Closing, Cashflow, Clients, Profile)
│   ├── data/                         # Workspace em branco e datasets de demonstração empresarial
│   ├── hooks/                        # usePWAInstall
│   ├── types/                        # Tipos compartilhados (auth, bi)
│   └── utils/                        # dataEngine.ts e authDemo.ts
├── docs/wiki/                        # Páginas prontas desta Wiki para o GitHub
├── firestore.rules                   # Regras de segurança owner-only com negação padrão
├── firebase-blueprint.json           # Schema formal da coleção /users
├── vite.config.ts                    # Vite + Tailwind v4 + VitePWA / Workbox
├── package.json                      # Dependências e scripts npm
└── LICENSE                           # Licença Open Source (MIT)
```

---

## Tipografia

Carregada via Google Fonts em `index.html`:

- **`Plus Jakarta Sans`**: títulos, marca e navegação.
- **`DM Sans`**: corpo de texto, rótulos e controles.
- **`JetBrains Mono`**: valores numéricos (`tabular-nums`), códigos CNJ/CNPJ, matrizes estatísticas, SQL/PL-SQL e scripts Python.
