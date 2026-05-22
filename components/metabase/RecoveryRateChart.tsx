"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { RecoveryDayPoint, RecoveryMonthStats } from "@/lib/types";

interface Props {
  months: RecoveryMonthStats[];
  averageCurve: RecoveryDayPoint[];
  /** Curva promedio normalizada al día en que entra el equipo de cobranzas. */
  averageCurveFromDay5: RecoveryDayPoint[];
}

/**
 * Chart de líneas: % recuperado acumulado día a día por cohorte mensual.
 *
 * - Una línea por mes (azul degradado, naranja para el más reciente).
 * - Línea bold "Promedio del horizonte" superpuesta en **negro punteado**:
 *   base día 1 (recuperación total incluyendo los pagos "naturales" 1-4).
 * - Línea bold "Equipo de cobranzas (base día 5)" en **naranja Houm sólida**:
 *   tasa que aporta el equipo desde que los casos entran al pipeline.
 *   Parte en 0% en el día 5 y crece desde ahí.
 *
 * @domain recovery
 */
export default function RecoveryRateChart({
  months,
  averageCurve,
  averageCurveFromDay5,
}: Props) {
  // Construir el dataset combinado por dayNumber para Recharts.
  const maxDay = Math.max(
    ...months.flatMap((m) => m.curve.map((p) => p.dayNumber)),
    ...averageCurve.map((p) => p.dayNumber),
    ...averageCurveFromDay5.map((p) => p.dayNumber),
    1,
  );

  const data: Record<string, number | null>[] = [];
  for (let day = 1; day <= maxDay; day++) {
    const row: Record<string, number | null> = { dayNumber: day };
    for (const m of months) {
      const point = m.curve.find((p) => p.dayNumber === day);
      row[m.monthKey] = point ? Number(point.recoveredPct.toFixed(2)) : null;
    }
    const avgPoint = averageCurve.find((p) => p.dayNumber === day);
    row.__avg = avgPoint ? Number(avgPoint.recoveredPct.toFixed(2)) : null;
    const avgDay5 = averageCurveFromDay5.find((p) => p.dayNumber === day);
    row.__avgDay5 = avgDay5 ? Number(avgDay5.recoveredPct.toFixed(2)) : null;
    data.push(row);
  }

  const colors = buildColors(months.length);

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <header className="mb-3">
        <h3 className="text-base font-extrabold tracking-tight text-slate-900">
          Curva de recuperación día a día
        </h3>
        <p className="mt-0.5 text-xs font-medium text-slate-500">
          Cada línea es una cohorte mensual: el % de morosos del primer día que
          ya pagaron al llegar el día <i>N</i> del ciclo. La curva crece desde
          0% (día 1) hasta su tope final. La línea punteada negra es el{" "}
          <b>promedio</b> de los meses del horizonte.
        </p>
      </header>

      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
          >
            <CartesianGrid stroke="#E5E7EB" strokeDasharray="3 3" />
            <XAxis
              dataKey="dayNumber"
              tick={{ fontSize: 11, fill: "#64748B" }}
              label={{
                value: "Día del ciclo (1 = primer día del mes)",
                position: "insideBottom",
                offset: -2,
                fontSize: 11,
                fill: "#64748B",
              }}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "#64748B" }}
              tickFormatter={(v) => `${v}%`}
              domain={[0, 100]}
              label={{
                value: "% recuperado",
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
                const sortedPayload = [...payload].sort((a, b) => {
                  const av = typeof a.value === "number" ? a.value : -1;
                  const bv = typeof b.value === "number" ? b.value : -1;
                  return bv - av;
                });
                return (
                  <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-lg">
                    <p className="mb-2 font-bold text-slate-800">
                      Día {label} del ciclo
                    </p>
                    <ul className="space-y-0.5">
                      {sortedPayload.map((p) => {
                        const key = String(p.dataKey ?? "");
                        const isAvg = key === "__avg";
                        const isAvgDay5 = key === "__avgDay5";
                        const m = months.find((mm) => mm.monthKey === key);
                        const label = isAvg
                          ? "Promedio (base día 1)"
                          : isAvgDay5
                            ? "Equipo cobranzas (base día 5)"
                            : m?.monthLabel ?? key;
                        const value =
                          typeof p.value === "number"
                            ? `${p.value.toFixed(1)}%`
                            : "—";
                        return (
                          <li
                            key={key}
                            className="flex items-center justify-between gap-3"
                          >
                            <span className="flex items-center gap-1.5">
                              <span
                                className="inline-block h-2 w-2 rounded-full"
                                style={{ background: p.color ?? "#000" }}
                              />
                              <span
                                className={
                                  isAvg || isAvgDay5
                                    ? "font-bold text-slate-900"
                                    : "text-slate-700"
                                }
                              >
                                {label}
                              </span>
                            </span>
                            <span className="font-bold tabular-nums text-slate-900">
                              {value}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              }}
            />
            <Legend
              wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
              iconType="line"
            />
            {months.map((m, i) => (
              <Line
                key={m.monthKey}
                type="monotone"
                dataKey={m.monthKey}
                name={m.monthLabel}
                stroke={colors[i]}
                strokeWidth={1.5}
                dot={false}
                activeDot={{ r: 4 }}
                connectNulls
                isAnimationActive={false}
              />
            ))}
            <Line
              type="monotone"
              dataKey="__avg"
              name="Promedio (base día 1)"
              stroke="#0F172A"
              strokeWidth={3}
              strokeDasharray="6 4"
              dot={false}
              activeDot={{ r: 5 }}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="__avgDay5"
              name="Equipo cobranzas (base día 5)"
              stroke="#FF6701"
              strokeWidth={3}
              dot={false}
              activeDot={{ r: 5 }}
              connectNulls
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <p className="mt-3 text-[11px] font-medium text-slate-500">
        Lectura: si la curva <b>negra punteada</b> (base día 1) está en 70% el
        día 7, se logró cobrar al 70% de los morosos del corte en una semana.
        La curva <b className="text-[#FF6701]">naranja sólida</b> normaliza
        sobre los casos que <b>llegaron al día 5 sin pagar</b> (cuando entran
        al pipeline del equipo de cobranzas) y muestra qué porcentaje de ese
        subconjunto se recuperó día a día.
      </p>
    </section>
  );
}

/**
 * Paleta degradada azul → naranja Houm para n cohortes ordenadas
 * cronológicamente (índice 0 = más antiguo, último = más reciente).
 */
function buildColors(n: number): string[] {
  if (n === 0) return [];
  if (n === 1) return ["#FF6701"];

  // Azul claro → azul fuerte para los más viejos, naranja para el último.
  const blueShades = [
    "#BFDBFE",
    "#93C5FD",
    "#60A5FA",
    "#3B82F6",
    "#2563EB",
    "#1D4ED8",
    "#1E40AF",
    "#1E3A8A",
    "#0F2A6B",
    "#0B1F4F",
    "#091a42",
  ];
  const colors: string[] = [];
  for (let i = 0; i < n - 1; i++) {
    const idx = Math.min(
      blueShades.length - 1,
      Math.floor((i / Math.max(1, n - 2)) * (blueShades.length - 1)),
    );
    colors.push(blueShades[idx]);
  }
  colors.push("#FF6701");
  return colors;
}
