"use client";

import { useMemo, useState } from "react";

import { computeMoraMes1Aggregate } from "@/lib/business-rules";
import type { MoraHorizon, MoraMes1Row, MoraViewMode } from "@/lib/types";

import MoraMes1Chart from "./MoraMes1Chart";
import MoraMes1KpiCards from "./MoraMes1KpiCards";
import MoraMes1Table from "./MoraMes1Table";

interface Props {
  allMonths: MoraMes1Row[];
  generatedAt: string;
}

const HORIZONS: { value: MoraHorizon; label: string }[] = [
  { value: 3, label: "3 meses" },
  { value: 6, label: "6 meses" },
  { value: 12, label: "12 meses" },
  { value: "all", label: "Todo" },
];

const VIEW_MODES: { value: MoraViewMode; label: string; hint: string }[] = [
  {
    value: "buckets",
    label: "Buckets",
    hint: "Líneas agrupadas por rango de edad (recomendado)",
  },
  {
    value: "stacked",
    label: "Apilado",
    hint: "Composición total del portafolio en stacked area",
  },
  {
    value: "total",
    label: "Mora total",
    hint: "Una sola línea con la mora total del portafolio",
  },
  {
    value: "by-age",
    label: "Por edad",
    hint: "Línea individual por cada edad (1 mes, 2 meses, ..., 12 meses)",
  },
];

/**
 * Wrapper client del módulo Mora Mes 1.
 *
 * - Toggle de horizonte (3 / 6 / 12 / Todo).
 * - Toggle de vista (Buckets / Apilado / Mora total / Por edad).
 * - KPI cards, chart y tabla recomputan en cliente.
 *
 * @domain mora
 */
export default function MoraMes1Section({ allMonths, generatedAt }: Props) {
  const defaultHorizon: MoraHorizon =
    allMonths.length >= 12 ? 12 : allMonths.length >= 6 ? 6 : "all";
  const [horizon, setHorizon] = useState<MoraHorizon>(defaultHorizon);
  const [viewMode, setViewMode] = useState<MoraViewMode>("buckets");

  const agg = useMemo(
    () => computeMoraMes1Aggregate(allMonths, horizon),
    [allMonths, horizon],
  );

  if (allMonths.length === 0) {
    return (
      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        <h3 className="text-base font-extrabold tracking-tight">Mora Mes 1</h3>
        <p className="mt-1">
          No hay datos de la hoja <code>mora_mes_1</code> para mostrar.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <header className="flex flex-col gap-3 rounded-2xl border border-slate-100 bg-gradient-to-r from-red-50 to-white p-5 shadow-sm md:flex-row md:items-start md:justify-between">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
            Distribución de mora por edad
          </h2>
          <p className="mt-1 max-w-3xl text-sm font-medium text-slate-600">
            Para cada mes-cohorte, qué porcentaje del portafolio total estaba
            moroso y con qué edad de mora (1 mes, 2 meses, etc.). Permite
            distinguir entre entradas nuevas (mora 1 mes) y casos antiguos
            que no se logran recuperar (mora 4+ meses).
          </p>
          <p className="mt-2 text-xs font-medium text-slate-500">
            Fuente: hoja <code>mora_mes_1</code> de Metabase. Actualizado al{" "}
            {generatedAt}.
          </p>
        </div>

        <div className="flex flex-col items-start gap-3 md:items-end">
          {/* Toggle horizonte */}
          <div className="flex flex-col items-start gap-1.5 md:items-end">
            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">
              Horizonte
            </p>
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
              {HORIZONS.map((h) => {
                const isActive = horizon === h.value;
                const disabled =
                  typeof h.value === "number" && allMonths.length < h.value;
                return (
                  <button
                    key={String(h.value)}
                    type="button"
                    onClick={() => !disabled && setHorizon(h.value)}
                    disabled={disabled}
                    className={`px-3 py-1 text-xs font-bold tracking-tight transition ${
                      isActive
                        ? "rounded-md bg-[#FF6701] text-white shadow"
                        : disabled
                          ? "cursor-not-allowed text-slate-300"
                          : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {h.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toggle vista */}
          <div className="flex flex-col items-start gap-1.5 md:items-end">
            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">
              Vista
            </p>
            <div className="inline-flex flex-wrap justify-end gap-1 rounded-lg border border-slate-200 bg-white p-1">
              {VIEW_MODES.map((v) => {
                const isActive = viewMode === v.value;
                return (
                  <button
                    key={v.value}
                    type="button"
                    onClick={() => setViewMode(v.value)}
                    title={v.hint}
                    className={`px-3 py-1 text-xs font-bold tracking-tight transition ${
                      isActive
                        ? "rounded-md bg-[#FF6701] text-white shadow"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {v.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      <MoraMes1KpiCards agg={agg} />
      <MoraMes1Chart agg={agg} viewMode={viewMode} />
      <MoraMes1Table agg={agg} />
    </section>
  );
}
