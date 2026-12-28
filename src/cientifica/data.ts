import type { CientificaWorkspace, ScientificDataset } from './types';

export const DEFAULT_PLSQL_SCRIPT = `DECLARE
  V_TOTAL     NUMBER;
  V_MEDIA     NUMBER;
  V_MAXIMO    NUMBER;
BEGIN
  SELECT COUNT(*), ROUND(AVG(taxa_resposta_pct), 2), MAX(taxa_resposta_pct)
    INTO V_TOTAL, V_MEDIA, V_MAXIMO
    FROM dados_cientificos;

  DBMS_OUTPUT.PUT_LINE('Registros analisados: ' || V_TOTAL);
  DBMS_OUTPUT.PUT_LINE('Media taxa_resposta_pct: ' || V_MEDIA || '% | Maximo: ' || V_MAXIMO || '%');

  IF V_MEDIA >= 60 THEN
    DBMS_OUTPUT.PUT_LINE('Diagnostico: Desempenho global acima da meta experimental (60%).');
  ELSE
    DBMS_OUTPUT.PUT_LINE('Diagnostico: Desempenho abaixo do limiar de 60%.');
  END IF;

  FOR REC IN (
    SELECT grupo,
           COUNT(*) AS n_amostras,
           ROUND(AVG(taxa_resposta_pct), 2) AS media_resposta,
           ROUND(AVG(biomarcador_pcr), 2) AS media_pcr
      FROM dados_cientificos
     GROUP BY grupo
     ORDER BY media_resposta DESC
  ) LOOP
    DBMS_OUTPUT.PUT_LINE('Grupo [' || REC.grupo || '] -> n=' || REC.n_amostras || ' | Resposta=' || REC.media_resposta || '% | PCR=' || REC.media_pcr);
  END LOOP;
END;`;

export const DEFAULT_PYTHON_NOTEBOOK = `# Ambiente Python 3 Sandbox sobre a base ativa (variáveis: rows, columns)
# Bibliotecas prontas: math, statistics, collections, itertools, to_float, pearson_r

print(f"Total de registros carregados: {len(rows)} | Colunas: {len(columns)}")

# Detecta automaticamente a primeira coluna numérica disponível
num_cols = [
    c for c in columns
    if sum(1 for r in rows[:20] if to_float(r.get(c)) is not None) >= max(1, len(rows[:20]) * 0.6)
]

if num_cols:
    target = num_cols[-1]
    vals = [v for r in rows if (v := to_float(r.get(target))) is not None]
    media = statistics.mean(vals)
    desvio = statistics.stdev(vals) if len(vals) > 1 else 0.0
    print(f"Variável analisada: {target}")
    print(f"Média = {media:.4f} | Mediana = {statistics.median(vals):.4f} | Desvio Padrão = {desvio:.4f}")

    # Calcula Z-Score e preenche tabela/gráfico de saída
    anomalias = []
    for idx, r in enumerate(rows[:15], start=1):
        v = to_float(r.get(target))
        if v is None:
            continue
        z = (v - media) / desvio if desvio > 0 else 0.0
        anomalias.append({
            "registro": idx,
            "valor": round(v, 3),
            "z_score": round(z, 3),
            "status": "Outlier" if abs(z) >= 2.0 else "Normal",
        })
        result_chart.append({"label": f"#{idx}", "value": round(v, 3)})

    result_table.extend(anomalias)
else:
    print("Nenhuma coluna numérica detectada neste dataset.")
`;

