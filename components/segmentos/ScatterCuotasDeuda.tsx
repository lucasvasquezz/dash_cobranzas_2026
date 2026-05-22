"use client";

import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import type { TooltipContentProps } from "recharts";
import type {
  NameType,
  ValueType,
} from "recharts/types/component/DefaultTooltipContent";

import {
  bucketCuotas,
  CUOTAS_BUCKET_LABELS,
  effectiveCuotas,
} from "@/lib/business-rules";
import { COLORS } from "@/lib/colors";
import { formatCLP, formatNumber } from "@/lib/format";
import type {
  CobranzaRow,
  CuotasBucket,
  SegmentoCobranza,
} from "@/lib/types";

interface Props {
  rows: readonly CobranzaRow[];
  segmento: SegmentoCobranza;
  title?: string;
  subtitle?: string;
}

interface Datum {
  cuotas: number;
  deuda: number;
  contractId: string;
  bucket: CuotasBucket;
  ejecutivo: string | null;
}

const BUCKET_COLOR: Record<CuotasBucket, string> = {
  "1_cuota": COLORS.cuota1,
  "2_3_cuotas": COLORS.cuota23,
  "4_6_cuotas": COLORS.cuota46,
  "7_mas_cuotas": COLORS.cuota7mas,
};

interface PayloadDatum {
  payload?: Datum;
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
      <p className="mb-1 font-bold text-slate-800 tabular-nums">
        {datum.contractId}
      </p>
      <p className="text-slate-500">
        Cuotas:{" "}
        <span className="font-bold tabular-nums text-slate-800">
          {formatNumber(datum.cuotas)}
        </span>{" "}
        ({CUOTAS_BUCKET_LABELS[datum.bucket]})
      </p>
      <p className="text-slate-500">
        Deuda:{" "}
        <span className="font-bold tabular-nums text-slate-800">
          {formatCLP(datum.deuda)}
        </span>
      </p>
      {datum.ejecutivo && (
        <p className="mt-1 text-[11px] text-slate-400">
          Ejecutivo: {datum.ejecutivo}
        </p>
      )}
    </div>
  );
}

export default function ScatterCuotasDeuda({
  rows,
  segmento,
  title = "Concentración de deuda · cuotas vs monto",
  subtitle = "Cada punto = un contrato moroso. X: cuotas impagas (col Z), Y: deuda CLP (col AC).",
}: Props) {
  const sample = rows.filter((r) => {
    if ((r.montoDeuda ?? 0) <= 0) return false;
    const estado = (r.estadoContrato ?? "").trim().toUpperCase();
    return estado === segmento;
  });

  const buckets: Record<CuotasBucket, Datum[]> = {
    "1_cuota": [],
    "2_3_cuotas": [],
    "4_6_cuotas": [],
    "7_mas_cuotas": [],
  };

  for (const r of sample) {
    const cuotas = effectiveCuotas(r);
    if (cuotas === null) continue;
    const bucket = bucketCuotas(cuotas);
    if (!bucket) continue;
    buckets[bucket].push({
      cuotas,
      deuda: r.montoDeuda ?? 0,
      contractId: r.contractId,
      bucket,
      ejecutivo: r.ejecutivoAsignado,
    });
  }

  if (sample.length === 0) {
    return (
      <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
          {title}
        </h2>
        <p className="mt-4 text-sm text-slate-400">Sin datos para mostrar.</p>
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
          {formatNumber(sample.length)} contratos
        </p>
      </div>
      <p className="mb-4 text-xs font-medium text-slate-400">{subtitle}</p>

      <ResponsiveContainer width="100%" height={360}>
        <ScatterChart margin={{ top: 12, right: 16, bottom: 24, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis
            type="number"
            dataKey="cuotas"
            name="Cuotas"
            tick={{ fontSize: 11, fill: "#94a3b8" }}
            axisLine={false}
            tickLine={false}
            label={{
              value: "Cuotas impagas",
              position: "insideBottom",
              offset: -8,
              fontSize: 11,
              fill: "#94a3b8",
            }}
            domain={[0, "dataMax + 1"]}
            allowDecimals={false}
          />
          <YAxis
            type="number"
            dataKey="deuda"
            name="Deuda"
            tick={{ fontSize: 11, fill: "#94a3b8" }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => {
              if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(0)}M`;
              if (v >= 1_000) return `${(v / 1_000).toFixed(0)}k`;
              return String(v);
            }}
          />
          <ZAxis range={[40, 120]} />
          <Tooltip
            cursor={{ strokeDasharray: "3 3" }}
            content={(props) => <CustomTooltip {...props} />}
          />
          {(Object.keys(buckets) as CuotasBucket[]).map((bucket) => (
            <Scatter
              key={bucket}
              name={CUOTAS_BUCKET_LABELS[bucket]}
              data={buckets[bucket]}
              fill={BUCKET_COLOR[bucket]}
              fillOpacity={0.7}
            />
          ))}
        </ScatterChart>
      </ResponsiveContainer>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-500">
        {(Object.keys(buckets) as CuotasBucket[]).map((bucket) => (
          <span key={bucket} className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: BUCKET_COLOR[bucket] }}
            />
            {CUOTAS_BUCKET_LABELS[bucket]}
          </span>
        ))}
      </div>
    </section>
  );
}
