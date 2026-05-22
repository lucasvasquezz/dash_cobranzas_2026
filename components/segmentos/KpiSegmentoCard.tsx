import type { ReactNode } from "react";

import { COLORS } from "@/lib/colors";

type Variant = "leased" | "finished" | "neutral" | "muted" | "warning";

interface Props {
  label: string;
  value: ReactNode;
  subtitle?: ReactNode;
  variant?: Variant;
}

const VARIANTS: Record<
  Variant,
  { bg: string; border: string; valueColor: string; labelColor: string }
> = {
  leased: {
    bg: "bg-[#F2F8FE]",
    border: "border-[#B5D4F4]",
    valueColor: "text-[#042C53]",
    labelColor: "text-[#185FA5]",
  },
  finished: {
    bg: "bg-[#FDF6F2]",
    border: "border-[#F5C4B3]",
    valueColor: "text-[#4A1B0C]",
    labelColor: "text-[#993C1D]",
  },
  neutral: {
    bg: "bg-white",
    border: "border-slate-200",
    valueColor: "text-slate-800",
    labelColor: "text-slate-500",
  },
  muted: {
    bg: "bg-slate-50",
    border: "border-slate-200",
    valueColor: "text-slate-700",
    labelColor: "text-slate-500",
  },
  warning: {
    bg: "bg-[#FAEEDA]",
    border: "border-[#BA7517]",
    valueColor: "text-[#633806]",
    labelColor: "text-[#BA7517]",
  },
};

export default function KpiSegmentoCard({
  label,
  value,
  subtitle,
  variant = "neutral",
}: Props) {
  const v = VARIANTS[variant];
  return (
    <div
      className={`rounded-2xl border ${v.bg} ${v.border} p-5 shadow-sm`}
      style={
        variant === "warning"
          ? { borderColor: COLORS.alertBorder }
          : undefined
      }
    >
      <p
        className={`text-[11px] font-bold uppercase tracking-[0.08em] ${v.labelColor}`}
      >
        {label}
      </p>
      <p
        className={`mt-1.5 truncate text-3xl font-extrabold leading-tight tabular-nums ${v.valueColor}`}
      >
        {value}
      </p>
      {subtitle && (
        <p className="mt-1.5 text-xs font-medium text-slate-500">{subtitle}</p>
      )}
    </div>
  );
}
