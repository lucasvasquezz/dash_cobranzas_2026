import { AlertTriangle } from "lucide-react";

import AcumuladoCasosDeudores from "@/components/metabase/AcumuladoCasosDeudores";
import MoraMes1Section from "@/components/mora-mes-1/MoraMes1Section";
import {
  aggregateMoraMes1,
  computeAcumuladoLeased,
  projectCasosAcumuladoLeased,
} from "@/lib/business-rules";
import { todayInSantiago } from "@/lib/format";
import { getCobranzasRows, getMoraMes1Rows } from "@/lib/sheets";

export const revalidate = 86400;

export const metadata = {
  title: "Mora Mes 1 · Houm",
};

/**
 * Pestaña Mora Mes 1.
 *
 * Reúne dos análisis complementarios:
 * 1. Acumulado de casos deudores (LEASED, edad de mora) — desde planilla CL.
 * 2. Distribución de mora por edad — desde hoja `mora_mes_1` de Metabase.
 *
 * @domain mora
 */
export default async function MoraMes1Page() {
  const [cobranzasResult, moraResult] = await Promise.all([
    getCobranzasRows(),
    getMoraMes1Rows(),
  ]);

  const { rows, error } = cobranzasResult;
  const {
    rows: moraRows,
    error: moraError,
    generatedAt: moraGeneratedAt,
  } = moraResult;

  const today = todayInSantiago();
  const acumulado = computeAcumuladoLeased(rows, today);
  const casos = projectCasosAcumuladoLeased(rows, today);
  const moraMonths = aggregateMoraMes1(moraRows);

  const moraGeneratedAtLabel = new Intl.DateTimeFormat("es-CL", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "America/Santiago",
  }).format(moraGeneratedAt);

  return (
    <div className="mx-auto max-w-screen-xl space-y-8 px-6 py-8">
      {moraError && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 flex-shrink-0"
            aria-hidden="true"
          />
          <span>
            <b>No se pudo cargar la hoja mora_mes_1.</b> {moraError}
          </span>
        </div>
      )}

      <MoraMes1Section
        allMonths={moraMonths}
        generatedAt={moraGeneratedAtLabel}
      />

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 flex-shrink-0"
            aria-hidden="true"
          />
          <span>
            <b>No se pudo cargar la planilla CL.</b> {error}
          </span>
        </div>
      )}

      <section>
        <AcumuladoCasosDeudores acumulado={acumulado} casos={casos} />
      </section>
    </div>
  );
}
