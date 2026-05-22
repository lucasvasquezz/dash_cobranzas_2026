import {
  Headphones,
  Info,
  Trophy,
  TrendingDown,
  Gauge,
  Hourglass,
} from "lucide-react";

import { formatNumber, formatPct } from "@/lib/format";
import type { RecoveryAggregate } from "@/lib/types";

interface Props {
  agg: RecoveryAggregate;
}

/**
 * Cuatro KPIs resumen del horizonte de recovery seleccionado.
 *
 * Cada card incluye una explicación breve del cálculo en formato tooltip
 * (title) + leyenda inline para que el usuario entienda la métrica sin abrir
 * tooltips.
 *
 * @domain recovery
 */
export default function RecoveryKpiCards({ agg }: Props) {
  const scope =
    agg.viewMode === "horizon"
      ? `los últimos ${agg.horizon} meses`
      : agg.months.length === 1
        ? `el mes ${agg.months[0].monthLabel}`
        : `${agg.months.length} meses seleccionados`;

  const universeLabel =
    agg.viewMode === "horizon"
      ? `${agg.months.length} cohortes`
      : agg.months.length === 1
        ? "1 cohorte"
        : `${agg.months.length} cohortes`;

  return (
    <div className="space-y-4">
      {/* Bloque 1: Recuperación total (base día 1) */}
      <SectionHeading
        title="Recuperación total (base día 1)"
        subtitle="Mide la performance global del corte. Incluye los pagos 'naturales' del 1-4 (gente que paga tarde pero sin gestión) y la recuperación gestionada del 5+ en adelante."
      />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
      <Card
        accent="green"
        icon={<Gauge className="h-4 w-4" />}
        label={
          agg.months.length === 1
            ? "Tasa de recuperación"
            : "Tasa de recuperación promedio"
        }
        value={formatPct(agg.avgRecoveryRatePct)}
        formula={
          agg.months.length === 1
            ? "(inicial − final) / inicial × 100"
            : "Σ (recuperados / inicial) ÷ N meses"
        }
        description={`${agg.months.length === 1 ? "Tasa final" : "Promedio simple de la tasa final"} de ${scope}. Mide qué fracción del stock moroso inicial se logró recuperar al cierre del ciclo.`}
      />
      <Card
        accent="blue"
        icon={<Hourglass className="h-4 w-4" />}
        label="Día al 50%"
        value={
          agg.avgDayToFiftyPct !== null
            ? `Día ${agg.avgDayToFiftyPct.toFixed(1)}`
            : "—"
        }
        formula="Primer día donde recovered ≥ 50%"
        description="Velocidad de recuperación: en cuántos días, en promedio, se logra cobrar la mitad de los morosos del mes. Más bajo = más rápido."
      />
      <Card
        accent="amber"
        icon={<Hourglass className="h-4 w-4" />}
        label="Día al 90%"
        value={
          agg.avgDayToNinetyPct !== null
            ? `Día ${agg.avgDayToNinetyPct.toFixed(1)}`
            : "—"
        }
        formula="Primer día donde recovered ≥ 90%"
        description="Cuándo se cierra el ciclo. Si el promedio es ~15 días, los morosos suelen pagar en la primera quincena."
      />
      <Card
        accent="orange"
        icon={<Trophy className="h-4 w-4" />}
        label={agg.months.length === 1 ? "Mes seleccionado" : "Mejor / peor mes"}
        value={
          agg.months.length === 1 && agg.bestMonth
            ? formatPct(agg.bestMonth.recoveryRatePct, 1)
            : agg.bestMonth && agg.worstMonth
              ? `${formatPct(agg.bestMonth.recoveryRatePct, 1)} / ${formatPct(agg.worstMonth.recoveryRatePct, 1)}`
              : "—"
        }
        formula={
          agg.months.length === 1 && agg.bestMonth
            ? agg.bestMonth.monthLabel
            : agg.bestMonth && agg.worstMonth
              ? `${agg.bestMonth.monthLabel} · ${agg.worstMonth.monthLabel}`
              : ""
        }
        description={
          agg.months.length === 1
            ? "Tasa de recuperación final del mes elegido."
            : "Comparación del mes con mejor y peor performance del periodo. Ayuda a detectar estacionalidad o eventos puntuales."
        }
      />

      <Card
        accent="slate"
        icon={<TrendingDown className="h-4 w-4" />}
        label="Días promedio de pago"
        value={
          agg.avgDaysToPayHorizon !== null
            ? `${agg.avgDaysToPayHorizon.toFixed(1)} días`
            : "—"
        }
        formula="Σ (día × pagados_día) / Σ pagados"
        description="Centroide ponderado: en promedio, en qué día del ciclo se concentran los pagos. Es un indicador de la 'demora típica'."
        fullWidth
      />

      <Card
        accent="slate"
        icon={<Info className="h-4 w-4" />}
        label={
          agg.viewMode === "horizon" ? "Universo del horizonte" : "Selección"
        }
        value={universeLabel}
        formula={
          agg.months.length > 0
            ? agg.months.length === 1
              ? agg.months[0].monthLabel
              : `${agg.months[0].monthLabel} → ${agg.months[agg.months.length - 1].monthLabel}`
            : ""
        }
        description={`Rango de meses cubiertos. Cada cohorte agrupa contratos morosos al primer día del mes y la curva muestra su recuperación día a día.`}
        fullWidth
      />

      <Card
        accent="slate"
        icon={<Info className="h-4 w-4" />}
        label={
          agg.months.length === 1 ? "Total recuperados" : "Total recuperados"
        }
        value={formatNumber(
          agg.months.reduce((acc, m) => acc + m.recoveredTotal, 0),
        )}
        formula={
          agg.months.length === 1 ? "inicial − final" : "Σ (inicial − final)"
        }
        description={`Suma de los contratos que pasaron de moroso a al-día durante el ciclo en ${scope}.`}
        fullWidth
      />

      <Card
        accent="slate"
        icon={<Info className="h-4 w-4" />}
        label={
          agg.months.length === 1 ? "Stock inicial" : "Stock inicial promedio"
        }
        value={
          agg.months.length > 0
            ? formatNumber(
                Math.round(
                  agg.months.reduce((acc, m) => acc + m.initialUnpaid, 0) /
                    Math.max(1, agg.months.length),
                ),
              )
            : "—"
        }
        formula={
          agg.months.length === 1 ? "unpaid_día_1" : "Σ inicial / N meses"
        }
        description={
          agg.months.length === 1
            ? "Cantidad de contratos morosos al primer día del ciclo."
            : "Cuántos contratos en promedio entran al ciclo de morosidad cada mes (primer día). Base sobre la que se calcula la tasa."
        }
        fullWidth
      />
      </div>

      {/* Bloque 2: Equipo de cobranzas (base día 5) */}
      <SectionHeading
        title="Equipo de cobranzas (base día 5)"
        subtitle="Los casos que llegan al día 5 sin haber pagado entran al pipeline del equipo. Acá se mide la performance del equipo descontando los pagos 'naturales' anteriores."
        accent="orange"
      />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
        <Card
          accent="orange"
          icon={<Headphones className="h-4 w-4" />}
          label={
            agg.months.length === 1
              ? "Tasa del equipo de cobranzas"
              : "Tasa del equipo · promedio"
          }
          value={formatPct(agg.avgRecoveryRatePctFromDay5)}
          formula="(unpaid_día_5 − unpaid_final) / unpaid_día_5 × 100"
          description={`Qué fracción de los casos morosos que entran al día 5 (cuando el equipo los toma) se logra cobrar al cierre del ciclo. ${
            agg.months.length === 1 ? "Mes seleccionado." : `Promedio de ${scope}.`
          }`}
        />
        <Card
          accent="blue"
          icon={<Hourglass className="h-4 w-4" />}
          label="Día al 50% · cobranza"
          value={
            agg.avgDayToFiftyPctFromDay5 !== null
              ? `Día ${agg.avgDayToFiftyPctFromDay5.toFixed(1)}`
              : "—"
          }
          formula="Primer día ≥ 5 donde recovered ≥ 50%"
          description="Velocidad efectiva del equipo: cuántos días tarda en cobrar a la mitad de los casos que recibió."
        />
        <Card
          accent="amber"
          icon={<Hourglass className="h-4 w-4" />}
          label="Día al 90% · cobranza"
          value={
            agg.avgDayToNinetyPctFromDay5 !== null
              ? `Día ${agg.avgDayToNinetyPctFromDay5.toFixed(1)}`
              : "—"
          }
          formula="Primer día ≥ 5 donde recovered ≥ 90%"
          description="Cuándo cierra el ciclo el equipo. Si pasa del día 28 con frecuencia, hay casos que escalan al mes siguiente."
        />
        <Card
          accent="slate"
          icon={<Info className="h-4 w-4" />}
          label={
            agg.months.length === 1
              ? "Stock día 5 (entra a cobranza)"
              : "Stock día 5 · promedio"
          }
          value={
            agg.months.length > 0
              ? formatNumber(
                  Math.round(
                    agg.months.reduce(
                      (acc, m) => acc + m.fromDay5.initialUnpaid,
                      0,
                    ) / Math.max(1, agg.months.length),
                  ),
                )
              : "—"
          }
          formula={
            agg.months.length === 1
              ? "unpaid_día_5"
              : "Σ unpaid_día_5 / N meses"
          }
          description={
            agg.months.length === 1
              ? "Contratos morosos que llegaron al día 5 sin pagar. Universo real del equipo de cobranzas."
              : "Stock promedio que entra al pipeline del equipo. Base sobre la que se calcula la tasa de la columna 'Tasa del equipo'."
          }
        />
      </div>
    </div>
  );
}

