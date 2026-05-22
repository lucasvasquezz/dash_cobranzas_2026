/**
 * Tipos del dominio Cobranzas Canon Chile.
 *
 * Todos los nombres provienen del diccionario en SKILL.md / cobranzas.mdc.
 * Las fechas se modelan como `Date | null` (nunca undefined ni string crudo).
 */

// ─── Catálogos oficiales ────────────────────────────────────────────────────

export type Estado = "Al día" | "Moroso";

export type SemaphoreBucket = "verde" | "amarillo" | "rojo" | "sin_contactar";

/** Los 8 ejecutivos activos + "Sin asignar" (valor sintético). */
export const SIN_ASIGNAR = "Sin asignar" as const;

/** Valores oficiales de la columna AX · TIPIFICACIÓN. */
export const TIPIFICACIONES_OFICIALES = [
  "Al día",
  "Sin gestión",
  "Sin contacto",
  "Compromiso de pago",
  "En proceso de salida",
  "Posible abandono",
  "SINIESTRO ACTIVO",
  "Acuerdo de pago",
  "SINIESTRO NUEVO",
  "Contacto sin acuerdo",
  "Incumple acuerdo de pago",
  "Cliente intencion de pago",
  "Renuente",
  "Caso especial",
  "SUS INACTIVA",
  "Viene de siniestro",
  "Confirmación en tesorería",
] as const;

export type Tipificacion = (typeof TIPIFICACIONES_OFICIALES)[number];

/** Valores oficiales de la columna AY · Etapa de cobro. */
export const ETAPAS_COBRO_OFICIALES = [
  "Llamada+WhatsApp+Correo",
  "Cobro presencial",
  "PreAviso DICOM",
  "Reporte DICOM",
  "En proceso de salida",
  "Restitución",
  "Viene de siniestro",
] as const;

export type EtapaCobro = (typeof ETAPAS_COBRO_OFICIALES)[number];

// ─── Fila parseada ──────────────────────────────────────────────────────────

/**
 * Una fila parseada de la hoja CL. Refleja solo las columnas usadas por el
 * dashboard; el resto de la planilla se ignora.
 *
 * Nullable significa: la celda venía vacía o el valor no se pudo parsear.
 */
export interface CobranzaRow {
  // Identificación
  contractId: string;
  legacyId: string | null;
  ejecutivoAsignado: string | null;
  estado: Estado | null;
  pais: string | null;
  tipoEjecutivoPropiedad: string | null;
  inicioContrato: Date | null;
  estadoContrato: string | null;
  planPP: string | null;
  tenantPlanName: string | null;
  valorCanon: number | null;

  // Contacto y ubicación
  tenantName: string | null;
  tenantPhone: string | null;
  tenantEmail: string | null;
  macrozoneName: string | null;
  fullAddress: string | null;

  // Morosidad
  cuotasMorosasTexto: string | null;
  /** Col Z `cuotas morosas` parseada como número. Fuente principal del conteo de cuotas. */
  cuotasMorosas: number | null;
  primerMesMoroso: Date | null;
  ultimoMesMoroso: Date | null;
  montoDeuda: number | null;
  detalleCuotasMorosas: string | null;
  multaPorRetrasos: number | null;
  otrasMultas: number | null;
  atrasos: number | null;
  morosoDesde: Date | null;
  retrasoActual: number | null;
  ultimoPago: Date | null;
  retrasoUltimoPago: number | null;
  comportamientoPago: string | null;

  // Cruce con Siniestros
  companiaSeguros: string | null;
  mesesGarantizados: number | null;
  siniestroEnSistema: string | null;
  etapaSiniestroSistema: string | null;

  // Gestión del ejecutivo
  tipificacion: string | null;
  etapaCobro: string | null;
  fechaAcuerdo: Date | null;
  fechaUltimaGestion: Date | null;
  observaciones: string | null;
  dicom: boolean | null;
  fechaPrimeraVisita: Date | null;
  observacionPrimeraVisita: string | null;
  fechaSegundaVisita: Date | null;
  observacionSegundaVisita: string | null;
  fechaTerceraVisita: Date | null;
  observacionTerceraVisita: string | null;
  linkKustomer: string | null;
}

// ─── DTOs de visualización ──────────────────────────────────────────────────

