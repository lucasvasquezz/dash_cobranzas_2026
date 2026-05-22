/**
 * Cliente de Google Sheets para la planilla "Cobranza Canon · Regional".
 *
 * Lee la hoja `CL` (única fuente en Fase 1) y devuelve filas tipadas.
 * Filtra defensivamente por `pais === 'Chile'` y descarta las 3 filas de header.
 *
 * Si faltan env vars o la API falla, devuelve `{ rows: [], error }` para que la
 * UI pueda mostrar un mensaje amistoso sin crashear el render.
 */

import { google } from "googleapis";
import type {
  AseguradoraSiniestro,
  CobranzaRow,
  Estado,
  EstadoContrato,
  EstadoSiniestro,
  LoadResult,
  MoraMes1LoadResult,
  MoraMes1Row,
  RecoveryLoadResult,
  RecoveryRateRow,
  SiniestroRow,
  SiniestrosLoadResult,
} from "./types";

type RawCell = string | number | boolean | Date | null | undefined;
type RawRow = RawCell[];

const SHEET_NAME = "CL";
const RANGE = `${SHEET_NAME}!A1:BQ`;
const HEADER_ROWS = 3;

// Índices de columnas (0-based) según el diccionario en SKILL.md.
const COL = {
  contractId: 0, // A
  legacyId: 4, // E
  ejecutivoAsignado: 6, // G
  estado: 7, // H
  pais: 8, // I
  tipoEjecutivoPropiedad: 9, // J
  inicioContrato: 10, // K
  estadoContrato: 11, // L
  planPP: 13, // N
  tenantPlanName: 14, // O
  valorCanon: 15, // P
  tenantName: 20, // U
  tenantPhone: 21, // V
  tenantEmail: 22, // W
  macrozoneName: 23, // X
  fullAddress: 24, // Y
  cuotasMorosasTexto: 25, // Z
  primerMesMoroso: 26, // AA
  ultimoMesMoroso: 27, // AB
  montoDeuda: 28, // AC
  detalleCuotasMorosas: 29, // AD
  multaPorRetrasos: 30, // AE
  otrasMultas: 31, // AF
  atrasos: 32, // AG
  morosoDesde: 33, // AH
  retrasoActual: 34, // AI
  ultimoPago: 37, // AL
  retrasoUltimoPago: 38, // AM
  comportamientoPago: 40, // AO
  companiaSeguros: 45, // AT
  mesesGarantizados: 46, // AU
  siniestroEnSistema: 47, // AV
  etapaSiniestroSistema: 48, // AW
  tipificacion: 49, // AX
  etapaCobro: 50, // AY
  fechaAcuerdo: 52, // BA
  fechaUltimaGestion: 53, // BB
  observaciones: 54, // BC
  dicom: 56, // BE
  fechaPrimeraVisita: 61, // BJ
  observacionPrimeraVisita: 62, // BK
  fechaSegundaVisita: 63, // BL
  observacionSegundaVisita: 64, // BM
  fechaTerceraVisita: 65, // BN
  observacionTerceraVisita: 66, // BO
  linkKustomer: 68, // BQ
} as const;

// ─── Helpers de coerción ────────────────────────────────────────────────────

function toString(v: RawCell): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s === "" ? null : s;
}

