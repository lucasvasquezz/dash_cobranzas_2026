"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TooltipContentProps } from "recharts";
import type {
  NameType,
  ValueType,
} from "recharts/types/component/DefaultTooltipContent";
import type { ExecutiveLoad } from "@/lib/types";
import { SIN_ASIGNAR } from "@/lib/types";
import { formatCLP, formatCLPCompact, formatNumber } from "@/lib/format";

interface Props {
  data: readonly ExecutiveLoad[];
}

interface ChartDatum {
  ejecutivo: string;
  shortName: string;
  Verde: number;
  Amarillo: number;
  Rojo: number;
  "Sin contactar": number;
  raw: ExecutiveLoad;
}

const COLORS = {
  verde: "#22c55e",
  amarillo: "#f59e0b",
  rojo: "#ef4444",
  sinContactar: "#64748b",
} as const;

function shortName(name: string): string {
  if (name === SIN_ASIGNAR) return "Sin asignar";
  const parts = name.trim().split(/\s+/);
  if (parts.length <= 2) return name;
  return `${parts[0]} ${parts[parts.length - 1]}`;
}

interface PayloadDatum {
  payload?: ChartDatum;
}

function CustomTooltip({
  active,
  payload,
}: TooltipContentProps<ValueType, NameType>) {
  if (!active || !payload || payload.length === 0) return null;
  const datum = (payload[0] as PayloadDatum).payload;
  if (!datum) return null;
  const r = datum.raw;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-md">
      <p className="mb-2 font-semibold text-slate-800">{r.ejecutivo}</p>
      <div className="space-y-1 text-slate-600">
        <p>
          Casos:{" "}
          <span className="font-medium tabular-nums text-slate-800">
            {formatNumber(r.casos)}
          </span>
        </p>
        <p>
          Deuda total:{" "}
          <span className="font-medium tabular-nums text-slate-800">
            {formatCLP(r.deudaTotal)}
          </span>
        </p>
        <p>
          Ticket promedio:{" "}
          <span className="font-medium tabular-nums text-slate-800">
            {formatCLP(r.ticketPromedio)}
          </span>
        </p>
        <p>
          Promedio días sin gestión:{" "}
          <span className="font-medium tabular-nums text-slate-800">
            {r.promedioDiasSinGestion !== null
              ? r.promedioDiasSinGestion.toFixed(0)
              : "—"}
          </span>
        </p>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 border-t border-slate-100 pt-2 text-[11px]">
        <span className="text-green-600">● Verde {r.verdes}</span>
        <span className="text-amber-600">● Amarillo {r.amarillos}</span>
        <span className="text-red-600">● Rojo {r.rojos}</span>
        <span className="text-slate-500">● Sin contactar {r.sinContactar}</span>
      </div>
    </div>
  );
}

export default function ExecutiveLoadChart({ data }: Props) {
  const chartData: ChartDatum[] = data.map((d) => ({
    ejecutivo: d.ejecutivo,
    shortName: shortName(d.ejecutivo),
    Verde: d.verdes,
    Amarillo: d.amarillos,
    Rojo: d.rojos,
    "Sin contactar": d.sinContactar,
    raw: d,
  }));

  if (chartData.length === 0) {
    return (
      <p className="text-sm text-slate-400">Sin datos para mostrar.</p>
    );
  }

  const height = Math.max(240, chartData.length * 36 + 60);

  return (
    <div>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 0, right: 16, bottom: 0, left: 8 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            horizontal={false}
            stroke="#f1f5f9"
          />
          <XAxis
            type="number"
            tick={{ fontSize: 11, fill: "#94a3b8" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="shortName"
            width={140}
            tick={{ fontSize: 12, fill: "#475569" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "#f8fafc" }}
            content={(props) => <CustomTooltip {...props} />}
          />
          <Legend
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: 12, paddingTop: 12 }}
          />
          <Bar dataKey="Verde" stackId="a" fill={COLORS.verde} />
          <Bar dataKey="Amarillo" stackId="a" fill={COLORS.amarillo} />
          <Bar dataKey="Rojo" stackId="a" fill={COLORS.rojo} />
          <Bar
            dataKey="Sin contactar"
            stackId="a"
            fill={COLORS.sinContactar}
            radius={[0, 4, 4, 0]}
          />
        </BarChart>
      </ResponsiveContainer>

      {/* Resumen tabular debajo del gráfico */}
      <ul className="mt-4 divide-y divide-slate-100 text-xs">
        {data.map((d) => (
          <li
            key={d.ejecutivo}
            className="flex items-baseline justify-between gap-3 py-1.5"
          >
            <span className="font-semibold text-slate-700">
              {shortName(d.ejecutivo)}
            </span>
            <span className="font-bold tabular-nums text-slate-600">
              {formatNumber(d.casos)}
              <span className="ml-1 font-medium text-slate-400">casos</span>
              <span className="mx-2 text-slate-300">·</span>
              {formatCLPCompact(d.deudaTotal)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
