import type { EtapaCobroStat } from "@/lib/types";

interface Props {
  stats: readonly EtapaCobroStat[];
  title?: string;
  subtitle?: string;
}

export default function EtapaCobroDistribution({
  stats,
  title = "Etapa de cobro",
  subtitle = "Acción de gestión sobre los casos morosos",
}: Props) {
  const max = stats.reduce((acc, s) => Math.max(acc, s.count), 0);

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <h2 className="mb-1 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
        {title}
      </h2>
      <p className="mb-5 text-xs font-medium text-slate-400">{subtitle}</p>

      {stats.length === 0 ? (
        <p className="text-sm text-slate-400">Sin datos para mostrar.</p>
      ) : (
        <ul className="space-y-2.5">
          {stats.map((s) => {
            const widthPct = max > 0 ? (s.count / max) * 100 : 0;
            return (
              <li key={s.etapa} className="space-y-1">
                <div className="flex items-baseline justify-between gap-3 text-xs">
                  <span className="font-semibold text-slate-700 truncate">
                    {s.etapa}
                  </span>
                  <span className="font-bold tabular-nums text-slate-700">
                    {s.count.toLocaleString("es-CL")}
                    <span className="ml-1.5 font-semibold text-slate-400">
                      {s.pct.toFixed(1)}%
                    </span>
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#FF6701]/80"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
