# BI Visão Jurídica (`#/juridico`)

O **BI Visão Jurídica** é um ambiente de gestão e análise voltado a advogados e escritórios de advocacia, com identidade em **grafite-marinho (`#1f242e`) + âmbar (`#D97706`)** e acesso pelo **canto inferior esquerdo**.

---

## Os 6 Módulos Jurídicos

1. **Visão geral (`JuridicoOverview`)**
   - Indicadores de processos ativos, prazos urgentes/vencidos, audiências próximas e valor total em causa.
   - Distribuição da carteira por área do Direito e por status processual.

2. **Agenda (`JuridicoAgenda`)**
   - Calendário mensal interativo com destaque de audiências, reuniões e compromissos.
   - Criação, filtragem e alteração rápida do status de cada evento.

3. **Prazos (`JuridicoDeadlines`)**
   - Controle de vencimentos com classificação por prioridade.
   - **Calculadora automática de prazos** com opção de contagem em **dias úteis** (excluindo fins de semana) ou **dias corridos**.

4. **Processos (`JuridicoCases`)**
   - Cadastro com número padrão **CNJ**, área de atuação, tribunal/vara, valor da causa e status.
   - **Linha do tempo de andamentos** individual por processo.

5. **Clientes (`JuridicoClients`)**
   - Cadastro de clientes **Pessoa Física (PF)** e **Pessoa Jurídica (PJ)** com vínculo direto aos processos da carteira.

6. **Escritório (`JuridicoProfile`)**
   - Dados institucionais e registro **OAB**.
   - Resumo da carteira e **exportação em CSV/JSON**.

---

## Persistência e Isolamento

- Contas reais iniciam **sempre em branco**, persistindo dados exclusivamente na chave `bi_visao_juridica_user_${userId}_v1`.
- A conta de demonstração carrega uma carteira jurídica fictícia em memória, descartada ao encerrar a sessão.
