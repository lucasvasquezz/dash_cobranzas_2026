"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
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
import type { ComunaStat } from "@/lib/types";
import { formatCLP, formatNumber } from "@/lib/format";

interface Props {
  data: readonly ComunaStat[];
}

interface PayloadDatum {
  payload?: ComunaStat;
}

function CustomTooltip({
  active,
  payload,
}: TooltipContentProps<ValueType, NameType>) {
  if (!active || !payload || payload.length === 0) return null;
  const datum = (payload[0] as PayloadDatum).payload;
  if (!datum) return null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-md">
      <p className="mb-1.5 font-semibold text-slate-800">{datum.comuna}</p>
      <p className="text-slate-600">
        Morosos:{" "}
        <span className="font-medium tabular-nums text-slate-800">
          {formatNumber(datum.count)}
        </span>
      </p>
      <p className="text-slate-600">
        Deuda total:{" "}
        <span className="font-medium tabular-nums text-slate-800">
          {formatCLP(datum.deudaTotal)}
        </span>
      </p>
    </div>
  );
}

export default function TopComunasChart({ data }: Props) {
  if (data.length === 0) {
    return (
      <p className="text-sm text-slate-400">Sin datos para mostrar.</p>
    );
  }

  const height = Math.max(240, data.length * 28 + 40);

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={[...data]}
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
          dataKey="comuna"
          width={150}
          tick={{ fontSize: 12, fill: "#475569" }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          cursor={{ fill: "#f8fafc" }}
          content={(props) => <CustomTooltip {...props} />}
        />
        <Bar dataKey="count" fill="#FF6701" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