function toNumber(v: RawCell): number | null {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const cleaned = String(v).replace(/\./g, "").replace(/,/g, ".").trim();
  if (cleaned === "") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function toBoolean(v: RawCell): boolean | null {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v !== 0;
  const s = String(v).trim().toLowerCase();
  if (["si", "sí", "yes", "1", "true", "x"].includes(s)) return true;
  if (["no", "0", "false"].includes(s)) return false;
  return null;
}

/**
 * Convierte un serial Excel (días desde 1899-12-30) a Date UTC.
 * 25569 = días entre 1899-12-30 y 1970-01-01.
 */
function serialToDate(serial: number): Date {
  const utcMs = (serial - 25569) * 86400 * 1000;
  return new Date(utcMs);
}

/**
 * Parser robusto de fechas. Acepta:
 *   - número serial de Excel / Google Sheets
 *   - string ISO (`2026-05-15`, `2026-05-15T03:00:00Z`)
 *   - string DD/MM/YYYY o DD-MM-YYYY
 * Devuelve `null` si el año está fuera del rango razonable [1990, 2030]
 * (defensivo contra celdas mal interpretadas, ej. año ~20300).
 */
function toDate(v: RawCell): Date | null {
  if (v === null || v === undefined || v === "") return null;

  let d: Date | null = null;

  if (typeof v === "number") {
    if (!Number.isFinite(v) || v <= 0) return null;
    d = serialToDate(v);
  } else if (v instanceof Date) {
    d = v;
  } else {
    const s = String(v).trim();
    if (s === "") return null;

    const ddmmyyyy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/.exec(s);
    if (ddmmyyyy) {
      const [, day, month, yearRaw] = ddmmyyyy;
      const year =
        yearRaw.length === 2 ? 2000 + Number(yearRaw) : Number(yearRaw);
      d = new Date(Date.UTC(year, Number(month) - 1, Number(day)));
    } else {
      const parsed = new Date(s);
      d = Number.isNaN(parsed.getTime()) ? null : parsed;
    }
  }

  if (!d || Number.isNaN(d.getTime())) return null;

  const year = d.getUTCFullYear();
  if (year < 1990 || year > 2030) return null;
  return d;
}

function toEstado(v: RawCell): Estado | null {
  const s = toString(v);
  if (s === "Al día" || s === "Al dia") return "Al día";
  if (s === "Moroso") return "Moroso";
  return null;
}

// ─── Auth y fetch ───────────────────────────────────────────────────────────

function getAuthClient() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const key = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!email || !key) {
    throw new Error(
      "Faltan variables de entorno: GOOGLE_SERVICE_ACCOUNT_EMAIL o GOOGLE_PRIVATE_KEY",
    );
  }

  return new google.auth.JWT({
    email,
    key,
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  });
}

async function fetchRawRows(): Promise<RawRow[]> {
  const sheetId = process.env.GOOGLE_SHEET_ID_COBRANZAS;
  if (!sheetId) {
    throw new Error("Falta la variable de entorno GOOGLE_SHEET_ID_COBRANZAS");
  }

  const auth = getAuthClient();
  const sheets = google.sheets({ version: "v4", auth });

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: sheetId,
    range: RANGE,
    valueRenderOption: "UNFORMATTED_VALUE",
    dateTimeRenderOption: "SERIAL_NUMBER",
  });

  return (response.data.values ?? []) as RawRow[];
}

// ─── Parser principal ───────────────────────────────────────────────────────

