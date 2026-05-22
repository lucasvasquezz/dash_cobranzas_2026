/**
 * Reglas de negocio puras del dashboard de Cobranzas.
 *
 * Toda función es deterministica y sin side effects. La fecha "hoy" se inyecta
 * para facilitar testing y mantener la zona horaria de Santiago consistente.
 */

import type {
  AcumuladoBucketRow,
  AcumuladoLeasedResult,
  AseguradoraSiniestro,
  CasoAcumuladoDetalle,
  CasoCritico,
  CasoGarantiaAuditoria,
  CasoSiniestroActivo,
  CasoSiniestroAuditoria,
  CobranzaRow,
  ComunaStat,
  CuotasBucket,
  CuotasBucketStat,
  DataIssue,
  EdadMoraBucket,
  EdadMoraBucketStat,
  EdadMoraMesBucket,
  EstadoContrato,
  EstadoContratoStat,
  EstadoGarantia,
  EstadoGarantiaBucket,
  EstadoGarantiaSimple,
  EtapaCobroStat,
  ExecutiveLoad,
  ExposicionGarantiaStats,
  KPISummary,
  PorEstadoGarantiaStat,
  MoraBucket,
  MoraHorizon,
  MoraMes1Aggregate,
  MoraMes1MonthBuckets,
  MoraMes1Row,
  RecoveryAggregate,
  RecoveryDayPoint,
  RecoveryHorizon,
  RecoveryMonthStats,
  RecoveryRateRow,
  RecoverySubCurveStats,
  RecoveryViewMode,
  SegmentoCobranza,
  SiniestroIncurrenciaBucket,
  SiniestroIncurrenciaCaso,
  SegmentoSiniestro,
  SegmentoStats,
  SemaphoreBucket,
  SemaphoreDistribution,
  SemaphoreStat,
  SiniestroRow,
  SiniestrosExposicionStats,
  SiniestrosKpis,
  TipificacionStat,
  TopDeudor,
} from "./types";
import {
  ETAPAS_COBRO_OFICIALES,
  SIN_ASIGNAR,
  TIPIFICACIONES_OFICIALES,
} from "./types";
import { todayInSantiago } from "./format";

const MS_PER_DAY = 86400 * 1000;
const TIPIFICACIONES_SET: ReadonlySet<string> = new Set(
  TIPIFICACIONES_OFICIALES,
);
const ETAPAS_SET: ReadonlySet<string> = new Set(ETAPAS_COBRO_OFICIALES);

export const CUOTAS_BUCKETS: readonly CuotasBucket[] = [
  "1_cuota",
  "2_3_cuotas",
  "4_6_cuotas",
  "7_mas_cuotas",
] as const;

export const CUOTAS_BUCKET_LABELS: Record<CuotasBucket, string> = {
  "1_cuota": "1 cuota",
  "2_3_cuotas": "2 – 3 cuotas",
  "4_6_cuotas": "4 – 6 cuotas",
  "7_mas_cuotas": "7 + cuotas",
};

export const CUOTAS_BUCKET_DESCRIPTIONS: Record<CuotasBucket, string> = {
  "1_cuota": "Reciente",
  "2_3_cuotas": "Requiere atención",
  "4_6_cuotas": "Crítico",
  "7_mas_cuotas": "Severo",
};

export const EDAD_MORA_BUCKETS: readonly EdadMoraBucket[] = [
  "0_30",
  "31_90",
  "91_180",
  "181_365",
  "365_mas",
] as const;

export const EDAD_MORA_BUCKET_LABELS: Record<EdadMoraBucket, string> = {
  "0_30": "0 – 30 días",
  "31_90": "31 – 90 días",
  "91_180": "91 – 180 días",
  "181_365": "181 – 365 días",
  "365_mas": "> 365 días",
};

// ─── Predicados ─────────────────────────────────────────────────────────────

export function isMoroso(row: CobranzaRow): boolean {
  return row.estado === "Moroso";
}

/** Devuelve los morosos chilenos (foco del dashboard). */
export function filterMorosos(rows: readonly CobranzaRow[]): CobranzaRow[] {
  return rows.filter(isMoroso);
}

// ─── Semáforo ──────────────────────────────────────────────────────────────

/**
 * Días transcurridos desde la última gestión hasta `today`.
 * Devuelve `null` si no hay fecha de gestión registrada.
 *
 * Comparamos solo la parte de fecha (no hora) en UTC para evitar drift por
 * zona horaria.
 */
export function daysSinceLastGestion(
  row: CobranzaRow,
  today: Date = todayInSantiago(),
): number | null {
  if (!row.fechaUltimaGestion) return null;

  const a = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate(),
  );
  const b = Date.UTC(
    row.fechaUltimaGestion.getUTCFullYear(),
    row.fechaUltimaGestion.getUTCMonth(),
    row.fechaUltimaGestion.getUTCDate(),
  );

  const diff = Math.floor((a - b) / MS_PER_DAY);
  return diff < 0 ? 0 : diff;
}

export function semaphoreBucket(days: number | null): SemaphoreBucket {
  if (days === null) return "sin_contactar";
  if (days <= 7) return "verde";
  if (days <= 30) return "amarillo";
  return "rojo";
}

// ─── Ejecutivos ────────────────────────────────────────────────────────────

export function assignedExecutive(row: CobranzaRow): string {
  const e = row.ejecutivoAsignado;
  if (!e || e.trim() === "") return SIN_ASIGNAR;
  return e.trim();
}

// ─── KPIs ──────────────────────────────────────────────────────────────────

export function computeKPIs(rows: readonly CobranzaRow[]): KPISummary {
  const totalContratos = rows.length;
  const morosos = rows.filter(isMoroso);
  const morososActivos = morosos.length;
  const alDia = rows.filter((r) => r.estado === "Al día").length;
  const morososPct =
    totalContratos > 0 ? (morososActivos / totalContratos) * 100 : 0;
  const alDiaPct = totalContratos > 0 ? (alDia / totalContratos) * 100 : 0;
  const deudaTotalMorosa = morosos.reduce(
    (acc, r) => acc + (r.montoDeuda ?? 0),
    0,
  );
  const sinGestion = morosos.filter((r) => !r.fechaUltimaGestion).length;
  const sinGestionPct =
    morososActivos > 0 ? (sinGestion / morososActivos) * 100 : 0;

  return {
    totalContratos,
    alDia,
    alDiaPct,
    morososActivos,
    morososPct,
    deudaTotalMorosa,
    sinGestion,
    sinGestionPct,
  };
}

// ─── Estado de contrato (col L) sobre morosos ──────────────────────────────

/**
 * Agrupa los morosos por estado de contrato de la columna L (LEASED,
 * FINISHED_PROPERLY, etc.). Útil para entender cuántos morosos corresponden
 * a contratos activos y cuántos a contratos ya terminados pero con deuda.
 */
export function computeEstadoContratoStats(
  morosos: readonly CobranzaRow[],
): EstadoContratoStat[] {
  type Accum = { count: number; deuda: number };
  const map = new Map<string, Accum>();

  for (const row of morosos) {
    const key = row.estadoContrato?.trim() || "Sin estado";
    const acc = map.get(key) ?? { count: 0, deuda: 0 };
    acc.count += 1;
    acc.deuda += row.montoDeuda ?? 0;
    map.set(key, acc);
  }

  const total = morosos.length;
  const stats: EstadoContratoStat[] = Array.from(map.entries()).map(
    ([estado, acc]) => ({
      estado,
      count: acc.count,
      pct: total > 0 ? (acc.count / total) * 100 : 0,
      deudaTotal: acc.deuda,
    }),
  );

  stats.sort((a, b) => b.count - a.count);
  return stats;
}

// ─── Distribución del semáforo (sobre morosos) ─────────────────────────────

export function computeSemaphoreDistribution(
  morosos: readonly CobranzaRow[],
  today: Date = todayInSantiago(),
): SemaphoreDistribution {
  const counts: Record<SemaphoreBucket, { count: number; deuda: number }> = {
    verde: { count: 0, deuda: 0 },
    amarillo: { count: 0, deuda: 0 },
    rojo: { count: 0, deuda: 0 },
    sin_contactar: { count: 0, deuda: 0 },
  };

  for (const row of morosos) {
    const bucket = semaphoreBucket(daysSinceLastGestion(row, today));
    counts[bucket].count += 1;
    counts[bucket].deuda += row.montoDeuda ?? 0;
  }

  const total = morosos.length;
  const stat = (bucket: SemaphoreBucket): SemaphoreStat => ({
    bucket,
    count: counts[bucket].count,
    pct: total > 0 ? (counts[bucket].count / total) * 100 : 0,
    deudaTotal: counts[bucket].deuda,
  });

  return [
    stat("verde"),
    stat("amarillo"),
    stat("rojo"),
    stat("sin_contactar"),
  ] as const;
}

// ─── Carga por ejecutivo ───────────────────────────────────────────────────