const DEMO_CLINICAL_DATASET: ScientificDataset = {
  id: 'demo_clinical_biomarkers',
  name: 'Ensaio Clínico — Dose & Biomarcadores',
  domain: 'Biomedicina & Farmacologia',
  description:
    'Coorte experimental com 18 observações comparando dosagem (mg), proteína C-reativa, resposta terapêutica e tempo de recuperação.',
  columns: [
    'amostra',
    'grupo',
    'dose_mg',
    'biomarcador_pcr',
    'taxa_resposta_pct',
    'pressao_sistolica',
    'tempo_recuperacao_dias',
  ],
  createdAt: '2026-02-10T10:00:00.000Z',
  rows: [
    { amostra: 'BIO-001', grupo: 'Controle', dose_mg: 5, biomarcador_pcr: 8.4, taxa_resposta_pct: 31.2, pressao_sistolica: 138, tempo_recuperacao_dias: 19 },
    { amostra: 'BIO-002', grupo: 'Controle', dose_mg: 10, biomarcador_pcr: 7.9, taxa_resposta_pct: 36.5, pressao_sistolica: 136, tempo_recuperacao_dias: 18 },
    { amostra: 'BIO-003', grupo: 'Controle', dose_mg: 10, biomarcador_pcr: 7.5, taxa_resposta_pct: 39.1, pressao_sistolica: 134, tempo_recuperacao_dias: 17 },
    { amostra: 'BIO-004', grupo: 'Controle', dose_mg: 15, biomarcador_pcr: 6.8, taxa_resposta_pct: 44.0, pressao_sistolica: 132, tempo_recuperacao_dias: 16 },
    { amostra: 'BIO-005', grupo: 'Controle', dose_mg: 15, biomarcador_pcr: 7.1, taxa_resposta_pct: 42.3, pressao_sistolica: 133, tempo_recuperacao_dias: 16 },
    { amostra: 'BIO-006', grupo: 'Controle', dose_mg: 20, biomarcador_pcr: 6.2, taxa_resposta_pct: 49.8, pressao_sistolica: 129, tempo_recuperacao_dias: 14 },
    { amostra: 'BIO-007', grupo: 'Controle', dose_mg: 20, biomarcador_pcr: 6.0, taxa_resposta_pct: 51.4, pressao_sistolica: 128, tempo_recuperacao_dias: 14 },
    { amostra: 'BIO-008', grupo: 'Tratamento A', dose_mg: 25, biomarcador_pcr: 5.1, taxa_resposta_pct: 58.6, pressao_sistolica: 126, tempo_recuperacao_dias: 12 },
    { amostra: 'BIO-009', grupo: 'Tratamento A', dose_mg: 30, biomarcador_pcr: 4.4, taxa_resposta_pct: 64.9, pressao_sistolica: 124, tempo_recuperacao_dias: 11 },
    { amostra: 'BIO-010', grupo: 'Tratamento A', dose_mg: 35, biomarcador_pcr: 3.9, taxa_resposta_pct: 71.2, pressao_sistolica: 122, tempo_recuperacao_dias: 10 },
    { amostra: 'BIO-011', grupo: 'Tratamento A', dose_mg: 35, biomarcador_pcr: 4.1, taxa_resposta_pct: 69.5, pressao_sistolica: 123, tempo_recuperacao_dias: 10 },
    { amostra: 'BIO-012', grupo: 'Tratamento A', dose_mg: 40, biomarcador_pcr: 3.3, taxa_resposta_pct: 76.8, pressao_sistolica: 120, tempo_recuperacao_dias: 9 },
    { amostra: 'BIO-013', grupo: 'Tratamento A', dose_mg: 45, biomarcador_pcr: 2.9, taxa_resposta_pct: 81.4, pressao_sistolica: 118, tempo_recuperacao_dias: 8 },
    { amostra: 'BIO-014', grupo: 'Tratamento B', dose_mg: 50, biomarcador_pcr: 2.4, taxa_resposta_pct: 86.2, pressao_sistolica: 117, tempo_recuperacao_dias: 7 },
    { amostra: 'BIO-015', grupo: 'Tratamento B', dose_mg: 55, biomarcador_pcr: 2.1, taxa_resposta_pct: 89.7, pressao_sistolica: 116, tempo_recuperacao_dias: 6 },
    { amostra: 'BIO-016', grupo: 'Tratamento B', dose_mg: 60, biomarcador_pcr: 1.8, taxa_resposta_pct: 92.5, pressao_sistolica: 115, tempo_recuperacao_dias: 6 },
    { amostra: 'BIO-017', grupo: 'Tratamento B', dose_mg: 60, biomarcador_pcr: 1.9, taxa_resposta_pct: 91.1, pressao_sistolica: 116, tempo_recuperacao_dias: 6 },
    { amostra: 'BIO-018', grupo: 'Tratamento B', dose_mg: 70, biomarcador_pcr: 1.4, taxa_resposta_pct: 95.8, pressao_sistolica: 114, tempo_recuperacao_dias: 5 },
  ],
};

