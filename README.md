# Suíte BI Visão — Empresarial, Científica, Jurídica e Contábil

<p align="center">
  <img src="public/pwa-192x192.png" alt="Logo BI Visão" width="84" height="84" />
</p>

<p align="center">
  <strong>Plataforma unificada de Business Intelligence e Ciência de Dados com quatro sistemas integrados (Empresarial, Científica em Python/PL-SQL, Jurídica e Contábil), responsiva e instalável (PWA).</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19.0.1-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-7.0.2-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Python-3.11-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python 3" />
  <img src="https://img.shields.io/badge/PL%2FSQL-SQLite_%2B_Oracle_Pkg-06B6D4?style=flat-square&logo=oracle&logoColor=white" alt="PL/SQL" />
  <img src="https://img.shields.io/badge/Vite-8.3.0-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Express-4.21.2-000000?style=flat-square&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4.3.3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Firebase-13.5.1-FFCA28?style=flat-square&logo=firebase&logoColor=black" alt="Firebase" />
  <img src="https://img.shields.io/badge/PWA-Instalável-0F172A?style=flat-square" alt="PWA" />
  <img src="https://img.shields.io/badge/Licença-MIT-0F766E?style=flat-square" alt="Licença MIT" />
</p>

---

## Sumário

- [Proposta do aplicativo](#proposta-do-aplicativo)
- [Navegação unificada e telas de entrada](#navegação-unificada-e-telas-de-entrada)
- [Módulos da suíte](#módulos-da-suíte)
  - [1. BI Visão Empresarial (`#/`)](#1-bi-visão-empresarial-)
  - [2. BI Visão Científica (`#/cientifica`) — Python & PL/SQL](#2-bi-visão-científica-cientifica--python--plsql)
  - [3. BI Visão Jurídica (`#/juridico`)](#3-bi-visão-jurídica-juridico)
  - [4. BI Visão Contábil (`#/contabil`)](#4-bi-visão-contábil-contabil)
- [Recursos transversais](#recursos-transversais)
  - [5. Autenticação, contas reais e modo demonstração](#5-autenticação-contas-reais-e-modo-demonstração)
  - [6. Responsividade multi-dispositivo e PWA](#6-responsividade-multi-dispositivo-e-pwa)
- [Arquitetura e métodos utilizados](#arquitetura-e-métodos-utilizados)
  - [Servidor Express + Motor Python 3 (`server.ts` + `python/`)](#servidor-express--motor-python-3-serverts--python)
  - [Motor analítico em memória (`dataEngine.ts`)](#motor-analítico-em-memória-dataenginets)
  - [Segurança e regras do Firestore (`firestore.rules`)](#segurança-e-regras-do-firestore-firestorerules)
  - [Isolamento de workspaces e persistência](#isolamento-de-workspaces-e-persistência)
  - [Avaliação segura de fórmulas e resiliência](#avaliação-segura-de-fórmulas-e-resiliência)
- [Tecnologias utilizadas](#tecnologias-utilizadas)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Como executar localmente](#como-executar-localmente)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Scripts disponíveis](#scripts-disponíveis)
- [Licença](#licença)
- [Créditos e contato](#créditos-e-contato)

---

## Proposta do aplicativo

A **Suíte BI Visão** reúne quatro sistemas completos de gestão, inteligência analítica e ciência de dados dentro do **mesmo endereço e da mesma sessão de usuário**:

- **BI Visão Empresarial (`#/`)**: plataforma de Business Intelligence inspirada no fluxo de trabalho do *Power BI Desktop* para importação de planilhas, modelagem em esquema estrela, filtragem cruzada e criação de painéis executivos.
- **BI Visão Científica (`#/cientifica`)**: laboratório completo de **Ciência e Análise de Dados** com motor computacional executado em **Python 3** no servidor e suporte a **PL/SQL** (console interativo em memória + pacote relacional Oracle `PKG_VISAO_CIENTIFICA`), reunindo estatística descritiva, detecção de outliers (Tukey `1,5 × IQR`), matrizes de correlação de Pearson/Spearman, regressão linear OLS com bandas de confiança, clusterização K-Means++, teste *t* de Welch e Notebook Python isolado.
- **BI Visão Jurídica (`#/juridico`)**: ambiente voltado a advogados e escritórios de advocacia, com controle de processos (CNJ), agenda de audiências, calculadora automática de prazos e gestão de clientes.
- **BI Visão Contábil (`#/contabil`)**: ambiente dedicado a contadores e escritórios contábeis, com painel de obrigações acessórias, simulador tributário rápido, checklist de fechamento mensal em 6 etapas e controle de honorários por regime.

A plataforma combina produtividade imediata no navegador, processamento científico em Python/PL-SQL no backend, isolamento estrito entre usuários reais e modo demonstração efêmero, além de instalação multiplataforma como **PWA**.

---

## Navegação unificada e telas de entrada

Todos os sistemas operam sob o mesmo domínio utilizando roteamento por hash (`#/`, `#/cientifica`, `#/juridico` e `#/contabil`), sem redirecionamentos externos:

- **Telas de entrada dedicadas (`AuthScreen` com 4 variantes)**:
  - **BI Visão Empresarial** (`#0F172A` + âmbar): destaque para painéis executivos, gráficos de tendência e modelagem relacional.
  - **BI Visão Científica** (`#07090E` + ciano): identidade de laboratório analítico com diagrama de dispersão, regressão linear e banda de confiança.
  - **BI Visão Jurídica** (`#1f242e` + âmbar): identidade própria com ilustração de cronograma de prazos e processos.
  - **BI Visão Contábil** (`#132322` + esmeralda): identidade própria com ilustração de fechamento mensal e composição por regime tributário.
- **Âncoras fixas de acesso rápido**:
  - **Canto superior esquerdo**: botão **BI Visão Científica** presente em toda a interface (telas de entrada e cabeçalhos dos módulos, alternando para retorno ao **BI Visão Empresarial** quando já estiver no laboratório científico).
  - **Canto superior direito**: botão **Instalar app** (PWA).
  - **Canto inferior esquerdo**: acesso ao **BI Visão Jurídica** (ou retorno ao **BI Visão Empresarial**).
  - **Centro do rodapé**: assinatura institucional `Desenvolvido por // F3LIPY // Contato: F3LIPY@PROTON.ME`.
  - **Canto inferior direito**: acesso ao **BI Visão Contábil** (ou alternância para o **BI Visão Jurídica** a partir do módulo contábil).
- **Alternância contínua pós-login**: dentro de qualquer módulo, os atalhos no cabeçalho, rail lateral e barra inferior (desktop e mobile) permitem navegar entre **Empresarial**, **Científica**, **Jurídica** e **Contábil** mantendo a mesma sessão autenticada.

---

## Módulos da suíte

### 1. BI Visão Empresarial (`#/`)

#### Relatório interativo (`ReportCanvas` + `RightInspector`)
- **9 tipos de visuais interativos** com Recharts e componentes nativos:
  | Tipo | Código | Finalidade |
  | --- | --- | --- |
  | Cartão KPI | `kpi` | Indicador consolidado com descritor de comparação |
  | Colunas agrupadas | `bar` | Comparação vertical entre categorias |
  | Barras horizontais | `horizontalBar` | Rankings e categorias com rótulos longos |
  | Linha | `line` | Evolução temporal e tendências |
  | Área | `area` | Tendência acumulada e volume ao longo do tempo |
  | Rosca | `donut` | Participação percentual proporcional |
  | Dispersão | `scatter` | Correlação entre duas métricas numéricas |
  | Tabela dinâmica | `table` | Listagem tabular detalhada com seleção de colunas |
  | Segmentação (filtro) | `slicer` | Filtro rápido em lista para fatiamento da página |
- **Filtragem cruzada global**: clicar em barras, fatias, pontos, linhas ou itens de filtro recorta automaticamente os demais visuais da página, exibindo badges removíveis no cabeçalho do relatório.
- **Inspetor lateral (`RightInspector`)**: troca o tipo do visual, ajusta eixo X, valores Y/Y2, agregação (`Soma`, `Média`, `Contagem`, `Distintos`, `Mínimo`, `Máximo`), formatação (`Auto`, `Moeda R$`, `Número`, `Compacto`, `Percentual`), ordenação, **Top N**, largura (`3`–`12` colunas), altura (`sm`, `md`, `lg`), cor e rótulos de dados.
- **Gestão de páginas**: criação, renomeação (clique duplo) e exclusão de páginas, além de edição direta do título do relatório.

#### Exploração de dados (`DataView`) e Modelagem (`ModelView`)
- **Grade tabular** com busca global, ordenação por coluna, estatísticas rápidas (preenchidos, distintos, soma, média, mínimo, máximo) e criação de **colunas calculadas** via fórmulas seguras entre colchetes (ex.: `[Receita] / [Quantidade]`).
- **Diagrama em esquema estrela** com cartões de tabela arrastáveis (`touch-none` no cabeçalho para preservar a rolagem por toque no mobile) e conectores SVG de cardinalidade (`1:*`, `*:1`, `1:1`).

#### Importação e exportação (`ImportModal` + `ExportModal`)
- Importação de arquivos **CSV, TSV ou JSON** e colagem direta de planilhas (Excel / Google Planilhas) com detecção automática de delimitador, suporte a números e datas no padrão brasileiro (`1.234,56`, `R$`, `%`, `DD/MM/AAAA`) e **geração automática de relatório inicial**.
- **Modelos prontos exclusivos da conta de demonstração**: *Desempenho Comercial — Brasil 2026* e *Métricas SaaS & Recorrência 2026*.
- Exportação dos dados filtrados em **CSV** (`;`, UTF-8 com BOM), projeto completo em **JSON** e opção de limpar/restaurar o espaço de trabalho.

---

### 2. BI Visão Científica (`#/cientifica`) — Python & PL/SQL

Interface de laboratório científico em **obsidiana (`#07090E`) + ciano (`#06B6D4`)** com processamento executado em **Python 3** no servidor e dividida em 5 bancadas analíticas:

- **Visão Estatística (`CientificaOverview`)**: perfil automático de todas as variáveis numéricas e categóricas pelo motor Python 3 (`N`, ausentes, média, mediana, desvio-padrão, variância, quartis Q1/Q3, IQR, assimetria, curtose e detecção de outliers via Tukey `1,5 × IQR`), acompanhado de histograma pela regra de Sturges e **matrizes de correlação de Pearson e Spearman**.
- **Modelagem Preditiva (`CientificaModeling`)**:
  - **Regressão Linear Múltipla / Simples (OLS)** resolvida por eliminação de Gauss-Jordan com cálculo de $R^2$, $R^2$ ajustado, RMSE, MAE, gráfico de dispersão com reta ajustada e tabela de resíduos.
  - **Clusterização K-Means++** determinística com normalização *Z-score*, inércia (SSE), centróides e dispersão por cluster.
  - **Teste de Hipótese (*t* de Welch)** comparando duas subamostras por grupo categórico com estatística *t*, graus de liberdade e *p*-valor ($\alpha = 0,05$).
- **Console PL/SQL (`CientificaPlsql`)**:
  - Carga automática do dataset ativo em tabela SQLite em memória (`dados_cientificos`) em modo estritamente somente-leitura via `conn.set_authorizer`.
  - Suporte a consultas SQL analíticas (incluindo CTEs `WITH` e *window functions* `OVER`) **e** blocos anônimos PL/SQL (`DECLARE ... BEGIN ... SELECT ... INTO ... DBMS_OUTPUT.PUT_LINE ... IF/ELSIF/ELSE ... FOR ... LOOP ... EXCEPTION WHEN NO_DATA_FOUND/ZERO_DIVIDE/OTHERS ... END;`).
  - Visualização direta do pacote Oracle completo `PKG_VISAO_CIENTIFICA` (`python/plsql_analytics.sql`) contendo tabelas relacionais, funções `FN_Z_SCORE` / `FN_DESCRITIVA`, procedures `PRC_DETECTAR_ANOMALIAS` / `PRC_REGRESSAO_LINEAR` e trigger de auditoria `TRG_AUDITORIA_SCI_RECORDS`.
- **Notebook Python (`CientificaNotebook`)**: editor interativo de scripts Python 3 executados em ambiente restrito (validação por árvore sintática AST), com acesso direto a `rows`, `columns`, `math`, `statistics`, `collections`, `itertools`, `pearson_r`, `result_table` e geração dinâmica de gráficos via `result_chart`.
- **Datasets Científicos (`CientificaDatasets`)**: importação de arquivos **CSV, TSV e JSON**, colagem tabular, criação de novos datasets, pré-visualização e exportação em **CSV/JSON**; contas reais iniciam sempre em branco e a conta demo carrega dois datasets científicos brasileiros em memória (*Estudo Clínico — Biomarcadores & Resposta* e *Telemetria Industrial — Sensores & Manutenção*).

---

### 3. BI Visão Jurídica (`#/juridico`)

Interface em **grafite-marinho (`#1f242e`) + âmbar (`#D97706`)** estruturada em 6 módulos especializados:

- **Visão geral (`JuridicoOverview`)**: indicadores de processos ativos, prazos urgentes/vencidos, audiências próximas, valor consolidado em causa e distribuição por área do Direito e status.
- **Agenda (`JuridicoAgenda`)**: calendário mensal interativo com marcação de audiências, reuniões e compromissos por dia, com criação, filtragem e mudança rápida de status.
- **Prazos (`JuridicoDeadlines`)**: gestão de prazos processuais por prioridade e vencimento, integrada a uma **calculadora automática de prazos** em **dias úteis** (excluindo fins de semana) ou **dias corridos**.
- **Processos (`JuridicoCases`)**: cadastro com número padrão **CNJ**, área de atuação, tribunal/vara, valor da causa, status e **linha do tempo de andamentos** por processo.
- **Clientes (`JuridicoClients`)**: cadastro completo de clientes **Pessoa Física (PF)** e **Pessoa Jurídica (PJ)** com vínculo direto à carteira de processos.
- **Escritório (`JuridicoProfile`)**: dados do escritório e registro **OAB**, resumo de carteira e **exportação direta em CSV/JSON**.

---

### 4. BI Visão Contábil (`#/contabil`)

Interface em **verde-floresta (`#132322`) + esmeralda/teal (`#0F766E`)** organizada em 6 módulos operacionais para escritórios de contabilidade:

- **Visão geral (`ContabilOverview`)**: resumo executivo de honorários recorrentes por regime tributário, resultado financeiro, distribuição de obrigações por esfera e status dos fechamentos mensais.
- **Obrigações e Simulador Tributário (`ContabilObligations`)**: controle de entregas fiscais por esfera (*Federal*, *Estadual*, *Municipal*, *Trabalhista*, *Societária*) e competência, acompanhado de um **simulador tributário rápido** para **Simples Nacional (Anexos I, III e V)**, **Lucro Presumido (Comércio e Serviços)** e **MEI**.
- **Fechamento mensal (`ContabilClosing`)**: acompanhamento por competência com **checklist de 6 etapas por empresa** (conciliação bancária, apuração fiscal, folha/encargos, balancete, entrega de guias e envio ao cliente).
- **Financeiro (`ContabilCashflow`)**: fluxo de receitas de honorários e despesas operacionais do escritório com lançamentos, categorias e saldo consolidado.
- **Empresas (`ContabilClients`)**: carteira de clientes com razão social, CNPJ, regime tributário e honorário mensal.
- **Escritório (`ContabilProfile`)**: dados cadastrais do escritório, registro **CRC**, status da carteira e **exportação em CSV/JSON**.

---

## Recursos transversais

### 5. Autenticação, contas reais e modo demonstração

- **Login com Google (`signInWithPopup`)** e **E-mail/Senha** via Firebase Authentication, com indicador de força de senha, envio de e-mail de verificação e recuperação de senha.
- **Sincronização de perfil no Cloud Firestore** (`/users/{uid}`) para contas verificadas.
- **Contas reais iniciam sempre em branco**: nenhum dado fictício é pré-carregado ao criar ou acessar uma conta real em nenhum dos três módulos.
- **Conta de demonstração única e estritamente efêmera**:
  - **Perfil**: Gestor Executivo (`Marius Corvello`)
  - **E-mail**: `demo@visaoempresarial.com.br` · **Senha**: `Demo@123` (fixa)
  - Qualquer edição durante o uso da conta demo existe apenas em memória e nunca é persistida ao sair.

### 6. Responsividade multi-dispositivo e PWA

- **Layout adaptativo**: rail lateral em `md:`+, barra inferior fixa (`grid-cols-6` / `grid-cols-5`) em smartphones com `safe-area-inset-bottom`, gavetas deslizantes para inspetores e ajuste automático dos botões de ação.
- **PWA completo (`vite-plugin-pwa` + Workbox)**: manifesto Web App, ícones `any` / `maskable` / `apple-touch-icon`, detecção de modo `standalone`, instruções para iOS/Safari e pré-cache estratégico.

---

## Arquitetura e métodos utilizados

```text
┌─────────────────────────────────────────────────────────────────────────────────┐
│                          Camada de Interface (React 19 SPA)                     │
│  AuthScreen (4 variantes) │ BI Empresarial │ BI Científica │ Jurídica │ Contábil│
│  Modais (Import/Export) │ PWAInstallButton (canto superior direito)             │
└──────────────────────────┬──────────────────────────────────┬───────────────────┘
                           │                                  │
            ┌──────────────▼──────────────────┐ ┌─────────────▼──────────────┐
            │ Servidor Express (`server.ts`)  │ │ Firebase Auth & Cloud      │
            │ • Vite Middleware (dev)         │ │ Firestore                  │
            │ • `/api/cientifica/*` -> Python │ │ • Google & Email/Password  │
            │   (`cientifica_engine.py` +     │ │ • /users/{uid} owner-only  │
            │    SQLite/PL-SQL + AST sandbox) │ │ • firestore.rules + Schema │
            │ • Build `dist/` + Fallback SPA  │ │                            │
            └─────────────────────────────────┘ └────────────────────────────┘
```

### Servidor Express + Motor Python 3 (`server.ts` + `python/`)

- Em desenvolvimento, `server.ts` executa Express com `vite.middlewares` na porta `3000`; em produção, serve os arquivos estáticos compilados em `dist/` com fallback SPA.
- Os endpoints `/api/cientifica/execute` (protegido por limite de taxa por IP e limites de payload) e `/api/cientifica/plsql-package` acionam o interpretador `python3` diretamente via `execFile` (sem invocação de shell) executando `python/cientifica_engine.py`.
- No motor Python:
  - **Estatística e Modelagem**: biblioteca padrão Python (`math`, `statistics`, `collections`, `itertools`) sem dependência externa obrigatória, garantindo portabilidade imediata.
  - **Notebook Python**: validação sintática por `ast` permitindo apenas construções matemáticas/estatísticas seguras (bloqueando `import`, I/O de arquivos e chamadas de sistema).
  - **Console PL/SQL**: ingestão parametrizada do dataset ativo em tabela `sqlite3` em memória com funções matemáticas registradas (`SQRT`, `POWER`, `LOGN`), `conn.set_authorizer` estritamente somente-leitura e interpretador de blocos `DECLARE ... BEGIN ... EXCEPTION ... END;`.

### Motor analítico em memória (`dataEngine.ts`)

- **Junção em esquema estrela (`buildJoinedDataset`)**: constrói índices `Map<string, DataRow>` para lookups em tempo constante `O(1)` entre a tabela fato e dimensões.
- **Filtragem cruzada com exclusão própria (`applyCrossFilters`)**: permite seleção múltipla por visual preservando comparativos dentro do próprio gráfico enquanto filtra KPIs e tabelas.
- **Agrupamento, agregação e parsers (`groupAndAggregate`, `parseDelimitedText`, `parseJsonToTable`)**: ordenação cronológica natural de meses em português (`Jan`–`Dez`), tratamento de valores brasileiros e exportação compatível com Excel.

### Segurança e regras do Firestore (`firestore.rules`)

- **Negação padrão global** (`allow read, write: if false;`) com acesso estrito ao documento `/users/{userId}` apenas para o próprio titular autenticado (`request.auth.uid == userId`).
- **`list` desabilitado** (`if false`) para impedir enumeração de usuários/PII.
- Validação rigorosa de tipos, tamanhos, regex de e-mail/URL, provedores permitidos e timestamps `createdAt`/`updatedAt == request.time`, auditada via ESLint com `@firebase/eslint-plugin-security-rules`.

### Isolamento de workspaces e persistência

Cada conta real possui chaves isoladas no `localStorage` por módulo e por `userId`, evitando qualquer cruzamento de dados entre usuários ou entre módulos:

- **BI Visão Empresarial**: `bi_visao_empresarial_workspace_user_${userId}_v1`
- **BI Visão Científica**: `bi_visao_cientifica_user_${userId}_v1`
- **BI Visão Jurídica**: `bi_visao_juridica_user_${userId}_v1`
- **BI Visão Contábil**: `bi_visao_contabil_user_${userId}_v1`

Contas de demonstração e visitantes operam exclusivamente em memória, removendo proativamente chaves legadas de demonstração na inicialização e no logout.

### Avaliação segura de fórmulas e resiliência

- `evaluateFormulaOnRow` implementa um **parser descendente recursivo** próprio para expressões aritméticas com colunas calculadas (`+`, `-`, `*`, `/`, parênteses e `[Coluna]`), sem uso de `eval` ou `new Function`.
- `ErrorBoundary` global na raiz (`src/main.tsx`).

---

## Tecnologias utilizadas

| Tecnologia | Versão | Função |
| --- | --- | --- |
| **React** | `^19.0.1` | Interface modular em componentes funcionais e hooks |
| **TypeScript** | `^7.0.2` | Tipagem estática ponta a ponta (cliente e servidor) |
| **Vite** | `^8.3.0` | Empacotador e middleware de desenvolvimento |
| **Express + TSX** | `^4.21.2` / `^4.21.0` | Servidor HTTP/API em TypeScript e ponte para Python 3 |
| **Python 3** | `3.11+` | Motor estatístico, regressão OLS, K-Means++, Welch, AST Notebook e executor PL/SQL |
| **PL/SQL & SQLite 3** | `stdlib sqlite3` / `Oracle PL/SQL` | Console analítico SQL/PL-SQL em memória e pacote relacional `PKG_VISAO_CIENTIFICA` |
| **Tailwind CSS** | `^4.3.3` | Sistema de estilos utilitários (`@tailwindcss/vite`) |
| **Recharts** | `^3.11.3` | Renderização interativa de gráficos SVG |
| **Lucide React** | `^0.546.0` | Biblioteca de ícones |
| **Firebase** | `^13.5.1` | Autenticação (Google + E-mail/Senha) e Cloud Firestore |
| **vite-plugin-pwa** | `^2.0.0` | Manifesto Web App e Service Worker (Workbox) |
| **ESLint + Security Rules** | `^10.17.0` / `^0.0.2` | Auditoria estática das regras do Firestore |

**Tipografia** (Google Fonts em `index.html`):
- `Plus Jakarta Sans` — títulos, cabeçalhos e navegação
- `DM Sans` — corpo de texto e controles
- `JetBrains Mono` — métricas numéricas (`tabular-nums`), eixos, códigos CNJ/CNPJ e fórmulas

---

## Estrutura do projeto

```text
.
├── server.ts                         # Servidor Express + Vite (dev) e fallback SPA (prod)
├── index.html                        # Entrada HTML (pt-BR), metas PWA/iOS e fontes
├── package.json                      # Dependências e scripts npm
├── tsconfig.json                     # Configuração TypeScript
├── vite.config.ts                    # Configuração Vite, Tailwind v4 e VitePWA/Workbox
├── eslint.config.mjs                 # ESLint com plugin de segurança do Firestore
├── .env.example                      # Modelo de variáveis de ambiente (sem segredos)
├── firebase-applet-config.json       # Configuração pública do projeto Firebase Web
├── firebase-blueprint.json           # Schema formal das entidades do Firestore
├── firestore.rules                   # Regras de segurança owner-only com default-deny
├── security_spec.md                  # Especificação de segurança da aplicação
├── metadata.json                     # Metadados e capacidades declaradas
├── LICENSE                           # Licença Open Source (MIT)
├── public/                           # Ícones PWA, apple-touch-icon, favicon e assets públicos
├── python/                           # Motor de Ciência de Dados e PL/SQL
│   ├── cientifica_engine.py          # Engine Python 3 (estatística, OLS, K-Means++, Welch, AST, PL/SQL)
│   └── plsql_analytics.sql           # DDL, pacote Oracle PKG_VISAO_CIENTIFICA e trigger de auditoria
└── src/
    ├── main.tsx                      # Bootstrap do React envolvido por ErrorBoundary
    ├── index.css                     # Tema Tailwind v4, scrollbars e ajustes mobile/touch
    ├── firebase.ts                   # Inicialização Firebase, syncUserProfile e tratamento de erros
    ├── App.tsx                       # Shell principal, roteamento por hash (#/, #/cientifica, #/juridico, #/contabil)
    ├── hooks/
    │   └── usePWAInstall.ts          # Hook para beforeinstallprompt, modo standalone e iOS
    ├── types/
    │   ├── auth.ts                   # Tipos de sessão, provedores e conta demo
    │   └── bi.ts                     # Tipos de tabelas, relacionamentos, visuais e workspace
    ├── data/
    │   ├── emptyWorkspace.ts         # Workspace em branco para novas contas reais
    │   └── sampleDatasets.ts         # Datasets determinísticos (Varejo Brasil e SaaS)
    ├── utils/
    │   ├── authDemo.ts               # Credencial demo única com salt + SHA-256
    │   └── dataEngine.ts             # Join estrela, filtros, agregações, parsers, fórmulas e export
    ├── components/
    │   ├── AuthScreen.tsx            # Telas de entrada (Empresarial, Científica, Jurídica e Contábil)
    │   ├── ReportCanvas.tsx          # Grade responsiva do relatório, filtros ativos e páginas
    │   ├── VisualRenderer.tsx        # Renderizador dos 9 tipos de visuais (Recharts + tabela/filtro)
    │   ├── RightInspector.tsx        # Painéis Visualizações e Dados (lateral / drawer mobile)
    │   ├── DataView.tsx              # Grade tabular, busca, estatísticas e colunas calculadas
    │   ├── ModelView.tsx             # Diagrama esquema estrela arrastável em SVG
    │   ├── ImportModal.tsx           # Importação CSV/TSV/JSON, colagem e modelos (demo)
    │   ├── ExportModal.tsx           # Exportação CSV/JSON e limpeza/restauração do workspace
    │   ├── PWAInstallButton.tsx      # Botão (canto superior direito) e modal para instalação do app
    │   └── ErrorBoundary.tsx         # Barreira de erro global com recuperação
    ├── cientifica/                   # Módulo BI Visão Científica (#/cientifica)
    │   ├── CientificaApp.tsx         # Shell, persistência isolada e comunicação com API Python
    │   ├── CientificaOverview.tsx    # Estatística descritiva, outliers, histograma e matrizes de correlação
    │   ├── CientificaModeling.tsx    # Regressão OLS, clusterização K-Means++ e teste t de Welch
    │   ├── CientificaPlsql.tsx       # Console interativo SQL/PL-SQL e visualização do pacote Oracle
    │   ├── CientificaNotebook.tsx    # Notebook Python 3 com execução segura AST e gráfico de saída
    │   ├── CientificaDatasets.tsx    # Importação CSV/TSV/JSON, gerenciamento e exportação científica
    │   ├── data.ts                   # Workspaces em branco e datasets científicos de demonstração
    │   └── types.ts                  # Tipagens do laboratório científico e respostas do motor Python
    ├── juridico/                     # Módulo BI Visão Jurídica (#/juridico)
    │   ├── JuridicoApp.tsx           # Shell, isolamento de workspace por usuário e navegação
    │   ├── JuridicoOverview.tsx      # Visão geral e indicadores da carteira jurídica
    │   ├── JuridicoAgenda.tsx        # Calendário mensal e agenda de audiências
    │   ├── JuridicoDeadlines.tsx     # Gestão de prazos e calculadora de dias úteis/corridos
    │   ├── JuridicoCases.tsx         # Processos (CNJ), valor da causa e linha do tempo
    │   ├── JuridicoClients.tsx       # Carteira de clientes PF/PJ
    │   ├── JuridicoProfile.tsx       # Perfil do escritório (OAB) e exportação CSV/JSON
    │   ├── data.ts                   # Workspaces em branco e demonstração jurídica
    │   ├── types.ts                  # Tipagens do módulo jurídico
    │   └── utils.ts                  # Utilitários de datas, dias úteis e exportação CSV
    └── contabil/                     # Módulo BI Visão Contábil (#/contabil)
        ├── ContabilApp.tsx           # Shell, isolamento de workspace por usuário e navegação
        ├── ContabilOverview.tsx      # Indicadores de honorários, regimes e obrigações
        ├── ContabilObligations.tsx   # Obrigações fiscais + simulador tributário rápido
        ├── ContabilClosing.tsx       # Checklist de fechamento mensal em 6 etapas por empresa
        ├── ContabilCashflow.tsx      # Controle financeiro de receitas e despesas
        ├── ContabilClients.tsx       # Carteira de empresas (CNPJ e regime tributário)
        ├── ContabilProfile.tsx       # Perfil do escritório (CRC) e exportação CSV/JSON
        ├── data.ts                   # Workspaces em branco e demonstração contábil
        ├── types.ts                  # Tipagens do módulo contábil
        └── utils.ts                  # Utilitários tributários, datas, formatação e CSV
```

---

## Como executar localmente

### Pré-requisitos

- **Node.js** (versão 22+ recomendada) e **npm**
- **Python 3** (`python3` 3.10+ disponível no `PATH` do sistema — utiliza apenas biblioteca padrão, sem dependências extras via `pip`)
- Projeto **Firebase** configurado caso utilize autenticação Google / E-mail em ambiente próprio (`firebase-applet-config.json` na raiz e provedores ativados em *Authentication → Sign-in method*).

### Passo a passo

1. Clone o repositório e acesse a pasta do projeto:
   ```bash
   git clone <url-do-repositorio>
   cd <pasta-do-projeto>
   ```

2. Instale as dependências:
   ```bash
   npm install
   ```

3. Crie um arquivo `.env` na raiz a partir do modelo `.env.example` e configure as variáveis desejadas (nunca versione o arquivo `.env`).

4. Inicie o servidor completo (Express + Vite + ponte Python 3) na porta `3000`:
   ```bash
   npm run dev
   ```
   A aplicação estará disponível em `http://localhost:3000` (módulos acessíveis em `#/`, `#/cientifica`, `#/juridico` e `#/contabil`).

5. Para gerar e testar o build de produção (incluindo Service Worker e manifesto PWA):
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

---

## Variáveis de ambiente

Consulte o arquivo `.env.example` para a lista completa de variáveis suportadas no servidor:

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `PORT` | Opcional | Porta HTTP do servidor Express (padrão `3000`) |
| `APP_URL` | Opcional | URL base onde a aplicação está hospedada |

---

## Scripts disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor Express + Vite em TypeScript via `tsx server.ts` na porta `3000` |
| `npm run start` | Executa o servidor em produção (`node server.ts`, requer Node.js compatível ou transpiled) |
| `npm run build` | Gera o build de produção em `dist/`, incluindo `manifest.webmanifest` e Service Worker |
| `npm run preview` | Pré-visualiza os arquivos estáticos de `dist/` via Vite |
| `npm run lint` | Executa a verificação de tipos TypeScript (`tsc --noEmit`) |
| `npm run clean` | Remove os diretórios/arquivos de build (`dist`, `server.js`) |
| `npx eslint firestore.rules` | Audita estaticamente as regras de segurança do Cloud Firestore |

---

## Licença

Este projeto é código aberto (Open Source) distribuído sob a **Licença MIT**. Consulte o arquivo [`LICENSE`](./LICENSE) para obter os termos completos.

---

## Créditos e contato

Desenvolvido por **// F3LIPY //**  
Contato: `F3LIPY@PROTON.ME`
