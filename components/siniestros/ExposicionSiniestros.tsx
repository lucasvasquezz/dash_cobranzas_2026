import { ArrowUpRight, Flame, Info } from "lucide-react";

import AseguradoraChips from "@/components/segmentos/AseguradoraChips";
import CasosSiniestrosDialog from "@/components/siniestros/CasosSiniestrosDialog";
import {
  ESTADO_GARANTIA_COLORS,
  ESTADO_GARANTIA_DESCRIPTIONS,
  ESTADO_GARANTIA_LABELS,
  ESTADOS_GARANTIA,
} from "@/lib/business-rules";
import { COLORS } from "@/lib/colors";
import {
  formatCLP,
  formatCLPCompact,
  formatNumber,
  formatPct,
} from "@/lib/format";
import type {
  AseguradoraSiniestro,
  CasoSiniestroAuditoria,
  EstadoGarantia,
  SegmentoSiniestro,
  SiniestrosExposicionStats,
} from "@/lib/types";

interface Props {
  activos: SiniestrosExposicionStats;
  finalizados: SiniestrosExposicionStats;
  casosIndefinida: readonly CasoSiniestroAuditoria[];
  casosCritica: readonly CasoSiniestroAuditoria[];
  aseguradorasMap: Record<AseguradoraSiniestro | "SIN_ASEGURADORA", number>;
}

/**
 * Vista comparativa de la cobertura por garantía en los dos segmentos focales
 * de la pestaña Siniestros (activos LEASED vs finalizados FINISHED).
 *
 * Reutiliza la lógica de 5 estados de `clasificarGarantia` (cobranzas) y los
 * helpers de monto cubierto/descubierto. Cada bloque muestra mini-KPIs y una
 * pirámide horizontal con triggers a los dialogs de auditoría.
 *
 * @domain siniestros
 */
export default function ExposicionSiniestros({
  activos,
  finalizados,
  casosIndefinida,
  casosCritica,
  aseguradorasMap,
}: Props) {
  const totalCasos = activos.totalCasos + finalizados.totalCasos;
  const aseguradoras = mapAseguradorasToDisplay(aseguradorasMap);

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
          Exposición a garantía · cobertura por aseguradora
        </h2>
        <p className="text-xs font-semibold tabular-nums text-slate-500">
          {formatNumber(totalCasos)} siniestros analizados
        </p>
      </div>
      <p className="mb-3 text-xs font-medium text-slate-400">
        Compara las <span className="font-bold">cuotas morosas (Y)</span> de
        cada inquilino contra los{" "}
        <span className="font-bold">meses garantizados reales (AW)</span> para
        identificar cuánto está cubierto por la póliza y cuánto absorbe Houm.
        Misma lógica de 5 estados que el módulo de Cobranzas.
      </p>

      <div className="mb-5 flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2 text-[11px] font-medium text-slate-600">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
        <p>
          <span className="font-bold text-slate-700">Fórmulas usadas:</span>{" "}
          <code className="rounded bg-white px-1 font-bold">
            Ya cubierto = P × min(Y, AW)
          </code>{" "}
          ·{" "}
          <code className="rounded bg-white px-1 font-bold">
            Margen futuro = P × max(0, AW − Y)
          </code>{" "}
          ·{" "}
          <code className="rounded bg-white px-1 font-bold">
            Descubierto (EXCEDIDA) = P × max(0, Y − AW)
          </code>
          . En casos sin AW (INDEFINIDA/SIN_GARANTIA) el descubierto es la
          deuda completa. <b>P</b>=col O, <b>Y</b>=col Y, <b>AW</b>=col AW (no
          AT/AU — recordar el bug de headers).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <SegmentoBlock
          stats={activos}
          variant="activos"
          casosIndefinida={casosIndefinida}
          casosCritica={casosCritica}
        />
        <SegmentoBlock
          stats={finalizados}
          variant="finalizados"
          casosIndefinida={casosIndefinida}
          casosCritica={casosCritica}
        />
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <AseguradoraChips
          aseguradoras={aseguradoras}
          totalCasos={Object.values(aseguradoras).reduce((a, b) => a + b, 0)}
        />
        <p className="mt-2 text-[11px] font-medium text-slate-400">
          Cantidad de siniestros por aseguradora (col AV, no AT).
          &quot;Sin aseguradora&quot; agrupa los casos donde la celda viene
          vacía.
        </p>
      </div>
    </section>
  );
}

interface BlockProps {
  stats: SiniestrosExposicionStats;
  variant: "activos" | "finalizados";
  casosIndefinida: readonly CasoSiniestroAuditoria[];
  casosCritica: readonly CasoSiniestroAuditoria[];
}

