# Como Publicar esta Wiki no GitHub

Todos os arquivos Markdown desta documentação já estão prontos no diretório **`docs/wiki/`** com links compatíveis com o formato nativo do **GitHub Wiki** (sem extensão `.md`).

---

## Opção 1 — Publicar via Git CLI (Recomendado)

1. No repositório do GitHub, abra a aba **Wiki** e clique em **Create the first page** (basta salvar um rascunho inicial uma única vez para o GitHub criar o repositório `.wiki.git`).
2. Clone o repositório da Wiki e copie os arquivos de `docs/wiki/`:

```bash
git clone https://github.com/<seu-usuario>/<seu-repositorio>.wiki.git wiki-temp
cp docs/wiki/*.md wiki-temp/
cd wiki-temp
git add .
git commit -m "docs: publicar wiki completa da Suíte BI Visão"
git push origin master
```

3. Recarregue a aba **Wiki** no GitHub: o menu lateral (`_Sidebar.md`), a página inicial (`Home.md`) e todas as páginas vinculadas aparecerão automaticamente.

---

## Opção 2 — Publicar pela Interface Web

1. No GitHub, acesse **Wiki → New Page**.
2. Para cada arquivo em `docs/wiki/`, crie uma página com o mesmo título (ex.: `Arquitetura-e-Tecnologias`, `BI-Visao-Cientifica`, etc.) e cole o conteúdo do arquivo correspondente.
3. Clique em **Add a custom sidebar** para colar o conteúdo de `_Sidebar.md`.

---

## Licença e Créditos

Este projeto é software livre (Open Source) licenciado sob a **Licença MIT**. Consulte o arquivo `LICENSE` na raiz do repositório.

- **Desenvolvido por:** `// F3LIPY //`
- **Contato:** `F3LIPY@PROTON.ME`