export function computeExecutiveLoads(
  morosos: readonly CobranzaRow[],
  today: Date = todayInSantiago(),
): ExecutiveLoad[] {
  type Accum = {
    casos: number;
    deudaTotal: number;
    diasAcum: number;
    diasCount: number;
    verdes: number;
    amarillos: number;
    rojos: number;
    sinContactar: number;
  };

  const map = new Map<string, Accum>();

  for (const row of morosos) {
    const key = assignedExecutive(row);
    const acc = map.get(key) ?? {
      casos: 0,
      deudaTotal: 0,
      diasAcum: 0,
      diasCount: 0,
      verdes: 0,
      amarillos: 0,
      rojos: 0,
      sinContactar: 0,
    };

    const days = daysSinceLastGestion(row, today);
    const bucket = semaphoreBucket(days);

    acc.casos += 1;
    acc.deudaTotal += row.montoDeuda ?? 0;

    if (days !== null) {
      acc.diasAcum += days;
      acc.diasCount += 1;
    }

    if (bucket === "verde") acc.verdes += 1;
    else if (bucket === "amarillo") acc.amarillos += 1;
    else if (bucket === "rojo") acc.rojos += 1;
    else acc.sinContactar += 1;

    map.set(key, acc);
  }

  const loads: ExecutiveLoad[] = Array.from(map.entries()).map(
    ([ejecutivo, acc]) => ({
      ejecutivo,
      casos: acc.casos,
      deudaTotal: acc.deudaTotal,
      ticketPromedio: acc.casos > 0 ? acc.deudaTotal / acc.casos : 0,
      promedioDiasSinGestion:
        acc.diasCount > 0 ? acc.diasAcum / acc.diasCount : null,
      verdes: acc.verdes,
      amarillos: acc.amarillos,
      rojos: acc.rojos,
      sinContactar: acc.sinContactar,
    }),
  );

  // Ordenar: ejecutivos reales por casos desc, "Sin asignar" siempre al final.
  loads.sort((a, b) => {
    if (a.ejecutivo === SIN_ASIGNAR) return 1;
    if (b.ejecutivo === SIN_ASIGNAR) return -1;
    return b.casos - a.casos;
  });

  return loads;
}

// ─── Tipificación ──────────────────────────────────────────────────────────

export function computeTipificacionStats(
  morosos: readonly CobranzaRow[],
): TipificacionStat[] {
  type Accum = { count: number; deuda: number };
  const map = new Map<string, Accum>();

  for (const row of morosos) {
    const key = row.tipificacion?.trim() || "Sin tipificar";
    const acc = map.get(key) ?? { count: 0, deuda: 0 };
    acc.count += 1;
    acc.deuda += row.montoDeuda ?? 0;
    map.set(key, acc);
  }

  const total = morosos.length;
  const stats: TipificacionStat[] = Array.from(map.entries()).map(
    ([tipificacion, acc]) => ({
      tipificacion,
      count: acc.count,
      pct: total > 0 ? (acc.count / total) * 100 : 0,
      deudaTotal: acc.deuda,
    }),
  );

  stats.sort((a, b) => b.count - a.count);
  return stats;
}

// ─── Etapa de cobro ────────────────────────────────────────────────────────

export function computeEtapaCobroStats(
  morosos: readonly CobranzaRow[],
): EtapaCobroStat[] {
  const total = morosos.length;
  const counts = new Map<string, number>();

  for (const row of morosos) {
    const raw = row.etapaCobro?.trim();
    const key = raw && ETAPAS_SET.has(raw) ? raw : raw ? raw : "Sin etapa";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const stats: EtapaCobroStat[] = Array.from(counts.entries()).map(
    ([etapa, count]) => ({
      etapa,
      count,
      pct: total > 0 ? (count / total) * 100 : 0,
    }),
  );

  stats.sort((a, b) => b.count - a.count);
  return stats;
}

// ─── Top comunas ───────────────────────────────────────────────────────────

export function computeTopComunas(
  morosos: readonly CobranzaRow[],
  n = 15,
): ComunaStat[] {
  type Accum = { count: number; deuda: number };
  const map = new Map<string, Accum>();

  for (const row of morosos) {
    const key = row.macrozoneName?.trim() || "Sin comuna";
    const acc = map.get(key) ?? { count: 0, deuda: 0 };
    acc.count += 1;
    acc.deuda += row.montoDeuda ?? 0;
    map.set(key, acc);
  }

  const stats: ComunaStat[] = Array.from(map.entries()).map(
    ([comuna, acc]) => ({
      comuna,
      count: acc.count,
      deudaTotal: acc.deuda,
    }),
  );

  stats.sort((a, b) => b.count - a.count);
  return stats.slice(0, n);
}

// ─── Datos sucios ──────────────────────────────────────────────────────────

export function detectDataIssues(rows: readonly CobranzaRow[]): DataIssue[] {
  const issues: DataIssue[] = [];
  const seenContractIds = new Set<string>();

  for (const row of rows) {
    if (seenContractIds.has(row.contractId)) {
      issues.push({
        contractId: row.contractId,
        kind: "contract_id_duplicado",
        field: "contract_id",
        value: row.contractId,
        suggestion: "Revisar duplicado en la planilla CL",
      });
    } else {
      seenContractIds.add(row.contractId);
    }

    if (
      row.tipificacion &&
      row.tipificacion.trim() !== "" &&
      !TIPIFICACIONES_SET.has(row.tipificacion.trim())
    ) {
      issues.push({
        contractId: row.contractId,
        kind: "tipificacion_invalida",
        field: "TIPIFICACIÓN",
        value: row.tipificacion,
        suggestion:
          row.tipificacion.trim().toLowerCase() === "al"
            ? 'Probable typo: cambiar a "Al día"'
            : "Valor fuera del catálogo oficial",
      });
    }

    if (row.etapaCobro && /^\d+$/.test(row.etapaCobro.trim())) {
      issues.push({
        contractId: row.contractId,
        kind: "etapa_cobro_numerica",
        field: "Etapa de cobro",
        value: row.etapaCobro,
        suggestion: "Serial de fecha mal interpretado — revisar celda",
      });
    }

    if (row.montoDeuda !== null && row.montoDeuda < 0) {
      issues.push({
        contractId: row.contractId,
        kind: "monto_negativo",
        field: "monto_deuda",
        value: String(row.montoDeuda),
        suggestion: "Monto adeudado negativo — revisar fuente",
      });
    }
  }

  return issues;
}

// ─── Segmentación por estado de contrato (col L) ───────────────────────────

export function normalizeEstadoContrato(
  raw: string | null | undefined,
): EstadoContrato {
  if (!raw) return "OTHER";
  const v = raw.trim().toUpperCase();
  if (v === "LEASED") return "LEASED";
  if (v === "FINISHED_PROPERLY") return "FINISHED_PROPERLY";
  return "OTHER";
}

export function filterSegmento(
  rows: readonly CobranzaRow[],
  segmento: SegmentoCobranza,
): CobranzaRow[] {
  return rows.filter(
    (r) => isMoroso(r) && normalizeEstadoContrato(r.estadoContrato) === segmento,
  );
}

/** Cuota morosa = 1 canon de arriendo impago. Vence el día 5. */
export function bucketCuotas(z: number | null | undefined): CuotasBucket | null {
  if (z === null || z === undefined || Number.isNaN(z) || z < 1) return null;
  if (z === 1) return "1_cuota";
  if (z <= 3) return "2_3_cuotas";
  if (z <= 6) return "4_6_cuotas";
  return "7_mas_cuotas";
}

/**
 * Número efectivo de cuotas impagas para una fila.
 *
 * Prioridad de fuentes (decisión operativa del equipo Canon Chile):
 *   1. Col Z `cuotas morosas` (`row.cuotasMorosas`) — fuente principal
 *   2. Col AG `atrasos` (`row.atrasos`) — cross-check si Z viene vacía
 *   3. `ceil(deuda / canon)` — inferencia cuando Z y AG faltan ambas
 *
 * Devuelve `null` solo si NINGUNA de las tres fuentes está disponible.
 */
export function effectiveCuotas(row: CobranzaRow): number | null {
  if (
    row.cuotasMorosas !== null &&
    row.cuotasMorosas !== undefined &&
    !Number.isNaN(row.cuotasMorosas) &&
    row.cuotasMorosas >= 1
  ) {
    return row.cuotasMorosas;
  }

  if (
    row.atrasos !== null &&
    row.atrasos !== undefined &&
    !Number.isNaN(row.atrasos) &&
    row.atrasos >= 1
  ) {
    return row.atrasos;
  }

  const deuda = row.montoDeuda;
  const canon = row.valorCanon;
  if (
    deuda !== null &&
    canon !== null &&
    deuda > 0 &&
    canon > 0 &&
    Number.isFinite(deuda) &&
    Number.isFinite(canon)
  ) {
    return Math.max(1, Math.ceil(deuda / canon));
  }

  return null;
}

/** Días entre primer mes moroso (col AA) y "hoy" en Santiago. */
export function edadMoraDias(
  primerMesMoroso: Date | null,
  today: Date = todayInSantiago(),
): number | null {
  if (!primerMesMoroso) return null;
  const a = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate(),
  );
  const b = Date.UTC(
    primerMesMoroso.getUTCFullYear(),
    primerMesMoroso.getUTCMonth(),
    primerMesMoroso.getUTCDate(),
  );
  const diff = Math.floor((a - b) / MS_PER_DAY);
  return diff < 0 ? 0 : diff;
}

export function bucketEdadMora(days: number | null): EdadMoraBucket | null {
  if (days === null || days === undefined || Number.isNaN(days)) return null;
  if (days <= 30) return "0_30";
  if (days <= 90) return "31_90";
  if (days <= 180) return "91_180";
  if (days <= 365) return "181_365";
  return "365_mas";
}

function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

export function computeCuotasDistribution(
  rows: readonly CobranzaRow[],
): CuotasBucketStat[] {
  const total = rows.length;
  const acc: Record<CuotasBucket, { casos: number; deuda: number }> = {
    "1_cuota": { casos: 0, deuda: 0 },
    "2_3_cuotas": { casos: 0, deuda: 0 },
    "4_6_cuotas": { casos: 0, deuda: 0 },
    "7_mas_cuotas": { casos: 0, deuda: 0 },
  };

  for (const row of rows) {
    const bucket = bucketCuotas(effectiveCuotas(row));
    if (!bucket) continue;
    acc[bucket].casos += 1;
    acc[bucket].deuda += row.montoDeuda ?? 0;
  }

  return CUOTAS_BUCKETS.map((bucket) => ({
    bucket,
    casos: acc[bucket].casos,
    pct: total > 0 ? (acc[bucket].casos / total) * 100 : 0,
    deuda: acc[bucket].deuda,
  }));
}

