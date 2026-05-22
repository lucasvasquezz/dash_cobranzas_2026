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

import { COLORS } from "@/lib/colors";
import { formatCLPCompact, formatNumber } from "@/lib/format";
import { SIN_ASIGNAR } from "@/lib/types";
import type { ExecutiveBySegmento } from "@/lib/business-rules";

interface Props {
  data: readonly ExecutiveBySegmento[];
}

interface ChartDatum {
  ejecutivo: string;
  shortName: string;
  Vigente: number;
  Terminado: number;
  Otro: number;
  raw: ExecutiveBySegmento;
}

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
          Total:{" "}
          <span className="font-bold tabular-nums text-slate-800">
            {formatNumber(r.totalCasos)} casos
          </span>{" "}
          · {formatCLPCompact(r.totalDeuda)}
        </p>
      </div>
      <div className="mt-2 grid grid-cols-1 gap-y-1 border-t border-slate-100 pt-2 text-[11px]">
        <span style={{ color: COLORS.leased.accent }}>
          ● Vigente {formatNumber(r.leasedCasos)} ·{" "}
          {formatCLPCompact(r.leasedDeuda)}
        </span>
        <span style={{ color: COLORS.finished.accent }}>
          ● Terminado {formatNumber(r.finishedCasos)} ·{" "}
          {formatCLPCompact(r.finishedDeuda)}
        </span>
        {r.otherCasos > 0 && (
          <span className="text-slate-500">
            ● Otro {formatNumber(r.otherCasos)} ·{" "}
            {formatCLPCompact(r.otherDeuda)}
          </span>
        )}
      </div>
    </div>
  );
}

export default function CargaEjecutivoStacked({ data }: Props) {
  const chartData: ChartDatum[] = data.map((d) => ({
    ejecutivo: d.ejecutivo,
    shortName: shortName(d.ejecutivo),
    Vigente: d.leasedCasos,
    Terminado: d.finishedCasos,
    Otro: d.otherCasos,
    raw: d,
  }));

  if (chartData.length === 0) {
    return <p className="text-sm text-slate-400">Sin datos para mostrar.</p>;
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
          <Bar
            dataKey="Vigente"
            name="Vigente (LEASED)"
            stackId="a"
            fill={COLORS.leased.accent}
          />
          <Bar
            dataKey="Terminado"
            name="Terminado (FINISHED)"
            stackId="a"
            fill={COLORS.finished.accent}
          />
          <Bar
            dataKey="Otro"
            name="Otro"
            stackId="a"
            fill={COLORS.slate400}
            radius={[0, 4, 4, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