function SegmentoBlock({
  stats,
  variant,
  casosIndefinida,
  casosCritica,
}: BlockProps) {
  const palette = variant === "activos" ? COLORS.leased : COLORS.finished;
  const label =
    variant === "activos"
      ? "Siniestros activos · LEASED"
      : "Siniestros finalizados · FINISHED";
  const segmento: SegmentoSiniestro =
    variant === "activos"
      ? "SINIESTRO_ACTIVO_LEASED"
      : "SINIESTRO_FINALIZADO_FINISHED";

  const indefinidaSegmento = casosIndefinida.filter(
    (c) => c.segmento === segmento,
  );
  const criticaSegmento = casosCritica.filter((c) => c.segmento === segmento);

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
          {formatNumber(stats.totalCasos)} casos ·{" "}
          {formatCLPCompact(stats.totalDeuda)}
        </p>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3">
        <MiniKpi
          tone="ok"
          label="Ya cubierto"
          value={formatCLPCompact(stats.totalCubierto)}
          subtitle="por la garantía"
          formula="P × min(Y, AW)"
          tooltip="Monto ya consumido de las pólizas. Sumatoria caso por caso del canon multiplicado por el menor entre cuotas morosas y meses garantizados."
        />
        <MiniKpi
          tone="alert"
          label="Descubierto"
          value={formatCLPCompact(stats.dineroEnLaCalle)}
          subtitle="dinero en la calle"
          formula="Σ deuda sin cobertura"
          tooltip="Suma de: deuda completa de casos INDEFINIDA y SIN_GARANTIA + (P × (Y − AW)) en casos EXCEDIDA."
        />
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-md bg-white/60 px-3 py-2">
          <p
            className="text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: palette.accent }}
          >
            Multas
          </p>
          <p
            className="mt-0.5 text-sm font-bold tabular-nums"
            style={{ color: palette.text }}
          >
            {formatCLPCompact(stats.totalMulta)}
          </p>
        </div>
        <div className="rounded-md bg-white/60 px-3 py-2">
          <p
            className="text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: palette.accent }}
          >
            Cuotas promedio (Y)
          </p>
          <p
            className="mt-0.5 text-sm font-bold tabular-nums"
            style={{ color: palette.text }}
          >
            {stats.cuotasPromedio > 0
              ? stats.cuotasPromedio.toFixed(1)
              : "—"}
          </p>
        </div>
      </div>

      <p
        className="mb-1 text-[10px] font-semibold uppercase tracking-wider"
        style={{ color: palette.accent }}
      >
        Distribución por estado de garantía
      </p>
      <p className="mb-3 text-[11px] font-medium text-slate-500">
        Pasá el mouse por cada estado para ver montos cubierto, descubierto y
        margen futuro disponible.
      </p>
      <PiramideGarantiaSiniestros stats={stats} segmento={segmento} />

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        {indefinidaSegmento.length > 0 && (
          <CasosSiniestrosDialog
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
          <CasosSiniestrosDialog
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
  stats: SiniestrosExposicionStats;
  segmento: SegmentoSiniestro;
}

function PiramideGarantiaSiniestros({ stats, segmento }: PiramideProps) {
  const ordered: EstadoGarantia[] = [
    "EXCEDIDA",
    "AGOTADA",
    "CON_MARGEN",
    "SIN_GARANTIA",
    "GARANTIA_INDEFINIDA",
  ];

  const maxCasos = Math.max(
    1,
    ...ESTADOS_GARANTIA.map((e) => stats.porEstadoGarantia[e].casos),
  );

  return (
    <ul className="space-y-2.5">
      {ordered.map((estado) => {
        const bucket = stats.porEstadoGarantia[estado];
        const pct =
          stats.totalCasos > 0 ? (bucket.casos / stats.totalCasos) * 100 : 0;
        const widthPct = (bucket.casos / maxCasos) * 100;
        const color = ESTADO_GARANTIA_COLORS[estado];
        return (
          <li
            key={`${segmento}-${estado}`}
            className="space-y-1"
            title={`${ESTADO_GARANTIA_DESCRIPTIONS[estado]} · cubierto ${formatCLP(bucket.cubierto)} · descubierto ${formatCLP(bucket.descubierto)}`}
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

function mapAseguradorasToDisplay(
  m: Record<AseguradoraSiniestro | "SIN_ASEGURADORA", number>,
): Record<string, number> {
  return {
    Avla: m.Avla,
    Houm: m.Houm,
    "Sin aseguradora": m.SIN_ASEGURADORA,
  };
}
