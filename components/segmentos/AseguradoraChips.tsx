import { formatNumber } from "@/lib/format";

interface Props {
  aseguradoras: Record<string, number>;
  totalCasos: number;
}

const ACCENT: Record<string, { bg: string; text: string }> = {
  Avla: { bg: "#E6F1FB", text: "#042C53" },
  Houm: { bg: "#FFE7D5", text: "#7A2A00" },
  "Sin aseguradora": { bg: "#F1F5F9", text: "#475569" },
};

const DEFAULT_ACCENT = { bg: "#F1F5F9", text: "#475569" };

export default function AseguradoraChips({ aseguradoras, totalCasos }: Props) {
  const entries = Object.entries(aseguradoras).sort((a, b) => b[1] - a[1]);

  if (entries.length === 0 || totalCasos === 0) {
    return (
      <p className="text-xs font-medium text-slate-400">
        Sin datos de aseguradoras.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        Aseguradoras
      </span>
      {entries.map(([name, count]) => {
        const accent = ACCENT[name] ?? DEFAULT_ACCENT;
        const pct = totalCasos > 0 ? (count / totalCasos) * 100 : 0;
        return (
          <span
            key={name}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
            style={{ backgroundColor: accent.bg, color: accent.text }}
            title={`${name}: ${formatNumber(count)} contratos · ${pct.toFixed(1)}% del segmento`}
          >
            <span>{name}</span>
            <span className="font-bold tabular-nums">
              {formatNumber(count)}
            </span>
            <span className="text-[10px] font-medium opacity-70 tabular-nums">
              {pct.toFixed(0)}%
            </span>
          </span>
        );
      })}
    </div>
  );
}