export interface KPISummary {
  totalContratos: number;
  alDia: number;
  alDiaPct: number;
  morososActivos: number;
  morososPct: number;
  deudaTotalMorosa: number;
  sinGestion: number;
  sinGestionPct: number;
}

export interface EstadoContratoStat {
  /** Valor crudo de la col L (LEASED, FINISHED_PROPERLY, etc. o "Sin estado"). */
  estado: string;
  count: number;
  pct: number;
  deudaTotal: number;
}

export interface SemaphoreStat {
  bucket: SemaphoreBucket;
  count: number;
  pct: number;
  deudaTotal: number;
}

export type SemaphoreDistribution = readonly [
  SemaphoreStat,
  SemaphoreStat,
  SemaphoreStat,
  SemaphoreStat,
];

export interface ExecutiveLoad {
  ejecutivo: string;
  casos: number;
  deudaTotal: number;
  ticketPromedio: number;
  promedioDiasSinGestion: number | null;
  verdes: number;
  amarillos: number;
  rojos: number;
  sinContactar: number;
}

export interface TipificacionStat {
  tipificacion: string;
  count: number;
  pct: number;
  deudaTotal: number;
}

export interface EtapaCobroStat {
  etapa: string;
  count: number;
  pct: number;
}

export interface ComunaStat {
  comuna: string;
  count: number;
  deudaTotal: number;
}

// ─── Segmentación por estado de contrato (col L) ────────────────────────────

/**
 * Estado de contrato (col L) normalizado al espacio de tres valores que usa el
 * dashboard. Cualquier otro valor (CANCELLED, IN_PROCESS, etc.) cae en OTHER.
 */
export type EstadoContrato = "LEASED" | "FINISHED_PROPERLY" | "OTHER";

/** Segmento operacional: solo los dos que tienen comportamiento distinto. */
export type SegmentoCobranza = "LEASED" | "FINISHED_PROPERLY";

/** Bucket de número de cánones (col Z) impagos. */
export type CuotasBucket =
  | "1_cuota"
  | "2_3_cuotas"
  | "4_6_cuotas"
  | "7_mas_cuotas";

export interface CuotasBucketStat {
  bucket: CuotasBucket;
  casos: number;
  pct: number;
  deuda: number;
}

/** Bucket de antigüedad de la mora (días desde col AA). */
export type EdadMoraBucket =
  | "0_30"
  | "31_90"
  | "91_180"
  | "181_365"
  | "365_mas";

export interface EdadMoraBucketStat {
  bucket: EdadMoraBucket;
  casos: number;
  pct: number;
  deuda: number;
}

/** Snapshot agregado de un segmento. */
export interface SegmentoStats {
  segmento: SegmentoCobranza;
  casos: number;
  deudaTotal: number;
  multaTotal: number;
  deudaPromedio: number;
  deudaMediana: number;
  deudaMaxima: number;
  cuotasPromedio: number;
  edadMoraMediana: number | null;
  sinAsignarCasos: number;
  sinAsignarDeuda: number;
  cuotasDistribucion: CuotasBucketStat[];
  ratioMultaDeuda: number;
}

/** Top deudores (proyección para tabla del tab por segmento). */
export interface TopDeudor {
  contractId: string;
  tenantName: string | null;
  ejecutivo: string;
  comuna: string | null;
  canon: number | null;
  cuotas: number | null;
  cuotasBucket: CuotasBucket | null;
  deuda: number;
  multa: number;
  edadMoraDias: number | null;
  linkKustomer: string | null;
}

// ─── Acumulado de casos deudores LEASED (pestaña Metabase) ──────────────────

/**
 * Bucket de edad de mora en MESES calendario desde col AA (primer mes moroso).
 *
 * Distinto de `EdadMoraBucket` (basado en días) que se usa en el módulo de
 * segmentación: éste cuenta meses calendario y agrupa diferente.
 */
export type EdadMoraMesBucket =
  | "Mes 1"
  | "Mes 2"
  | "Mes 3"
  | "Mes 4-6"
  | "Mes 7-12"
  | "Sin AA";

/** Versión simplificada del estado de garantía a 3 valores. */
export type EstadoGarantiaSimple =
  | "CON_GARANTIA"
  | "SIN_GARANTIA"
  | "INDEFINIDA";

export interface AcumuladoBucketRow {
  bucket: EdadMoraMesBucket;
  totalCasos: number;
  pctDelTotal: number;
  porGarantia: Record<
    EstadoGarantiaSimple,
    {
      casos: number;
      deuda: number;
    }
  >;
}