function parseRow(raw: RawRow): CobranzaRow | null {
  const contractId = toString(raw[COL.contractId]);
  if (!contractId) return null;

  return {
    contractId,
    legacyId: toString(raw[COL.legacyId]),
    ejecutivoAsignado: toString(raw[COL.ejecutivoAsignado]),
    estado: toEstado(raw[COL.estado]),
    pais: toString(raw[COL.pais]),
    tipoEjecutivoPropiedad: toString(raw[COL.tipoEjecutivoPropiedad]),
    inicioContrato: toDate(raw[COL.inicioContrato]),
    estadoContrato: toString(raw[COL.estadoContrato]),
    planPP: toString(raw[COL.planPP]),
    tenantPlanName: toString(raw[COL.tenantPlanName]),
    valorCanon: toNumber(raw[COL.valorCanon]),

    tenantName: toString(raw[COL.tenantName]),
    tenantPhone: toString(raw[COL.tenantPhone]),
    tenantEmail: toString(raw[COL.tenantEmail]),
    macrozoneName: toString(raw[COL.macrozoneName]),
    fullAddress: toString(raw[COL.fullAddress]),

    cuotasMorosasTexto: toString(raw[COL.cuotasMorosasTexto]),
    cuotasMorosas: toNumber(raw[COL.cuotasMorosasTexto]),
    primerMesMoroso: toDate(raw[COL.primerMesMoroso]),
    ultimoMesMoroso: toDate(raw[COL.ultimoMesMoroso]),
    montoDeuda: toNumber(raw[COL.montoDeuda]),
    detalleCuotasMorosas: toString(raw[COL.detalleCuotasMorosas]),
    multaPorRetrasos: toNumber(raw[COL.multaPorRetrasos]),
    otrasMultas: toNumber(raw[COL.otrasMultas]),
    atrasos: toNumber(raw[COL.atrasos]),
    morosoDesde: toDate(raw[COL.morosoDesde]),
    retrasoActual: toNumber(raw[COL.retrasoActual]),
    ultimoPago: toDate(raw[COL.ultimoPago]),
    retrasoUltimoPago: toNumber(raw[COL.retrasoUltimoPago]),
    comportamientoPago: toString(raw[COL.comportamientoPago]),

    companiaSeguros: toString(raw[COL.companiaSeguros]),
    mesesGarantizados: toNumber(raw[COL.mesesGarantizados]),
    siniestroEnSistema: toString(raw[COL.siniestroEnSistema]),
    etapaSiniestroSistema: toString(raw[COL.etapaSiniestroSistema]),

    tipificacion: toString(raw[COL.tipificacion]),
    etapaCobro: toString(raw[COL.etapaCobro]),
    fechaAcuerdo: toDate(raw[COL.fechaAcuerdo]),
    fechaUltimaGestion: toDate(raw[COL.fechaUltimaGestion]),
    observaciones: toString(raw[COL.observaciones]),
    dicom: toBoolean(raw[COL.dicom]),
    fechaPrimeraVisita: toDate(raw[COL.fechaPrimeraVisita]),
    observacionPrimeraVisita: toString(raw[COL.observacionPrimeraVisita]),
    fechaSegundaVisita: toDate(raw[COL.fechaSegundaVisita]),
    observacionSegundaVisita: toString(raw[COL.observacionSegundaVisita]),
    fechaTerceraVisita: toDate(raw[COL.fechaTerceraVisita]),
    observacionTerceraVisita: toString(raw[COL.observacionTerceraVisita]),
    linkKustomer: toString(raw[COL.linkKustomer]),
  };
}

// ─── API pública ────────────────────────────────────────────────────────────

/**
 * Devuelve todas las filas chilenas de la hoja CL parseadas a `CobranzaRow`.
 * Filtra defensivamente por `pais === 'Chile'` (o pais === null si todavía no se
 * ha llenado: la planilla CL es mono-país).
 *
 * Si la lectura falla (env vars ausentes, error de API, etc.) devuelve un
 * `LoadResult` con `rows: []` y `error` con el mensaje para mostrar en UI.
 */
export async function getCobranzasRows(): Promise<LoadResult> {
  const generatedAt = new Date();

  try {
    const rawRows = await fetchRawRows();
    const dataRows = rawRows.slice(HEADER_ROWS);

    const rows: CobranzaRow[] = [];
    for (const raw of dataRows) {
      const parsed = parseRow(raw);
      if (!parsed) continue;
      // Defensivo: la hoja CL es mono-país (Chile). Si en algún momento se
      // agregan otros países, los excluimos.
      if (parsed.pais && parsed.pais !== "Chile") continue;
      rows.push(parsed);
    }

    return { rows, error: null, generatedAt };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[sheets] Error leyendo la planilla CL:", message);
    return { rows: [], error: message, generatedAt };
  }
}

// ─── Planilla Siniestros (independiente) ────────────────────────────────────

/**
 * Mapeo de columnas de la planilla "Siniestros Regional" (hoja `CL`).
 *
 * ⚠ BUG HISTÓRICO DE HEADERS: la fila 1 (etiquetas amigables) NO coincide con
 * la fila 2 (campos técnicos). Los datos siguen la fila técnica, pero ni
 * siquiera los nombres técnicos son confiables. Se accede SIEMPRE por índice
 * de columna, no por nombre:
 *
 *   - AU (idx 46) trae teléfonos de administración (descartado).
 *   - AV (idx 47) trae la ASEGURADORA REAL (Avla / Houm), no "siniestro en sistema".
 *   - AW (idx 48) trae los MESES GARANTIZADOS REALES (0 / 6 / 12), no "etapa siniestro".
 *
 * No "limpiar" estos índices renombrando: están atados a la realidad de la
 * planilla, no a su documentación.
 */
