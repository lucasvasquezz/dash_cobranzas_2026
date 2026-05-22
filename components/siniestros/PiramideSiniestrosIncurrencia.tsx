"use client";

import { useMemo, useState } from "react";
import { Clock, ExternalLink, Info } from "lucide-react";

import { formatCLP, formatCLPCompact, formatNumber, formatPct } from "@/lib/format";
import type { SiniestroIncurrenciaBucket } from "@/lib/types";

interface Props {
  buckets: readonly SiniestroIncurrenciaBucket[];
}

/**
 * Pirámide horizontal: siniestros activos LEASED agrupados por mes de
 * incurrencia (primer mes moroso + 1 mes). Permite ver de un vistazo cuánto
 * llevan en proceso los siniestros más antiguos vs los recientes.
 *
 * - Eje Y = mes de incurrencia, ordenado del más antiguo arriba al más
 *   reciente abajo (los críticos quedan en lo alto en color rojo).
 * - Eje X = número de casos. Ancho proporcional al máximo del universo.
 * - Hover de la barra → actualiza el panel lateral con el detalle del bucket:
 *   mes de primera mora (mes anterior), meses en proceso, deuda total y top
 *   contratos por deuda.
 *
 * @domain siniestros
 */
export default function PiramideSiniestrosIncurrencia({ buckets }: Props) {
  const [hoverKey, setHoverKey] = useState<string | null>(null);

  const ordered = useMemo(() => buckets, [buckets]);
  const totalCasos = ordered.reduce((acc, b) => acc + b.count, 0);
  const totalDeuda = ordered.reduce((acc, b) => acc + b.deudaTotal, 0);
  const maxCasos = Math.max(1, ...ordered.map((b) => b.count));

  // El detalle muestra el bucket bajo el cursor; si no hay hover, el más
  // antiguo (primer item) para mostrar siempre algo útil.
  const detalleBucket =
    ordered.find((b) => b.mesIncurrenciaKey === hoverKey) ?? ordered[0] ?? null;

  if (ordered.length === 0) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm">
        <h2 className="text-base font-extrabold tracking-tight text-slate-900">
          Cuándo incurrieron los siniestros activos
        </h2>
        <p className="mt-1 text-xs font-medium text-slate-500">
          No hay siniestros activos LEASED con primer mes moroso registrado.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <header className="mb-3 flex items-baseline justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold tracking-tight text-slate-900">
            Cuándo incurrieron los siniestros activos
          </h2>
          <p className="mt-0.5 max-w-2xl text-xs font-medium text-slate-500">
            Mes en que el caso cayó al pipeline de siniestros = <b>primera
            mora (col Z) + 1 mes</b>. Los más antiguos (arriba) son los que
            llevan más tiempo en proceso.
          </p>
        </div>
        <p className="whitespace-nowrap text-xs font-semibold tabular-nums text-slate-500">
          {formatNumber(totalCasos)} casos · {formatCLPCompact(totalDeuda)}
        </p>
      </header>

      <p className="mb-4 inline-flex items-center gap-1.5 rounded-md bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600">
        <Info className="h-3 w-3" />
        Pasa el cursor por una barra para ver el detalle del mes a la derecha.
      </p>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Pirámide */}
        <div className="space-y-2 lg:col-span-7">
          {ordered.map((b) => {
            const widthPct = (b.count / maxCasos) * 100;
            const isHover = b.mesIncurrenciaKey === detalleBucket?.mesIncurrenciaKey;
            const color = colorByAge(b.mesesEnProceso);
            return (
              <button
                key={b.mesIncurrenciaKey}
                type="button"
                onMouseEnter={() => setHoverKey(b.mesIncurrenciaKey)}
                onMouseLeave={() => setHoverKey(null)}
                onFocus={() => setHoverKey(b.mesIncurrenciaKey)}
                onBlur={() => setHoverKey(null)}
                className={`block w-full rounded-md text-left transition-colors ${
                  isHover ? "bg-slate-50" : "hover:bg-slate-50/60"
                }`}
              >
                <div className="mb-1 flex items-baseline justify-between gap-2 px-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{ backgroundColor: color }}
                    />
                    <span className="text-xs font-bold text-slate-800">
                      {b.mesIncurrenciaLabel}
                    </span>
                    <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                      {b.mesesEnProceso} {b.mesesEnProceso === 1 ? "mes" : "meses"} en proceso
                    </span>
                  </div>
                  <div className="flex items-baseline gap-3 text-xs tabular-nums">
                    <span className="font-bold text-slate-800">
                      {formatNumber(b.count)}
                    </span>
                    <span className="font-semibold text-slate-500">
                      {formatPct(b.pct)}
                    </span>
                    <span className="font-medium text-slate-400">
                      {formatCLPCompact(b.deudaTotal)}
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
                  >
                    {widthPct > 12 ? formatPct(b.pct, 0) : ""}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Panel detalle */}
        {detalleBucket && (
          <DetallePanel bucket={detalleBucket} totalCasos={totalCasos} />
        )}
      </div>
    </section>
  );
}

interface DetallePanelProps {
  bucket: SiniestroIncurrenciaBucket;
  totalCasos: number;
}

function DetallePanel({ bucket, totalCasos }: DetallePanelProps) {
  const color = colorByAge(bucket.mesesEnProceso);
  return (
    <aside className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 lg:col-span-5">
      <div className="mb-3 flex items-center gap-2">
        <span
          className="h-3 w-3 rounded-sm"
          style={{ backgroundColor: color }}
        />
        <h3 className="text-sm font-extrabold tracking-tight text-slate-900">
          Cohorte {bucket.mesIncurrenciaLabel}
        </h3>
      </div>

      <div className="space-y-2 text-xs">
        <DetalleRow
          label="Primera mora (col Z)"
          value={bucket.mesPrimeraMoraLabel}
          hint="Mes que dispara la entrada al siniestro (cae al mes siguiente)"
        />
        <DetalleRow
          label="Incurrió en siniestro"
          value={bucket.mesIncurrenciaLabel}
          hint="primer_mes_moroso + 1 mes"
        />
        <DetalleRow
          label="Meses en proceso"
          value={
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {bucket.mesesEnProceso}
            </span>
          }
          hint="Hasta hoy (zona Santiago)"
        />
        <DetalleRow
          label="Casos"
          value={`${formatNumber(bucket.count)} · ${formatPct(bucket.pct)} del universo`}
          hint={`Universo: ${formatNumber(totalCasos)} siniestros activos LEASED`}
        />
        <DetalleRow
          label="Deuda total del mes"
          value={formatCLP(bucket.deudaTotal)}
          hint="Suma de col AB de la cohorte"
        />
      </div>

      {bucket.casos.length > 0 && (
        <div className="mt-4">
          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">
            Top deudores de esta cohorte
          </p>
          <ul className="space-y-1.5">
            {bucket.casos.map((c) => (
              <li
                key={c.contractId}
                className="flex items-center justify-between gap-2 rounded-md bg-white px-2 py-1.5 text-[11px]"
              >
                <span className="flex-1 truncate">
                  <span className="font-bold text-slate-800">
                    {c.tenantName ?? "—"}
                  </span>
                  <span className="ml-1 text-slate-400">
                    · {c.contractId}
                  </span>
                  {c.aseguradora && (
                    <span className="ml-1 text-slate-400">
                      · {c.aseguradora}
                    </span>
                  )}
                </span>
                <span className="font-bold tabular-nums text-slate-700">
                  {formatCLPCompact(c.deuda)}
                </span>
                {c.linkKustomer && (
                  <a
                    href={c.linkKustomer}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    title="Abrir en Kustomer"
                  >
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}

interface DetalleRowProps {
  label: string;
  value: React.ReactNode;
  hint?: string;
}

function DetalleRow({ label, value, hint }: DetalleRowProps) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-slate-200/70 py-1.5 last:border-b-0">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">
          {label}
        </span>
        <span className="text-xs font-bold tabular-nums text-slate-800">
          {value}
        </span>
      </div>
      {hint && (
        <span className="text-[10px] font-medium text-slate-400">{hint}</span>
      )}
    </div>
  );
}

/**
 * Color de la barra según meses en proceso:
 * - ≥ 12 meses: rojo intenso (crítico crónico)
 * - 6-11: rojo / naranja oscuro
 * - 3-5: naranja Houm
 * - ≤ 2: naranja claro (reciente)
 */
function colorByAge(meses: number): string {
  if (meses >= 12) return "#991B1B"; // red-800
  if (meses >= 9) return "#DC2626"; // red-600
  if (meses >= 6) return "#F97316"; // orange-500
  if (meses >= 3) return "#FF6701"; // Houm orange
  return "#FB923C"; // orange-400
}