export interface AcumuladoLeasedResult {
  totalLeasedMorosos: number;
  totalDeuda: number;
  buckets: AcumuladoBucketRow[];
}

/** Proyección de un caso LEASED para la tabla detalle del acumulado. */
export interface CasoAcumuladoDetalle {
  contractId: string;
  tenantName: string | null;
  comuna: string | null;
  canon: number | null;
  cuotasMorosas: number | null;
  edadMoraMeses: number | null;
  deuda: number;
  aseguradora: string | null;
  mesesGarantizados: number | null;
  garantiaSimple: EstadoGarantiaSimple;
  ejecutivo: string;
  linkKustomer: string | null;
  bucket: EdadMoraMesBucket;
}

// ─── Exposición a garantía (cols AT, AU) ────────────────────────────────────

/**
 * Estado de cobertura de garantía de un caso moroso.
 *
 * Se calcula con `clasificarGarantia(Z, AU)` donde Z = cuotas morosas y AU =
 * meses garantizados por la póliza.
 */
export type EstadoGarantia =
  | "GARANTIA_INDEFINIDA"
  | "SIN_GARANTIA"
  | "CON_MARGEN"
  | "AGOTADA"
  | "EXCEDIDA";

/** Agregaciones por estado dentro de un segmento. */
export interface EstadoGarantiaBucket {
  casos: number;
  deuda: number;
  cubierto: number;
  descubierto: number;
  margen: number;
  /** Distribución por aseguradora (col AT) dentro de este estado. */
  aseguradoras: Record<string, number>;
}

export interface ExposicionGarantiaStats {
  segmento: SegmentoCobranza;
  totalCasos: number;
  totalDeuda: number;
  porEstado: Record<EstadoGarantia, EstadoGarantiaBucket>;
  totales: {
    cubierto: number;
    /** "Dinero en la calle": deuda sin cobertura efectiva. */
    descubierto: number;
    margen: number;
  };
  /** Distribución de aseguradoras a nivel de segmento (todos los estados). */
  aseguradoras: Record<string, number>;
}

/** Proyección de un caso para las tablas de auditoría de garantía. */
export interface CasoGarantiaAuditoria {
  contractId: string;
  tenantName: string | null;
  comuna: string | null;
  segmento: EstadoContrato;
  aseguradora: string | null;
  mesesGarantizados: number | null;
  cuotasMorosas: number | null;
  cuotasExcedentes: number | null;
  montoExcedente: number;
  canon: number | null;
  deuda: number;
  ejecutivo: string;
  edadMoraDias: number | null;
  estado: EstadoGarantia;
  linkKustomer: string | null;
}

// ─── Datos sucios ───────────────────────────────────────────────────────────

export type DataIssueKind =
  | "tipificacion_invalida"
  | "etapa_cobro_numerica"
  | "fecha_fuera_de_rango"
  | "contract_id_duplicado"
  | "monto_negativo";

export interface DataIssue {
  contractId: string;
  kind: DataIssueKind;
  field: string;
  value: string;
  suggestion: string;
}

// ─── Resultado de la lectura de Sheets ──────────────────────────────────────

export interface LoadResult {
  rows: CobranzaRow[];
  error: string | null;
  generatedAt: Date;
}

// ─── Caso crítico (proyección para la tabla) ────────────────────────────────

export interface CasoCritico {
  contractId: string;
  ejecutivo: string;
  comuna: string | null;
  tenantName: string | null;
  canon: number | null;
  deuda: number;
  multa: number;
  cuotasVencidas: number | null;
  cuotasBucket: CuotasBucket | null;
  diasSinGestion: number | null;
  bucket: SemaphoreBucket;
  segmento: EstadoContrato;
  edadMoraDias: number | null;
  tipificacion: string | null;
  linkKustomer: string | null;
}

// ─── Recovery Rate (hoja Metabase) ──────────────────────────────────────────

export type RecoveryHorizon = 3 | 6 | 12;

/**
 * Una fila cruda de la hoja `recover_rate` ya parseada.
 *
 * - `monthKey` = `YYYY-MM` extraído de `theday` (UTC). Es la cohorte real.
 *   `themonth` original se ignora porque es timestamp ETL.
 * - `dayNumber` = día del ciclo (1..31).
 * - `unpaid` = contratos morosos que aún no han pagado ese día.
 */