export function computeEdadMoraDistribution(
  rows: readonly CobranzaRow[],
  today: Date = todayInSantiago(),
): EdadMoraBucketStat[] {
  const total = rows.length;
  const acc: Record<EdadMoraBucket, { casos: number; deuda: number }> = {
    "0_30": { casos: 0, deuda: 0 },
    "31_90": { casos: 0, deuda: 0 },
    "91_180": { casos: 0, deuda: 0 },
    "181_365": { casos: 0, deuda: 0 },
    "365_mas": { casos: 0, deuda: 0 },
  };

  for (const row of rows) {
    const edad = edadMoraDias(row.primerMesMoroso, today);
    const bucket = bucketEdadMora(edad);
    if (!bucket) continue;
    acc[bucket].casos += 1;
    acc[bucket].deuda += row.montoDeuda ?? 0;
  }

  return EDAD_MORA_BUCKETS.map((bucket) => ({
    bucket,
    casos: acc[bucket].casos,
    pct: total > 0 ? (acc[bucket].casos / total) * 100 : 0,
    deuda: acc[bucket].deuda,
  }));
}

/**
 * Agregaciones de un segmento (LEASED o FINISHED_PROPERLY) sobre los morosos.
 * Calcula totales, promedios, medianas y distribución por bucket de cuotas.
 */
export function computeSegmentoStats(
  rows: readonly CobranzaRow[],
  segmento: SegmentoCobranza,
  today: Date = todayInSantiago(),
): SegmentoStats {
  const sample = filterSegmento(rows, segmento);
  const casos = sample.length;

  const deudas: number[] = [];
  const cuotas: number[] = [];
  const edades: number[] = [];

  let deudaTotal = 0;
  let multaTotal = 0;
  let deudaMaxima = 0;
  let sinAsignarCasos = 0;
  let sinAsignarDeuda = 0;

  for (const row of sample) {
    const deuda = row.montoDeuda ?? 0;
    const multa = (row.multaPorRetrasos ?? 0) + (row.otrasMultas ?? 0);
    deudas.push(deuda);
    deudaTotal += deuda;
    multaTotal += multa;
    if (deuda > deudaMaxima) deudaMaxima = deuda;

    const cuotasEfectivas = effectiveCuotas(row);
    if (cuotasEfectivas !== null) {
      cuotas.push(cuotasEfectivas);
    }

    const edad = edadMoraDias(row.primerMesMoroso, today);
    if (edad !== null) edades.push(edad);

    if (assignedExecutive(row) === SIN_ASIGNAR) {
      sinAsignarCasos += 1;
      sinAsignarDeuda += deuda;
    }
  }

  const deudaPromedio = casos > 0 ? deudaTotal / casos : 0;
  const deudaMediana = median(deudas);
  const cuotasPromedio =
    cuotas.length > 0
      ? cuotas.reduce((a, b) => a + b, 0) / cuotas.length
      : 0;
  const edadMoraMediana = edades.length > 0 ? median(edades) : null;
  const ratioMultaDeuda = deudaTotal > 0 ? multaTotal / deudaTotal : 0;

  return {
    segmento,
    casos,
    deudaTotal,
    multaTotal,
    deudaPromedio,
    deudaMediana,
    deudaMaxima,
    cuotasPromedio,
    edadMoraMediana,
    sinAsignarCasos,
    sinAsignarDeuda,
    cuotasDistribucion: computeCuotasDistribution(sample),
    ratioMultaDeuda,
  };
}

/**
 * Agrupa todos los casos del segmento por bucket de cuotas, ordenados por
 * deuda descendente. Pensado para drill-down desde la pirámide.
 *
 * Las casos sin bucket (sin AG ni deuda+canon) se omiten — son los mismos que
 * `computeCuotasDistribution` descarta.
 */
export function computeCasosPorBucketCuotas(
  rows: readonly CobranzaRow[],
  segmento: SegmentoCobranza,
  today: Date = todayInSantiago(),
): Record<CuotasBucket, TopDeudor[]> {
  const sample = filterSegmento(rows, segmento);
  const acc: Record<CuotasBucket, TopDeudor[]> = {
    "1_cuota": [],
    "2_3_cuotas": [],
    "4_6_cuotas": [],
    "7_mas_cuotas": [],
  };

  for (const r of sample) {
    const cuotas = effectiveCuotas(r);
    const bucket = bucketCuotas(cuotas);
    if (!bucket) continue;
    acc[bucket].push({
      contractId: r.contractId,
      tenantName: r.tenantName,
      ejecutivo: assignedExecutive(r),
      comuna: r.macrozoneName,
      canon: r.valorCanon,
      cuotas,
      cuotasBucket: bucket,
      deuda: r.montoDeuda ?? 0,
      multa: (r.multaPorRetrasos ?? 0) + (r.otrasMultas ?? 0),
      edadMoraDias: edadMoraDias(r.primerMesMoroso, today),
      linkKustomer: r.linkKustomer,
    });
  }

  for (const bucket of CUOTAS_BUCKETS) {
    acc[bucket].sort((a, b) => b.deuda - a.deuda);
  }

  return acc;
}

/** Top N deudores de un segmento por monto de deuda. */
export function computeTopDeudores(
  rows: readonly CobranzaRow[],
  segmento: SegmentoCobranza,
  n = 20,
  today: Date = todayInSantiago(),
): TopDeudor[] {
  const sample = filterSegmento(rows, segmento);
  return [...sample]
    .sort((a, b) => (b.montoDeuda ?? 0) - (a.montoDeuda ?? 0))
    .slice(0, n)
    .map((r) => {
      const cuotas = effectiveCuotas(r);
      return {
        contractId: r.contractId,
        tenantName: r.tenantName,
        ejecutivo: assignedExecutive(r),
        comuna: r.macrozoneName,
        canon: r.valorCanon,
        cuotas,
        cuotasBucket: bucketCuotas(cuotas),
        deuda: r.montoDeuda ?? 0,
        multa: (r.multaPorRetrasos ?? 0) + (r.otrasMultas ?? 0),
        edadMoraDias: edadMoraDias(r.primerMesMoroso, today),
        linkKustomer: r.linkKustomer,
      };
    });
}

/**
 * Carga por ejecutivo discriminada por segmento.
 * Devuelve para cada ejecutivo el detalle de casos y deuda en cada segmento.
 */
export interface ExecutiveBySegmento {
  ejecutivo: string;
  leasedCasos: number;
  leasedDeuda: number;
  finishedCasos: number;
  finishedDeuda: number;
  otherCasos: number;
  otherDeuda: number;
  totalCasos: number;
  totalDeuda: number;
}

export function computeExecutiveLoadsBySegmento(
  rows: readonly CobranzaRow[],
): ExecutiveBySegmento[] {
  const morosos = filterMorosos(rows);
  const map = new Map<string, ExecutiveBySegmento>();

  for (const row of morosos) {
    const key = assignedExecutive(row);
    const segmento = normalizeEstadoContrato(row.estadoContrato);
    const deuda = row.montoDeuda ?? 0;

    const acc = map.get(key) ?? {
      ejecutivo: key,
      leasedCasos: 0,
      leasedDeuda: 0,
      finishedCasos: 0,
      finishedDeuda: 0,
      otherCasos: 0,
      otherDeuda: 0,
      totalCasos: 0,
      totalDeuda: 0,
    };

    if (segmento === "LEASED") {
      acc.leasedCasos += 1;
      acc.leasedDeuda += deuda;
    } else if (segmento === "FINISHED_PROPERLY") {
      acc.finishedCasos += 1;
      acc.finishedDeuda += deuda;
    } else {
      acc.otherCasos += 1;
      acc.otherDeuda += deuda;
    }

    acc.totalCasos += 1;
    acc.totalDeuda += deuda;
    map.set(key, acc);
  }

  const result = Array.from(map.values());
  result.sort((a, b) => {
    if (a.ejecutivo === SIN_ASIGNAR) return 1;
    if (b.ejecutivo === SIN_ASIGNAR) return -1;
    return b.totalCasos - a.totalCasos;
  });
  return result;
}

/** Top comunas con split LEASED/FINISHED para apilar en chart. */
export interface ComunaBySegmento {
  comuna: string;
  leasedCasos: number;
  leasedDeuda: number;
  finishedCasos: number;
  finishedDeuda: number;
  totalCasos: number;
  totalDeuda: number;
}

export function computeTopComunasBySegmento(
  rows: readonly CobranzaRow[],
  n = 10,
): ComunaBySegmento[] {
  const morosos = filterMorosos(rows);
  const map = new Map<string, ComunaBySegmento>();

  for (const row of morosos) {
    const key = row.macrozoneName?.trim() || "Sin comuna";
    const segmento = normalizeEstadoContrato(row.estadoContrato);
    const deuda = row.montoDeuda ?? 0;

    const acc = map.get(key) ?? {
      comuna: key,
      leasedCasos: 0,
      leasedDeuda: 0,
      finishedCasos: 0,
      finishedDeuda: 0,
      totalCasos: 0,
      totalDeuda: 0,
    };

    if (segmento === "LEASED") {
      acc.leasedCasos += 1;
      acc.leasedDeuda += deuda;
    } else if (segmento === "FINISHED_PROPERLY") {
      acc.finishedCasos += 1;
      acc.finishedDeuda += deuda;
    }

    acc.totalCasos += 1;
    acc.totalDeuda += deuda;
    map.set(key, acc);
  }

  return Array.from(map.values())
    .sort((a, b) => b.totalCasos - a.totalCasos)
    .slice(0, n);
}

// ─── Exposición a garantía (cols AT · AU vs Z · P) ─────────────────────────

export const ESTADOS_GARANTIA: readonly EstadoGarantia[] = [
  "GARANTIA_INDEFINIDA",
  "SIN_GARANTIA",
  "CON_MARGEN",
  "AGOTADA",
  "EXCEDIDA",
] as const;

export const ESTADO_GARANTIA_LABELS: Record<EstadoGarantia, string> = {
  GARANTIA_INDEFINIDA: "Garantía indefinida",
  SIN_GARANTIA: "Sin garantía",
  CON_MARGEN: "Con margen",
  AGOTADA: "Agotada",
  EXCEDIDA: "Excedida",
};

