# Instalação, Deploy e PWA

Guia prático para executar a **Suíte BI Visão** localmente, gerar build de produção e instalar o aplicativo como **PWA**.

---

## Pré-requisitos

- **Node.js** `22+` (recomendado — inclui `node:sqlite` para o fallback SQL/PL-SQL) e **npm**.
- **Python 3** (`3.10+`) no `PATH` *(opcional, recomendado para habilitar o Notebook Python e execução nativa de `python/cientifica_engine.py`; não exige pacotes via `pip`)*.
- **Firebase** *(opcional para uso local com conta demo; obrigatório para login Google e E-mail/Senha em projeto próprio)*: `firebase-applet-config.json` na raiz com provedores habilitados em *Authentication → Sign-in method*.

---

## Execução Local

```bash
# 1. Clone o repositório e entre na pasta
git clone <url-do-repositorio>
cd <pasta-do-projeto>

# 2. Instale as dependências
npm install

# 3. Configure variáveis de ambiente (opcional)
cp .env.example .env

# 4. Inicie servidor Express + Vite na porta 3000
npm run dev
```

Acesse `http://localhost:3000`:
- Empresarial: `http://localhost:3000/#/`
- Científica: `http://localhost:3000/#/cientifica`
- Jurídica: `http://localhost:3000/#/juridico`
- Contábil: `http://localhost:3000/#/contabil`

---

## Variáveis de Ambiente

| Variável | Obrigatória | Padrão | Descrição |
| --- | --- | --- | --- |
| `PORT` | Opcional | `3000` | Porta HTTP do servidor Express |
| `APP_URL` | Opcional | — | URL pública da aplicação |
| `PYTHON_BIN` | Opcional | autodetectado | Caminho explícito para o executável `python3` |

> Nunca versione o arquivo `.env` nem chaves privadas.

---

## Build e Produção

```bash
# Gera dist/ (incluindo manifest.webmanifest e Service Worker Workbox)
npm run build

# Verifica tipos TypeScript
npm run lint

# Audita regras do Cloud Firestore
npx eslint firestore.rules

# Inicia em modo produção
NODE_ENV=production npm start
```

---

## Scripts Disponíveis (`package.json`)

| Script | Ação |
| --- | --- |
| `npm run dev` | Executa Express + Vite em TypeScript via `tsx server.ts` |
| `npm run start` | Executa `node server.ts` em produção |
| `npm run build` | Compila a SPA e os artefatos PWA em `dist/` |
| `npm run preview` | Pré-visualiza o conteúdo estático de `dist/` via Vite |
| `npm run lint` | Executa `tsc --noEmit` |
| `npm run clean` | Remove `dist/` e `server.js` |

---

## PWA (Instalação Multiplataforma)

Configurado em `vite.config.ts` via `vite-plugin-pwa` + **Workbox**:
- Botão **Instalar app** ancorado no **canto superior direito** em todas as telas.
- Suporte a `beforeinstallprompt` (Chrome/Edge/Android), detecção de modo `standalone` e modal com instruções para iOS/Safari (*Compartilhar → Adicionar à Tela de Início*).
- Ícones `any`, `maskable` e `apple-touch-icon` servidos a partir de `public/`.

---

## Solução de Problemas

### `Interpretador Python 3 não encontrado neste servidor`
- Em versões atuais, o servidor busca automaticamente o Python 3 em múltiplos caminhos e, se não encontrar, ativa o motor integrado **Node.js + `node:sqlite`** (`server/cientificaFallback.ts`) para estatística, modelagem e console SQL/PL-SQL.
- Caso queira habilitar o **Notebook Python** em produção, instale `python3` na imagem do servidor ou defina `PYTHON_BIN=/caminho/para/python3`.