export interface RecoveryRateRow {
  monthKey: string;
  theDay: Date;
  dayNumber: number;
  unpaid: number;
}

export interface RecoveryDayPoint {
  dayNumber: number;
  unpaid: number;
  /** % recuperado acumulado vs el primer día de la cohorte. */
  recoveredPct: number;
}

/**
 * Métricas calculadas sobre una **subcurva** que arranca en un día base.
 * Se usa para distinguir:
 * - `BaseDay=1` → recuperación total del corte (todos los morosos del día 1).
 * - `BaseDay=5` → recuperación del **equipo de cobranzas** (los casos que
 *   llegaron al día 5 sin haber pagado y que son procesados por el equipo).
 */
export interface RecoverySubCurveStats {
  /** Día desde el que se mide (típicamente 1 o 5). */
  baseDay: number;
  /** Curva normalizada: dayNumber ≥ baseDay con `recoveredPct` recalculado. */
  curve: RecoveryDayPoint[];
  /** unpaid en `baseDay` (stock que entra al pipeline). */
  initialUnpaid: number;
  /** unpaid al final del ciclo. */
  finalUnpaid: number;
  /** Total recuperados = initialUnpaid − finalUnpaid. */
  recoveredTotal: number;
  /** Tasa final = (initial − final) / initial × 100. */
  recoveryRatePct: number;
  /** Primer dayNumber ≥ baseDay donde se alcanza 50% (null si no alcanza). */
  dayToFiftyPct: number | null;
  /** Primer dayNumber ≥ baseDay donde se alcanza 90% (null si no alcanza). */
  dayToNinetyPct: number | null;
  /** Centroide ponderado de pagos para dayNumber > baseDay. */
  avgDaysToPay: number | null;
}

/**
 * Curva diaria de una cohorte mensual + estadísticas resumen.
 *
 * Mantiene los campos planos de la curva total (base día 1) para retro-
 * compatibilidad y agrega un sub-aggregate `fromDay5` para medir la
 * performance específica del equipo de cobranzas.
 */
export interface RecoveryMonthStats {
  monthKey: string;
  /** Label legible: "Ene 2026". */
  monthLabel: string;
  /** Primer día del mes (UTC) para sort. */
  monthDate: Date;
  curve: RecoveryDayPoint[];
  initialUnpaid: number;
  finalUnpaid: number;
  recoveredTotal: number;
  /** Tasa final = (inicial − final) / inicial × 100. */
  recoveryRatePct: number;
  /** Primer dayNumber donde la curva ≥ 50%, o null si no alcanza. */
  dayToFiftyPct: number | null;
  /** Primer dayNumber donde la curva ≥ 90%, o null si no alcanza. */
  dayToNinetyPct: number | null;
  /** Centroide: Σ(d × pagados_d) / Σ pagados_d. */
  avgDaysToPay: number | null;
  /**
   * Sub-curva calculada desde el día 5 (cuando los casos entran al equipo
   * de cobranzas). Métricas equivalentes pero normalizadas a esa base.
   */
  fromDay5: RecoverySubCurveStats;
}

export type RecoveryViewMode = "horizon" | "monthly";

export interface RecoveryAggregate {
  /**
   * Modo de selección:
   * - `horizon`: últimas N cohortes según `horizon` (3 / 6 / 12).
   * - `monthly`: lista arbitraria de cohortes elegidas por el usuario.
   */
  viewMode: RecoveryViewMode;
  /** Solo poblado cuando `viewMode === 'horizon'`. */
  horizon?: RecoveryHorizon;
  months: RecoveryMonthStats[];
  /** Promedio simple de `recoveryRatePct` de los meses seleccionados. */
  avgRecoveryRatePct: number;
  /** Promedio simple de `dayToFiftyPct` (ignora nulls). */
  avgDayToFiftyPct: number | null;
  /** Promedio simple de `dayToNinetyPct` (ignora nulls). */
  avgDayToNinetyPct: number | null;
  /** Promedio simple de `avgDaysToPay` (ignora nulls). */
  avgDaysToPayHorizon: number | null;
  bestMonth: RecoveryMonthStats | null;
  worstMonth: RecoveryMonthStats | null;
  /** Curva promedio día-a-día de los meses seleccionados (overlay del chart). */
  averageCurve: RecoveryDayPoint[];

