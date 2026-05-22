"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { MORA_BUCKETS } from "@/lib/business-rules";
import type { MoraMes1Aggregate, MoraViewMode } from "@/lib/types";

interface Props {
  agg: MoraMes1Aggregate;
  viewMode: MoraViewMode;
}

/**
 * Chart del módulo Mora Mes 1.
 *
 * Soporta 4 vistas:
 * - `buckets`: línea por cada bucket de edad (6 líneas).
 * - `by-age`: línea individual por edad 1..12 (toggleable via leyenda).
 * - `total`: una sola línea con la suma total.
 * - `stacked`: stacked area apilada por bucket.
 *
 * @domain mora
 */
export default function MoraMes1Chart({ agg, viewMode }: Props) {
  if (viewMode === "stacked") {
    return <StackedView agg={agg} />;
  }

  const data = buildLineData(agg, viewMode);
  const seriesKeys = listSeriesKeys(agg, viewMode);
  const colors = colorsForViewMode(viewMode);

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <header className="mb-3">
        <h3 className="text-base font-extrabold tracking-tight text-slate-900">
          Mora del portafolio mes a mes
        </h3>
        <p className="mt-0.5 text-xs font-medium text-slate-500">
          {viewMode === "total"
            ? "% total del portafolio que estaba moroso (suma de todas las edades) en cada cohorte."
            : viewMode === "buckets"
              ? "% del portafolio agrupado por edad de mora (1 mes, 2 meses, 3 meses, 4-6, 7-12, 13+)."
              : "% del portafolio para cada edad individual (mes 1 a mes 12). Click en la leyenda para ocultar/mostrar líneas."}
        </p>
      </header>
      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
            <CartesianGrid stroke="#E5E7EB" strokeDasharray="3 3" />
            <XAxis
              dataKey="monthLabel"
              tick={{ fontSize: 11, fill: "#64748B" }}
              interval={data.length > 12 ? Math.floor(data.length / 12) : 0}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "#64748B" }}
              tickFormatter={(v) => `${v.toFixed(2)}%`}
              label={{
                value: "% del portafolio",
                angle: -90,
                position: "insideLeft",
                offset: 12,
                fontSize: 11,
                fill: "#64748B",
                style: { textAnchor: "middle" },
              }}
            />
            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload || payload.length === 0) return null;
                const total = payload.reduce(
                  (acc, p) => acc + (typeof p.value === "number" ? p.value : 0),
                  0,
                );
                const sortedPayload = [...payload].sort((a, b) => {
                  const av = typeof a.value === "number" ? a.value : 0;
                  const bv = typeof b.value === "number" ? b.value : 0;
                  return bv - av;
                });
                return (
                  <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-lg">
                    <p className="mb-2 font-bold text-slate-800">{label}</p>
                    <ul className="space-y-0.5">
                      {sortedPayload.map((p) => {
                        const value =
                          typeof p.value === "number"
                            ? `${p.value.toFixed(2)}%`
                            : "—";
                        return (
                          <li
                            key={String(p.dataKey)}
                            className="flex items-center justify-between gap-3"
                          >
                            <span className="flex items-center gap-1.5">
                              <span
                                className="inline-block h-2 w-2 rounded-full"
                                style={{ background: p.color ?? "#000" }}
                              />
                              <span className="text-slate-700">{p.name}</span>
                            </span>
                            <span className="font-bold tabular-nums text-slate-900">
                              {value}
                            </span>
                          </li>
                        );
                      })}
                      {viewMode !== "total" && (
                        <li className="mt-1 flex items-center justify-between gap-3 border-t border-slate-200 pt-1">
                          <span className="font-bold text-slate-900">
                            Mora total
                          </span>
                          <span className="font-bold tabular-nums text-[#FF6701]">
                            {total.toFixed(2)}%
                          </span>
                        </li>
                      )}
                    </ul>
                  </div>
                );
              }}
            />
            <Legend
              wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
              iconType="line"
            />
            {seriesKeys.map((s, i) => (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.label}
                stroke={colors[i] ?? "#64748B"}
                strokeWidth={s.bold ? 3 : 1.8}
                strokeDasharray={s.dashed ? "6 4" : undefined}
                dot={false}
                activeDot={{ r: 4 }}
                connectNulls
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-3 text-[11px] font-medium text-slate-500">
        {viewMode === "total"
          ? "Lectura: si la curva está en 2,5% en mayo, significa que el 2,5% del portafolio estaba moroso ese mes (cualquier edad de mora)."
          : viewMode === "buckets"
            ? "Lectura: cada línea es un grupo de edad. La línea verde 'Mora 1 mes' suele ser la más alta (entradas nuevas). Las líneas roja/morada son alertas: gente con mora antigua que no se logró cobrar."
            : "Cada línea representa los contratos con N meses exactos de mora vigente en ese momento. Útil para ver la 'cola' de morosos antiguos."}
      </p>
    </section>
  );
}

interface SeriesKey {
  key: string;
  label: string;
  bold?: boolean;
  dashed?: boolean;
}

