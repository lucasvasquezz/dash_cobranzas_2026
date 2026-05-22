import type { ReactNode } from "react";

type ColorKey = "slate" | "blue" | "green" | "amber" | "orange" | "red";

const colorMap: Record<
  ColorKey,
  { bg: string; border: string; value: string; label: string }
> = {
  slate: {
    bg: "bg-white",
    border: "border-l-slate-400",
    value: "text-slate-800",
    label: "text-slate-500",
  },
  blue: {
    bg: "bg-blue-50",
    border: "border-l-blue-500",
    value: "text-blue-700",
    label: "text-blue-500",
  },
  green: {
    bg: "bg-green-50",
    border: "border-l-green-500",
    value: "text-green-700",
    label: "text-green-600",
  },
  amber: {
    bg: "bg-amber-50",
    border: "border-l-amber-400",
    value: "text-amber-700",
    label: "text-amber-500",
  },
  orange: {
    bg: "bg-orange-50",
    border: "border-l-[#FF6701]",
    value: "text-[#FF6701]",
    label: "text-orange-500",
  },
  red: {
    bg: "bg-red-50",
    border: "border-l-red-500",
    value: "text-red-700",
    label: "text-red-500",
  },
};

interface KpiCardProps {
  label: string;
  value: ReactNode;
  subtitle?: ReactNode;
  pct?: number;
  color?: ColorKey;
}

export default function KpiCard({
  label,
  value,
  subtitle,
  pct,
  color = "slate",
}: KpiCardProps) {
  const c = colorMap[color];
  return (
    <div
      className={`${c.bg} rounded-2xl border border-slate-100 border-l-4 ${c.border} p-5 shadow-sm`}
    >
      <p
        className={`text-[11px] font-bold uppercase tracking-[0.08em] ${c.label}`}
      >
        {label}
      </p>
      <p
        className={`mt-1.5 text-4xl font-extrabold leading-tight tabular-nums ${c.value} truncate`}
      >
        {value}
      </p>
      {(subtitle ?? pct !== undefined) && (
        <p className="mt-1.5 text-xs font-medium text-slate-500">
          {subtitle}
          {pct !== undefined && (
            <span className="ml-1 font-bold text-slate-700 tabular-nums">
              {pct.toFixed(1)}%
            </span>
          )}
        </p>
      )}
    </div>
  );
}
