"use client";

import { useMemo, useState } from "react";
import { CalendarClock, Info, MousePointerClick } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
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

import {
  EDAD_MORA_MES_BUCKETS_DESCRIPCIONES,
  EDAD_MORA_MES_BUCKETS_LABELS,
  EDAD_MORA_MES_BUCKETS_ORDEN,
  ESTADO_GARANTIA_SIMPLE_COLORS,
  ESTADO_GARANTIA_SIMPLE_LABELS,
} from "@/lib/business-rules";
import {
  formatCLPCompact,
  formatNumber,
  formatPct,
} from "@/lib/format";
import type {
  AcumuladoLeasedResult,
  CasoAcumuladoDetalle,
  EdadMoraMesBucket,
  EstadoGarantiaSimple,
} from "@/lib/types";

import DetalleCasosBucket from "./DetalleCasosBucket";

interface Props {
  acumulado: AcumuladoLeasedResult;
  casos: readonly CasoAcumuladoDetalle[];
}

interface ChartDatum {
  bucketKey: EdadMoraMesBucket;
  bucketLabel: string;
  CON_GARANTIA: number;
  SIN_GARANTIA: number;
  INDEFINIDA: number;
  totalPct: number;
  totalCasos: number;
  conGarantiaCasos: number;
  sinGarantiaCasos: number;
  indefinidaCasos: number;
  conGarantiaDeuda: number;
  sinGarantiaDeuda: number;
  indefinidaDeuda: number;
  deudaTotal: number;
}

const SEGMENTS: readonly EstadoGarantiaSimple[] = [
  "CON_GARANTIA",
  "SIN_GARANTIA",
  "INDEFINIDA",
] as const;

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
      <p className="mb-1 font-extrabold text-slate-900">
        {datum.bucketLabel}
      </p>
      <p className="mb-2 text-[11px] font-medium text-slate-500">
        {EDAD_MORA_MES_BUCKETS_DESCRIPCIONES[datum.bucketKey]}
      </p>
      <div className="mb-2 border-b border-slate-100 pb-2 text-slate-700">
        Total:{" "}
        <span className="font-bold tabular-nums text-slate-900">
          {formatNumber(datum.totalCasos)} casos
        </span>{" "}
        · {formatPct(datum.totalPct)} ·{" "}
        <span className="tabular-nums">
          {formatCLPCompact(datum.deudaTotal)}
        </span>
      </div>
      <div className="space-y-1 text-[11px]">
        <TooltipRow
          label={ESTADO_GARANTIA_SIMPLE_LABELS.CON_GARANTIA}
          color={ESTADO_GARANTIA_SIMPLE_COLORS.CON_GARANTIA}
          casos={datum.conGarantiaCasos}
          deuda={datum.conGarantiaDeuda}
        />
        <TooltipRow
          label={ESTADO_GARANTIA_SIMPLE_LABELS.SIN_GARANTIA}
          color={ESTADO_GARANTIA_SIMPLE_COLORS.SIN_GARANTIA}
          casos={datum.sinGarantiaCasos}
          deuda={datum.sinGarantiaDeuda}
        />
        <TooltipRow
          label={ESTADO_GARANTIA_SIMPLE_LABELS.INDEFINIDA}
          color={ESTADO_GARANTIA_SIMPLE_COLORS.INDEFINIDA}
          casos={datum.indefinidaCasos}
          deuda={datum.indefinidaDeuda}
        />
      </div>
    </div>
  );
}

function TooltipRow({
  label,
  color,
  casos,
  deuda,
}: {
  label: string;
  color: string;
  casos: number;
  deuda: number;
}) {
  if (casos === 0) return null;
  return (
    <p className="flex items-center gap-1.5 text-slate-700">
      <span
        className="h-2 w-2 rounded-sm"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      <span className="font-semibold">{label}:</span>
      <span className="tabular-nums">{formatNumber(casos)}</span>
      <span className="text-slate-400">·</span>
      <span className="tabular-nums">{formatCLPCompact(deuda)}</span>
    </p>
  );
}

