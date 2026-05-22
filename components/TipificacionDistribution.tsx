import type { TipificacionStat } from "@/lib/types";

const TOP_N = 10;

const TIPIFICACION_COLOR: Record<string, string> = {
  "Sin gestión": "bg-red-50 border-red-200 text-red-700",
  "Sin contacto": "bg-rose-50 border-rose-200 text-rose-700",
  "Compromiso de pago": "bg-blue-50 border-blue-200 text-blue-700",
  "Acuerdo de pago": "bg-green-50 border-green-200 text-green-700",
  "Cliente intencion de pago": "bg-sky-50 border-sky-200 text-sky-700",
  "Contacto sin acuerdo": "bg-amber-50 border-amber-200 text-amber-700",
  "Incumple acuerdo de pago": "bg-orange-50 border-orange-200 text-orange-700",
  Renuente: "bg-rose-100 border-rose-300 text-rose-800",
  "En proceso de salida": "bg-violet-50 border-violet-200 text-violet-700",
  "Posible abandono": "bg-amber-50 border-amber-200 text-amber-700",
  "SINIESTRO ACTIVO": "bg-fuchsia-50 border-fuchsia-200 text-fuchsia-700",
  "SINIESTRO NUEVO": "bg-fuchsia-50 border-fuchsia-200 text-fuchsia-700",
  "Caso especial": "bg-indigo-50 border-indigo-200 text-indigo-700",
  "Viene de siniestro": "bg-fuchsia-50 border-fuchsia-200 text-fuchsia-700",
  "Confirmación en tesorería": "bg-teal-50 border-teal-200 text-teal-700",
  "SUS INACTIVA": "bg-slate-100 border-slate-300 text-slate-700",
  "Al día": "bg-emerald-50 border-emerald-200 text-emerald-700",
  "Sin tipificar": "bg-slate-50 border-slate-200 text-slate-600",
};

const DEFAULT_COLOR = "bg-slate-50 border-slate-200 text-slate-700";

interface Props {
  stats: readonly TipificacionStat[];
}

export default function TipificacionDistribution({ stats }: Props) {
  const top = stats.slice(0, TOP_N);

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
        Distribución por tipificación
      </h2>
      {top.length === 0 ? (
        <p className="text-sm text-slate-400">Sin datos para mostrar.</p>
      ) : (
        <div className="flex flex-wrap gap-3">
          {top.map((s) => {
            const color = TIPIFICACION_COLOR[s.tipificacion] ?? DEFAULT_COLOR;
            return (
              <div
                key={s.tipificacion}
                className={`flex items-baseline gap-2 rounded-xl border px-4 py-2.5 ${color}`}
                title={`${s.count} casos · ${s.pct.toFixed(1)}%`}
              >
                <span className="text-sm font-semibold">{s.tipificacion}</span>
                <span className="text-xl font-extrabold tabular-nums leading-none">
                  {s.count.toLocaleString("es-CL")}
                </span>
                <span className="text-xs font-bold tabular-nums opacity-70">
                  {s.pct.toFixed(1)}%
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
