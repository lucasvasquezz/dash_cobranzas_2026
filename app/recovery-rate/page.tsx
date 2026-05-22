import { AlertTriangle } from "lucide-react";

import RecoverySection from "@/components/metabase/RecoverySection";
import { aggregateRecoveryByMonth } from "@/lib/business-rules";
import { getRecoveryRateRows } from "@/lib/sheets";

export const revalidate = 86400;

export const metadata = {
  title: "Recovery Rate · Houm",
};

/**
 * Pestaña Recovery Rate.
 *
 * @domain recovery
 * @source hoja recover_rate del spreadsheet GOOGLE_SHEET_ID_METABASE
 */
export default async function RecoveryRatePage() {
  const {
    rows: recoveryRows,
    error: recoveryError,
    generatedAt: recoveryGeneratedAt,
  } = await getRecoveryRateRows();

  const recoveryMonths = aggregateRecoveryByMonth(recoveryRows);

  const generatedAtLabel = new Intl.DateTimeFormat("es-CL", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "America/Santiago",
  }).format(recoveryGeneratedAt);

  return (
    <div className="mx-auto max-w-screen-xl space-y-8 px-6 py-8">
      {recoveryError && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 flex-shrink-0"
            aria-hidden="true"
          />
          <span>
            <b>No se pudo cargar la hoja recover_rate.</b> {recoveryError}
          </span>
        </div>
      )}

      <RecoverySection
        allMonths={recoveryMonths}
        generatedAt={generatedAtLabel}
      />
    </div>
  );
}