const SIN_SHEET_NAME = "CL";
const SIN_RANGE = `${SIN_SHEET_NAME}!A1:CM`;
const SIN_HEADER_ROWS = 3;

const SIN_COL = {
  contractId: 0, // A
  ejecutivo: 6, // G
  estadoSiniestro: 7, // H
  pais: 8, // I
  estadoContrato: 10, // K
  canon: 14, // O
  tenantName: 19, // T
  comuna: 22, // W
  cuotasMorosas: 24, // Y
  primerMesMoroso: 25, // Z
  ultimoMesMoroso: 26, // AA
  montoDeuda: 27, // AB
  multa: 29, // AD
  aseguradora: 47, // AV ← bug: el header dice "siniestro en sistema"
  mesesGarantizados: 48, // AW ← bug: el header dice "etapa siniestro sistema"
  tipoSiniestro: 55, // BD
  etapaSiniestro: 56, // BE
  linkKustomer: 65, // BN
} as const;

function toEstadoSiniestro(v: RawCell): EstadoSiniestro | null {
  const s = toString(v);
  if (s === null) return null;
  if (s === "Siniestros") return "Siniestros";
  if (s === "Finalizado") return "Finalizado";
  if (s === "Moroso") return "Moroso";
  if (s === "Al día" || s === "Al dia") return "Al día";
  return null;
}

function toEstadoContratoSiniestro(v: RawCell): EstadoContrato {
  const s = toString(v);
  if (s === "LEASED") return "LEASED";
  if (s === "FINISHED_PROPERLY") return "FINISHED_PROPERLY";
  return "OTHER";
}

function toAseguradora(v: RawCell): AseguradoraSiniestro | null {
  const s = toString(v);
  if (s === null) return null;
  const norm = s.toLowerCase().trim();
  if (norm === "avla") return "Avla";
  if (norm === "houm") return "Houm";
  return null;
}

async function fetchSiniestrosRawRows(): Promise<RawRow[]> {
  const sheetId = process.env.GOOGLE_SHEET_ID_SINIESTROS;
  if (!sheetId) {
    throw new Error("Falta la variable de entorno GOOGLE_SHEET_ID_SINIESTROS");
  }

  const auth = getAuthClient();
  const sheets = google.sheets({ version: "v4", auth });

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: sheetId,
    range: SIN_RANGE,
    valueRenderOption: "UNFORMATTED_VALUE",
    dateTimeRenderOption: "SERIAL_NUMBER",
  });

  return (response.data.values ?? []) as RawRow[];
}

function parseSiniestroRow(raw: RawRow): SiniestroRow | null {
  const contractId = toString(raw[SIN_COL.contractId]);
  if (!contractId) return null;

  return {
    contractId,
    ejecutivo: toString(raw[SIN_COL.ejecutivo]),
    estadoSiniestro: toEstadoSiniestro(raw[SIN_COL.estadoSiniestro]),
    pais: toString(raw[SIN_COL.pais]),
    estadoContrato: toEstadoContratoSiniestro(raw[SIN_COL.estadoContrato]),
    canon: toNumber(raw[SIN_COL.canon]),
    tenantName: toString(raw[SIN_COL.tenantName]),
    comuna: toString(raw[SIN_COL.comuna]),
    cuotasMorosas: toNumber(raw[SIN_COL.cuotasMorosas]),
    primerMesMoroso: toDate(raw[SIN_COL.primerMesMoroso]),
    ultimoMesMoroso: toDate(raw[SIN_COL.ultimoMesMoroso]),
    montoDeuda: toNumber(raw[SIN_COL.montoDeuda]),
    multa: toNumber(raw[SIN_COL.multa]),
    aseguradora: toAseguradora(raw[SIN_COL.aseguradora]),
    mesesGarantizados: toNumber(raw[SIN_COL.mesesGarantizados]),
    tipoSiniestro: toString(raw[SIN_COL.tipoSiniestro]),
    etapaSiniestro: toString(raw[SIN_COL.etapaSiniestro]),
    linkKustomer: toString(raw[SIN_COL.linkKustomer]),
  };
}

