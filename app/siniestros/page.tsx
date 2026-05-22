import { AlertTriangle, ShieldOff } from "lucide-react";

import BannerDineroEnLaCalleSiniestros from "@/components/siniestros/BannerDineroEnLaCalleSiniestros";
import ExposicionSiniestros from "@/components/siniestros/ExposicionSiniestros";
import KpiHeaderSiniestros from "@/components/siniestros/KpiHeaderSiniestros";
import PiramideSiniestrosIncurrencia from "@/components/siniestros/PiramideSiniestrosIncurrencia";
import TablaSiniestrosActivos from "@/components/siniestros/TablaSiniestrosActivos";
import {
  computeSiniestrosExposicion,
  computeSiniestrosKpis,
  computeSiniestrosPorMesIncurrencia,
  projectCasosSiniestroAuditoria,
  projectSiniestrosActivos,
} from "@/lib/business-rules";
import { todayInSantiago } from "@/lib/format";
import { getSiniestrosRows } from "@/lib/sheets";

export const revalidate = 86400;

export const metadata = {
  title: "Siniestros · Houm",
};

export default async function SiniestrosPage() {
  const { rows, error } = await getSiniestrosRows();

  // Lectura fallida o planilla vacía → mensaje amistoso.
  if (error || rows.length === 0) {
    return (
      <div className="mx-auto max-w-screen-xl px-6 py-16">
        <div className="rounded-2xl border border-red-100 bg-red-50 p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-700">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-extrabold text-red-900">
            No se pudo leer la planilla de siniestros
          </h1>
          <p className="mt-2 text-sm font-medium text-red-800">
            Verifica los permisos de la Service Account{" "}
            <code className="rounded bg-red-100 px-1 font-bold">
              salidas-reader@houm-salidas.iam.gserviceaccount.com
            </code>{" "}
            sobre la planilla &quot;Siniestros Regional&quot; y la variable de
            entorno{" "}
            <code className="rounded bg-red-100 px-1 font-bold">
              GOOGLE_SHEET_ID_SINIESTROS
            </code>
            .
          </p>
          {error && (
            <p className="mx-auto mt-4 max-w-2xl rounded-md bg-white px-3 py-2 text-left text-[11px] font-mono text-red-700">
              {error}
            </p>
          )}
        </div>
      </div>
    );
  }

  const kpis = computeSiniestrosKpis(rows);
  const activos = computeSiniestrosExposicion(rows, "SINIESTRO_ACTIVO_LEASED");
  const finalizados = computeSiniestrosExposicion(
    rows,
    "SINIESTRO_FINALIZADO_FINISHED",
  );
  const casosIndefinida = projectCasosSiniestroAuditoria(rows, "indefinida");
  const casosCritica = projectCasosSiniestroAuditoria(rows, "critica");
  const tablaActivos = projectSiniestrosActivos(rows);
  const incurrenciaBuckets = computeSiniestrosPorMesIncurrencia(
    rows,
    todayInSantiago(),
  );

  // Lista de ejecutivos únicos (excluye "Sin asignar" para que aparezca al final).
  const ejecutivosSet = new Set<string>();
  for (const c of tablaActivos) ejecutivosSet.add(c.ejecutivo);
  const ejecutivos = Array.from(ejecutivosSet).sort((a, b) => {
    if (a === "Sin asignar") return 1;
    if (b === "Sin asignar") return -1;
    return a.localeCompare(b);
  });

  const universoFocal = kpis.activosLeased.casos + kpis.finalizados.casos;

  return (
    <div className="mx-auto max-w-screen-xl space-y-6 px-6 py-6">
      <header className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-700">
          <ShieldOff className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
            Pestaña Siniestros · planilla independiente
          </h1>
          <p className="mt-0.5 text-xs font-medium text-slate-500">
            Universo de {kpis.totalChile} casos en Chile (planilla
            &quot;Siniestros Regional&quot;). {universoFocal} casos focales
            entre activos LEASED y finalizados. Reutiliza la lógica de garantía
            de Cobranzas. Lectura directa de la hoja CL con{" "}
            <code className="rounded bg-slate-100 px-1">revalidate=86400</code>.
          </p>
        </div>
      </header>

      <KpiHeaderSiniestros kpis={kpis} />

      <BannerDineroEnLaCalleSiniestros
        activos={activos}
        finalizados={finalizados}
      />

      <PiramideSiniestrosIncurrencia buckets={incurrenciaBuckets} />

      <ExposicionSiniestros
        activos={activos}
        finalizados={finalizados}
        casosIndefinida={casosIndefinida}
        casosCritica={casosCritica}
        aseguradorasMap={kpis.porAseguradora}
      />

      <TablaSiniestrosActivos casos={tablaActivos} ejecutivos={ejecutivos} />
    </div>
  );
}