const DEMO_IOT_DATASET: ScientificDataset = {
  id: 'demo_iot_turbines',
  name: 'Telemetria Industrial — Turbinas IoT',
  domain: 'Engenharia & Sensores',
  description:
    'Leituras de rotação (RPM), temperatura térmica, vibração axial e eficiência energética em três setores produtivos.',
  columns: [
    'sensor_id',
    'setor',
    'rotacao_rpm',
    'temperatura_c',
    'vibracao_mms',
    'consumo_kw',
    'eficiencia_pct',
  ],
  createdAt: '2026-02-12T10:00:00.000Z',
  rows: [
    { sensor_id: 'TRB-101', setor: 'Setor Alfa', rotacao_rpm: 1450, temperatura_c: 61.2, vibracao_mms: 1.4, consumo_kw: 210, eficiencia_pct: 94.1 },
    { sensor_id: 'TRB-102', setor: 'Setor Alfa', rotacao_rpm: 1520, temperatura_c: 63.0, vibracao_mms: 1.6, consumo_kw: 218, eficiencia_pct: 93.4 },
    { sensor_id: 'TRB-103', setor: 'Setor Alfa', rotacao_rpm: 1580, temperatura_c: 65.1, vibracao_mms: 1.8, consumo_kw: 226, eficiencia_pct: 92.6 },
    { sensor_id: 'TRB-104', setor: 'Setor Alfa', rotacao_rpm: 1620, temperatura_c: 66.8, vibracao_mms: 1.9, consumo_kw: 232, eficiencia_pct: 91.8 },
    { sensor_id: 'TRB-105', setor: 'Setor Alfa', rotacao_rpm: 1710, temperatura_c: 70.4, vibracao_mms: 2.3, consumo_kw: 245, eficiencia_pct: 89.9 },
    { sensor_id: 'TRB-201', setor: 'Setor Beta', rotacao_rpm: 1820, temperatura_c: 74.2, vibracao_mms: 2.9, consumo_kw: 262, eficiencia_pct: 87.2 },
    { sensor_id: 'TRB-202', setor: 'Setor Beta', rotacao_rpm: 1890, temperatura_c: 77.5, vibracao_mms: 3.3, consumo_kw: 274, eficiencia_pct: 85.4 },
    { sensor_id: 'TRB-203', setor: 'Setor Beta', rotacao_rpm: 1940, temperatura_c: 79.1, vibracao_mms: 3.6, consumo_kw: 281, eficiencia_pct: 84.0 },
    { sensor_id: 'TRB-204', setor: 'Setor Beta', rotacao_rpm: 2010, temperatura_c: 82.6, vibracao_mms: 4.1, consumo_kw: 295, eficiencia_pct: 81.9 },
    { sensor_id: 'TRB-205', setor: 'Setor Beta', rotacao_rpm: 2080, temperatura_c: 85.0, vibracao_mms: 4.6, consumo_kw: 308, eficiencia_pct: 79.5 },
    { sensor_id: 'TRB-301', setor: 'Setor Gama', rotacao_rpm: 2150, temperatura_c: 88.3, vibracao_mms: 5.2, consumo_kw: 320, eficiencia_pct: 76.8 },
    { sensor_id: 'TRB-302', setor: 'Setor Gama', rotacao_rpm: 2240, temperatura_c: 91.7, vibracao_mms: 5.9, consumo_kw: 334, eficiencia_pct: 74.1 },
    { sensor_id: 'TRB-303', setor: 'Setor Gama', rotacao_rpm: 2310, temperatura_c: 94.5, vibracao_mms: 6.4, consumo_kw: 348, eficiencia_pct: 71.5 },
    { sensor_id: 'TRB-304', setor: 'Setor Gama', rotacao_rpm: 2490, temperatura_c: 103.8, vibracao_mms: 8.7, consumo_kw: 382, eficiencia_pct: 64.2 },
    { sensor_id: 'TRB-305', setor: 'Setor Gama', rotacao_rpm: 1480, temperatura_c: 62.1, vibracao_mms: 1.5, consumo_kw: 214, eficiencia_pct: 93.8 },
  ],
};

export function createBlankCientificaWorkspace(): CientificaWorkspace {
  return {
    datasets: [],
    activeDatasetId: '',
    plsqlScript: `SELECT COUNT(*) AS total_registros FROM dados_cientificos;`,
    notebookCode: DEFAULT_PYTHON_NOTEBOOK,
    updatedAt: new Date().toISOString(),
  };
}

export function createDemoCientificaWorkspace(): CientificaWorkspace {
  return {
    datasets: [DEMO_CLINICAL_DATASET, DEMO_IOT_DATASET],
    activeDatasetId: DEMO_CLINICAL_DATASET.id,
    plsqlScript: DEFAULT_PLSQL_SCRIPT,
    notebookCode: DEFAULT_PYTHON_NOTEBOOK,
    updatedAt: new Date().toISOString(),
  };
}
