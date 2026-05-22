import { formatCLPCompact, formatNumber } from "@/lib/format";
import type { SiniestrosKpis } from "@/lib/types";

interface Props {
  kpis: SiniestrosKpis;
}

/**
 * Cabecera de KPIs de la pestaña Siniestros con la composición del portafolio.
 *
 * Tres tarjetas en línea: activos (LEASED), finalizados (FINISHED) y en
 * transición (morosos + al día). Reproducen el patrón visual del header de
 * Cobranzas pero con paletas diferentes para evitar confusión cruzada.
 *
 * @domain siniestros
 */
export default function KpiHeaderSiniestros({ kpis }: Props) {
  const activos = kpis.activosLeased;
  const activosTotal = activos.casos + kpis.activosFinished.casos;
  const finalizados = kpis.finalizados;
  const transicion = kpis.transicion;

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      <KpiSiniestroCard
        label="Siniestros activos · LEASED"
        value={formatNumber(activos.casos)}
        accent="red"
        primary={`${formatCLPCompact(activos.deuda)} en deuda`}
        secondary={`${formatCLPCompact(activos.multa)} en multas · ${formatNumber(
          activosTotal,
        )} activos totales`}
      />
      <KpiSiniestroCard
        label="Siniestros finalizados"
        value={formatNumber(finalizados.casos)}
        accent="slate"
        primary={`${formatCLPCompact(finalizados.deuda)} en deuda`}
        secondary={`${formatCLPCompact(finalizados.multa)} en multas · proceso cerrado`}
      />
      <KpiSiniestroCard
        label="En transición"
        value={`${formatNumber(transicion.morosos)} + ${formatNumber(
          transicion.alDia,
        )}`}
        accent="blue"
        primary={`${formatCLPCompact(transicion.deudaMorosos)} en deuda activa`}
        secondary={`${formatNumber(transicion.morosos)} morosos · ${formatNumber(
          transicion.alDia,
        )} al día (vuelven al ciclo)`}
      />
    </div>
  );
}

interface CardProps {
  label: string;
  value: string;
  primary: string;
  secondary: string;
  accent: "red" | "slate" | "blue";
}

const ACCENTS: Record<
  CardProps["accent"],
  { bg: string; border: string; label: string; value: string; sub: string }
> = {
  red: {
    bg: "bg-red-50/60",
    border: "border-l-red-600",
    label: "text-red-700",
    value: "text-red-900",
    sub: "text-red-800/80",
  },
  slate: {
    bg: "bg-slate-50",
    border: "border-l-slate-500",
    label: "text-slate-600",
    value: "text-slate-900",
    sub: "text-slate-600",
  },
  blue: {
    bg: "bg-blue-50/70",
    border: "border-l-blue-600",
    label: "text-blue-700",
    value: "text-blue-900",
    sub: "text-blue-800/80",
  },
};

function KpiSiniestroCard({
  label,
  value,
  primary,
  secondary,
  accent,
}: CardProps) {
  const c = ACCENTS[accent];
  return (
    <div
      className={`${c.bg} rounded-2xl border border-slate-100 border-l-4 ${c.border} p-5 shadow-sm`}
    >
      <p
        className={`text-[11px] font-bold uppercase tracking-[0.08em] ${c.label}`}
      >
        {label}
      </p>
      <p
        className={`mt-1.5 text-4xl font-extrabold leading-tight tabular-nums ${c.value}`}
      >
        {value}
      </p>
      <p className={`mt-1.5 text-sm font-semibold tabular-nums ${c.sub}`}>
        {primary}
      </p>
      <p className={`mt-0.5 text-[11px] font-medium ${c.sub}`}>{secondary}</p>
    </div>
  );
}