  // ─── Métricas del equipo de cobranzas (base día 5) ────────────────────
  /** Promedio simple de `fromDay5.recoveryRatePct`. */
  avgRecoveryRatePctFromDay5: number;
  /** Promedio simple de `fromDay5.dayToFiftyPct` (ignora nulls). */
  avgDayToFiftyPctFromDay5: number | null;
  /** Promedio simple de `fromDay5.dayToNinetyPct` (ignora nulls). */
  avgDayToNinetyPctFromDay5: number | null;
  /** Promedio simple de `fromDay5.avgDaysToPay` (ignora nulls). */
  avgDaysToPayFromDay5Horizon: number | null;
  /** Curva promedio día-a-día base día 5 (overlay extra del chart). */
  averageCurveFromDay5: RecoveryDayPoint[];
}

export interface RecoveryLoadResult {
  rows: RecoveryRateRow[];
  error: string | null;
  generatedAt: Date;
}

// ─── Mora Mes 1 (hoja Metabase) ─────────────────────────────────────────────

export type MoraHorizon = 3 | 6 | 12 | "all";
export type MoraViewMode = "buckets" | "by-age" | "total" | "stacked";

/**
 * Una fila de la hoja `mora_mes_1` parseada.
 *
 * - `monthKey`: identificador `YYYY-MM` del primer día del mes.
 * - `byAge[i]`: % del portafolio (escala 0-100) que en `monthDate` tenía
 *   `i + 1` meses de morosidad. `byAge.length` es el máximo de edades
 *   con datos (típicamente 25).
 * - `total`: suma de `byAge` = % total del portafolio que estaba moroso.
 */
export interface MoraMes1Row {
  monthKey: string;
  monthLabel: string;
  monthDate: Date;
  byAge: number[];
  total: number;
}

/**
 * Buckets agregados para vista resumida. Cada bucket apunta a un rango
 * inclusive de edades de mora (1 = mora_mes_1).
 */
export interface MoraBucket {
  id: string;
  label: string;
  fromAge: number;
  toAge: number;
  color: string;
}

export interface MoraBucketValue {
  bucketId: string;
  pct: number;
}

export interface MoraMes1MonthBuckets {
  monthKey: string;
  monthLabel: string;
  monthDate: Date;
  total: number;
  buckets: MoraBucketValue[];
}

export interface MoraMes1Aggregate {
  horizon: MoraHorizon;
  months: MoraMes1Row[];
  bucketsByMonth: MoraMes1MonthBuckets[];
  /** Promedio simple de `total` del horizonte. */
  avgTotalPct: number;
  /** Promedio simple del bucket "1 mes" (entradas nuevas). */
  avgNewMoraPct: number;
  /** Promedio simple de bucket "≥ 4 meses" (mora crítica). */
  avgCriticalMoraPct: number;
  bestMonth: MoraMes1Row | null;
  worstMonth: MoraMes1Row | null;
  /** Tendencia: pendiente (pp/mes) de la regresión lineal simple sobre `total`. */
  trendPpPerMonth: number;
}

export interface MoraMes1LoadResult {
  rows: MoraMes1Row[];
  error: string | null;
  generatedAt: Date;
}

// ─── Pestaña Siniestros (planilla independiente) ────────────────────────────

/**
 * Estado del caso en la planilla de Siniestros (col H).
 *
 * Es un eje distinto al `Estado` (col H) de Cobranzas. Ojo: no es una métrica
 * de morosidad sino del proceso de siniestros.
 *
 * - `Siniestros`: siniestro activo (en proceso).
 * - `Finalizado`: proceso cerrado (no implica que se cobró).
 * - `Moroso`: en transición desde cobranzas.
 * - `Al día`: resuelto.
 */
export type EstadoSiniestro =
  | "Siniestros"
  | "Finalizado"
  | "Moroso"
  | "Al día";

export type AseguradoraSiniestro = "Avla" | "Houm";

export interface SiniestroRow {
  contractId: string;
  ejecutivo: string | null;
  estadoSiniestro: EstadoSiniestro | null;
  pais: string | null;
  estadoContrato: EstadoContrato;
  canon: number | null;
  tenantName: string | null;
  comuna: string | null;
  cuotasMorosas: number | null;
  primerMesMoroso: Date | null;
  ultimoMesMoroso: Date | null;
  montoDeuda: number | null;
  multa: number | null;
  /** Columna AV (idx 47) de la planilla Siniestros. Ojo: NO es AT. */
  aseguradora: AseguradoraSiniestro | null;
  /** Columna AW (idx 48) de la planilla Siniestros. Ojo: NO es AU. */
  mesesGarantizados: number | null;
  tipoSiniestro: string | null;
  etapaSiniestro: string | null;
  linkKustomer: string | null;
}

