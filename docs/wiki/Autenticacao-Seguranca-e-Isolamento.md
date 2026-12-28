# Autenticação, Segurança e Isolamento

A arquitetura de segurança da **Suíte BI Visão** foi projetada em camadas para proteger dados de usuários reais, impedir execuções arbitrárias no servidor e manter o modo demonstração completamente isolado.

---

## 1. Autenticação (Firebase Auth)

- **Provedores suportados**: Google (`signInWithPopup`) e E-mail/Senha.
- Fluxos completos de criação de conta, indicador de força de senha, reenvio de verificação de e-mail e recuperação de senha.
- Sincronização do perfil em `/users/{uid}` no Cloud Firestore **apenas para contas com e-mail verificado**.

---

## 2. Conta de Demonstração Efêmera

| Campo | Valor |
| --- | --- |
| Perfil | Gestor Executivo (`Marius Corvello`) |
| E-mail | `demo@visaoempresarial.com.br` |
| Senha | `Demo@123` (fixa) |

- Credencial verificada via salt + hash SHA-256 em `src/utils/authDemo.ts`.
- Todas as edições feitas na conta demo em qualquer um dos quatro módulos vivem **apenas em memória** e são descartadas ao sair.
- Chaves legadas de demonstração no `localStorage` são removidas proativamente na inicialização e no logout.

---

## 3. Regras de Segurança do Cloud Firestore (`firestore.rules`)

- **Negação padrão global**: `match /{document=**} { allow read, write: if false; }`.
- **Isolamento por titular** em `/users/{userId}`:
  - `get` e `delete`: apenas o próprio titular autenticado (`request.auth.uid == userId`).
  - `list`: **desabilitado** (`if false`) para impedir enumeração de usuários/PII.
  - `create` e `update`: exigem `email_verified == true`, schema exato (`hasAll` / `hasOnly`), validação de regex de e-mail, URL `https://` opcional em `photoURL`, provedor em `['google.com', 'password']` e timestamps `request.time`.
  - Campos imutáveis em `update`: `uid`, `email`, `provider` e `createdAt`.
- Regras validadas estaticamente via `npx eslint firestore.rules`.

---

## 4. Isolamento de Workspaces (`localStorage`)

Cada usuário autenticado com conta real possui chaves independentes por módulo e por `userId`:

| Módulo | Chave no `localStorage` |
| --- | --- |
| BI Visão Empresarial | `bi_visao_empresarial_workspace_user_${userId}_v1` |
| BI Visão Científica | `bi_visao_cientifica_user_${userId}_v1` |
| BI Visão Jurídica | `bi_visao_juridica_user_${userId}_v1` |
| BI Visão Contábil | `bi_visao_contabil_user_${userId}_v1` |

---

## 5. Proteções do Backend (`server.ts` + Python + Fallback)

- **Execução segura do Python**: invocação via `execFile` sem shell (`shell: false`), timeout de `8s` e buffer limitado (`4 MB`).
- **Rate limiting e validação**: limite de `60` requisições por minuto por IP em `/api/cientifica/execute`, payload máximo de `1 MB`, limite de `2000` linhas / `40` colunas e lista explícita de ações (`analyze`, `plsql`, `notebook`).
- **Confinamento de caminho**: `/api/cientifica/plsql-package` valida que `plsql_analytics.sql` está dentro de `python/`.
- **Notebook Python (AST sandbox)**: validação da árvore sintática antes da execução, permitindo apenas operações matemáticas/estatísticas seguras e bloqueando `import`, acesso a arquivos e comandos do sistema.
- **Console SQL/PL-SQL somente leitura**:
  - No motor Python (`sqlite3`): ingestão parametrizada + `conn.set_authorizer` restringindo ações a `SELECT`, `READ` e `FUNCTION`.
  - No motor fallback Node.js (`node:sqlite`): ingestão parametrizada + bloqueio de múltiplas instruções e palavras-chave de escrita (`INSERT`, `UPDATE`, `DELETE`, `DROP`, `ALTER`, `CREATE`, `ATTACH`, `PRAGMA`, etc.) + avaliador PL/SQL sem `eval`/`new Function`.
- **Fórmulas calculadas no cliente (`dataEngine.ts`)**: avaliadas por parser descendente recursivo próprio, sem `eval`.
