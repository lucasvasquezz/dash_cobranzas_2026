/**
 * Formatters de presentación.
 *
 * - CLP siempre sin decimales (es el estándar chileno).
 * - Fechas en formato DD/MM/YYYY o "—" si null.
 * - "Hoy" se calcula tomando la fecha actual y convirtiéndola al calendario
 *   civil de America/Santiago (sin colgar de la TZ del servidor donde corra).
 */

const CLP_FORMATTER = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0,
});

const NUMBER_FORMATTER = new Intl.NumberFormat("es-CL");

const COMPACT_CLP_FORMATTER = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  notation: "compact",
  maximumFractionDigits: 1,
});

export function formatCLP(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount))
    return "—";
  return CLP_FORMATTER.format(amount);
}

export function formatCLPCompact(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount))
    return "—";
  return COMPACT_CLP_FORMATTER.format(amount);
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return NUMBER_FORMATTER.format(value);
}

export function formatPct(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return "—";
  return `${value.toFixed(digits)}%`;
}

export function formatDate(date: Date | null | undefined): string {
  if (!date || Number.isNaN(date.getTime())) return "—";
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const year = date.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Devuelve la fecha de "hoy" en el calendario civil de America/Santiago,
 * normalizada a 00:00 UTC del día correspondiente.
 *
 * Esto evita que un servidor en UTC (Vercel) ejecutándose justo después de
 * medianoche UTC pero antes de medianoche en Chile reporte un día equivocado.
 */
export function todayInSantiago(): Date {
  const now = new Date();
  // Usamos Intl para obtener Y/M/D en zona Chile sin importar TZ del proceso.
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Santiago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value ?? "0");

  const year = get("year");
  const month = get("month");
  const day = get("day");

  return new Date(Date.UTC(year, month - 1, day));
}
