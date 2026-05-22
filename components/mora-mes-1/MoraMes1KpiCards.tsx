import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Gauge,
  Info,
  Minus,
  Sparkles,
  TrendingUp,
} from "lucide-react";

import { formatPct } from "@/lib/format";
import type { MoraMes1Aggregate } from "@/lib/types";

interface Props {
  agg: MoraMes1Aggregate;
}

/**
 * Cards resumen del módulo Mora Mes 1.
 *
 * @domain mora
 */
export default function MoraMes1KpiCards({ agg }: Props) {
  const scope =
    agg.horizon === "all"
      ? `los últimos ${agg.months.length} meses`
      : `los últimos ${agg.horizon} meses`;

  const trendAbs = Math.abs(agg.trendPpPerMonth);
  const trendDirection =
    trendAbs < 0.005 ? "flat" : agg.trendPpPerMonth > 0 ? "up" : "down";

  const trendLabel =
    trendDirection === "flat"
      ? "Estable"
      : trendDirection === "up"
        ? `+${trendAbs.toFixed(2)} pp/mes`
        : `−${trendAbs.toFixed(2)} pp/mes`;

  const trendDescription =
    trendDirection === "flat"
      ? "La mora total se mantiene estable mes a mes."
      : trendDirection === "up"
        ? "La mora total tiende al alza: la situación se está deteriorando."
        : "La mora total tiende a la baja: el portafolio está mejorando.";

  const TrendIcon =
    trendDirection === "flat"
      ? Minus
      : trendDirection === "up"
        ? ArrowUpRight
        : ArrowDownRight;

  const trendAccent: "slate" | "red" | "green" =
    trendDirection === "flat" ? "slate" : trendDirection === "up" ? "red" : "green";

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
      <Card
        accent="red"
        icon={<Gauge className="h-4 w-4" />}
        label="Mora total promedio"
        value={formatPct(agg.avgTotalPct, 2)}
        formula="Σ mora_mes_1..25 / N meses"
        description={`Porcentaje promedio del portafolio que estuvo moroso (cualquier edad) durante ${scope}.`}
      />
      <Card
        accent="amber"
        icon={<Sparkles className="h-4 w-4" />}
        label="Entradas nuevas · mora 1 mes"
        value={formatPct(agg.avgNewMoraPct, 2)}
        formula="Σ mora_mes_1 / N meses"
        description={`Promedio mensual de contratos que entran a mora con 1 sola cuota impaga. Indicador líder de presión nueva en ${scope}.`}
      />
      <Card
        accent="purple"
        icon={<AlertTriangle className="h-4 w-4" />}
        label="Mora crítica · ≥ 4 meses"
        value={formatPct(agg.avgCriticalMoraPct, 2)}
        formula="Σ mora_mes_4..25 / N meses"
        description={`Promedio del % del portafolio con 4 o más cuotas impagas. Casos típicamente en proceso judicial o restitución.`}
      />
      <Card
        accent={trendAccent}
        icon={<TrendingUp className="h-4 w-4" />}
        label="Tendencia · mora total"
        value={trendLabel}
        formula="Regresión lineal simple (pp/mes)"
        description={trendDescription}
      />

      <Card
        accent="slate"
        icon={<Info className="h-4 w-4" />}
        label="Mes con menos mora"
        value={
          agg.bestMonth
            ? `${formatPct(agg.bestMonth.total, 2)}`
            : "—"
        }
        formula={agg.bestMonth ? agg.bestMonth.monthLabel : ""}
        description="Mejor mes del horizonte (menor mora total del portafolio)."
        fullWidth
      />
      <Card
        accent="slate"
        icon={<Info className="h-4 w-4" />}
        label="Mes con más mora"
        value={
          agg.worstMonth
            ? `${formatPct(agg.worstMonth.total, 2)}`
            : "—"
        }
        formula={agg.worstMonth ? agg.worstMonth.monthLabel : ""}
        description="Peor mes del horizonte (mayor mora total). Útil para detectar picos puntuales o estacionalidad."
        fullWidth
      />
      <Card
        accent="slate"
        icon={
          TrendIcon ? <TrendIcon className="h-4 w-4" /> : <Info className="h-4 w-4" />
        }
        label="Universo"
        value={`${agg.months.length} cohortes`}
        formula={
          agg.months.length > 0
            ? `${agg.months[0].monthLabel} → ${agg.months[agg.months.length - 1].monthLabel}`
            : ""
        }
        description="Cantidad de cohortes mensuales incluidas en el horizonte seleccionado."
        fullWidth
      />
      <Card
        accent="slate"
        icon={<Info className="h-4 w-4" />}
        label="Mora 2-3 meses promedio"
        value={formatPct(
          agg.months.length > 0
            ? agg.months.reduce(
                (acc, m) => acc + sumByAgeRange(m.byAge, 2, 3),
                0,
              ) / agg.months.length
            : 0,
          2,
        )}
        formula="Σ (mora_mes_2 + mora_mes_3) / N"
        description="Zona intermedia: casos que pasaron del 'limbo' a estar realmente en gestión activa de cobranza."
        fullWidth
      />
    </div>
  );
}

function sumByAgeRange(byAge: readonly number[], from: number, to: number): number {
  let total = 0;
  for (let age = from; age <= to; age++) {
    const idx = age - 1;
    if (idx >= 0 && idx < byAge.length) total += byAge[idx];
  }
  return total;
}

interface CardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  formula: string;
  description: string;
  accent: "red" | "amber" | "purple" | "green" | "slate";
  fullWidth?: boolean;
}

const ACCENTS: Record<
  CardProps["accent"],
  { bg: string; border: string; label: string; value: string; icon: string }
> = {
  red: {
    bg: "bg-red-50",
    border: "border-l-red-500",
    label: "text-red-700",
    value: "text-red-900",
    icon: "bg-red-100 text-red-700",
  },
  amber: {
    bg: "bg-amber-50",
    border: "border-l-amber-500",
    label: "text-amber-700",
    value: "text-amber-900",
    icon: "bg-amber-100 text-amber-700",
  },
  purple: {
    bg: "bg-purple-50",
    border: "border-l-purple-500",
    label: "text-purple-700",
    value: "text-purple-900",
    icon: "bg-purple-100 text-purple-700",
  },
  green: {
    bg: "bg-emerald-50",
    border: "border-l-emerald-600",
    label: "text-emerald-700",
    value: "text-emerald-900",
    icon: "bg-emerald-100 text-emerald-700",
  },
  slate: {
    bg: "bg-white",
    border: "border-l-slate-300",
    label: "text-slate-500",
    value: "text-slate-800",
    icon: "bg-slate-100 text-slate-600",
  },
};

function Card({
  icon,
  label,
  value,
  formula,
  description,
  accent,
}: CardProps) {
  const c = ACCENTS[accent];
  return (
    <div
      className={`${c.bg} rounded-2xl border border-slate-100 border-l-4 ${c.border} p-4 shadow-sm`}
      title={description}
    >
      <div className="flex items-center gap-2">
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-md ${c.icon}`}
        >
          {icon}
        </span>
        <p
          className={`text-[10px] font-bold uppercase tracking-[0.08em] ${c.label}`}
        >
          {label}
        </p>
      </div>
      <p
        className={`mt-2 text-2xl font-extrabold leading-tight tabular-nums ${c.value}`}
      >
        {value}
      </p>
      {formula && (
        <code className="mt-1 inline-block rounded bg-white/70 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
          {formula}
        </code>
      )}
      <p className="mt-2 text-[11px] font-medium text-slate-500">
        {description}
      </p>
    </div>
  );
}