function listSeriesKeys(agg: MoraMes1Aggregate, view: MoraViewMode): SeriesKey[] {
  if (view === "total") {
    return [{ key: "__total", label: "Mora total", bold: true }];
  }
  if (view === "buckets") {
    return MORA_BUCKETS.map((b) => ({ key: `bucket_${b.id}`, label: b.label }));
  }
  // by-age: máximo edad 12 (resto va en bucket 13+)
  const maxAge = Math.max(
    ...agg.months.flatMap((m) =>
      m.byAge.map((v, i) => (v > 0 ? i + 1 : 0)),
    ),
    1,
  );
  const cap = Math.min(12, maxAge);
  const keys: SeriesKey[] = [];
  for (let age = 1; age <= cap; age++) {
    keys.push({ key: `age_${age}`, label: `${age} ${age === 1 ? "mes" : "meses"}` });
  }
  return keys;
}

function buildLineData(
  agg: MoraMes1Aggregate,
  view: MoraViewMode,
): Record<string, string | number>[] {
  return agg.months.map((row, i) => {
    const bucketsRow = agg.bucketsByMonth[i];
    const point: Record<string, string | number> = {
      monthLabel: row.monthLabel,
    };
    if (view === "total") {
      point.__total = Number(row.total.toFixed(3));
    } else if (view === "buckets") {
      for (const bk of bucketsRow.buckets) {
        point[`bucket_${bk.bucketId}`] = Number(bk.pct.toFixed(3));
      }
    } else if (view === "by-age") {
      for (let age = 1; age <= 12; age++) {
        const val = row.byAge[age - 1] ?? 0;
        point[`age_${age}`] = Number(val.toFixed(3));
      }
    }
    return point;
  });
}

function colorsForViewMode(view: MoraViewMode): string[] {
  if (view === "total") return ["#FF6701"];
  if (view === "buckets") return MORA_BUCKETS.map((b) => b.color);
  // by-age (12 líneas): degradado verde → rojo → morado
  return [
    "#10B981",
    "#22C55E",
    "#EAB308",
    "#F59E0B",
    "#FB923C",
    "#F97316",
    "#EF4444",
    "#DC2626",
    "#B91C1C",
    "#9333EA",
    "#7E22CE",
    "#1E293B",
  ];
}

/**
 * Vista stacked area: una capa por bucket, apilada para mostrar la
 * composición total mes a mes.
 */
function StackedView({ agg }: { agg: MoraMes1Aggregate }) {
  const data = agg.bucketsByMonth.map((m) => {
    const point: Record<string, string | number> = { monthLabel: m.monthLabel };
    for (const bk of m.buckets) {
      point[`bucket_${bk.bucketId}`] = Number(bk.pct.toFixed(3));
    }
    return point;
  });

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <header className="mb-3">
        <h3 className="text-base font-extrabold tracking-tight text-slate-900">
          Composición de la mora total
        </h3>
        <p className="mt-0.5 text-xs font-medium text-slate-500">
          % del portafolio apilado por bucket de edad de mora. La altura
          total de cada barra es la mora total del mes.
        </p>
      </header>
      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
            <CartesianGrid stroke="#E5E7EB" strokeDasharray="3 3" />
            <XAxis
              dataKey="monthLabel"
              tick={{ fontSize: 11, fill: "#64748B" }}
              interval={data.length > 12 ? Math.floor(data.length / 12) : 0}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "#64748B" }}
              tickFormatter={(v) => `${v.toFixed(2)}%`}
            />
            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload || payload.length === 0) return null;
                const total = payload.reduce(
                  (acc, p) => acc + (typeof p.value === "number" ? p.value : 0),
                  0,
                );
                return (
                  <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-lg">
                    <p className="mb-2 font-bold text-slate-800">{label}</p>
                    <ul className="space-y-0.5">
                      {payload.map((p) => (
                        <li
                          key={String(p.dataKey)}
                          className="flex items-center justify-between gap-3"
                        >
                          <span className="flex items-center gap-1.5">
                            <span
                              className="inline-block h-2 w-2 rounded-sm"
                              style={{ background: p.color ?? "#000" }}
                            />
                            <span className="text-slate-700">{p.name}</span>
                          </span>
                          <span className="font-bold tabular-nums text-slate-900">
                            {typeof p.value === "number"
                              ? `${p.value.toFixed(2)}%`
                              : "—"}
                          </span>
                        </li>
                      ))}
                      <li className="mt-1 flex items-center justify-between gap-3 border-t border-slate-200 pt-1">
                        <span className="font-bold text-slate-900">
                          Mora total
                        </span>
                        <span className="font-bold tabular-nums text-[#FF6701]">
                          {total.toFixed(2)}%
                        </span>
                      </li>
                    </ul>
                  </div>
                );
              }}
            />
            <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
            {MORA_BUCKETS.map((b) => (
              <Area
                key={b.id}
                type="monotone"
                dataKey={`bucket_${b.id}`}
                name={b.label}
                stackId="mora"
                stroke={b.color}
                fill={b.color}
                fillOpacity={0.7}
                isAnimationActive={false}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-3 text-[11px] font-medium text-slate-500">
        Lectura: si la franja verde (mora 1 mes) se mantiene constante pero la
        franja roja/morada crece, los morosos viejos no se están recuperando.
      </p>
    </section>
  );
}