export const ESTADO_GARANTIA_COLORS: Record<EstadoGarantia, string> = {
  GARANTIA_INDEFINIDA: "#888780",
  SIN_GARANTIA: "#EF9F27",
  CON_MARGEN: "#97C459",
  AGOTADA: "#D85A30",
  EXCEDIDA: "#A32D2D",
};

export const ESTADO_GARANTIA_DESCRIPTIONS: Record<EstadoGarantia, string> = {
  GARANTIA_INDEFINIDA: "AU vacío · auditar",
  SIN_GARANTIA: "AU = 0 explícito",
  CON_MARGEN: "Z < AU · cobertura disponible",
  AGOTADA: "Z = AU · límite exacto",
  EXCEDIDA: "Z > AU · pérdida certera",
};

const SIN_ASEGURADORA = "Sin aseguradora" as const;

function normalizeAseguradora(raw: string | null | undefined): string {
  if (!raw) return SIN_ASEGURADORA;
  const trimmed = raw.trim();
  return trimmed === "" ? SIN_ASEGURADORA : trimmed;
}

/**
 * Clasifica un caso según su cobertura por aseguradora.
 *
 * - `GARANTIA_INDEFINIDA`: AU vacío (dato faltante)
 * - `SIN_GARANTIA`: AU = 0 (decisión explícita sin cobertura)
 * - `CON_MARGEN`: AU > 0 y Z < AU (cobertura disponible)
 * - `AGOTADA`: Z = AU (consumió toda la garantía)
 * - `EXCEDIDA`: Z > AU (excedió el límite)
 */
export function clasificarGarantia(
  cuotasMorosas: number | null,
  mesesGarantizados: number | null,
): EstadoGarantia {
  if (mesesGarantizados === null || mesesGarantizados === undefined) {
    return "GARANTIA_INDEFINIDA";
  }
  if (mesesGarantizados === 0) {
    return "SIN_GARANTIA";
  }
  const z = cuotasMorosas ?? 0;
  if (z > mesesGarantizados) return "EXCEDIDA";
  if (z === mesesGarantizados) return "AGOTADA";
  return "CON_MARGEN";
}

/** Monto ya cubierto por la garantía hasta hoy: `P × min(Z, AU)`. */
export function montoCubiertoPorGarantia(
  canon: number | null,
  cuotasMorosas: number | null,
  mesesGarantizados: number | null,
): number {
  if (!canon || !mesesGarantizados) return 0;
  const z = cuotasMorosas ?? 0;
  return canon * Math.min(z, mesesGarantizados);
}

/**
 * Monto "en la calle" para un caso (dinero que Houm absorbe):
 * - INDEFINIDA / SIN_GARANTIA → toda la deuda
 * - EXCEDIDA → `P × (Z - AU)` (solo lo que excedió)
 * - resto → 0
 */
export function montoDescubiertoPorCaso(
  canon: number | null,
  cuotasMorosas: number | null,
  mesesGarantizados: number | null,
  montoDeuda: number | null,
  estado: EstadoGarantia,
): number {
  if (estado === "GARANTIA_INDEFINIDA" || estado === "SIN_GARANTIA") {
    return montoDeuda ?? 0;
  }
  if (estado === "EXCEDIDA" && canon && mesesGarantizados) {
    const z = cuotasMorosas ?? 0;
    return canon * Math.max(0, z - mesesGarantizados);
  }
  return 0;
}

/** Cobertura aún disponible (no usada): `P × max(0, AU - Z)`. */
export function margenCoberturaDisponible(
  canon: number | null,
  cuotasMorosas: number | null,
  mesesGarantizados: number | null,
): number {
  if (!canon || !mesesGarantizados) return 0;
  const z = cuotasMorosas ?? 0;
  return canon * Math.max(0, mesesGarantizados - z);
}

function emptyEstadoBucket(): EstadoGarantiaBucket {
  return {
    casos: 0,
    deuda: 0,
    cubierto: 0,
    descubierto: 0,
    margen: 0,
    aseguradoras: {},
  };
}

/**
 * Calcula la exposición a garantía agregada para un segmento.
 *
 * Recorre los morosos del segmento, clasifica cada caso y suma los flujos
 * cubierto / descubierto / margen. "Dinero en la calle" es la suma de
 * `descubierto` a través de los 5 estados.
 */
export function computeExposicionGarantia(
  rows: readonly CobranzaRow[],
  segmento: SegmentoCobranza,
): ExposicionGarantiaStats {
  const sample = filterSegmento(rows, segmento);

  const porEstado: Record<EstadoGarantia, EstadoGarantiaBucket> = {
    GARANTIA_INDEFINIDA: emptyEstadoBucket(),
    SIN_GARANTIA: emptyEstadoBucket(),
    CON_MARGEN: emptyEstadoBucket(),
    AGOTADA: emptyEstadoBucket(),
    EXCEDIDA: emptyEstadoBucket(),
  };
  const aseguradorasTotal: Record<string, number> = {};

  let totalDeuda = 0;
  let totalCubierto = 0;
  let totalDescubierto = 0;
  let totalMargen = 0;

  for (const row of sample) {
    const estado = clasificarGarantia(row.cuotasMorosas, row.mesesGarantizados);
    const deuda = row.montoDeuda ?? 0;
    const cubierto = montoCubiertoPorGarantia(
      row.valorCanon,
      row.cuotasMorosas,
      row.mesesGarantizados,
    );
    const descubierto = montoDescubiertoPorCaso(
      row.valorCanon,
      row.cuotasMorosas,
      row.mesesGarantizados,
      row.montoDeuda,
      estado,
    );
    const margen = margenCoberturaDisponible(
      row.valorCanon,
      row.cuotasMorosas,
      row.mesesGarantizados,
    );
    const aseguradora = normalizeAseguradora(row.companiaSeguros);

    const bucket = porEstado[estado];
    bucket.casos += 1;
    bucket.deuda += deuda;
    bucket.cubierto += cubierto;
    bucket.descubierto += descubierto;
    bucket.margen += margen;
    bucket.aseguradoras[aseguradora] =
      (bucket.aseguradoras[aseguradora] ?? 0) + 1;

    aseguradorasTotal[aseguradora] = (aseguradorasTotal[aseguradora] ?? 0) + 1;

    totalDeuda += deuda;
    totalCubierto += cubierto;
    totalDescubierto += descubierto;
    totalMargen += margen;
  }

  return {
    segmento,
    totalCasos: sample.length,
    totalDeuda,
    porEstado,
    totales: {
      cubierto: totalCubierto,
      descubierto: totalDescubierto,
      margen: totalMargen,
    },
    aseguradoras: aseguradorasTotal,
  };
}

function rowToCasoGarantia(
  row: CobranzaRow,
  today: Date,
): CasoGarantiaAuditoria {
  const estado = clasificarGarantia(row.cuotasMorosas, row.mesesGarantizados);
  const z = row.cuotasMorosas ?? null;
  const au = row.mesesGarantizados ?? null;
  const cuotasExcedentes =
    z !== null && au !== null && au >= 0 ? Math.max(0, z - au) : null;
  const montoExcedente =
    estado === "EXCEDIDA" && row.valorCanon && au !== null && z !== null
      ? row.valorCanon * Math.max(0, z - au)
      : 0;

  return {
    contractId: row.contractId,
    tenantName: row.tenantName,
    comuna: row.macrozoneName,
    segmento: normalizeEstadoContrato(row.estadoContrato),
    aseguradora: row.companiaSeguros,
    mesesGarantizados: au,
    cuotasMorosas: z,
    cuotasExcedentes,
    montoExcedente,
    canon: row.valorCanon,
    deuda: row.montoDeuda ?? 0,
    ejecutivo: assignedExecutive(row),
    edadMoraDias: edadMoraDias(row.primerMesMoroso, today),
    estado,
    linkKustomer: row.linkKustomer,
  };
}

/**
 * Proyecta los casos morosos cuyo estado de garantía es `GARANTIA_INDEFINIDA`.
 * Ordenados por deuda desc.
 */
export function computeCasosGarantiaIndefinida(
  rows: readonly CobranzaRow[],
  today: Date = todayInSantiago(),
): CasoGarantiaAuditoria[] {
  return filterMorosos(rows)
    .map((r) => rowToCasoGarantia(r, today))
    .filter((c) => c.estado === "GARANTIA_INDEFINIDA")
    .sort((a, b) => b.deuda - a.deuda);
}

/**
 * Proyecta los casos críticos para finanzas (garantía consumida o excedida).
 * Ordenados por monto excedente desc (y deuda como desempate).
 */
export function computeCasosGarantiaCritica(
  rows: readonly CobranzaRow[],
  today: Date = todayInSantiago(),
): CasoGarantiaAuditoria[] {
  return filterMorosos(rows)
    .map((r) => rowToCasoGarantia(r, today))
    .filter((c) => c.estado === "EXCEDIDA" || c.estado === "AGOTADA")
    .sort((a, b) => {
      if (b.montoExcedente !== a.montoExcedente) {
        return b.montoExcedente - a.montoExcedente;
      }
      return b.deuda - a.deuda;
    });
}

// ─── Casos críticos ────────────────────────────────────────────────────────

const CASO_CRITICO_MIN_MONTO = 1_000_000;
const CASO_CRITICO_MIN_DIAS = 30;

/**
 * Default: morosos con (días sin gestión > 30 OR sin gestión registrada)
 * AND monto adeudado > $1.000.000 CLP.
 */
export function isCasoCritico(
  row: CobranzaRow,
  today: Date = todayInSantiago(),
): boolean {
  if (!isMoroso(row)) return false;

  const monto = row.montoDeuda ?? 0;
  if (monto <= CASO_CRITICO_MIN_MONTO) return false;

  const days = daysSinceLastGestion(row, today);
  if (days === null) return true;
  return days > CASO_CRITICO_MIN_DIAS;
}

