import type {
  SemaphoreBucket,
  SemaphoreDistribution,
} from "@/lib/types";
import { formatCLPCompact } from "@/lib/format";

const BUCKET_META: Record<
  SemaphoreBucket,
  { label: string; rule: string; bar: string; chip: string; dot: string }
> = {
  verde: {
    label: "Al día",
    rule: "≤ 7 días sin gestión",
    bar: "bg-green-500",
    chip: "bg-green-50 text-green-700 border-green-200",
    dot: "bg-green-500",
  },
  amarillo: {
    label: "Requiere atención",
    rule: "8 – 30 días sin gestión",
    bar: "bg-amber-400",
    chip: "bg-amber-50 text-amber-700 border-amber-200",
    dot: "bg-amber-400",
  },
  rojo: {
    label: "Retrasado",
    rule: "> 30 días sin gestión",
    bar: "bg-red-500",
    chip: "bg-red-50 text-red-700 border-red-200",
    dot: "bg-red-500",
  },
  sin_contactar: {
    label: "Sin contactar",
    rule: "Sin fecha de gestión registrada",
    bar: "bg-slate-500",
    chip: "bg-slate-50 text-slate-700 border-slate-200",
    dot: "bg-slate-500",
  },
};

interface Props {
  distribution: SemaphoreDistribution;
}

export default function SemaphoreBar({ distribution }: Props) {
  const total = distribution.reduce((acc, s) => acc + s.count, 0);

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <h2 className="mb-1 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
        Semáforo de gestión
      </h2>
      <p className="mb-5 text-xs font-medium text-slate-400">
        Días transcurridos desde la última gestión registrada
      </p>

      {total === 0 ? (
        <p className="text-sm text-slate-400">Sin casos morosos para evaluar.</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          {/* Barra apilada */}
          <div className="lg:col-span-3">
            <div className="flex h-10 w-full overflow-hidden rounded-full border border-slate-100 bg-slate-50">
              {distribution.map((s) => {
                if (s.count === 0) return null;
                const meta = BUCKET_META[s.bucket];
                return (
                  <div
                    key={s.bucket}
                    className={`flex items-center justify-center text-[11px] font-bold tabular-nums text-white ${meta.bar}`}
                    style={{ width: `${s.pct}%` }}
                    title={`${meta.label}: ${s.count} (${s.pct.toFixed(1)}%)`}
                  >
                    {s.pct >= 5 && (
                      <span>
                        {s.count.toLocaleString("es-CL")} · {s.pct.toFixed(0)}%
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Chips bajo la barra */}
            <div className="mt-4 flex flex-wrap gap-2">
              {distribution.map((s) => {
                const meta = BUCKET_META[s.bucket];
                return (
                  <div
                    key={s.bucket}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs ${meta.chip}`}
                  >
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${meta.dot}`}
                    />
                    <span className="font-semibold">{meta.label}</span>
                    <span className="font-extrabold tabular-nums">
                      {s.count.toLocaleString("es-CL")}
                    </span>
                    <span className="font-semibold tabular-nums opacity-70">
                      {s.pct.toFixed(1)}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Leyenda con criterios */}
          <div className="lg:col-span-2">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
              Criterios
            </p>
            <ul className="space-y-2 text-xs">
              {distribution.map((s) => {
                const meta = BUCKET_META[s.bucket];
                return (
                  <li
                    key={s.bucket}
                    className="flex items-start gap-2 text-slate-600"
                  >
                    <span
                      className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${meta.dot}`}
                    />
                    <div className="flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-semibold text-slate-700">
                          {meta.label}
                        </span>
                        <span className="font-bold tabular-nums text-slate-500">
                          {formatCLPCompact(s.deudaTotal)}
                        </span>
                      </div>
                      <p className="font-medium text-slate-400">
                        {meta.rule}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
