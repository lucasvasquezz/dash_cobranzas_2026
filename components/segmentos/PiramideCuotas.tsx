"use client";

import { useMemo, useState } from "react";
import { ExternalLink, Search } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CUOTAS_BUCKET_DESCRIPTIONS,
  CUOTAS_BUCKET_LABELS,
} from "@/lib/business-rules";
import { COLORS } from "@/lib/colors";
import { formatCLP, formatCLPCompact, formatNumber, formatPct } from "@/lib/format";
import type {
  CuotasBucket,
  CuotasBucketStat,
  TopDeudor,
} from "@/lib/types";

interface Props {
  stats: readonly CuotasBucketStat[];
  /** Casos individuales por bucket para drill-down. */
  casosPorBucket: Record<CuotasBucket, readonly TopDeudor[]>;
  title?: string;
  subtitle?: string;
  /** Etiqueta del segmento (ej. "Vigentes"). Solo se usa en el header del diálogo. */
  segmentoLabel?: string;
}

const BUCKET_COLOR: Record<CuotasBucket, string> = {
  "1_cuota": COLORS.cuota1,
  "2_3_cuotas": COLORS.cuota23,
  "4_6_cuotas": COLORS.cuota46,
  "7_mas_cuotas": COLORS.cuota7mas,
};

const ORDER: readonly CuotasBucket[] = [
  "7_mas_cuotas",
  "4_6_cuotas",
  "2_3_cuotas",
  "1_cuota",
];