// ─── Hoja `recover_rate` (planilla Metabase) ────────────────────────────────

/**
 * Estructura de la hoja `recover_rate` del spreadsheet de Metabase:
 *
 * | Col A | themonth         | snapshot del ETL (ruido, se ignora) |
 * | Col B | theday           | serial Excel del día del corte      |
 * | Col C | day_number       | día del ciclo (1..31)               |
 * | Col D | unpaid_per_day   | contratos morosos restantes ese día |
 *
 * La cohorte real se identifica por `YYYY-MM` extraído de `theday` (UTC),
 * NO por `themonth`. Esto se verificó inspeccionando los datos: hay 12 cohortes
 * mensuales (mayo 2025 → abril 2026) con curvas de recuperación día a día.
 */
const RECOVERY_SHEET_NAME = "recover_rate";
const RECOVERY_RANGE = `${RECOVERY_SHEET_NAME}!A2:D10000`;

const RECOVERY_COL = {
  themonth: 0,
  theday: 1,
  dayNumber: 2,
  unpaidPerDay: 3,
} as const;

function monthKeyFromDate(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

async function fetchRecoveryRawRows(): Promise<RawRow[]> {
  const sheetId = process.env.GOOGLE_SHEET_ID_METABASE;
  if (!sheetId) {
    throw new Error("Falta la variable de entorno GOOGLE_SHEET_ID_METABASE");
  }

  const auth = getAuthClient();
  const sheets = google.sheets({ version: "v4", auth });

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: sheetId,
    range: RECOVERY_RANGE,
    valueRenderOption: "UNFORMATTED_VALUE",
    dateTimeRenderOption: "SERIAL_NUMBER",
  });

  return (response.data.values ?? []) as RawRow[];
}

function parseRecoveryRow(raw: RawRow): RecoveryRateRow | null {
  const theDay = toDate(raw[RECOVERY_COL.theday]);
  const dayNumber = toNumber(raw[RECOVERY_COL.dayNumber]);
  const unpaid = toNumber(raw[RECOVERY_COL.unpaidPerDay]);

  if (!theDay || dayNumber === null || unpaid === null) return null;
  if (dayNumber < 1 || dayNumber > 31) return null;
  if (unpaid < 0) return null;

  return {
    monthKey: monthKeyFromDate(theDay),
    theDay,
    dayNumber,
    unpaid,
  };
}

/**
 * Lee la hoja `recover_rate` del spreadsheet de Metabase y devuelve las filas
 * parseadas. Se descartan filas con fechas inválidas o sin métricas útiles.
 *
 * Si la lectura falla, devuelve `{ rows: [], error }` para que la UI pueda
 * mostrar un mensaje amistoso sin crashear.
 */
export async function getRecoveryRateRows(): Promise<RecoveryLoadResult> {
  const generatedAt = new Date();
  try {
    const rawRows = await fetchRecoveryRawRows();
    const rows: RecoveryRateRow[] = [];
    for (const raw of rawRows) {
      const parsed = parseRecoveryRow(raw);
      if (parsed) rows.push(parsed);
    }
    return { rows, error: null, generatedAt };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[sheets] Error leyendo recover_rate:", message);
    return { rows: [], error: message, generatedAt };
  }
}

// ─── Hoja `mora_mes_1` (planilla Metabase) ──────────────────────────────────

