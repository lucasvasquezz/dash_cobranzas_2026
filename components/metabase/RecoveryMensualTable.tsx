import { ArrowDown, ArrowUp, Minus } from "lucide-react";

import { formatNumber, formatPct } from "@/lib/format";
import type { RecoveryAggregate, RecoveryMonthStats } from "@/lib/types";

interface Props {
  agg: RecoveryAggregate;
}

/**
 * Tabla con la evolución mensual del recovery. Cada fila es una cohorte
 * mensual con sus métricas clave. Muestra delta vs. mes anterior para detectar
 * si la tasa va mejorando o empeorando.
 *
 * @domain recovery
 */
export default function RecoveryMensualTable({ agg }: Props) {
  const sortedDesc = [...agg.months].sort(
    (a, b) => b.monthDate.getTime() - a.monthDate.getTime(),
  );

  // El delta se calcula contra el mes inmediatamente anterior dentro del array
  // ordenado cronológicamente (no desc).
  const cronologicas = agg.months;
  const deltaByKey = new Map<string, number | null>();
  for (let i = 0; i < cronologicas.length; i++) {
    if (i === 0) {
      deltaByKey.set(cronologicas[i].monthKey, null);
    } else {
      const cur = cronologicas[i].recoveryRatePct;
      const prev = cronologicas[i - 1].recoveryRatePct;
      deltaByKey.set(cronologicas[i].monthKey, cur - prev);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
      <header className="border-b border-slate-100 px-5 py-4">
        <h3 className="text-base font-extrabold tracking-tight text-slate-900">
          Evolución mes a mes
        </h3>
        <p className="mt-0.5 text-xs font-medium text-slate-500">
          Tasa de recuperación total y del equipo de cobranzas (base día 5),
          con velocidad de cobro y delta vs. el mes anterior. Ordenado del más
          reciente al más antiguo.
        </p>
      </header>
      <div className="overflow-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left">
            <tr className="border-b border-slate-100">
              <Th>Mes</Th>
              <Th align="right">Stock día 1</Th>
              <Th align="right">Stock día 5</Th>
              <Th align="right">Restantes</Th>
              <Th align="right">Tasa total</Th>
              <Th align="right" highlight>
                Tasa cobranza
              </Th>
              <Th align="right">Δ vs mes anterior</Th>
              <Th align="right">Día al 50%</Th>
              <Th align="right">Día al 90%</Th>
              <Th align="right">Días prom. pago</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sortedDesc.length === 0 ? (
              <tr>
                <td
                  colSpan={10}
                  className="px-3 py-8 text-center text-xs text-slate-400"
                >
                  Sin cohortes en el horizonte seleccionado.
                </td>
              </tr>
            ) : (
              sortedDesc.map((m) => {
                const delta = deltaByKey.get(m.monthKey);
                return (
                  <Row key={m.monthKey} month={m} delta={delta ?? null} />
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <footer className="border-t border-slate-100 px-5 py-3 text-[11px] font-medium text-slate-500">
        <b>Tasa total</b> = (día 1 − restantes) / día 1 ·{" "}
        <b className="text-[#FF6701]">Tasa cobranza</b> = (día 5 − restantes) /
        día 5 (solo casos que el equipo procesa) ·{" "}
        <b>Día al 50%/90%</b> = primer día (≥ 5) donde se recuperó ese
        porcentaje del stock del equipo.
      </footer>
    </section>
  );
}

interface RowProps {
  month: RecoveryMonthStats;
  delta: number | null;
}

function Row({ month, delta }: RowProps) {
  const d5 = month.fromDay5;
  return (
    <tr className="hover:bg-slate-50/60">
      <td className="px-3 py-2.5 text-xs font-bold text-slate-800">
        {month.monthLabel}
      </td>
      <td className="px-3 py-2.5 text-right text-xs tabular-nums text-slate-600">
        {formatNumber(month.initialUnpaid)}
      </td>
      <td className="px-3 py-2.5 text-right text-xs tabular-nums text-slate-600">
        {formatNumber(d5.initialUnpaid)}
      </td>
      <td className="px-3 py-2.5 text-right text-xs tabular-nums text-slate-600">
        {formatNumber(month.finalUnpaid)}
      </td>
      <td className="px-3 py-2.5 text-right text-xs font-extrabold tabular-nums text-emerald-700">
        {formatPct(month.recoveryRatePct)}
      </td>
      <td className="bg-orange-50/40 px-3 py-2.5 text-right text-xs font-extrabold tabular-nums text-[#FF6701]">
        {formatPct(d5.recoveryRatePct)}
      </td>
      <td className="px-3 py-2.5 text-right text-xs tabular-nums">
        <DeltaCell delta={delta} />
      </td>
      <td className="px-3 py-2.5 text-right text-xs tabular-nums text-slate-700">
        {d5.dayToFiftyPct !== null ? `Día ${d5.dayToFiftyPct}` : "—"}
      </td>
      <td className="px-3 py-2.5 text-right text-xs tabular-nums text-slate-700">
        {d5.dayToNinetyPct !== null ? `Día ${d5.dayToNinetyPct}` : "—"}
      </td>
      <td className="px-3 py-2.5 text-right text-xs tabular-nums text-slate-600">
        {d5.avgDaysToPay !== null ? `${d5.avgDaysToPay.toFixed(1)}` : "—"}
      </td>
    </tr>
  );
}

function DeltaCell({ delta }: { delta: number | null }) {
  if (delta === null) {
    return <span className="text-slate-400">—</span>;
  }
  const abs = Math.abs(delta);
  if (abs < 0.05) {
    return (
      <span className="inline-flex items-center justify-end gap-1 text-slate-500">
        <Minus className="h-3 w-3" />
        0.0
      </span>
    );
  }
  const color = delta > 0 ? "text-emerald-700" : "text-red-600";
  const Icon = delta > 0 ? ArrowUp : ArrowDown;
  return (
    <span
      className={`inline-flex items-center justify-end gap-1 font-bold ${color}`}
    >
      <Icon className="h-3 w-3" />
      {abs.toFixed(1)} pp
    </span>
  );
}

interface ThProps {
  children: React.ReactNode;
  align?: "left" | "right";
  highlight?: boolean;
}

function Th({ children, align = "left", highlight = false }: ThProps) {
  return (
    <th
      className={`px-3 py-2.5 text-[11px] font-bold uppercase tracking-[0.08em] ${
        align === "right" ? "text-right" : "text-left"
      } ${highlight ? "bg-orange-50/60 text-[#FF6701]" : "text-slate-500"}`}
    >
      {children}
    </th>
  );
}