interface SectionHeadingProps {
  title: string;
  subtitle: string;
  accent?: "default" | "orange";
}

function SectionHeading({ title, subtitle, accent = "default" }: SectionHeadingProps) {
  const dotColor = accent === "orange" ? "bg-[#FF6701]" : "bg-emerald-600";
  return (
    <div className="flex items-start gap-2 pt-1">
      <span className={`mt-1.5 inline-block h-2 w-2 rounded-full ${dotColor}`} />
      <div>
        <h4 className="text-sm font-extrabold tracking-tight text-slate-900">
          {title}
        </h4>
        <p className="mt-0.5 text-[11px] font-medium text-slate-500">
          {subtitle}
        </p>
      </div>
    </div>
  );
}

interface CardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  formula: string;
  description: string;
  accent: "green" | "blue" | "amber" | "orange" | "slate";
  fullWidth?: boolean;
}

const ACCENTS: Record<
  CardProps["accent"],
  { bg: string; border: string; label: string; value: string; icon: string }
> = {
  green: {
    bg: "bg-emerald-50",
    border: "border-l-emerald-600",
    label: "text-emerald-700",
    value: "text-emerald-900",
    icon: "bg-emerald-100 text-emerald-700",
  },
  blue: {
    bg: "bg-blue-50",
    border: "border-l-blue-600",
    label: "text-blue-700",
    value: "text-blue-900",
    icon: "bg-blue-100 text-blue-700",
  },
  amber: {
    bg: "bg-amber-50",
    border: "border-l-amber-500",
    label: "text-amber-700",
    value: "text-amber-900",
    icon: "bg-amber-100 text-amber-700",
  },
  orange: {
    bg: "bg-orange-50",
    border: "border-l-[#FF6701]",
    label: "text-[#FF6701]",
    value: "text-orange-900",
    icon: "bg-[#FF6701]/15 text-[#FF6701]",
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
  fullWidth,
}: CardProps) {
  const c = ACCENTS[accent];
  return (
    <div
      className={`${c.bg} rounded-2xl border border-slate-100 border-l-4 ${c.border} p-4 shadow-sm ${
        fullWidth ? "" : ""
      }`}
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