export default function AcumuladoCasosDeudores({
  acumulado,
  casos,
}: Props) {
  const [open, setOpen] = useState(false);
  const [activeBucket, setActiveBucket] = useState<EdadMoraMesBucket | null>(
    null,
  );
  const [activeGarantia, setActiveGarantia] = useState<
    EstadoGarantiaSimple | null
  >(null);

  const data = useMemo<ChartDatum[]>(() => {
    return EDAD_MORA_MES_BUCKETS_ORDEN.map((bucket) => {
      const entry = acumulado.buckets.find((b) => b.bucket === bucket);
      const totalCasos = entry?.totalCasos ?? 0;
      const totalPct = acumulado.totalLeasedMorosos
        ? (totalCasos / acumulado.totalLeasedMorosos) * 100
        : 0;
      const conGarantiaCasos = entry?.porGarantia.CON_GARANTIA.casos ?? 0;
      const sinGarantiaCasos = entry?.porGarantia.SIN_GARANTIA.casos ?? 0;
      const indefinidaCasos = entry?.porGarantia.INDEFINIDA.casos ?? 0;
      const conGarantiaDeuda = entry?.porGarantia.CON_GARANTIA.deuda ?? 0;
      const sinGarantiaDeuda = entry?.porGarantia.SIN_GARANTIA.deuda ?? 0;
      const indefinidaDeuda = entry?.porGarantia.INDEFINIDA.deuda ?? 0;

      const toPct = (n: number): number =>
        acumulado.totalLeasedMorosos
          ? (n / acumulado.totalLeasedMorosos) * 100
          : 0;

      return {
        bucketKey: bucket,
        bucketLabel: EDAD_MORA_MES_BUCKETS_LABELS[bucket],
        CON_GARANTIA: toPct(conGarantiaCasos),
        SIN_GARANTIA: toPct(sinGarantiaCasos),
        INDEFINIDA: toPct(indefinidaCasos),
        totalPct,
        totalCasos,
        conGarantiaCasos,
        sinGarantiaCasos,
        indefinidaCasos,
        conGarantiaDeuda,
        sinGarantiaDeuda,
        indefinidaDeuda,
        deudaTotal: conGarantiaDeuda + sinGarantiaDeuda + indefinidaDeuda,
      };
    });
  }, [acumulado]);

  function openDetalle(
    bucket: EdadMoraMesBucket,
    garantia: EstadoGarantiaSimple | null,
  ) {
    setActiveBucket(bucket);
    setActiveGarantia(garantia);
    setOpen(true);
  }

  const isEmpty = acumulado.totalLeasedMorosos === 0;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
      <header className="border-b border-slate-100 bg-gradient-to-r from-white to-slate-50/60 px-6 py-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#FF6701]/10 text-[#FF6701]">
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                Acumulado de casos deudores · contratos LEASED
              </h2>
            </div>
            <p className="text-xs font-medium text-slate-500">
              Distribución de morosos vigentes por <b>edad de mora</b> (meses
              desde el primer mes moroso, col AA), segmentada por estado de
              garantía. El 100% del eje son todos los morosos LEASED.
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-400">
              Universo
            </p>
            <p className="text-lg font-extrabold tabular-nums text-slate-900">
              {formatNumber(acumulado.totalLeasedMorosos)} casos
            </p>
            <p className="text-xs font-semibold tabular-nums text-slate-500">
              {formatCLPCompact(acumulado.totalDeuda)} en deuda
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 rounded-xl border border-slate-100 bg-slate-50/60 p-3 text-[11px] font-medium text-slate-500 lg:grid-cols-2">
          <p className="flex items-start gap-1.5">
            <Info
              className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-slate-400"
              aria-hidden="true"
            />
            <span>
              <b className="text-slate-700">Edad de mora:</b>{" "}
              <code className="rounded bg-white px-1 py-0.5 text-[10px] text-slate-700">
                (año_hoy − año_AA) × 12 + (mes_hoy − mes_AA) + 1
              </code>
              . Mes 1 = entró este mes.
            </span>
          </p>
          <p className="flex items-start gap-1.5">
            <Info
              className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-slate-400"
              aria-hidden="true"
            />
            <span>
              <b className="text-slate-700">No es lo mismo que cuotas (Z):</b>{" "}
              hay crónicos con Z=1 que llevan meses entrando y saliendo.
              Coinciden en ~95% pero no son intercambiables.
            </span>
          </p>
        </div>
      </header>

      {isEmpty ? (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <p className="text-sm font-bold text-slate-700">
            Sin morosos LEASED para mostrar
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500">
            No se encontraron casos con estado de contrato vigente en mora.
          </p>
        </div>
      ) : (
        <>
          <div className="px-6 py-5">
            <div className="h-[340px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data}
                  layout="vertical"
                  margin={{ top: 8, right: 80, bottom: 24, left: 8 }}
                  barCategoryGap={14}
                >
                  <CartesianGrid
                    horizontal={false}
                    stroke="#E2E8F0"
                    strokeDasharray="3 3"
                  />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    ticks={[0, 25, 50, 75, 100]}
                    tickFormatter={(v: number) => `${v}%`}
                    stroke="#94A3B8"
                    fontSize={11}
                  />
                  <YAxis
                    type="category"
                    dataKey="bucketLabel"
                    stroke="#475569"
                    fontSize={12}
                    width={110}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    content={(props) => (
                      <CustomTooltip
                        {...(props as TooltipContentProps<ValueType, NameType>)}
                      />
                    )}
                    cursor={{ fill: "rgba(255, 103, 1, 0.04)" }}
                  />
                  {SEGMENTS.map((seg, i) => (
                    <Bar
                      key={seg}
                      dataKey={seg}
                      stackId="garantia"
                      fill={ESTADO_GARANTIA_SIMPLE_COLORS[seg]}
                      name={ESTADO_GARANTIA_SIMPLE_LABELS[seg]}
                      onClick={(d) => {
                        const payload = d as unknown as {
                          payload?: ChartDatum;
                        };
                        if (payload.payload) {
                          openDetalle(payload.payload.bucketKey, seg);
                        }
                      }}
                      style={{ cursor: "pointer" }}
                      radius={
                        i === SEGMENTS.length - 1
                          ? [0, 4, 4, 0]
                          : i === 0
                            ? [4, 0, 0, 4]
                            : [0, 0, 0, 0]
                      }
                    >
                      {data.map((entry, idx) => (
                        <Cell
                          key={`${seg}-${idx}`}
                          fill={ESTADO_GARANTIA_SIMPLE_COLORS[seg]}
                        />
                      ))}
                      {i === SEGMENTS.length - 1 && (
                        <LabelList
                          dataKey="totalPct"
                          position="right"
                          content={(props) => {
                            const { x, y, width, height, index } =
                              props as {
                                x?: number;
                                y?: number;
                                width?: number;
                                height?: number;
                                index?: number;
                              };
                            if (
                              x === undefined ||
                              y === undefined ||
                              width === undefined ||
                              height === undefined ||
                              index === undefined
                            ) {
                              return null;
                            }
                            const d = data[index];
                            if (!d) return null;
                            return (
                              <text
                                x={x + width + 8}
                                y={y + height / 2}
                                dominantBaseline="middle"
                                className="fill-slate-700"
                                style={{
                                  fontSize: 11,
                                  fontWeight: 700,
                                }}
                              >
                                {formatNumber(d.totalCasos)} ·{" "}
                                {formatPct(d.totalPct)}
                              </text>
                            );
                          }}
                        />
                      )}
                    </Bar>
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-100 px-6 py-3">
            {data.map((d) => (
              <button
                key={d.bucketKey}
                type="button"
                onClick={() => openDetalle(d.bucketKey, null)}
                disabled={d.totalCasos === 0}
                className={`flex w-full items-center justify-between gap-3 rounded-md border border-transparent px-2 py-1.5 text-left text-[11px] transition-colors ${
                  d.totalCasos === 0
                    ? "cursor-not-allowed opacity-50"
                    : "hover:border-slate-200 hover:bg-slate-50"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="min-w-[88px] text-xs font-bold text-slate-800">
                    {d.bucketLabel}
                  </span>
                  <span className="text-slate-400">
                    {EDAD_MORA_MES_BUCKETS_DESCRIPCIONES[d.bucketKey]}
                  </span>
                </span>
                <span className="flex items-center gap-3 tabular-nums text-slate-600">
                  {d.conGarantiaCasos > 0 && (
                    <SegmentChip
                      label="Con garantía"
                      color={ESTADO_GARANTIA_SIMPLE_COLORS.CON_GARANTIA}
                      casos={d.conGarantiaCasos}
                    />
                  )}
                  {d.sinGarantiaCasos > 0 && (
                    <SegmentChip
                      label="Sin garantía"
                      color={ESTADO_GARANTIA_SIMPLE_COLORS.SIN_GARANTIA}
                      casos={d.sinGarantiaCasos}
                    />
                  )}
                  {d.indefinidaCasos > 0 && (
                    <SegmentChip
                      label="Indefinida"
                      color={ESTADO_GARANTIA_SIMPLE_COLORS.INDEFINIDA}
                      casos={d.indefinidaCasos}
                    />
                  )}
                </span>
              </button>
            ))}
          </div>

          <footer className="border-t border-slate-100 bg-slate-50/40 px-6 py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-600">
                {SEGMENTS.map((seg) => (
                  <span key={seg} className="flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{
                        backgroundColor: ESTADO_GARANTIA_SIMPLE_COLORS[seg],
                      }}
                      aria-hidden="true"
                    />
                    {ESTADO_GARANTIA_SIMPLE_LABELS[seg]}
                  </span>
                ))}
              </div>
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <MousePointerClick
                  className="h-3 w-3 text-slate-400"
                  aria-hidden="true"
                />
                Click en una barra (o en el resumen de abajo) para abrir el
                detalle de casos del bucket.
              </p>
            </div>
            <p className="mt-2 text-[11px] font-medium text-slate-400">
              <b>Deuda</b> en los chips representa la suma de col AC ·
              <span className="font-semibold text-slate-500">
                {" "}
                INDEFINIDA
              </span>{" "}
              identifica casos donde la cobertura todavía no fue auditada (AU
              vacío).
            </p>
          </footer>
        </>
      )}

      <DetalleCasosBucket
        open={open}
        onOpenChange={setOpen}
        bucket={activeBucket}
        garantia={activeGarantia}
        casos={casos}
      />
    </section>
  );
}

function SegmentChip({
  label,
  color,
  casos,
}: {
  label: string;
  color: string;
  casos: number;
}) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums"
      style={{ backgroundColor: `${color}1F`, color }}
      title={label}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      {formatNumber(casos)}
    </span>
  );
}
