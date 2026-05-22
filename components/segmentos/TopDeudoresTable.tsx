import { ExternalLink } from "lucide-react";

import { CUOTAS_BUCKET_LABELS } from "@/lib/business-rules";
import { COLORS } from "@/lib/colors";
import { formatCLP, formatNumber } from "@/lib/format";
import type { CuotasBucket, TopDeudor } from "@/lib/types";

interface Props {
  data: readonly TopDeudor[];
  title?: string;
  subtitle?: string;
}

const BUCKET_PILL: Record<CuotasBucket, { bg: string; text: string }> = {
  "1_cuota": { bg: "#EAF4D9", text: "#5A7A1E" },
  "2_3_cuotas": { bg: "#FDF1DC", text: "#8C5B0A" },
  "4_6_cuotas": { bg: "#FBDFD2", text: "#883B14" },
  "7_mas_cuotas": { bg: "#F6CBCB", text: "#7A1818" },
};

export default function TopDeudoresTable({
  data,
  title = "Top deudores",
  subtitle = "Mayores montos adeudados del segmento",
}: Props) {
  if (data.length === 0) {
    return (
      <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
          {title}
        </h2>
        <p className="mt-4 text-sm text-slate-400">Sin deudores para mostrar.</p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="mb-1 flex items-baseline justify-between gap-3">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
          {title}
        </h2>
        <p className="text-xs font-semibold tabular-nums text-slate-500">
          Top {formatNumber(data.length)}
        </p>
      </div>
      <p className="mb-4 text-xs font-medium text-slate-400">{subtitle}</p>

      <div className="overflow-x-auto rounded-lg border border-slate-100">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50 text-left">
              <Th>#</Th>
              <Th>Contract</Th>
              <Th>Ejecutivo</Th>
              <Th>Comuna</Th>
              <Th align="right">Cuotas</Th>
              <Th align="right">Edad (días)</Th>
              <Th align="right">Deuda</Th>
              <Th align="right">Multa</Th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.map((d, i) => {
              const pill = d.cuotasBucket ? BUCKET_PILL[d.cuotasBucket] : null;
              return (
                <tr key={d.contractId} className="hover:bg-slate-50/60">
                  <td className="px-3 py-2.5 text-xs font-bold tabular-nums text-slate-400">
                    {i + 1}
                  </td>
                  <td className="px-3 py-2.5 text-xs font-bold tabular-nums text-slate-700">
                    {d.contractId}
                    {d.tenantName && (
                      <div className="text-[11px] font-medium text-slate-400">
                        {d.tenantName}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-xs font-semibold text-slate-700">
                    {d.ejecutivo}
                  </td>
                  <td className="px-3 py-2.5 text-xs font-medium text-slate-500">
                    {d.comuna ?? "—"}
                  </td>
                  <td className="px-3 py-2.5 text-right text-xs">
                    {pill ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold"
                        style={{ backgroundColor: pill.bg, color: pill.text }}
                        title={CUOTAS_BUCKET_LABELS[d.cuotasBucket!]}
                      >
                        <span className="font-bold tabular-nums">
                          {formatNumber(d.cuotas)}
                        </span>
                      </span>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right text-xs font-semibold tabular-nums text-slate-600">
                    {d.edadMoraDias !== null
                      ? formatNumber(d.edadMoraDias)
                      : "—"}
                  </td>
                  <td
                    className="px-3 py-2.5 text-right text-xs font-bold tabular-nums"
                    style={{ color: COLORS.slate800 }}
                  >
                    {formatCLP(d.deuda)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-xs font-medium tabular-nums text-slate-500">
                    {d.multa > 0 ? formatCLP(d.multa) : "—"}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    {d.linkKustomer ? (
                      <a
                        href={d.linkKustomer}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#FF6701] hover:underline"
                        title="Abrir en Kustomer"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <span className="text-xs text-slate-300">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

interface ThProps {
  children: React.ReactNode;
  align?: "left" | "right";
}

function Th({ children, align = "left" }: ThProps) {
  return (
    <th
      className={`px-3 py-2.5 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500 ${
        align === "right" ? "text-right" : "text-left"
      }`}
    >
      {children}
    </th>
  );
}
