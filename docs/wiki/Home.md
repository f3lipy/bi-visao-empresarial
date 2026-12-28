# Suíte BI Visão — Wiki Oficial

Bem-vindo à documentação completa da **Suíte BI Visão**, uma plataforma web responsiva, instalável (**PWA**) e de código aberto (**Licença MIT**) que reúne quatro sistemas analíticos integrados sob um único endereço e uma única sessão de usuário:

| Módulo | Rota Hash | Identidade | Foco Principal |
| --- | --- | --- | --- |
| **[BI Visão Empresarial](BI-Visao-Empresarial)** | `#/` | Ardósia (`#0F172A`) + Âmbar | Dashboards executivos, filtragem cruzada, esquema estrela e colunas calculadas |
| **[BI Visão Científica](BI-Visao-Cientifica)** | `#/cientifica` | Obsidiana (`#07090E`) + Ciano | Ciência de dados em **Python 3** (com fallback automático em Node.js), modelagem OLS/K-Means++/Welch, Notebook e **PL/SQL** |
| **[BI Visão Jurídica](BI-Visao-Juridica)** | `#/juridico` | Grafite-marinho (`#1f242e`) + Âmbar | Processos (CNJ), agenda de audiências, calculadora de prazos em dias úteis/corridos e clientes PF/PJ |
| **[BI Visão Contábil](BI-Visao-Contabil)** | `#/contabil` | Verde-floresta (`#132322`) + Esmeralda | Obrigações fiscais, simulador tributário (Simples/Presumido/MEI), fechamento mensal em 6 etapas e fluxo financeiro |

---

## Mapa de Navegação da Interface

Todos os módulos compartilham âncoras fixas de acesso rápido em telas de entrada e cabeçalhos internos:

- **Canto superior esquerdo**: botão **BI Visão Científica** (retorna ao **BI Visão Empresarial** quando já estiver no laboratório científico).
- **Canto superior direito**: botão **Instalar app** (PWA).
- **Canto inferior esquerdo**: botão **BI Visão Jurídica** (ou retorno ao **BI Visão Empresarial**).
- **Centro do rodapé**: `Desenvolvido por // F3LIPY // Contato: F3LIPY@PROTON.ME`.
- **Canto inferior direito**: botão **BI Visão Contábil** (ou alternância para o **BI Visão Jurídica**).

---

## Princípios do Projeto

1. **Multi-sistema em sessão única**: alternância imediata entre os quatro módulos por hash routing sem recarregar a página ou perder a sessão autenticada.
2. **Privacidade e isolamento estrito**: contas reais iniciam sempre **em branco** e possuem armazenamento local segregado por `userId` e por módulo. A conta de demonstração é estritamente efêmera (memória).
3. **Execução científica resiliente**: o backend prioriza **Python 3** (`python/cientifica_engine.py`) e aciona automaticamente um motor equivalente em **Node.js + `node:sqlite`** (`server/cientificaFallback.ts`) caso o servidor de hospedagem não possua `python3` instalado.
4. **Código aberto e sem assistente de IA**: nenhum recurso de chatbot ou agente de IA está ativo na aplicação; todo o projeto é distribuído sob a **Licença MIT**.

---

## Por onde começar?

- Para entender a pilha técnica e o fluxo de dados: **[Arquitetura e Tecnologias](Arquitetura-e-Tecnologias)**.
- Para subir o projeto localmente, configurar variáveis ou gerar build de produção: **[Instalação, Deploy e PWA](Instalacao-Deploy-e-PWA)**.
- Para revisar as regras do Firestore e proteções de backend: **[Autenticação, Segurança e Isolamento](Autenticacao-Seguranca-e-Isolamento)**.
- Para publicar estas páginas na aba *Wiki* do repositório GitHub: **[Como Publicar esta Wiki](Como-Publicar-a-Wiki-no-GitHub)**.