/**
 * Estructura de la hoja `mora_mes_1`:
 *
 * | Col A | themonth         | serial Excel del primer día del mes |
 * | Col B | mora_mes_1       | % portafolio con 1 mes de mora      |
 * | Col C | mora_mes_2       | % portafolio con 2 meses de mora    |
 * | ...   | ...              | ...                                  |
 * | Col Z | mora_mes_25      | % portafolio con 25 meses de mora   |
 *
 * - Los valores vienen en **escala 0-100** (ej. `1.41` = 1,41%).
 * - `themonth` SÍ refleja el mes real (a diferencia de `recover_rate` donde
 *   era un timestamp ETL).
 * - Las cohortes están ordenadas en la hoja del más reciente al más antiguo.
 */
const MORA_MES1_SHEET_NAME = "mora_mes_1";
const MORA_MES1_RANGE = `${MORA_MES1_SHEET_NAME}!A1:Z10000`;
const MORA_MES1_MAX_AGE = 25;

const MONTH_LABELS_ES_FULL = [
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

function parseMoraMes1Row(raw: RawRow): MoraMes1Row | null {
  const monthDate = toDate(raw[0]);
  if (!monthDate) return null;

  const byAge: number[] = [];
  for (let i = 1; i <= MORA_MES1_MAX_AGE; i++) {
    const v = toNumber(raw[i]);
    byAge.push(v === null ? 0 : v);
  }

  const total = byAge.reduce((acc, v) => acc + v, 0);

  const y = monthDate.getUTCFullYear();
  const m = monthDate.getUTCMonth();
  const monthKey = `${y}-${String(m + 1).padStart(2, "0")}`;
  const monthLabel = `${MONTH_LABELS_ES_FULL[m]} ${y}`;

  return {
    monthKey,
    monthLabel,
    monthDate,
    byAge,
    total,
  };
}

/**
 * Lee la hoja `mora_mes_1` del spreadsheet de Metabase. Si hay error de
 * lectura devuelve `{ rows: [], error }` para que la UI muestre un banner.
 */
export async function getMoraMes1Rows(): Promise<MoraMes1LoadResult> {
  const generatedAt = new Date();
  const sheetId = process.env.GOOGLE_SHEET_ID_METABASE;
  if (!sheetId) {
    return {
      rows: [],
      error: "Falta la variable de entorno GOOGLE_SHEET_ID_METABASE",
      generatedAt,
    };
  }

  try {
    const auth = getAuthClient();
    const sheets = google.sheets({ version: "v4", auth });
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: sheetId,
      range: MORA_MES1_RANGE,
      valueRenderOption: "UNFORMATTED_VALUE",
      dateTimeRenderOption: "SERIAL_NUMBER",
    });
    const rawRows = (response.data.values ?? []) as RawRow[];
    // Saltar la primera fila (header)
    const dataRows = rawRows.slice(1);
    const rows: MoraMes1Row[] = [];
    for (const raw of dataRows) {
      const parsed = parseMoraMes1Row(raw);
      if (parsed) rows.push(parsed);
    }
    return { rows, error: null, generatedAt };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[sheets] Error leyendo mora_mes_1:", message);
    return { rows: [], error: message, generatedAt };
  }
}

/**
 * Lee la hoja `CL` de la planilla "Siniestros Regional" y devuelve las filas
 * chilenas tipadas a `SiniestroRow`.
 *
 * Filtra defensivamente por `pais === 'Chile'` (hay ~3 casos sin país que se
 * descartan). Si la lectura falla, devuelve `{ rows: [], error }` para que la
 * UI muestre un mensaje sin crashear.
 */
export async function getSiniestrosRows(): Promise<SiniestrosLoadResult> {
  const generatedAt = new Date();

  try {
    const rawRows = await fetchSiniestrosRawRows();
    const dataRows = rawRows.slice(SIN_HEADER_ROWS);

    const rows: SiniestroRow[] = [];
    for (const raw of dataRows) {
      const parsed = parseSiniestroRow(raw);
      if (!parsed) continue;
      if (parsed.pais !== "Chile") continue;
      rows.push(parsed);
    }

    return { rows, error: null, generatedAt };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[sheets] Error leyendo la planilla Siniestros:", message);
    return { rows: [], error: message, generatedAt };
  }
}
