"use client";

import { useMemo, useState } from "react";

import {
  computeRecoveryAggregate,
  computeRecoveryAggregateForMonths,
} from "@/lib/business-rules";
import type {
  RecoveryHorizon,
  RecoveryMonthStats,
} from "@/lib/types";

import RecoveryKpiCards from "./RecoveryKpiCards";
import RecoveryMensualTable from "./RecoveryMensualTable";
import RecoveryRateChart from "./RecoveryRateChart";

interface Props {
  /** Cohortes mensuales ordenadas cronológicamente (ascendente). */
  allMonths: RecoveryMonthStats[];
  generatedAt: string;
}

type Mode = "horizon" | "monthly";
const HORIZONS: RecoveryHorizon[] = [3, 6, 12];

/**
 * Wrapper client del módulo Recovery Rate. Soporta dos modos:
 * - **Horizonte**: últimas 3 / 6 / 12 cohortes.
 * - **Mensual**: chips para seleccionar libremente uno o varios meses.
 *
 * Recalcula KPIs, chart y tabla sin recargar la página.
 *
 * @domain recovery
 */
export default function RecoverySection({ allMonths, generatedAt }: Props) {
  const defaultHorizon: RecoveryHorizon =
    allMonths.length >= 12 ? 12 : allMonths.length >= 6 ? 6 : 3;

  const [mode, setMode] = useState<Mode>("horizon");
  const [horizon, setHorizon] = useState<RecoveryHorizon>(defaultHorizon);

  // Selección custom para modo mensual. Default: solo el último mes para
  // que el usuario pueda hacer "deep dive" rápido.
  const lastKey =
    allMonths.length > 0 ? allMonths[allMonths.length - 1].monthKey : null;
  const [selectedKeys, setSelectedKeys] = useState<string[]>(
    lastKey ? [lastKey] : [],
  );

  const agg = useMemo(() => {
    if (mode === "horizon") {
      return computeRecoveryAggregate(allMonths, horizon);
    }
    return computeRecoveryAggregateForMonths(allMonths, selectedKeys);
  }, [mode, horizon, allMonths, selectedKeys]);

  if (allMonths.length === 0) {
    return (
      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        <h3 className="text-base font-extrabold tracking-tight">
          Recovery Rate
        </h3>
        <p className="mt-1">
          No hay datos de la hoja <code>recover_rate</code> para mostrar.
        </p>
      </section>
    );
  }

  // En modo mensual, ordenar chips del más reciente al más antiguo
  // (mejor UX para "elegí el mes pasado").
  const chipsOrdered = [...allMonths].reverse();

  const headerHint =
    mode === "horizon"
      ? `comparando los últimos ${horizon} meses`
      : selectedKeys.length === 0
        ? "selecciona al menos un mes para ver el detalle"
        : selectedKeys.length === 1
          ? `mostrando el detalle de ${formatSelected(selectedKeys, allMonths)}`
          : `comparando ${selectedKeys.length} meses (${formatSelected(selectedKeys, allMonths)})`;

  return (
    <section className="space-y-4">
      <header className="flex flex-col gap-3 rounded-2xl border border-slate-100 bg-gradient-to-r from-orange-50 to-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
              Recovery Rate · tasa de recuperación de morosos
            </h2>
            <p className="mt-1 max-w-3xl text-sm font-medium text-slate-600">
              Al inicio de cada mes se acumulan los contratos que no pagaron a
              tiempo. Día a día algunos se ponen al día. Este panel mide{" "}
              <b>cuánto se recupera</b> y <b>en cuántos días</b>, {headerHint}.
            </p>
            <p className="mt-2 text-xs font-medium text-slate-500">
              Fuente: hoja <code>recover_rate</code> de Metabase. Actualizado al{" "}
              {generatedAt}.
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 md:items-end">
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
              {(["horizon", "monthly"] as const).map((m) => {
                const isActive = mode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`px-3 py-1 text-xs font-bold tracking-tight transition ${
                      isActive
                        ? "rounded-md bg-[#FF6701] text-white shadow"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {m === "horizon" ? "Horizonte" : "Mensual"}
                  </button>
                );
              })}
            </div>

            {mode === "horizon" && (
              <div className="flex flex-col items-start gap-1.5 md:items-end">
                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">
                  Horizonte
                </p>
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
                  {HORIZONS.map((h) => {
                    const isActive = horizon === h;
                    const disabled = allMonths.length < h;
                    return (
                      <button
                        key={h}
                        type="button"
                        onClick={() => !disabled && setHorizon(h)}
                        disabled={disabled}
                        className={`px-3 py-1 text-xs font-bold tracking-tight transition ${
                          isActive
                            ? "rounded-md bg-[#FF6701] text-white shadow"
                            : disabled
                              ? "cursor-not-allowed text-slate-300"
                              : "text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {h} meses
                      </button>
                    );
                  })}
                </div>
                {allMonths.length < 12 && (
                  <p className="text-[10px] font-medium text-slate-400">
                    Solo hay {allMonths.length} cohortes disponibles.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {mode === "monthly" && (
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">
                Selecciona los meses · {selectedKeys.length} de{" "}
                {allMonths.length} activos
              </p>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedKeys(allMonths.map((m) => m.monthKey))
                  }
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold tracking-tight text-slate-600 hover:bg-slate-50"
                >
                  Todos
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedKeys([])}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold tracking-tight text-slate-600 hover:bg-slate-50"
                >
                  Ninguno
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedKeys(
                      allMonths.slice(-3).map((m) => m.monthKey),
                    )
                  }
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold tracking-tight text-slate-600 hover:bg-slate-50"
                >
                  Últimos 3
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedKeys(
                      allMonths.slice(-6).map((m) => m.monthKey),
                    )
                  }
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold tracking-tight text-slate-600 hover:bg-slate-50"
                >
                  Últimos 6
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {chipsOrdered.map((m) => {
                const isOn = selectedKeys.includes(m.monthKey);
                return (
                  <button
                    key={m.monthKey}
                    type="button"
                    onClick={() => {
                      setSelectedKeys((prev) =>
                        prev.includes(m.monthKey)
                          ? prev.filter((k) => k !== m.monthKey)
                          : [...prev, m.monthKey],
                      );
                    }}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold tracking-tight transition ${
                      isOn
                        ? "bg-[#FF6701] text-white shadow-sm"
                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {m.monthLabel}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {agg.months.length === 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
          <p className="text-sm font-bold text-slate-700">
            Selecciona al menos un mes para ver KPIs, curva y detalle.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Usa los chips de arriba o el botón “Todos / Últimos 3 / Últimos 6”.
          </p>
        </section>
      ) : (
        <>
          <RecoveryKpiCards agg={agg} />
          <RecoveryRateChart
            months={agg.months}
            averageCurve={agg.averageCurve}
            averageCurveFromDay5={agg.averageCurveFromDay5}
          />
          <RecoveryMensualTable agg={agg} />
        </>
      )}
    </section>
  );
}

function formatSelected(
  keys: readonly string[],
  allMonths: readonly RecoveryMonthStats[],
): string {
  const labels = allMonths
    .filter((m) => keys.includes(m.monthKey))
    .map((m) => m.monthLabel);
  if (labels.length <= 3) return labels.join(", ");
  return `${labels.slice(0, 3).join(", ")} y ${labels.length - 3} más`;
}