export default function PiramideCuotas({
  stats,
  casosPorBucket,
  title = "Pirámide de morosidad por cuotas impagas",
  subtitle = "Fuente: col Z · cuotas morosas. Fallbacks: AG · atrasos y, si ambas vienen vacías, ceil(deuda / canon).",
  segmentoLabel,
}: Props) {
  const [openBucket, setOpenBucket] = useState<CuotasBucket | null>(null);

  const ordered = ORDER.map(
    (bucket) =>
      stats.find((s) => s.bucket === bucket) ?? {
        bucket,
        casos: 0,
        pct: 0,
        deuda: 0,
      },
  );

  const totalCasos = stats.reduce((a, b) => a + b.casos, 0);
  const totalDeuda = stats.reduce((a, b) => a + b.deuda, 0);
  const maxCasos = Math.max(1, ...ordered.map((o) => o.casos));

  const activeStat = openBucket
    ? stats.find((s) => s.bucket === openBucket)
    : undefined;
  const activeCasos = openBucket ? casosPorBucket[openBucket] : [];

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="mb-1 flex items-baseline justify-between gap-3">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
          {title}
        </h2>
        <p className="text-xs font-semibold tabular-nums text-slate-500">
          {formatNumber(totalCasos)} casos · {formatCLPCompact(totalDeuda)}
        </p>
      </div>
      <p className="mb-1 text-xs font-medium text-slate-400">{subtitle}</p>
      <p className="mb-5 text-[11px] font-medium text-slate-400">
        Click en cualquier barra para ver el detalle de los casos.
      </p>

      <div className="space-y-3">
        {ordered.map((stat) => {
          const widthPct = (stat.casos / maxCasos) * 100;
          const color = BUCKET_COLOR[stat.bucket];
          const disabled = stat.casos === 0;
          return (
            <button
              key={stat.bucket}
              type="button"
              onClick={() => {
                if (!disabled) setOpenBucket(stat.bucket);
              }}
              disabled={disabled}
              className={`block w-full rounded-md text-left transition-colors ${
                disabled
                  ? "cursor-not-allowed opacity-60"
                  : "cursor-pointer hover:bg-slate-50/60"
              }`}
            >
              <div className="mb-1 flex items-baseline justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: color }}
                  />
                  <span className="text-xs font-bold text-slate-700">
                    {CUOTAS_BUCKET_LABELS[stat.bucket]}
                  </span>
                  <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                    {CUOTAS_BUCKET_DESCRIPTIONS[stat.bucket]}
                  </span>
                </div>
                <div className="flex items-baseline gap-3 text-xs tabular-nums">
                  <span className="font-bold text-slate-800">
                    {formatNumber(stat.casos)}
                  </span>
                  <span className="font-semibold text-slate-500">
                    {formatPct(stat.pct)}
                  </span>
                  <span className="font-medium text-slate-400">
                    {formatCLPCompact(stat.deuda)}
                  </span>
                </div>
              </div>
              <div className="h-6 w-full overflow-hidden rounded-md bg-slate-50">
                <div
                  className="flex h-full items-center justify-end px-2 text-[10px] font-bold text-white transition-all"
                  style={{
                    width: `${widthPct}%`,
                    backgroundColor: color,
                  }}
                  title={`${formatNumber(stat.casos)} casos · ${formatCLPCompact(stat.deuda)}`}
                >
                  {widthPct > 12 ? formatPct(stat.pct, 0) : ""}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <Dialog
        open={openBucket !== null}
        onOpenChange={(open) => !open && setOpenBucket(null)}
      >
        <DialogContent className="max-h-[90vh] !max-w-5xl overflow-hidden p-0">
          {openBucket && activeStat && (
            <CasosBucketPanel
              bucket={openBucket}
              stat={activeStat}
              casos={activeCasos}
              segmentoLabel={segmentoLabel}
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

interface PanelProps {
  bucket: CuotasBucket;
  stat: CuotasBucketStat;
  casos: readonly TopDeudor[];
  segmentoLabel?: string;
}

function CasosBucketPanel({ bucket, stat, casos, segmentoLabel }: PanelProps) {
  const [search, setSearch] = useState("");
  const color = BUCKET_COLOR[bucket];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return casos;
    return casos.filter(
      (c) =>
        c.contractId.toLowerCase().includes(q) ||
        (c.tenantName ?? "").toLowerCase().includes(q) ||
        (c.ejecutivo ?? "").toLowerCase().includes(q) ||
        (c.comuna ?? "").toLowerCase().includes(q),
    );
  }, [casos, search]);

  return (
    <div className="flex h-full max-h-[90vh] flex-col">
      <DialogHeader
        className="border-b border-slate-100 px-6 py-4"
        style={{ borderTopColor: color, borderTopWidth: 4 }}
      >
        <DialogTitle className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <span
            className="h-3 w-3 rounded-sm"
            style={{ backgroundColor: color }}
          />
          {CUOTAS_BUCKET_LABELS[bucket]}
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            {CUOTAS_BUCKET_DESCRIPTIONS[bucket]}
          </span>
        </DialogTitle>
        <DialogDescription className="!mt-1 text-xs font-medium text-slate-500">
          {segmentoLabel ? `${segmentoLabel} · ` : ""}
          {formatNumber(stat.casos)} casos · {formatCLP(stat.deuda)} en deuda ·{" "}
          {formatPct(stat.pct)} del segmento
        </DialogDescription>
      </DialogHeader>

      <div className="border-b border-slate-100 px-6 py-3">
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por contract_id, arrendatario, ejecutivo o comuna"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#FF6701] focus:outline-none focus:ring-1 focus:ring-[#FF6701]/40"
          />
        </div>
        <p className="mt-2 text-[11px] font-medium text-slate-400">
          {formatNumber(filtered.length)} de {formatNumber(casos.length)} casos
          mostrados · ordenados por deuda
        </p>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-slate-50">
            <tr className="border-b border-slate-100 text-left">
              <Th>#</Th>
              <Th>Contract / Arrendatario</Th>
              <Th>Ejecutivo</Th>
              <Th>Comuna</Th>
              <Th align="right">Canon</Th>
              <Th align="right">Cuotas</Th>
              <Th align="right">Edad (días)</Th>
              <Th align="right">Deuda</Th>
              <Th align="right">Multa</Th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={10}
                  className="px-3 py-8 text-center text-xs text-slate-400"
                >
                  No se encontraron casos con los filtros actuales.
                </td>
              </tr>
            ) : (
              filtered.map((c, i) => (
                <tr key={c.contractId} className="hover:bg-slate-50/60">
                  <td className="px-3 py-2.5 text-xs font-bold tabular-nums text-slate-400">
                    {i + 1}
                  </td>
                  <td className="px-3 py-2.5 text-xs font-bold tabular-nums text-slate-700">
                    {c.contractId}
                    {c.tenantName && (
                      <div className="text-[11px] font-medium text-slate-400">
                        {c.tenantName}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-xs font-semibold text-slate-700">
                    {c.ejecutivo}
                  </td>
                  <td className="px-3 py-2.5 text-xs font-medium text-slate-500">
                    {c.comuna ?? "—"}
                  </td>
                  <td className="px-3 py-2.5 text-right text-xs tabular-nums text-slate-600">
                    {c.canon !== null ? formatCLP(c.canon) : "—"}
                  </td>
                  <td className="px-3 py-2.5 text-right text-xs font-semibold tabular-nums text-slate-700">
                    {c.cuotas !== null ? formatNumber(c.cuotas) : "—"}
                  </td>
                  <td className="px-3 py-2.5 text-right text-xs font-medium tabular-nums text-slate-600">
                    {c.edadMoraDias !== null
                      ? formatNumber(c.edadMoraDias)
                      : "—"}
                  </td>
                  <td className="px-3 py-2.5 text-right text-xs font-bold tabular-nums text-slate-800">
                    {formatCLP(c.deuda)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-xs font-medium tabular-nums text-slate-500">
                    {c.multa > 0 ? formatCLP(c.multa) : "—"}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    {c.linkKustomer ? (
                      <a
                        href={c.linkKustomer}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#FF6701] hover:underline"
                        title="Abrir en Kustomer"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <span className="text-xs text-slate-300">—</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface ThProps {
  children: React.ReactNode;
  align?: "left" | "right";
}

function Th({ children, align = "left" }: ThProps) {
  return (
    <th
      className={`px-3 py-2.5 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500 ${
        align === "right" ? "text-right" : "text-left"
      }`}
    >
      {children}
    </th>
  );
}
