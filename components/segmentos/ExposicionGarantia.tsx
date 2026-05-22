import { ArrowUpRight, Flame, Info } from "lucide-react";

import AseguradoraChips from "@/components/segmentos/AseguradoraChips";
import CasosGarantiaDialog from "@/components/segmentos/CasosGarantiaDialog";
import {
  ESTADO_GARANTIA_COLORS,
  ESTADO_GARANTIA_DESCRIPTIONS,
  ESTADO_GARANTIA_LABELS,
  ESTADOS_GARANTIA,
} from "@/lib/business-rules";
import { COLORS } from "@/lib/colors";
import { formatCLP, formatCLPCompact, formatNumber, formatPct } from "@/lib/format";
import type {
  CasoGarantiaAuditoria,
  EstadoGarantia,
  ExposicionGarantiaStats,
  SegmentoCobranza,
} from "@/lib/types";

interface Props {
  leased: ExposicionGarantiaStats;
  finished: ExposicionGarantiaStats;
  casosIndefinida: readonly CasoGarantiaAuditoria[];
  casosCritica: readonly CasoGarantiaAuditoria[];
}

export default function ExposicionGarantia({
  leased,
  finished,
  casosIndefinida,
  casosCritica,
}: Props) {
  const totalAseguradoras = mergeAseguradoras(
    leased.aseguradoras,
    finished.aseguradoras,
  );
  const totalCasos = leased.totalCasos + finished.totalCasos;

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
          Exposición a garantía · cobertura por aseguradora
        </h2>
        <p className="text-xs font-semibold tabular-nums text-slate-500">
          {formatNumber(totalCasos)} morosos analizados
        </p>
      </div>
      <p className="mb-3 text-xs font-medium text-slate-400">
        Compara las <span className="font-bold">cuotas morosas (Z)</span> de
        cada inquilino contra los{" "}
        <span className="font-bold">meses garantizados (AU)</span> de su póliza
        para identificar cuánta deuda está cubierta y cuánta tendrá que asumir
        Houm.
      </p>

      {/* Leyenda de fórmulas */}
      <div className="mb-5 flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2 text-[11px] font-medium text-slate-600">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
        <p>
          <span className="font-bold text-slate-700">Fórmulas usadas:</span>{" "}
          <code className="rounded bg-white px-1 font-bold">
            Ya cubierto = P × min(Z, AU)
          </code>{" "}
          ·{" "}
          <code className="rounded bg-white px-1 font-bold">
            Margen futuro = P × max(0, AU − Z)
          </code>{" "}
          ·{" "}
          <code className="rounded bg-white px-1 font-bold">
            Descubierto (EXCEDIDA) = P × max(0, Z − AU)
          </code>
          . En casos sin AU (INDEFINIDA/SIN_GARANTIA) el descubierto es la
          deuda completa.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <SegmentoBlock
          stats={leased}
          variant="leased"
          casosIndefinida={casosIndefinida}
          casosCritica={casosCritica}
        />
        <SegmentoBlock
          stats={finished}
          variant="finished"
          casosIndefinida={casosIndefinida}
          casosCritica={casosCritica}
        />
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <AseguradoraChips
          aseguradoras={totalAseguradoras}
          totalCasos={totalCasos}
        />
        <p className="mt-2 text-[11px] font-medium text-slate-400">
          Cantidad de contratos morosos por aseguradora (col AT). Cubre los
          dos segmentos. &quot;Sin aseguradora&quot; agrupa los casos donde la
          celda viene vacía.
        </p>
      </div>
    </section>
  );
}

interface BlockProps {
  stats: ExposicionGarantiaStats;
  variant: "leased" | "finished";
  casosIndefinida: readonly CasoGarantiaAuditoria[];
  casosCritica: readonly CasoGarantiaAuditoria[];
}

function SegmentoBlock({
  stats,
  variant,
  casosIndefinida,
  casosCritica,
}: BlockProps) {
  const palette = variant === "leased" ? COLORS.leased : COLORS.finished;
  const label =
    variant === "leased"
      ? "Contratos vigentes · LEASED"
      : "Contratos terminados · FINISHED";
  const indefinidaSegmento = casosIndefinida.filter(
    (c) =>
      (variant === "leased" && c.segmento === "LEASED") ||
      (variant === "finished" && c.segmento === "FINISHED_PROPERLY"),
  );
  const criticaSegmento = casosCritica.filter(
    (c) =>
      (variant === "leased" && c.segmento === "LEASED") ||
      (variant === "finished" && c.segmento === "FINISHED_PROPERLY"),
  );

  return (
    <div
      className="rounded-xl border p-4"
      style={{ borderColor: palette.border, backgroundColor: palette.bgSoft }}
    >
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3
          className="text-[11px] font-bold uppercase tracking-[0.08em]"
          style={{ color: palette.accent }}
        >
          {label}
        </h3>
        <p
          className="text-xs font-semibold tabular-nums"
          style={{ color: palette.text }}
        >
          {formatNumber(stats.totalCasos)} morosos ·{" "}
          {formatCLPCompact(stats.totalDeuda)}
        </p>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3">
        <MiniKpi
          tone="ok"
          label="Ya cubierto"
          value={formatCLPCompact(stats.totales.cubierto)}
          subtitle="por la garantía"
          formula="P × min(Z, AU)"
          tooltip="Monto ya consumido de las pólizas para cubrir cuotas impagas. Sumatoria caso por caso del canon multiplicado por el menor entre cuotas morosas y meses garantizados."
        />
        <MiniKpi
          tone="alert"
          label="Descubierto"
          value={formatCLPCompact(stats.totales.descubierto)}
          subtitle="dinero en la calle"
          formula="Σ deuda sin cobertura"
          tooltip="Suma de: deuda completa de casos INDEFINIDA y SIN_GARANTIA + (P × (Z − AU)) en casos EXCEDIDA. Es el monto que Houm absorbe si el inquilino no paga."
        />
      </div>

      <p
        className="mb-1 text-[10px] font-semibold uppercase tracking-wider"
        style={{ color: palette.accent }}
      >
        Distribución de casos por estado
      </p>
      <p className="mb-3 text-[11px] font-medium text-slate-500">
        Pasá el mouse por cada estado para ver montos cubierto, descubierto y
        margen futuro disponible.
      </p>
      <PiramideGarantia stats={stats} segmento={stats.segmento} />

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        {indefinidaSegmento.length > 0 && (
          <CasosGarantiaDialog
            variant="indefinida"
            casos={indefinidaSegmento}
            trigger={
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50"
              >
                Ver {formatNumber(indefinidaSegmento.length)} con garantía
                indefinida
                <ArrowUpRight className="h-3 w-3" />
              </button>
            }
          />
        )}
        {criticaSegmento.length > 0 && (
          <CasosGarantiaDialog
            variant="critica"
            casos={criticaSegmento}
            trigger={
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 transition-colors hover:border-red-300 hover:bg-red-100"
              >
                <Flame className="h-3 w-3" />
                Ver {formatNumber(criticaSegmento.length)} críticos para
                finanzas
                <ArrowUpRight className="h-3 w-3" />
              </button>
            }
          />
        )}
      </div>
    </div>
  );
}

