import type { EstadoContratoStat } from "@/lib/types";
import { formatCLPCompact, formatNumber } from "@/lib/format";

interface Props {
  stats: readonly EstadoContratoStat[];
}

const ESTADO_LABEL: Record<string, string> = {
  LEASED: "Contrato activo",
  FINISHED_PROPERLY: "Contrato terminado",
  IN_PROCESS: "En proceso",
  CANCELLED: "Cancelado",
  "Sin estado": "Sin estado",
};

const ESTADO_META: Record<
  string,
  { dot: string; chip: string; bar: string }
> = {
  LEASED: {
    dot: "bg-blue-500",
    chip: "bg-blue-50 text-blue-700 border-blue-200",
    bar: "bg-blue-500",
  },
  FINISHED_PROPERLY: {
    dot: "bg-emerald-500",
    chip: "bg-emerald-50 text-emerald-700 border-emerald-200",
    bar: "bg-emerald-500",
  },
  IN_PROCESS: {
    dot: "bg-amber-500",
    chip: "bg-amber-50 text-amber-700 border-amber-200",
    bar: "bg-amber-500",
  },
  CANCELLED: {
    dot: "bg-rose-500",
    chip: "bg-rose-50 text-rose-700 border-rose-200",
    bar: "bg-rose-500",
  },
  "Sin estado": {
    dot: "bg-slate-400",
    chip: "bg-slate-50 text-slate-700 border-slate-200",
    bar: "bg-slate-400",
  },
};

function getMeta(estado: string) {
  return (
    ESTADO_META[estado] ?? {
      dot: "bg-slate-400",
      chip: "bg-slate-50 text-slate-700 border-slate-200",
      bar: "bg-slate-400",
    }
  );
}

export default function EstadoContratoSplit({ stats }: Props) {
  const total = stats.reduce((acc, s) => acc + s.count, 0);

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <h2 className="mb-1 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
        Estado del contrato (morosos)
      </h2>
      <p className="mb-5 text-xs font-medium text-slate-400">
        Columna L · cuántos morosos están con contrato activo (LEASED) vs
        terminado (FINISHED_PROPERLY)
      </p>

      {total === 0 ? (
        <p className="text-sm text-slate-400">Sin datos para mostrar.</p>
      ) : (
        <>
          {/* Barra apilada */}
          <div className="mb-4 flex h-10 w-full overflow-hidden rounded-full border border-slate-100 bg-slate-50">
            {stats.map((s) => {
              const meta = getMeta(s.estado);
              return (
                <div
                  key={s.estado}
                  className={`flex items-center justify-center text-[11px] font-bold tabular-nums text-white ${meta.bar}`}
                  style={{ width: `${s.pct}%` }}
                  title={`${ESTADO_LABEL[s.estado] ?? s.estado}: ${s.count} (${s.pct.toFixed(1)}%)`}
                >
                  {s.pct >= 5 && (
                    <span>
                      {s.count.toLocaleString("es-CL")} ·{" "}
                      {s.pct.toFixed(0)}%
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Tarjetas detalladas */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {stats.map((s) => {
              const meta = getMeta(s.estado);
              const label = ESTADO_LABEL[s.estado] ?? s.estado;
              return (
                <div
                  key={s.estado}
                  className={`rounded-xl border px-4 py-3 ${meta.chip}`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`} />
                    <span className="text-[11px] font-bold uppercase tracking-[0.06em]">
                      {label}
                    </span>
                  </div>
                  <p className="mt-2 text-2xl font-extrabold tabular-nums leading-tight">
                    {formatNumber(s.count)}
                    <span className="ml-2 text-sm font-bold opacity-70">
                      {s.pct.toFixed(1)}%
                    </span>
                  </p>
                  <p className="mt-1 text-[11px] font-semibold tabular-nums opacity-70">
                    {formatCLPCompact(s.deudaTotal)} en deuda
                  </p>
                  <p className="mt-0.5 text-[10px] font-mono opacity-50">
                    {s.estado}
                  </p>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
