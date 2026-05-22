"use client";

import { useState } from "react";
import { AlertTriangle, ChevronDown } from "lucide-react";
import type { DataIssue, DataIssueKind } from "@/lib/types";

interface Props {
  issues: readonly DataIssue[];
}

const KIND_LABEL: Record<DataIssueKind, string> = {
  tipificacion_invalida: "Tipificación inválida",
  etapa_cobro_numerica: "Etapa de cobro numérica",
  fecha_fuera_de_rango: "Fecha fuera de rango",
  contract_id_duplicado: "Contract ID duplicado",
  monto_negativo: "Monto negativo",
};

export default function DataIssuesBanner({ issues }: Props) {
  const [open, setOpen] = useState(false);

  if (issues.length === 0) return null;

  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5 shadow-sm">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <AlertTriangle className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-amber-900">
              Se detectaron {issues.length} caso
              {issues.length === 1 ? "" : "s"} con datos a revisar
            </h2>
            <p className="text-xs text-amber-700/80">
              Heurísticas: catálogo de tipificación, formato de etapa de cobro,
              duplicados y montos.
            </p>
          </div>
        </div>
        <ChevronDown
          className={`h-4 w-4 text-amber-700 transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="mt-4 overflow-x-auto rounded-lg border border-amber-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-amber-100 bg-amber-50/40 text-left">
                <th className="px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-amber-700">
                  Contract ID
                </th>
                <th className="px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-amber-700">
                  Tipo
                </th>
                <th className="px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-amber-700">
                  Campo
                </th>
                <th className="px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-amber-700">
                  Valor
                </th>
                <th className="px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-amber-700">
                  Sugerencia
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-50">
              {issues.map((i, idx) => (
                <tr key={`${i.contractId}-${i.kind}-${idx}`}>
                  <td className="px-3 py-2 font-mono text-xs text-slate-600">
                    {i.contractId}
                  </td>
                  <td className="px-3 py-2 text-xs text-amber-800">
                    {KIND_LABEL[i.kind]}
                  </td>
                  <td className="px-3 py-2 text-xs text-slate-500">
                    {i.field}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs text-slate-700">
                    {i.value}
                  </td>
                  <td className="px-3 py-2 text-xs text-slate-500">
                    {i.suggestion}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