interface MiniKpiProps {
  tone: "ok" | "alert";
  label: string;
  value: string;
  subtitle: string;
  formula: string;
  tooltip: string;
}

function MiniKpi({
  tone,
  label,
  value,
  subtitle,
  formula,
  tooltip,
}: MiniKpiProps) {
  const bg = tone === "alert" ? "bg-red-50" : "bg-emerald-50";
  const border =
    tone === "alert" ? "border-l-red-600" : "border-l-emerald-600";
  const labelColor = tone === "alert" ? "text-red-700" : "text-emerald-700";
  const valueColor = tone === "alert" ? "text-red-900" : "text-emerald-900";
  const formulaBg = tone === "alert" ? "bg-red-100" : "bg-emerald-100";
  const formulaColor = tone === "alert" ? "text-red-700" : "text-emerald-800";
  return (
    <div
      className={`rounded-lg border border-slate-100 ${bg} ${border} border-l-4 p-3`}
      title={tooltip}
    >
      <p
        className={`text-[10px] font-bold uppercase tracking-[0.08em] ${labelColor}`}
      >
        {label}
      </p>
      <p
        className={`mt-1 truncate text-xl font-extrabold leading-tight tabular-nums ${valueColor}`}
        title={value}
      >
        {value}
      </p>
      <p className="mt-0.5 text-[10px] font-medium text-slate-500">
        {subtitle}
      </p>
      <code
        className={`mt-1 inline-block rounded ${formulaBg} px-1.5 py-0.5 text-[10px] font-bold ${formulaColor}`}
      >
        {formula}
      </code>
    </div>
  );
}

interface PiramideProps {
  stats: ExposicionGarantiaStats;
  segmento: SegmentoCobranza;
}

function PiramideGarantia({ stats, segmento }: PiramideProps) {
  const ordered: EstadoGarantia[] = [
    "EXCEDIDA",
    "AGOTADA",
    "CON_MARGEN",
    "SIN_GARANTIA",
    "GARANTIA_INDEFINIDA",
  ];

  const maxCasos = Math.max(
    1,
    ...ESTADOS_GARANTIA.map((e) => stats.porEstado[e].casos),
  );

  return (
    <ul className="space-y-2.5">
      {ordered.map((estado) => {
        const bucket = stats.porEstado[estado];
        const pct =
          stats.totalCasos > 0 ? (bucket.casos / stats.totalCasos) * 100 : 0;
        const widthPct = (bucket.casos / maxCasos) * 100;
        const color = ESTADO_GARANTIA_COLORS[estado];
        return (
          <li
            key={`${segmento}-${estado}`}
            className="space-y-1"
            title={`${ESTADO_GARANTIA_DESCRIPTIONS[estado]} · cubierto ${formatCLP(bucket.cubierto)} · descubierto ${formatCLP(bucket.descubierto)} · margen ${formatCLP(bucket.margen)}`}
          >
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: color }}
                />
                <span className="text-xs font-bold text-slate-700">
                  {ESTADO_GARANTIA_LABELS[estado]}
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  {ESTADO_GARANTIA_DESCRIPTIONS[estado]}
                </span>
              </div>
              <div className="flex items-baseline gap-3 text-xs tabular-nums">
                <span className="font-bold text-slate-800">
                  {formatNumber(bucket.casos)}
                </span>
                <span className="font-semibold text-slate-500">
                  {formatPct(pct)}
                </span>
                <span className="font-medium text-slate-400">
                  {formatCLPCompact(bucket.deuda)}
                </span>
              </div>
            </div>
            <div className="h-5 w-full overflow-hidden rounded-md bg-slate-100">
              <div
                className="h-full rounded-md"
                style={{ width: `${widthPct}%`, backgroundColor: color }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function mergeAseguradoras(
  a: Record<string, number>,
  b: Record<string, number>,
): Record<string, number> {
  const out: Record<string, number> = { ...a };
  for (const [key, value] of Object.entries(b)) {
    out[key] = (out[key] ?? 0) + value;
  }
  return out;
}
