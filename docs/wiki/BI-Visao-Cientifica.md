# BI Visão Científica (`#/cientifica`)

O **BI Visão Científica** é o laboratório de **Ciência e Análise de Dados** da suíte, acessível pelo botão fixo no **canto superior esquerdo**. Possui identidade em **obsidiana (`#07090E`) + ciano (`#06B6D4`)**, tipografia tabular monoespaçada e motor computacional executado em **Python 3** puro (biblioteca padrão), com fallback automático em **Node.js + `node:sqlite`**.

---

## Por que Biblioteca Padrão Python (Sem PyPI)?

O arquivo `python/cientifica_engine.py` foi escrito usando exclusivamente módulos nativos do Python 3 (`math`, `statistics`, `sqlite3`, `ast`, `collections`, `itertools`, `json`, `io`), garantindo:

- Zero dependência de `pip install` em ambientes de desenvolvimento ou produção.
- Execução rápida e reproduzível (sem aleatoriedade não determinística no K-Means++).
- Portabilidade imediata entre máquinas Linux, macOS e contêineres.

---

## As 5 Bancadas Analíticas

### 1. Visão Estatística (`CientificaOverview`)
- Perfil descritivo automático por variável numérica: `N`, ausentes, média, mediana, desvio-padrão, variância, mínimo, quartis `Q1`/`Q3`, `IQR`, máximo, assimetria (*skewness*), curtose (*kurtosis*) e contagem de **outliers** pelo critério de Tukey (`1,5 × IQR`).
- **Histograma** com número de faixas definido pela regra de Sturges.
- **Matrizes de correlação** alternáveis entre **Pearson** (linear) e **Spearman** (por postos) com escala visual ciano/âmbar.

### 2. Modelagem Preditiva (`CientificaModeling`)
- **Regressão Linear OLS** (simples ou múltipla, até 6 preditoras): resolvida via eliminação de **Gauss-Jordan com pivoteamento parcial** (com mínima regularização Ridge `1e-10` contra singularidade exata). Exibe intercepto, coeficientes, `R²`, `R² ajustado`, `RMSE`, `MAE`, gráfico de dispersão com reta ajustada e tabela de resíduos.
- **Clusterização K-Means++**: normalização *Z-score* interna, inicialização determinística, escolha de `k` entre `2` e `6`, inércia (`SSE`), centróides nas escalas originais e visualização por cluster.
- **Teste de Hipótese (*t* de Welch)**: comparação entre dois grupos categóricos sobre qualquer variável numérica com cálculo da estatística `t`, *p*-valor aproximado (via `erf`) e flag de significância em `α = 0,05`.

### 3. Console PL/SQL & SQL Relacional (`CientificaPlsql`)
- A base científica ativa é carregada automaticamente em uma tabela `sqlite3` em memória chamada **`dados_cientificos`** (com coluna `id_registro` e inferência automática de tipos `REAL`/`TEXT`), além das funções matemáticas registradas `SQRT`, `POWER` e `LOGN`.
- Suporta:
  - **Consultas SQL analíticas** (`SELECT`, CTEs `WITH`, *window functions* `OVER`, `DENSE_RANK`, `CROSS JOIN`).
  - **Blocos anônimos PL/SQL** (`DECLARE ... BEGIN ... SELECT ... INTO ... DBMS_OUTPUT.PUT_LINE ... IF/ELSIF/ELSE ... FOR ... LOOP ... EXCEPTION WHEN NO_DATA_FOUND/ZERO_DIVIDE/OTHERS ... END;`).
- **Aba Pacote Oracle PL/SQL (`.sql`)**: exibe e permite copiar o arquivo completo `python/plsql_analytics.sql`, contendo:
  - Tabelas relacionais: `SCI_DATASETS`, `SCI_RECORDS` e `SCI_ANOMALY_LOG`.
  - Pacote `PKG_VISAO_CIENTIFICA`: funções `FN_Z_SCORE` e `FN_DESCRITIVA`, procedures `PRC_DETECTAR_ANOMALIAS` e `PRC_REGRESSAO_LINEAR`.
  - Trigger de auditoria `TRG_AUDITORIA_SCI_RECORDS`.

### 4. Notebook Python (`CientificaNotebook`)
- Editor interativo para scripts Python 3 executados diretamente sobre a base ativa.
- Contexto pré-carregado: `rows`, `columns`, `math`, `statistics`, `collections`, `itertools`, `to_float`, `pearson_r`, `result_table` e `result_chart`.
- Validação sintática estrita via **`ast`** antes da execução, bloqueando `import`, I/O de arquivos e chamadas de sistema.
- Exemplos prontos integrados: *Z-Score & Outliers*, *Monte Carlo (Bootstrap)* e *Correlação & Razão*.

### 5. Bases Científicas (`CientificaDatasets`)
- Importação de arquivos **CSV, TSV e JSON** ou colagem tabular com reaproveitamento do parser brasileiro de `dataEngine.ts`.
- Alternância rápida entre múltiplas bases no cabeçalho, pré-visualização e exportação em **CSV/JSON**.
- Contas reais iniciam **sempre em branco**. A conta de demonstração carrega em memória dois datasets brasileiros:
  1. *Estudo Clínico — Biomarcadores & Resposta*
  2. *Telemetria Industrial — Sensores & Manutenção*

---

## Comportamento em Servidores Sem Python 3

Caso o ambiente de hospedagem não possua o executável `python3` (comum em imagens Node.js mínimas), o servidor ativa automaticamente `server/cientificaFallback.ts`:

- **Visão Estatística e Modelagem Preditiva**: funcionam normalmente com exatamente os mesmos algoritmos e resultados numéricos (`engineMode: "node-fallback"`).
- **Console PL/SQL e SQL**: funciona normalmente via `node:sqlite` (Node.js 22+) com bloqueio estrito de comandos de escrita e avaliador de expressões sem `eval`.
- **Notebook Python**: exibe orientação informando que scripts Python customizados exigem o interpretador `python3` no host.