function rowToCaso(r: CobranzaRow, today: Date): CasoCritico {
  const days = daysSinceLastGestion(r, today);
  const multa = (r.multaPorRetrasos ?? 0) + (r.otrasMultas ?? 0);
  const cuotas = effectiveCuotas(r);
  return {
    contractId: r.contractId,
    ejecutivo: assignedExecutive(r),
    comuna: r.macrozoneName,
    tenantName: r.tenantName,
    canon: r.valorCanon,
    deuda: r.montoDeuda ?? 0,
    multa,
    cuotasVencidas: cuotas,
    cuotasBucket: bucketCuotas(cuotas),
    diasSinGestion: days,
    bucket: semaphoreBucket(days),
    segmento: normalizeEstadoContrato(r.estadoContrato),
    edadMoraDias: edadMoraDias(r.primerMesMoroso, today),
    tipificacion: r.tipificacion,
    linkKustomer: r.linkKustomer,
  };
}

export function computeCasosCriticos(
  rows: readonly CobranzaRow[],
  today: Date = todayInSantiago(),
): CasoCritico[] {
  return rows.filter((r) => isCasoCritico(r, today)).map((r) => rowToCaso(r, today));
}

/**
 * Proyecta TODOS los morosos a `CasoCritico` (la tabla cliente aplica sus
 * propios filtros sobre la lista completa para permitir búsqueda/sort).
 */
export function projectMorososAsCasos(
  rows: readonly CobranzaRow[],
  today: Date = todayInSantiago(),
): CasoCritico[] {
  return filterMorosos(rows).map((r) => rowToCaso(r, today));
}

// ─── Acumulado de casos deudores LEASED (pestaña Metabase) ─────────────────

export const EDAD_MORA_MES_BUCKETS_ORDEN: readonly EdadMoraMesBucket[] = [
  "Mes 1",
  "Mes 2",
  "Mes 3",
  "Mes 4-6",
  "Mes 7-12",
] as const;

export const EDAD_MORA_MES_BUCKETS_LABELS: Record<EdadMoraMesBucket, string> = {
  "Mes 1": "Mes 1 (actual)",
  "Mes 2": "Mes 2",
  "Mes 3": "Mes 3",
  "Mes 4-6": "Mes 4-6",
  "Mes 7-12": "Mes 7-12",
  "Sin AA": "Sin fecha",
};

export const EDAD_MORA_MES_BUCKETS_DESCRIPCIONES: Record<
  EdadMoraMesBucket,
  string
> = {
  "Mes 1": "Entró a morosidad este mes",
  "Mes 2": "Entró el mes pasado",
  "Mes 3": "Hace 3 meses",
  "Mes 4-6": "Morosos de mediano plazo",
  "Mes 7-12": "Morosos crónicos",
  "Sin AA": "Sin fecha de inicio de mora",
};

export const ESTADO_GARANTIA_SIMPLE_LABELS: Record<EstadoGarantiaSimple, string> = {
  CON_GARANTIA: "Con garantía",
  SIN_GARANTIA: "Sin garantía",
  INDEFINIDA: "Garantía indefinida",
};

export const ESTADO_GARANTIA_SIMPLE_COLORS: Record<EstadoGarantiaSimple, string> = {
  CON_GARANTIA: "#97C459",
  SIN_GARANTIA: "#EF9F27",
  INDEFINIDA: "#888780",
};

export const ESTADOS_GARANTIA_SIMPLE: readonly EstadoGarantiaSimple[] = [
  "CON_GARANTIA",
  "SIN_GARANTIA",
  "INDEFINIDA",
] as const;

/**
 * Meses calendario entre el primer mes moroso (col AA) y hoy.
 *
 * Cuenta el mes actual como Mes 1: `(yh - ya) × 12 + (mh - ma) + 1`. Devuelve
 * `null` solo si AA viene vacía o inválida.
 */
export function edadMoraMeses(
  primerMesMoroso: Date | null,
  today: Date = todayInSantiago(),
): number | null {
  if (!primerMesMoroso) return null;
  const diff =
    (today.getUTCFullYear() - primerMesMoroso.getUTCFullYear()) * 12 +
    (today.getUTCMonth() - primerMesMoroso.getUTCMonth()) +
    1;
  return diff < 1 ? 1 : diff;
}

/**
 * Bucket de edad de mora en meses calendario.
 * Si AA está vacía retorna `"Sin AA"` y queda fuera del orden visible.
 */
export function edadMoraMesBucket(
  primerMesMoroso: Date | null,
  today: Date = todayInSantiago(),
): EdadMoraMesBucket {
  const m = edadMoraMeses(primerMesMoroso, today);
  if (m === null) return "Sin AA";
  if (m <= 1) return "Mes 1";
  if (m === 2) return "Mes 2";
  if (m === 3) return "Mes 3";
  if (m <= 6) return "Mes 4-6";
  return "Mes 7-12";
}

/**
 * Estado de garantía simplificado a 3 valores.
 *
 * - `CON_GARANTIA`: AU > 0 (cualquier valor positivo en meses garantizados)
 * - `SIN_GARANTIA`: AU = 0 (decisión explícita)
 * - `INDEFINIDA`: AU vacío (dato faltante)
 */
export function estadoGarantiaSimple(
  mesesGarantizados: number | null,
): EstadoGarantiaSimple {
  if (mesesGarantizados === null || mesesGarantizados === undefined) {
    return "INDEFINIDA";
  }
  if (mesesGarantizados === 0) return "SIN_GARANTIA";
  return "CON_GARANTIA";
}

function emptyAcumuladoBucket(
  bucket: EdadMoraMesBucket,
): AcumuladoBucketRow {
  return {
    bucket,
    totalCasos: 0,
    pctDelTotal: 0,
    porGarantia: {
      CON_GARANTIA: { casos: 0, deuda: 0 },
      SIN_GARANTIA: { casos: 0, deuda: 0 },
      INDEFINIDA: { casos: 0, deuda: 0 },
    },
  };
}

/**
 * Agrega el acumulado de morosos LEASED por bucket de edad de mora.
 *
 * Universo: filas con estado morosidad = Moroso y estado contrato = LEASED.
 * El filtro de país Chile ya se aplicó al leer la planilla.
 *
 * Ojo: la edad se calcula desde col AA, no desde col Z. Ver SKILL.md.
 */
export function computeAcumuladoLeased(
  rows: readonly CobranzaRow[],
  today: Date = todayInSantiago(),
): AcumuladoLeasedResult {
  const universo = filterSegmento(rows, "LEASED");

  const buckets = new Map<EdadMoraMesBucket, AcumuladoBucketRow>();
  for (const b of EDAD_MORA_MES_BUCKETS_ORDEN) {
    buckets.set(b, emptyAcumuladoBucket(b));
  }
  buckets.set("Sin AA", emptyAcumuladoBucket("Sin AA"));

  let totalDeuda = 0;

  for (const row of universo) {
    const bucket = edadMoraMesBucket(row.primerMesMoroso, today);
    const garantia = estadoGarantiaSimple(row.mesesGarantizados);
    const deuda = row.montoDeuda ?? 0;

    const entry = buckets.get(bucket);
    if (!entry) continue;
    entry.totalCasos += 1;
    entry.porGarantia[garantia].casos += 1;
    entry.porGarantia[garantia].deuda += deuda;
    totalDeuda += deuda;
  }

  const totalLeasedMorosos = universo.length;
  const result = EDAD_MORA_MES_BUCKETS_ORDEN.map((b) => {
    const entry = buckets.get(b);
    if (!entry) return emptyAcumuladoBucket(b);
    entry.pctDelTotal =
      totalLeasedMorosos > 0
        ? (entry.totalCasos / totalLeasedMorosos) * 100
        : 0;
    return entry;
  });

  // Si hay casos sin AA, los agregamos al final del array para inspección
  const sinAA = buckets.get("Sin AA");
  if (sinAA && sinAA.totalCasos > 0) {
    sinAA.pctDelTotal =
      totalLeasedMorosos > 0
        ? (sinAA.totalCasos / totalLeasedMorosos) * 100
        : 0;
    result.push(sinAA);
  }

  return {
    totalLeasedMorosos,
    totalDeuda,
    buckets: result,
  };
}

/**
 * Proyecta todos los morosos LEASED a `CasoAcumuladoDetalle[]` para alimentar
 * la tabla del Dialog desde el server. El cliente filtra por bucket / garantía.
 */
export function projectCasosAcumuladoLeased(
  rows: readonly CobranzaRow[],
  today: Date = todayInSantiago(),
): CasoAcumuladoDetalle[] {
  return filterSegmento(rows, "LEASED")
    .map((r) => {
      const bucket = edadMoraMesBucket(r.primerMesMoroso, today);
      return {
        contractId: r.contractId,
        tenantName: r.tenantName,
        comuna: r.macrozoneName,
        canon: r.valorCanon,
        cuotasMorosas: r.cuotasMorosas,
        edadMoraMeses: edadMoraMeses(r.primerMesMoroso, today),
        deuda: r.montoDeuda ?? 0,
        aseguradora: r.companiaSeguros,
        mesesGarantizados: r.mesesGarantizados,
        garantiaSimple: estadoGarantiaSimple(r.mesesGarantizados),
        ejecutivo: assignedExecutive(r),
        linkKustomer: r.linkKustomer,
        bucket,
      };
    })
    .sort((a, b) => b.deuda - a.deuda);
}

// ─── Pestaña Siniestros · helpers ────────────────────────────────────────────

/**
 * Devuelve el ejecutivo de un siniestro o `"Sin asignar"` si viene vacío.
 * Análogo a `assignedExecutive` pero para `SiniestroRow`.
 */
export function siniestroExecutive(row: SiniestroRow): string {
  return row.ejecutivo?.trim() || "Sin asignar";
}

