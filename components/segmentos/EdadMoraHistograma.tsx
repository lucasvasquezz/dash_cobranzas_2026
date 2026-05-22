"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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

import { EDAD_MORA_BUCKET_LABELS } from "@/lib/business-rules";
import { COLORS } from "@/lib/colors";
import { formatCLPCompact, formatNumber, formatPct } from "@/lib/format";
import type { EdadMoraBucket, EdadMoraBucketStat } from "@/lib/types";

interface Props {
  stats: readonly EdadMoraBucketStat[];
  title?: string;
  subtitle?: string;
}

const BUCKET_COLOR: Record<EdadMoraBucket, string> = {
  "0_30": COLORS.cuota1,
  "31_90": COLORS.cuota23,
  "91_180": COLORS.cuota46,
  "181_365": COLORS.cuota7mas,
  "365_mas": "#7B1818",
};

interface ChartDatum {
  bucket: EdadMoraBucket;
  label: string;
  casos: number;
  pct: number;
  deuda: number;
  fill: string;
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
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs shadow-md">
      <p className="mb-1 font-bold text-slate-800">{datum.label}</p>
      <p className="text-slate-500">
        Casos:{" "}
        <span className="font-bold tabular-nums text-slate-800">
          {formatNumber(datum.casos)}
        </span>{" "}
        ({formatPct(datum.pct)})
      </p>
      <p className="text-slate-500">
        Deuda:{" "}
        <span className="font-bold tabular-nums text-slate-800">
          {formatCLPCompact(datum.deuda)}
        </span>
      </p>
    </div>
  );
}

export default function EdadMoraHistograma({
  stats,
  title = "Antigüedad de la mora",
  subtitle = "Días entre la fecha del primer mes moroso (col AA) y hoy.",
}: Props) {
  const data: ChartDatum[] = stats.map((s) => ({
    bucket: s.bucket,
    label: EDAD_MORA_BUCKET_LABELS[s.bucket],
    casos: s.casos,
    pct: s.pct,
    deuda: s.deuda,
    fill: BUCKET_COLOR[s.bucket],
  }));

  const total = stats.reduce((a, b) => a + b.casos, 0);

  if (total === 0) {
    return (
      <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
          {title}
        </h2>
        <p className="mt-4 text-sm text-slate-400">
          Sin datos de antigüedad para mostrar.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="mb-1 flex items-baseline justify-between gap-3">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
          {title}
        </h2>
        <p className="text-xs font-semibold tabular-nums text-slate-500">
          {formatNumber(total)} casos con fecha
        </p>
      </div>
      <p className="mb-4 text-xs font-medium text-slate-400">{subtitle}</p>

      <ResponsiveContainer width="100%" height={260}>
        <BarChart
          data={data}
          margin={{ top: 12, right: 16, bottom: 12, left: 8 }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "#475569" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#94a3b8" }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
          />
          <Tooltip
            cursor={{ fill: "#f8fafc" }}
            content={(props) => <CustomTooltip {...props} />}
          />
          <Bar dataKey="casos" radius={[6, 6, 0, 0]}>
            {data.map((d) => (
              <Cell key={d.bucket} fill={d.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </section>
  );
}
