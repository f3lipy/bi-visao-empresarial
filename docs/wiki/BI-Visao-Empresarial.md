# BI Visão Empresarial (`#/`)

O **BI Visão Empresarial** é o módulo principal da suíte, inspirado no fluxo de trabalho do *Power BI Desktop*, com paleta em **ardósia (`#0F172A`) + âmbar (`#D97706`)**.

---

## 1. Relatório Interativo (`ReportCanvas` + `RightInspector`)

### 9 Tipos de Visuais Suportados

| Visual | Código | Uso Indicado |
| --- | --- | --- |
| Cartão KPI | `kpi` | Indicador consolidado com comparativo ou contagem |
| Colunas agrupadas | `bar` | Comparação vertical entre categorias |
| Barras horizontais | `horizontalBar` | Rankings e categorias com rótulos extensos |
| Linha | `line` | Evolução temporal e séries históricas |
| Área | `area` | Tendência acumulada e volume |
| Rosca | `donut` | Participação proporcional por categoria |
| Dispersão | `scatter` | Correlação entre duas variáveis numéricas |
| Tabela dinâmica | `table` | Listagem tabular configurável por coluna |
| Segmentação (Slicer) | `slicer` | Filtro rápido em lista aplicado à página |

### Recursos do Painel
- **Filtragem cruzada global**: clicar em barras, fatias, pontos, linhas ou filtros recorta automaticamente os demais visuais da página, mantendo badges removíveis no cabeçalho.
- **Inspetor lateral (`RightInspector`)**: troca o tipo do visual, eixo X, valores Y/Y2, agregação (`Soma`, `Média`, `Contagem`, `Distintos`, `Mínimo`, `Máximo`), formatação (`Auto`, `Moeda R$`, `Número`, `Compacto`, `Percentual`), ordenação, **Top N**, largura (`3` a `12` colunas), altura (`sm`, `md`, `lg`), cor e rótulos de dados.
- **Gestão de páginas**: criação, renomeação por duplo clique, exclusão e edição direta do título do relatório.

---

## 2. Dados (`DataView`) e Colunas Calculadas

- Grade tabular com busca instantânea, ordenação por coluna e estatísticas rápidas (preenchidos, distintos, soma, média, mínimo e máximo).
- **Colunas calculadas seguras**: suporte a fórmulas aritméticas entre colchetes, por exemplo `[Receita] / [Quantidade]`. A expressão é interpretada por um **parser descendente recursivo** próprio em `src/utils/dataEngine.ts`, sem uso de `eval` ou `new Function`.

---

## 3. Modelo Relacional (`ModelView`)

- Diagrama em **esquema estrela** com cartões de tabela arrastáveis (`touch-none` no cabeçalho para manter rolagem fluida no mobile).
- Conectores SVG representando cardinalidades (`1:*`, `*:1`, `1:1`) e ativação/desativação de relacionamentos.
- Junção em tempo constante (`O(1)`) por tabela fato via índices `Map<string, DataRow>` em `buildJoinedDataset`.

---

## 4. Importação e Exportação

- **Importação (`ImportModal`)**: leitura de **CSV, TSV e JSON** ou colagem direta do Excel/Google Planilhas, com detecção automática de delimitador, suporte ao padrão numérico brasileiro (`1.234,56`, `R$`, `%`, `DD/MM/AAAA`) e geração automática de relatório inicial.
- **Modelos de demonstração** (exclusivos da conta demo): *Desempenho Comercial — Brasil 2026* e *Métricas SaaS & Recorrência 2026*.
- **Exportação (`ExportModal`)**: download dos dados filtrados em **CSV** (`;`, UTF-8 com BOM), projeto completo em **JSON** e opção de limpar ou restaurar o espaço de trabalho.
