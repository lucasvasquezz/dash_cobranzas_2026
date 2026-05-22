import { AlertCircle } from "lucide-react";

import { formatCLP, formatNumber } from "@/lib/format";

interface Props {
  casos: number;
  deuda: number;
  /** Segmento al que pertenece este banner (solo display). */
  contextLabel?: string;
}

export default function BannerSinAsignar({
  casos,
  deuda,
  contextLabel,
}: Props) {
  if (casos === 0) return null;

  return (
    <div
      className="flex items-start gap-3 rounded-2xl border bg-[#FAEEDA] p-4 shadow-sm"
      style={{ borderColor: "#BA7517" }}
      id="sin-asignar"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#BA7517]/15 text-[#7c4a0a]">
        <AlertCircle className="h-5 w-5" />
      </span>
      <div className="flex-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#7c4a0a]">
          Casos sin ejecutivo asignado
          {contextLabel ? ` · ${contextLabel}` : ""}
        </p>
        <p className="mt-1 text-sm font-semibold text-[#633806]">
          <span className="text-2xl font-extrabold tabular-nums">
            {formatNumber(casos)}
          </span>{" "}
          casos morosos sin ejecutivo ·{" "}
          <span className="font-bold tabular-nums">{formatCLP(deuda)}</span> de
          deuda acumulada sin gestionar
        </p>
        <p className="mt-1 text-xs font-medium text-[#7c4a0a]/80">
          Estos casos no aparecen en la carga de los 8 ejecutivos activos.
          Considerar redistribuirlos o asignar regla automática.
        </p>
      </div>
    </div>
  );
}