/** Filtra defensivamente por país Chile (el reader ya lo hace, pero por si acaso). */
export function filterSiniestrosChile(
  rows: readonly SiniestroRow[],
): SiniestroRow[] {
  return rows.filter((r) => r.pais === "Chile");
}

/**
 * Clasifica un siniestro en un segmento focal de la pestaña.
 *
 * - `SINIESTRO_ACTIVO_LEASED`: H='Siniestros' AND K='LEASED'
 * - `SINIESTRO_FINALIZADO_FINISHED`: H='Finalizado' AND K='FINISHED_PROPERLY'
 *
 * Cualquier otra combinación (Moroso, Al día, etc.) cae fuera del foco.
 */
export function segmentoSiniestro(
  row: SiniestroRow,
): SegmentoSiniestro | null {
  if (
    row.estadoSiniestro === "Siniestros" &&
    row.estadoContrato === "LEASED"
  ) {
    return "SINIESTRO_ACTIVO_LEASED";
  }
  if (
    row.estadoSiniestro === "Finalizado" &&
    row.estadoContrato === "FINISHED_PROPERLY"
  ) {
    return "SINIESTRO_FINALIZADO_FINISHED";
  }
  return null;
}

function emptyPorEstadoGarantia(): Record<EstadoGarantia, PorEstadoGarantiaStat> {
  return {
    GARANTIA_INDEFINIDA: { casos: 0, deuda: 0, cubierto: 0, descubierto: 0 },
    SIN_GARANTIA: { casos: 0, deuda: 0, cubierto: 0, descubierto: 0 },
    CON_MARGEN: { casos: 0, deuda: 0, cubierto: 0, descubierto: 0 },
    AGOTADA: { casos: 0, deuda: 0, cubierto: 0, descubierto: 0 },
    EXCEDIDA: { casos: 0, deuda: 0, cubierto: 0, descubierto: 0 },
  };
}

/**
 * Calcula la exposición a garantía de los siniestros de un segmento dado.
 *
 * Reutiliza `clasificarGarantia`, `montoCubiertoPorGarantia` y
 * `montoDescubiertoPorCaso` del módulo de cobranzas (la lógica de 5 estados es
 * idéntica). Dinero en la calle = Σ descubierto.
 */
export function computeSiniestrosExposicion(
  rows: readonly SiniestroRow[],
  segmento: SegmentoSiniestro,
): SiniestrosExposicionStats {
  const universo = rows.filter((r) => segmentoSiniestro(r) === segmento);

  const porEstadoGarantia = emptyPorEstadoGarantia();
  let totalDeuda = 0;
  let totalMulta = 0;
  let totalCubierto = 0;
  let dineroEnLaCalle = 0;
  let cuotasSum = 0;
  let cuotasCount = 0;

  for (const row of universo) {
    const estado = clasificarGarantia(
      row.cuotasMorosas,
      row.mesesGarantizados,
    );
    const cubierto = montoCubiertoPorGarantia(
      row.canon,
      row.cuotasMorosas,
      row.mesesGarantizados,
    );
    const descubierto = montoDescubiertoPorCaso(
      row.canon,
      row.cuotasMorosas,
      row.mesesGarantizados,
      row.montoDeuda,
      estado,
    );

    const deuda = row.montoDeuda ?? 0;
    const multa = row.multa ?? 0;

    porEstadoGarantia[estado].casos += 1;
    porEstadoGarantia[estado].deuda += deuda;
    porEstadoGarantia[estado].cubierto += cubierto;
    porEstadoGarantia[estado].descubierto += descubierto;

    totalDeuda += deuda;
    totalMulta += multa;
    totalCubierto += cubierto;
    dineroEnLaCalle += descubierto;

    if (row.cuotasMorosas !== null && row.cuotasMorosas > 0) {
      cuotasSum += row.cuotasMorosas;
      cuotasCount += 1;
    }
  }

  return {
    segmento,
    totalCasos: universo.length,
    totalDeuda,
    totalMulta,
    cuotasPromedio: cuotasCount > 0 ? cuotasSum / cuotasCount : 0,
    porEstadoGarantia,
    dineroEnLaCalle,
    totalCubierto,
  };
}

/**
 * Composición global de la planilla Siniestros (cards superiores + chips).
 *
 * Devuelve conteos por estado siniestro × contrato y por aseguradora.
 */
export function computeSiniestrosKpis(
  rows: readonly SiniestroRow[],
): SiniestrosKpis {
  const activosLeased = { casos: 0, deuda: 0, multa: 0 };
  const activosFinished = { casos: 0, deuda: 0, multa: 0 };
  const finalizados = { casos: 0, deuda: 0, multa: 0 };
  const transicion = { morosos: 0, alDia: 0, deudaMorosos: 0 };
  const porAseguradora: Record<
    AseguradoraSiniestro | "SIN_ASEGURADORA",
    number
  > = {
    Avla: 0,
    Houm: 0,
    SIN_ASEGURADORA: 0,
  };

  for (const row of rows) {
    const deuda = row.montoDeuda ?? 0;
    const multa = row.multa ?? 0;

    if (row.estadoSiniestro === "Siniestros") {
      if (row.estadoContrato === "LEASED") {
        activosLeased.casos += 1;
        activosLeased.deuda += deuda;
        activosLeased.multa += multa;
      } else if (row.estadoContrato === "FINISHED_PROPERLY") {
        activosFinished.casos += 1;
        activosFinished.deuda += deuda;
        activosFinished.multa += multa;
      }
    } else if (row.estadoSiniestro === "Finalizado") {
      finalizados.casos += 1;
      finalizados.deuda += deuda;
      finalizados.multa += multa;
    } else if (row.estadoSiniestro === "Moroso") {
      transicion.morosos += 1;
      transicion.deudaMorosos += deuda;
    } else if (row.estadoSiniestro === "Al día") {
      transicion.alDia += 1;
    }

    if (row.aseguradora === "Avla") porAseguradora.Avla += 1;
    else if (row.aseguradora === "Houm") porAseguradora.Houm += 1;
    else porAseguradora.SIN_ASEGURADORA += 1;
  }

  return {
    activosLeased,
    activosFinished,
    finalizados,
    transicion,
    porAseguradora,
    totalChile: rows.length,
  };
}

/**
 * Proyecta los casos de siniestros a `CasoSiniestroAuditoria` para los
 * dialogs de auditoría.
 *
 * - `variant = 'indefinida'`: incluye todos los casos `GARANTIA_INDEFINIDA`
 *   (de ambos segmentos), ordenados por deuda DESC.
 * - `variant = 'critica'`: incluye `EXCEDIDA` + `AGOTADA`, ordenados por
 *   `montoExcedente` DESC.
 */
export function projectCasosSiniestroAuditoria(
  rows: readonly SiniestroRow[],
  variant: "indefinida" | "critica",
): CasoSiniestroAuditoria[] {
  const result: CasoSiniestroAuditoria[] = [];

  for (const row of rows) {
    const segmento = segmentoSiniestro(row);
    if (!segmento) continue;

    const estado = clasificarGarantia(
      row.cuotasMorosas,
      row.mesesGarantizados,
    );

    const incluir =
      variant === "indefinida"
        ? estado === "GARANTIA_INDEFINIDA"
        : estado === "EXCEDIDA" || estado === "AGOTADA";

    if (!incluir) continue;

    const z = row.cuotasMorosas ?? 0;
    const au = row.mesesGarantizados ?? 0;
    const cuotasExcedentes =
      estado === "EXCEDIDA"
        ? Math.max(0, z - au)
        : estado === "AGOTADA"
          ? 0
          : null;
    const montoExcedente = montoDescubiertoPorCaso(
      row.canon,
      row.cuotasMorosas,
      row.mesesGarantizados,
      row.montoDeuda,
      estado,
    );

    result.push({
      contractId: row.contractId,
      tenantName: row.tenantName,
      comuna: row.comuna,
      ejecutivo: siniestroExecutive(row),
      segmento,
      estadoGarantia: estado,
      canon: row.canon,
      cuotasMorosas: row.cuotasMorosas,
      deuda: row.montoDeuda ?? 0,
      multa: row.multa ?? 0,
      aseguradora: row.aseguradora,
      mesesGarantizados: row.mesesGarantizados,
      cuotasExcedentes,
      montoExcedente,
      tipoSiniestro: row.tipoSiniestro,
      etapaSiniestro: row.etapaSiniestro,
      linkKustomer: row.linkKustomer,
    });
  }

  if (variant === "critica") {
    result.sort((a, b) => b.montoExcedente - a.montoExcedente);
  } else {
    result.sort((a, b) => b.deuda - a.deuda);
  }
  return result;
}

/**
 * Proyecta los siniestros activos (H='Siniestros', cualquier contrato) para la
 * tabla operacional. Incluye ambos segmentos vigentes para gestión diaria.
 */
export function projectSiniestrosActivos(
  rows: readonly SiniestroRow[],
): CasoSiniestroActivo[] {
  const result: CasoSiniestroActivo[] = [];
  for (const row of rows) {
    if (row.estadoSiniestro !== "Siniestros") continue;
    const segmento = segmentoSiniestro(row);
    // Solo los que caen en un segmento focal (LEASED + FINISHED_PROPERLY).
    // En la práctica son 42 + 1 = 43 casos según el universo de Mayo 2026.
    if (!segmento) continue;
    const estado = clasificarGarantia(
      row.cuotasMorosas,
      row.mesesGarantizados,
    );
    result.push({
      contractId: row.contractId,
      tenantName: row.tenantName,
      comuna: row.comuna,
      ejecutivo: siniestroExecutive(row),
      segmento,
      estadoContrato: row.estadoContrato,
      canon: row.canon,
      cuotasMorosas: row.cuotasMorosas,
      deuda: row.montoDeuda ?? 0,
      multa: row.multa ?? 0,
      aseguradora: row.aseguradora,
      mesesGarantizados: row.mesesGarantizados,
      estadoGarantia: estado,
      tipoSiniestro: row.tipoSiniestro,
      etapaSiniestro: row.etapaSiniestro,
      linkKustomer: row.linkKustomer,
    });
  }
  result.sort((a, b) => b.deuda - a.deuda);
  return result;
}

