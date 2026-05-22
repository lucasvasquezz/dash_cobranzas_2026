import { MORA_BUCKETS } from "@/lib/business-rules";
import { formatPct } from "@/lib/format";
import type { MoraMes1Aggregate } from "@/lib/types";

interface Props {
  agg: MoraMes1Aggregate;
}

/**
 * Tabla heatmap-like con el % del portafolio por bucket de edad de mora,
 * por cada cohorte mensual. Ordenada del más reciente al más antiguo.
 *
 * @domain mora
 */
export default function MoraMes1Table({ agg }: Props) {
  const sortedDesc = [...agg.bucketsByMonth].sort(
    (a, b) => b.monthDate.getTime() - a.monthDate.getTime(),
  );

  // Calcular maxPct por bucket para normalizar la intensidad de color.
  const maxByBucket = new Map<string, number>();
  for (const b of MORA_BUCKETS) {
    const max = Math.max(
      ...sortedDesc.flatMap((m) =>
        m.buckets.filter((bk) => bk.bucketId === b.id).map((bk) => bk.pct),
      ),
      0.001,
    );
    maxByBucket.set(b.id, max);
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
      <header className="border-b border-slate-100 px-5 py-4">
        <h3 className="text-base font-extrabold tracking-tight text-slate-900">
          Composición mes a mes
        </h3>
        <p className="mt-0.5 text-xs font-medium text-slate-500">
          % del portafolio en cada bucket de edad de mora. La intensidad de
          color es proporcional al máximo histórico de la columna. La columna{" "}
          <b>Total</b> es la suma de todos los buckets del mes.
        </p>
      </header>
      <div className="overflow-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left">
            <tr className="border-b border-slate-100">
              <Th>Mes</Th>
              {MORA_BUCKETS.map((b) => (
                <Th key={b.id} align="right">
                  <span
                    className="inline-block h-2 w-2 rounded-full align-middle"
                    style={{ background: b.color }}
                  />{" "}
                  {b.label}
                </Th>
              ))}
              <Th align="right" highlight>
                Total
              </Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sortedDesc.length === 0 ? (
              <tr>
                <td
                  colSpan={MORA_BUCKETS.length + 2}
                  className="px-3 py-8 text-center text-xs text-slate-400"
                >
                  Sin datos en el horizonte seleccionado.
                </td>
              </tr>
            ) : (
              sortedDesc.map((m) => (
                <tr key={m.monthKey} className="hover:bg-slate-50/40">
                  <td className="px-3 py-2.5 text-xs font-bold text-slate-800">
                    {m.monthLabel}
                  </td>
                  {m.buckets.map((bk) => {
                    const def = MORA_BUCKETS.find((b) => b.id === bk.bucketId);
                    const max = maxByBucket.get(bk.bucketId) ?? 1;
                    const intensity = Math.min(1, bk.pct / max);
                    return (
                      <td
                        key={bk.bucketId}
                        className="px-3 py-2.5 text-right text-xs tabular-nums text-slate-700"
                        style={{
                          backgroundColor: def
                            ? colorWithOpacity(def.color, intensity * 0.18)
                            : undefined,
                        }}
                      >
                        {formatPct(bk.pct, 2)}
                      </td>
                    );
                  })}
                  <td className="bg-orange-50/40 px-3 py-2.5 text-right text-xs font-extrabold tabular-nums text-[#FF6701]">
                    {formatPct(m.total, 2)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <footer className="border-t border-slate-100 px-5 py-3 text-[11px] font-medium text-slate-500">
        Los buckets son ventanas inclusivas (ej. <b>4-6 meses</b> = suma de{" "}
        <code>mora_mes_4 + mora_mes_5 + mora_mes_6</code>). El <b>13+ meses</b>{" "}
        agrega edades 13 a 25 que aparecen ocasionalmente en cohortes
        históricas.
      </footer>
    </section>
  );
}

/**
 * Aplica opacidad a un color hex usando overlay con blanco.
 * No depende de Tailwind: devuelve un rgba() directo.
 */
function colorWithOpacity(hex: string, alpha: number): string {
  const m = hex.match(/^#([0-9a-f]{6})$/i);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 0xff;
  const g = (n >> 8) & 0xff;
  const b = n & 0xff;
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}

interface ThProps {
  children: React.ReactNode;
  align?: "left" | "right";
  highlight?: boolean;
}

function Th({ children, align = "left", highlight = false }: ThProps) {
  return (
    <th
      className={`px-3 py-2.5 text-[11px] font-bold uppercase tracking-[0.08em] ${
        align === "right" ? "text-right" : "text-left"
      } ${highlight ? "bg-orange-50/60 text-[#FF6701]" : "text-slate-500"}`}
    >
      {children}
    </th>
  );
}