export interface SiniestrosLoadResult {
  rows: SiniestroRow[];
  error: string | null;
  generatedAt: Date;
}

/** Segmento focal de la pestaña Siniestros. */
export type SegmentoSiniestro =
  | "SINIESTRO_ACTIVO_LEASED"
  | "SINIESTRO_FINALIZADO_FINISHED";

export interface PorEstadoGarantiaStat {
  casos: number;
  deuda: number;
  cubierto: number;
  descubierto: number;
}

export interface SiniestrosExposicionStats {
  segmento: SegmentoSiniestro;
  totalCasos: number;
  totalDeuda: number;
  totalMulta: number;
  cuotasPromedio: number;
  porEstadoGarantia: Record<EstadoGarantia, PorEstadoGarantiaStat>;
  dineroEnLaCalle: number;
  totalCubierto: number;
}

export interface SiniestrosKpis {
  /** H='Siniestros' AND K='LEASED' */
  activosLeased: { casos: number; deuda: number; multa: number };
  /** H='Siniestros' AND K='FINISHED_PROPERLY' */
  activosFinished: { casos: number; deuda: number; multa: number };
  /** H='Finalizado' */
  finalizados: { casos: number; deuda: number; multa: number };
  /** H='Moroso' OR H='Al día' */
  transicion: {
    morosos: number;
    alDia: number;
    deudaMorosos: number;
  };
  porAseguradora: Record<AseguradoraSiniestro | "SIN_ASEGURADORA", number>;
  totalChile: number;
}

/** Proyección de un siniestro para los dialogs de auditoría. */
export interface CasoSiniestroAuditoria {
  contractId: string;
  tenantName: string | null;
  comuna: string | null;
  ejecutivo: string;
  segmento: SegmentoSiniestro;
  estadoGarantia: EstadoGarantia;
  canon: number | null;
  cuotasMorosas: number | null;
  deuda: number;
  multa: number;
  aseguradora: AseguradoraSiniestro | null;
  mesesGarantizados: number | null;
  cuotasExcedentes: number | null;
  montoExcedente: number;
  tipoSiniestro: string | null;
  etapaSiniestro: string | null;
  linkKustomer: string | null;
}

/** Proyección para la tabla operacional de siniestros activos. */
export interface CasoSiniestroActivo {
  contractId: string;
  tenantName: string | null;
  comuna: string | null;
  ejecutivo: string;
  segmento: SegmentoSiniestro;
  estadoContrato: EstadoContrato;
  canon: number | null;
  cuotasMorosas: number | null;
  deuda: number;
  multa: number;
  aseguradora: AseguradoraSiniestro | null;
  mesesGarantizados: number | null;
  estadoGarantia: EstadoGarantia;
  tipoSiniestro: string | null;
  etapaSiniestro: string | null;
  linkKustomer: string | null;
}

/**
 * Caso individual con datos mínimos para listar en el tooltip de la pirámide
 * de meses de incurrencia.
 */
export interface SiniestroIncurrenciaCaso {
  contractId: string;
  tenantName: string | null;
  deuda: number;
  aseguradora: AseguradoraSiniestro | null;
  linkKustomer: string | null;
}

/**
 * Agrupación de siniestros activos LEASED por mes de incurrencia en el
 * siniestro.
 *
 * - `mesIncurrencia` = `primerMesMoroso (col Z) + 1 mes` (el siniestro
 *   aparece en la planilla al mes siguiente de la primera mora).
 * - `mesPrimeraMora` = `primerMesMoroso` directo (para el tooltip).
 * - `mesesEnProceso` = meses transcurridos entre `mesIncurrencia` y hoy.
 */
export interface SiniestroIncurrenciaBucket {
  mesIncurrenciaKey: string;
  mesIncurrenciaLabel: string;
  mesIncurrenciaDate: Date;
  mesPrimeraMoraLabel: string;
  mesesEnProceso: number;
  count: number;
  pct: number;
  deudaTotal: number;
  casos: SiniestroIncurrenciaCaso[];
}