// ─── Pirámide de meses de incurrencia (Siniestros activos LEASED) ──────────

/**
 * Suma 1 mes UTC manteniendo el día. Si `primerMesMoroso` es null, devuelve
 * null. Se usa para inferir el "mes de incurrencia" en el siniestro: los
 * casos caen a la planilla al mes siguiente de la primera mora.
 */
export function mesIncurrenciaSiniestro(
  primerMesMoroso: Date | null,
): Date | null {
  if (!primerMesMoroso) return null;
  return new Date(
    Date.UTC(
      primerMesMoroso.getUTCFullYear(),
      primerMesMoroso.getUTCMonth() + 1,
      1,
    ),
  );
}

function monthKeyFromDateUTC(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

/**
 * Cuántos meses transcurrieron entre `from` y `today` (incluyendo el mes
 * actual). Mínimo 1.
 */
function monthsBetweenUTC(from: Date, today: Date): number {
  const diff =
    (today.getUTCFullYear() - from.getUTCFullYear()) * 12 +
    (today.getUTCMonth() - from.getUTCMonth()) +
    1;
  return diff < 1 ? 1 : diff;
}

/**
 * Top N casos por deuda en un bucket de incurrencia. Se mantiene compacto
 * para que el tooltip no se desborde.
 */
const INCURRENCIA_TOP_CASOS = 5;

/**
 * Agrupa los siniestros activos LEASED por mes de incurrencia y devuelve
 * los buckets ordenados cronológicamente (más antiguo primero).
 *
 * Filtros:
 * - `estadoSiniestro === 'Siniestros'` (col H)
 * - `estadoContrato === 'LEASED'` (col K)
 * - `primerMesMoroso` (col Z) no nulo
 *
 * Para cada bucket se computa:
 * - Conteo y % del universo.
 * - Deuda total.
 * - Meses en proceso = entre mes de incurrencia y hoy.
 * - Top deudores para mostrar en el tooltip.
 *
 * Los casos con `primerMesMoroso` nulo se descartan silenciosamente (sin
 * forzar una fila "Sin fecha"). Si los necesitas mostrar, recibe en el
 * componente el conteo total filtrado y la diferencia.
 */
export function computeSiniestrosPorMesIncurrencia(
  rows: readonly SiniestroRow[],
  today: Date = todayInSantiago(),
): SiniestroIncurrenciaBucket[] {
  type Agg = {
    key: string;
    label: string;
    mesPrimeraMoraLabel: string;
    date: Date;
    casos: SiniestroIncurrenciaCaso[];
    count: number;
    deudaTotal: number;
    mesesEnProceso: number;
  };
  const byKey = new Map<string, Agg>();
  let totalConsiderados = 0;

  for (const row of rows) {
    if (row.estadoSiniestro !== "Siniestros") continue;
    if (row.estadoContrato !== "LEASED") continue;
    const mesIncurrencia = mesIncurrenciaSiniestro(row.primerMesMoroso);
    if (!mesIncurrencia || !row.primerMesMoroso) continue;

    totalConsiderados += 1;
    const key = monthKeyFromDateUTC(mesIncurrencia);
    let agg = byKey.get(key);
    if (!agg) {
      agg = {
        key,
        label: monthLabelFromKey(key),
        mesPrimeraMoraLabel: monthLabelFromKey(
          monthKeyFromDateUTC(row.primerMesMoroso),
        ),
        date: mesIncurrencia,
        casos: [],
        count: 0,
        deudaTotal: 0,
        mesesEnProceso: monthsBetweenUTC(mesIncurrencia, today),
      };
      byKey.set(key, agg);
    }
    agg.count += 1;
    agg.deudaTotal += row.montoDeuda ?? 0;
    agg.casos.push({
      contractId: row.contractId,
      tenantName: row.tenantName,
      deuda: row.montoDeuda ?? 0,
      aseguradora: row.aseguradora,
      linkKustomer: row.linkKustomer,
    });
  }

  const buckets: SiniestroIncurrenciaBucket[] = [];
  for (const agg of byKey.values()) {
    agg.casos.sort((a, b) => b.deuda - a.deuda);
    buckets.push({
      mesIncurrenciaKey: agg.key,
      mesIncurrenciaLabel: agg.label,
      mesIncurrenciaDate: agg.date,
      mesPrimeraMoraLabel: agg.mesPrimeraMoraLabel,
      mesesEnProceso: agg.mesesEnProceso,
      count: agg.count,
      pct:
        totalConsiderados > 0 ? (agg.count / totalConsiderados) * 100 : 0,
      deudaTotal: agg.deudaTotal,
      casos: agg.casos.slice(0, INCURRENCIA_TOP_CASOS),
    });
  }

  buckets.sort(
    (a, b) => a.mesIncurrenciaDate.getTime() - b.mesIncurrenciaDate.getTime(),
  );
  return buckets;
}

// ─── Recovery Rate (hoja Metabase) ──────────────────────────────────────────

const MONTH_LABELS_ES = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
] as const;

function monthLabelFromKey(key: string): string {
  const [year, month] = key.split("-");
  const idx = Number(month) - 1;
  if (idx < 0 || idx > 11) return key;
  return `${MONTH_LABELS_ES[idx]} ${year}`;
}

function monthDateFromKey(key: string): Date {
  const [year, month] = key.split("-");
  return new Date(Date.UTC(Number(year), Number(month) - 1, 1));
}

/**
 * Día desde el que los casos morosos entran al pipeline del equipo de
 * cobranzas. La sub-curva base día 5 mide la performance del equipo en sí.
 */
export const COBRANZAS_BASE_DAY = 5;

/**
 * Calcula stats de una sub-curva normalizada a un día base. Si `baseDay`
 * es 1 las métricas equivalen a la curva total. Si es 5 mide lo que cobra
 * el equipo (descontando los pagos "naturales" de los primeros días).
 *
 * Reglas:
 * - Si no hay fila exacta con `dayNumber === baseDay`, se usa la primera
 *   fila con `dayNumber > baseDay` como base.
 * - El centroide cuenta los pagos para `dayNumber > baseDay`.
 */
function statsFromBaseDay(
  sortedRows: readonly RecoveryRateRow[],
  baseDay: number,
): RecoverySubCurveStats {
  const fromBase = sortedRows.filter((r) => r.dayNumber >= baseDay);
  const baseRow = fromBase[0];
  const initialUnpaid = baseRow?.unpaid ?? 0;
  const finalUnpaid = fromBase[fromBase.length - 1]?.unpaid ?? 0;

  const curve: RecoveryDayPoint[] = fromBase.map((r) => ({
    dayNumber: r.dayNumber,
    unpaid: r.unpaid,
    recoveredPct:
      initialUnpaid > 0
        ? ((initialUnpaid - r.unpaid) / initialUnpaid) * 100
        : 0,
  }));

  const recoveredTotal = Math.max(0, initialUnpaid - finalUnpaid);
  const recoveryRatePct =
    initialUnpaid > 0 ? (recoveredTotal / initialUnpaid) * 100 : 0;

  let dayToFiftyPct: number | null = null;
  let dayToNinetyPct: number | null = null;
  for (const p of curve) {
    if (dayToFiftyPct === null && p.recoveredPct >= 50) {
      dayToFiftyPct = p.dayNumber;
    }
    if (dayToNinetyPct === null && p.recoveredPct >= 90) {
      dayToNinetyPct = p.dayNumber;
    }
  }

  let weightedSum = 0;
  let totalPaid = 0;
  for (let i = 1; i < fromBase.length; i++) {
    const prev = fromBase[i - 1].unpaid;
    const cur = fromBase[i].unpaid;
    const paidThisDay = Math.max(0, prev - cur);
    if (paidThisDay > 0) {
      weightedSum += fromBase[i].dayNumber * paidThisDay;
      totalPaid += paidThisDay;
    }
  }
  const avgDaysToPay = totalPaid > 0 ? weightedSum / totalPaid : null;

  return {
    baseDay,
    curve,
    initialUnpaid,
    finalUnpaid,
    recoveredTotal,
    recoveryRatePct,
    dayToFiftyPct,
    dayToNinetyPct,
    avgDaysToPay,
  };
}

/**
 * Calcula las estadísticas de una cohorte mensual a partir de su curva diaria.
 *
 * - Curva total (base día 1): `recoveryRatePct`, `dayToFiftyPct`, etc.
 * - `fromDay5`: misma sub-curva pero normalizada al día 5 (equipo cobranzas).
 */
export function monthRecoveryStats(
  monthKey: string,
  rows: readonly RecoveryRateRow[],
): RecoveryMonthStats {
  const sorted = [...rows].sort((a, b) => a.dayNumber - b.dayNumber);
  const baseDay1 = statsFromBaseDay(sorted, 1);
  const fromDay5 = statsFromBaseDay(sorted, COBRANZAS_BASE_DAY);

  return {
    monthKey,
    monthLabel: monthLabelFromKey(monthKey),
    monthDate: monthDateFromKey(monthKey),
    curve: baseDay1.curve,
    initialUnpaid: baseDay1.initialUnpaid,
    finalUnpaid: baseDay1.finalUnpaid,
    recoveredTotal: baseDay1.recoveredTotal,
    recoveryRatePct: baseDay1.recoveryRatePct,
    dayToFiftyPct: baseDay1.dayToFiftyPct,
    dayToNinetyPct: baseDay1.dayToNinetyPct,
    avgDaysToPay: baseDay1.avgDaysToPay,
    fromDay5,
  };
}

/**
 * Agrupa las filas de `recover_rate` por cohorte mensual y devuelve las
 * estadísticas calculadas, ordenadas cronológicamente (ascendente).
 */
