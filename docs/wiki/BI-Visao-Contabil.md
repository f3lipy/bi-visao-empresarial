# BI Visão Contábil (`#/contabil`)

O **BI Visão Contábil** é o módulo voltado a contadores e escritórios de contabilidade, com identidade em **verde-floresta (`#132322`) + esmeralda/teal (`#0F766E`)** e acesso pelo **canto inferior direito**.

---

## Os 6 Módulos Contábeis

1. **Visão geral (`ContabilOverview`)**
   - Honorários recorrentes por regime tributário, resultado financeiro do escritório, distribuição de obrigações por esfera e andamento dos fechamentos mensais.

2. **Obrigações e Simulador Tributário (`ContabilObligations`)**
   - Gestão de obrigações acessórias por esfera (*Federal*, *Estadual*, *Municipal*, *Trabalhista* e *Societária*) e competência.
   - **Simulador tributário rápido** cobrindo:
     - **Simples Nacional** (Anexos I, III e V)
     - **Lucro Presumido** (Comércio e Serviços)
     - **MEI**

3. **Fechamento mensal (`ContabilClosing`)**
   - Acompanhamento por competência com **checklist de 6 etapas por empresa**:
     1. Conciliação bancária
     2. Apuração fiscal
     3. Folha / encargos
     4. Balancete
     5. Entrega de guias
     6. Envio ao cliente

4. **Financeiro (`ContabilCashflow`)**
   - Fluxo de caixa do escritório com lançamentos de receitas de honorários e despesas operacionais, categorização e saldo consolidado.

5. **Empresas (`ContabilClients`)**
   - Carteira de clientes com razão social, CNPJ, regime tributário e honorário mensal.

6. **Escritório (`ContabilProfile`)**
   - Dados do escritório, registro **CRC**, resumo da carteira e **exportação em CSV/JSON**.

---

## Persistência e Isolamento

- Contas reais iniciam **sempre em branco**, persistindo dados exclusivamente na chave `bi_visao_contabil_user_${userId}_v1`.
- A conta de demonstração carrega uma carteira contábil fictícia em memória, descartada ao encerrar a sessão.