export function aggregateRecoveryByMonth(
  rows: readonly RecoveryRateRow[],
): RecoveryMonthStats[] {
  const byMonth = new Map<string, RecoveryRateRow[]>();
  for (const r of rows) {
    const list = byMonth.get(r.monthKey);
    if (list) list.push(r);
    else byMonth.set(r.monthKey, [r]);
  }
  const result: RecoveryMonthStats[] = [];
  for (const [key, list] of byMonth) {
    result.push(monthRecoveryStats(key, list));
  }
  result.sort((a, b) => a.monthDate.getTime() - b.monthDate.getTime());
  return result;
}

function averageNonNull(values: ReadonlyArray<number | null>): number | null {
  const ok = values.filter((v): v is number => v !== null);
  if (ok.length === 0) return null;
  return ok.reduce((a, b) => a + b, 0) / ok.length;
}

/**
 * Curva promedio día-a-día sobre una selección de curvas: para cada
 * `dayNumber` saca el promedio de `recoveredPct` de las curvas que lo tengan.
 */
function averageCurveOf(
  curves: readonly RecoveryDayPoint[][],
): RecoveryDayPoint[] {
  const accum = new Map<number, { sum: number; n: number; unpaid: number }>();
  for (const curve of curves) {
    for (const p of curve) {
      const entry = accum.get(p.dayNumber) ?? { sum: 0, n: 0, unpaid: 0 };
      entry.sum += p.recoveredPct;
      entry.unpaid += p.unpaid;
      entry.n += 1;
      accum.set(p.dayNumber, entry);
    }
  }
  const days = [...accum.keys()].sort((a, b) => a - b);
  return days.map((d) => {
    const e = accum.get(d);
    if (!e) return { dayNumber: d, unpaid: 0, recoveredPct: 0 };
    return {
      dayNumber: d,
      unpaid: e.unpaid / e.n,
      recoveredPct: e.sum / e.n,
    };
  });
}

/**
 * Construye el aggregate a partir de una lista arbitraria de cohortes ya
 * seleccionadas (orden cronológico). No filtra: es responsabilidad del caller.
 */
export function computeRecoveryAggregateRaw(
  selectedMonths: readonly RecoveryMonthStats[],
  viewMode: RecoveryViewMode,
  horizon?: RecoveryHorizon,
): RecoveryAggregate {
  const months = [...selectedMonths];
  const avgRecoveryRatePct =
    months.length > 0
      ? months.reduce((acc, m) => acc + m.recoveryRatePct, 0) / months.length
      : 0;

  const avgDayToFiftyPct = averageNonNull(months.map((m) => m.dayToFiftyPct));
  const avgDayToNinetyPct = averageNonNull(
    months.map((m) => m.dayToNinetyPct),
  );
  const avgDaysToPayHorizon = averageNonNull(
    months.map((m) => m.avgDaysToPay),
  );

  let bestMonth: RecoveryMonthStats | null = null;
  let worstMonth: RecoveryMonthStats | null = null;
  for (const m of months) {
    if (!bestMonth || m.recoveryRatePct > bestMonth.recoveryRatePct) {
      bestMonth = m;
    }
    if (!worstMonth || m.recoveryRatePct < worstMonth.recoveryRatePct) {
      worstMonth = m;
    }
  }

  const avgRecoveryRatePctFromDay5 =
    months.length > 0
      ? months.reduce((acc, m) => acc + m.fromDay5.recoveryRatePct, 0) /
        months.length
      : 0;
  const avgDayToFiftyPctFromDay5 = averageNonNull(
    months.map((m) => m.fromDay5.dayToFiftyPct),
  );
  const avgDayToNinetyPctFromDay5 = averageNonNull(
    months.map((m) => m.fromDay5.dayToNinetyPct),
  );
  const avgDaysToPayFromDay5Horizon = averageNonNull(
    months.map((m) => m.fromDay5.avgDaysToPay),
  );

  return {
    viewMode,
    horizon: viewMode === "horizon" ? horizon : undefined,
    months,
    avgRecoveryRatePct,
    avgDayToFiftyPct,
    avgDayToNinetyPct,
    avgDaysToPayHorizon,
    bestMonth,
    worstMonth,
    averageCurve: averageCurveOf(months.map((m) => m.curve)),
    avgRecoveryRatePctFromDay5,
    avgDayToFiftyPctFromDay5,
    avgDayToNinetyPctFromDay5,
    avgDaysToPayFromDay5Horizon,
    averageCurveFromDay5: averageCurveOf(months.map((m) => m.fromDay5.curve)),
  };
}

/**
 * Toma las últimas `horizon` cohortes y devuelve los agregados del horizonte.
 */
export function computeRecoveryAggregate(
  allMonths: readonly RecoveryMonthStats[],
  horizon: RecoveryHorizon,
): RecoveryAggregate {
  return computeRecoveryAggregateRaw(
    allMonths.slice(-horizon),
    "horizon",
    horizon,
  );
}

/**
 * Construye el aggregate a partir de las cohortes cuyo `monthKey` esté en
 * `selectedKeys`. Si la selección está vacía devuelve un aggregate vacío.
 */
export function computeRecoveryAggregateForMonths(
  allMonths: readonly RecoveryMonthStats[],
  selectedKeys: readonly string[],
): RecoveryAggregate {
  const selected = allMonths.filter((m) => selectedKeys.includes(m.monthKey));
  return computeRecoveryAggregateRaw(selected, "monthly");
}

// ─── Mora Mes 1 (hoja Metabase) ─────────────────────────────────────────────

/**
 * Buckets agrupados de edades de mora para vista de chart legible.
 * Cubre las edades 1..25 que vienen en la hoja `mora_mes_1`.
 */
export const MORA_BUCKETS: MoraBucket[] = [
  {
    id: "1",
    label: "1 mes",
    fromAge: 1,
    toAge: 1,
    color: "#10B981", // verde
  },
  {
    id: "2",
    label: "2 meses",
    fromAge: 2,
    toAge: 2,
    color: "#F59E0B", // ámbar
  },
  {
    id: "3",
    label: "3 meses",
    fromAge: 3,
    toAge: 3,
    color: "#FB923C", // naranja claro
  },
  {
    id: "4-6",
    label: "4-6 meses",
    fromAge: 4,
    toAge: 6,
    color: "#EF4444", // rojo
  },
  {
    id: "7-12",
    label: "7-12 meses",
    fromAge: 7,
    toAge: 12,
    color: "#9333EA", // morado
  },
  {
    id: "13+",
    label: "13+ meses",
    fromAge: 13,
    toAge: 25,
    color: "#1E293B", // gris oscuro
  },
] as const;

/**
 * Suma los valores de `byAge` para un rango de edades inclusive.
 */
function sumAgeRange(byAge: readonly number[], from: number, to: number): number {
  let total = 0;
  for (let age = from; age <= to; age++) {
    const idx = age - 1;
    if (idx >= 0 && idx < byAge.length) total += byAge[idx];
  }
  return total;
}

/**
 * Toma un row de la hoja y devuelve su composición por buckets.
 */
function rowToBuckets(row: MoraMes1Row): MoraMes1MonthBuckets {
  return {
    monthKey: row.monthKey,
    monthLabel: row.monthLabel,
    monthDate: row.monthDate,
    total: row.total,
    buckets: MORA_BUCKETS.map((b) => ({
      bucketId: b.id,
      pct: sumAgeRange(row.byAge, b.fromAge, b.toAge),
    })),
  };
}

/**
 * Ordena las filas cronológicamente (ascendente) y normaliza nulos.
 * La hoja viene del más reciente al más antiguo; aquí se invierte.
 */
export function aggregateMoraMes1(
  rows: readonly MoraMes1Row[],
): MoraMes1Row[] {
  return [...rows].sort(
    (a, b) => a.monthDate.getTime() - b.monthDate.getTime(),
  );
}

/**
 * Regresión lineal simple: pendiente (pp/mes) sobre el total.
 * Útil para indicar si la mora total está subiendo o bajando con el tiempo.
 */
function linearTrend(values: readonly number[]): number {
  const n = values.length;
  if (n < 2) return 0;
  const xMean = (n - 1) / 2;
  const yMean = values.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (i - xMean) * (values[i] - yMean);
    den += (i - xMean) ** 2;
  }
  return den === 0 ? 0 : num / den;
}

/**
 * Toma cohortes ya ordenadas cronológicamente y devuelve el aggregate del
 * horizonte solicitado: KPIs, buckets por mes y tendencia.
 *
 * - `horizon='all'`: usa todas las cohortes disponibles.
 * - Si la lista es vacía devuelve un aggregate "vacío" coherente.
 */
export function computeMoraMes1Aggregate(
  allMonths: readonly MoraMes1Row[],
  horizon: MoraHorizon,
): MoraMes1Aggregate {
  const months =
    horizon === "all" ? [...allMonths] : allMonths.slice(-horizon);
  const bucketsByMonth = months.map(rowToBuckets);

  const avgTotalPct =
    months.length > 0
      ? months.reduce((acc, m) => acc + m.total, 0) / months.length
      : 0;

  const avgNewMoraPct =
    months.length > 0
      ? months.reduce((acc, m) => acc + sumAgeRange(m.byAge, 1, 1), 0) /
        months.length
      : 0;

  const avgCriticalMoraPct =
    months.length > 0
      ? months.reduce((acc, m) => acc + sumAgeRange(m.byAge, 4, 25), 0) /
        months.length
      : 0;

  let bestMonth: MoraMes1Row | null = null;
  let worstMonth: MoraMes1Row | null = null;
  for (const m of months) {
    if (!bestMonth || m.total < bestMonth.total) bestMonth = m;
    if (!worstMonth || m.total > worstMonth.total) worstMonth = m;
  }

  const trendPpPerMonth = linearTrend(months.map((m) => m.total));

  return {
    horizon,
    months,
    bucketsByMonth,
    avgTotalPct,
    avgNewMoraPct,
    avgCriticalMoraPct,
    bestMonth,
    worstMonth,
    trendPpPerMonth,
  };
}
