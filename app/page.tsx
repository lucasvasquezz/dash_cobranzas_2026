import { AlertTriangle } from "lucide-react";

import KpiCard from "@/components/KpiCard";
import EtapaCobroDistribution from "@/components/EtapaCobroDistribution";
import SemaphoreBar from "@/components/SemaphoreBar";
import CasosCriticosTable from "@/components/CasosCriticosTable";
import DataIssuesBanner from "@/components/DataIssuesBanner";
import KpiSegmentoCard from "@/components/segmentos/KpiSegmentoCard";
import PiramideCuotas from "@/components/segmentos/PiramideCuotas";
import BannerSinAsignar from "@/components/segmentos/BannerSinAsignar";
import ScatterCuotasDeuda from "@/components/segmentos/ScatterCuotasDeuda";
import EdadMoraHistograma from "@/components/segmentos/EdadMoraHistograma";
import TopDeudoresTable from "@/components/segmentos/TopDeudoresTable";
import CargaEjecutivoStacked from "@/components/segmentos/CargaEjecutivoStacked";
import TopComunasStacked from "@/components/segmentos/TopComunasStacked";
import SegmentacionTabs from "@/components/segmentos/SegmentacionTabs";
import ExposicionGarantia from "@/components/segmentos/ExposicionGarantia";
import DineroEnLaCalleCard from "@/components/segmentos/DineroEnLaCalleCard";

import { getCobranzasRows } from "@/lib/sheets";
import {
  computeCasosGarantiaCritica,
  computeCasosGarantiaIndefinida,
  computeCasosPorBucketCuotas,
  computeEdadMoraDistribution,
  computeEtapaCobroStats,
  computeExecutiveLoadsBySegmento,
  computeExposicionGarantia,
  computeKPIs,
  computeSegmentoStats,
  computeSemaphoreDistribution,
  computeTipificacionStats,
  computeTopComunasBySegmento,
  computeTopDeudores,
  detectDataIssues,
  filterMorosos,
  filterSegmento,
  projectMorososAsCasos,
} from "@/lib/business-rules";
import {
  formatCLP,
  formatCLPCompact,
  formatNumber,
  formatPct,
  todayInSantiago,
} from "@/lib/format";
import { SIN_ASIGNAR } from "@/lib/types";

export const revalidate = 86400;

export default async function CobranzasPage() {
  const { rows, error } = await getCobranzasRows();
  const today = todayInSantiago();

  if (error) {
    return <DataErrorState message={error} />;
  }

  if (rows.length === 0) {
    return <EmptyDataState />;
  }

  // ─── Agregaciones base ──────────────────────────────────────────────────
  const morosos = filterMorosos(rows);
  const kpis = computeKPIs(rows);
  const semaforo = computeSemaphoreDistribution(morosos, today);
  const tipiStats = computeTipificacionStats(morosos);
  const issues = detectDataIssues(rows);
  const casos = projectMorososAsCasos(rows, today);

  // ─── Por segmento ───────────────────────────────────────────────────────
  const statsLeased = computeSegmentoStats(rows, "LEASED", today);
  const statsFinished = computeSegmentoStats(rows, "FINISHED_PROPERLY", today);

  const morososLeased = filterSegmento(rows, "LEASED");
  const morososFinished = filterSegmento(rows, "FINISHED_PROPERLY");

  const etapaStatsLeased = computeEtapaCobroStats(morososLeased);
  const etapaStatsFinished = computeEtapaCobroStats(morososFinished);

  const edadMoraFinished = computeEdadMoraDistribution(morososFinished, today);

  const casosBucketLeased = computeCasosPorBucketCuotas(rows, "LEASED", today);
  const casosBucketFinished = computeCasosPorBucketCuotas(
    rows,
    "FINISHED_PROPERLY",
    today,
  );

  // ─── Exposición a garantía ─────────────────────────────────────────────
  const expoLeased = computeExposicionGarantia(rows, "LEASED");
  const expoFinished = computeExposicionGarantia(rows, "FINISHED_PROPERLY");
  const casosGarantiaIndefinida = computeCasosGarantiaIndefinida(rows, today);
  const casosGarantiaCritica = computeCasosGarantiaCritica(rows, today);

  const topDeudoresLeased = computeTopDeudores(rows, "LEASED", 20, today);
  const topDeudoresFinished = computeTopDeudores(
    rows,
    "FINISHED_PROPERLY",
    20,
    today,
  );

  // Carga por ejecutivo: global (apilada por segmento) y por segmento
  const ejecutivosGlobal = computeExecutiveLoadsBySegmento(rows);
  const ejecutivosLeased = computeExecutiveLoadsBySegmento(morososLeased);
  const ejecutivosFinished = computeExecutiveLoadsBySegmento(morososFinished);

  // Top comunas: global y por segmento
  const comunasGlobal = computeTopComunasBySegmento(rows, 10);
  const comunasLeased = computeTopComunasBySegmento(morososLeased, 10);
  const comunasFinished = computeTopComunasBySegmento(morososFinished, 10);

  // ─── Sin asignar global ────────────────────────────────────────────────
  const sinAsignarCasos =
    statsLeased.sinAsignarCasos + statsFinished.sinAsignarCasos;
  const sinAsignarDeuda =
    statsLeased.sinAsignarDeuda + statsFinished.sinAsignarDeuda;

  // ─── Filtros para la tabla ─────────────────────────────────────────────
  const ejecutivosActivos = ejecutivosGlobal
    .map((e) => e.ejecutivo)
    .filter((e) => e !== SIN_ASIGNAR);
  const ejecutivosFiltro = ejecutivosGlobal.map((e) => e.ejecutivo);
  const tipificacionesFiltro = tipiStats.map((t) => t.tipificacion);

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {/* Subheader */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-screen-xl flex-wrap items-center justify-between gap-3 px-6 py-5">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
              Dashboard · Cobranzas Canon
            </h1>
            <p className="mt-0.5 text-xs font-medium text-slate-500">
              Houm · Operaciones Chile · Canon
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold tabular-nums text-slate-700">
              {formatNumber(kpis.morososActivos)} casos morosos
            </span>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold tabular-nums text-slate-700">
              {ejecutivosActivos.length} ejecutivos
            </span>
            <span className="rounded-full bg-[#FF6701]/10 px-3 py-1 text-xs font-bold tabular-nums text-[#FF6701]">
              {formatCLPCompact(kpis.deudaTotalMorosa)} en deuda
            </span>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-screen-xl space-y-6 px-6 py-8">
        {/* Banner global de sin asignar */}
        <BannerSinAsignar casos={sinAsignarCasos} deuda={sinAsignarDeuda} />

        {/* KPIs principales: Al día vs morosos por segmento */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <KpiCard
            label="Contratos al día"
            value={formatNumber(kpis.alDia)}
            subtitle={`${formatPct(kpis.alDiaPct)} del portafolio`}
            color="green"
          />
          <KpiCard
            label="Morosos · vigentes (LEASED)"
            value={formatNumber(statsLeased.casos)}
            subtitle={`${formatCLPCompact(statsLeased.deudaTotal)} en deuda`}
            color="blue"
          />
          <KpiCard
            label="Morosos · terminados (FINISHED)"
            value={formatNumber(statsFinished.casos)}
            subtitle={`${formatCLPCompact(statsFinished.deudaTotal)} en deuda`}
            color="red"
          />
        </section>

        {/* Tabs internos */}
        <SegmentacionTabs
          defaultValue="resumen"
          tabs={[
            {
              value: "resumen",
              label: "Resumen",
              accent: "houm",
              content: (
                <>
                  <SemaphoreBar distribution={semaforo} />

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <PiramideCuotas
                      stats={statsLeased.cuotasDistribucion}
                      casosPorBucket={casosBucketLeased}
                      segmentoLabel="Vigentes (LEASED)"
                      title="Pirámide · Vigentes (LEASED)"
                      subtitle={`${formatNumber(statsLeased.casos)} casos · ${formatCLPCompact(statsLeased.deudaTotal)} en deuda`}
                    />
                    <PiramideCuotas
                      stats={statsFinished.cuotasDistribucion}
                      casosPorBucket={casosBucketFinished}
                      segmentoLabel="Terminados (FINISHED)"
                      title="Pirámide · Terminados (FINISHED)"
                      subtitle={`${formatNumber(statsFinished.casos)} casos · ${formatCLPCompact(statsFinished.deudaTotal)} en deuda`}
                    />
                  </div>

                  <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                    <h2 className="mb-1 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                      Carga por ejecutivo
                    </h2>
                    <p className="mb-4 text-xs font-medium text-slate-400">
                      Casos morosos apilados por estado del contrato
                    </p>
                    <CargaEjecutivoStacked data={ejecutivosGlobal} />
                  </section>

                  <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                    <h2 className="mb-1 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                      Top 10 comunas
                    </h2>
                    <p className="mb-4 text-xs font-medium text-slate-400">
                      Apilado por segmento de contrato
                    </p>
                    <TopComunasStacked data={comunasGlobal} />
                  </section>
                </>
              ),
            },
            {
              value: "leased",
              label: "Vigentes (LEASED)",
              badge: statsLeased.casos,
              accent: "leased",
              content: (
                <>
                  <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <KpiSegmentoCard
                      variant="leased"
                      label="Casos morosos"
                      value={formatNumber(statsLeased.casos)}
                      subtitle="Contratos vigentes con cuotas impagas"
                    />
                    <KpiSegmentoCard
                      variant="leased"
                      label="Deuda total"
                      value={formatCLPCompact(statsLeased.deudaTotal)}
                      subtitle={formatCLP(statsLeased.deudaTotal)}
                    />
                    <KpiSegmentoCard
                      variant="leased"
                      label="Deuda promedio"
                      value={formatCLPCompact(statsLeased.deudaPromedio)}
                      subtitle={`Mediana ${formatCLPCompact(statsLeased.deudaMediana)}`}
                    />
                    <KpiSegmentoCard
                      variant="leased"
                      label="Cuotas promedio"
                      value={statsLeased.cuotasPromedio.toFixed(1)}
                      subtitle="Cánones impagos por contrato"
                    />
                  </section>

                  {statsLeased.sinAsignarCasos > 0 && (
                    <BannerSinAsignar
                      casos={statsLeased.sinAsignarCasos}
                      deuda={statsLeased.sinAsignarDeuda}
                      contextLabel="Vigentes"
                    />
                  )}

                  <PiramideCuotas
                    stats={statsLeased.cuotasDistribucion}
                    casosPorBucket={casosBucketLeased}
                    segmentoLabel="Vigentes (LEASED)"
                    title="Distribución de cuotas impagas"
                    subtitle="Sólo contratos vigentes. Una cuota = un canon mensual."
                  />

                  <ScatterCuotasDeuda rows={rows} segmento="LEASED" />

                  <EtapaCobroDistribution
                    stats={etapaStatsLeased}
                    title="Etapa de cobro · vigentes"
                    subtitle="Acción de gestión sobre morosos LEASED"
                  />

                  <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                    <h2 className="mb-1 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                      Carga por ejecutivo · vigentes
                    </h2>
                    <p className="mb-4 text-xs font-medium text-slate-400">
                      Sólo morosos LEASED
                    </p>
                    <CargaEjecutivoStacked data={ejecutivosLeased} />
                  </section>

                  <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                    <h2 className="mb-1 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                      Top 10 comunas · vigentes
                    </h2>
                    <p className="mb-4 text-xs font-medium text-slate-400">
                      Sólo morosos LEASED
                    </p>
                    <TopComunasStacked data={comunasLeased} />
                  </section>

                  <TopDeudoresTable
                    data={topDeudoresLeased}
                    title="Top 20 deudores · vigentes"
                    subtitle="Mayores montos adeudados en contratos LEASED"
                  />
                </>
              ),
            },
            {
              value: "finished",
              label: "Terminados (FINISHED)",
              badge: statsFinished.casos,
              accent: "finished",
              content: (
                <>
                  <section className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                    <KpiSegmentoCard
                      variant="finished"
                      label="Casos morosos"
                      value={formatNumber(statsFinished.casos)}
                      subtitle="Contratos terminados con saldo"
                    />
                    <KpiSegmentoCard
                      variant="finished"
                      label="Deuda total"
                      value={formatCLPCompact(statsFinished.deudaTotal)}
                      subtitle={formatCLP(statsFinished.deudaTotal)}
                    />
                    <KpiSegmentoCard
                      variant="finished"
                      label="Deuda promedio"
                      value={formatCLPCompact(statsFinished.deudaPromedio)}
                      subtitle={`Mediana ${formatCLPCompact(statsFinished.deudaMediana)}`}
                    />
                    <KpiSegmentoCard
                      variant="finished"
                      label="Cuotas promedio"
                      value={statsFinished.cuotasPromedio.toFixed(1)}
                      subtitle="Cánones impagos por contrato"
                    />
                    <KpiSegmentoCard
                      variant="finished"
                      label="Edad mora mediana"
                      value={
                        statsFinished.edadMoraMediana !== null
                          ? `${formatNumber(Math.round(statsFinished.edadMoraMediana))} d`
                          : "—"
                      }
                      subtitle="Desde primer mes moroso"
                    />
                    <KpiSegmentoCard
                      variant="finished"
                      label="Ratio multa / deuda"
                      value={formatPct(statsFinished.ratioMultaDeuda * 100)}
                      subtitle={`Multas: ${formatCLPCompact(statsFinished.multaTotal)}`}
                    />
                  </section>

                  {statsFinished.sinAsignarCasos > 0 && (
                    <BannerSinAsignar
                      casos={statsFinished.sinAsignarCasos}
                      deuda={statsFinished.sinAsignarDeuda}
                      contextLabel="Terminados"
                    />
                  )}

                  <PiramideCuotas
                    stats={statsFinished.cuotasDistribucion}
                    casosPorBucket={casosBucketFinished}
                    segmentoLabel="Terminados (FINISHED)"
                    title="Distribución de cuotas impagas"
                    subtitle="Sólo contratos terminados (FINISHED_PROPERLY)."
                  />

                  <EdadMoraHistograma stats={edadMoraFinished} />

                  <ScatterCuotasDeuda
                    rows={rows}
                    segmento="FINISHED_PROPERLY"
                  />

                  <EtapaCobroDistribution
                    stats={etapaStatsFinished}
                    title="Etapa de cobro · terminados"
                    subtitle="Acción de gestión sobre morosos FINISHED_PROPERLY"
                  />

                  <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                    <h2 className="mb-1 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                      Carga por ejecutivo · terminados
                    </h2>
                    <p className="mb-4 text-xs font-medium text-slate-400">
                      Sólo morosos FINISHED_PROPERLY · destaca casos sin asignar
                    </p>
                    <CargaEjecutivoStacked data={ejecutivosFinished} />
                  </section>

                  <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                    <h2 className="mb-1 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                      Top 10 comunas · terminados
                    </h2>
                    <p className="mb-4 text-xs font-medium text-slate-400">
                      Sólo morosos FINISHED_PROPERLY
                    </p>
                    <TopComunasStacked data={comunasFinished} />
                  </section>

                  <TopDeudoresTable
                    data={topDeudoresFinished}
                    title="Top 20 deudores · terminados"
                    subtitle="Mayores montos adeudados en contratos FINISHED_PROPERLY"
                  />
                </>
              ),
            },
            {
              value: "calle",
              label: "Dinero en la calle",
              accent: "danger",
              badge:
                expoLeased.totales.descubierto +
                expoFinished.totales.descubierto >
                0
                  ? casosGarantiaIndefinida.length +
                    expoLeased.porEstado.SIN_GARANTIA.casos +
                    expoFinished.porEstado.SIN_GARANTIA.casos +
                    expoLeased.porEstado.EXCEDIDA.casos +
                    expoFinished.porEstado.EXCEDIDA.casos
                  : undefined,
              content: (
                <>
                  <DineroEnLaCalleCard
                    leased={expoLeased}
                    finished={expoFinished}
                  />

                  <ExposicionGarantia
                    leased={expoLeased}
                    finished={expoFinished}
                    casosIndefinida={casosGarantiaIndefinida}
                    casosCritica={casosGarantiaCritica}
                  />
                </>
              ),
            },
            {
              value: "criticos",
              label: "Casos críticos",
              accent: "muted",
              content: (
                <CasosCriticosTable
                  casos={casos}
                  ejecutivos={ejecutivosFiltro}
                  tipificaciones={tipificacionesFiltro}
                />
              ),
            },
          ]}
        />

        {/* Datos sucios al final */}
        <DataIssuesBanner issues={issues} />
      </main>

      <footer className="mx-auto max-w-screen-xl px-6 py-4 text-center text-xs font-medium text-slate-400">
        Datos refrescados desde Google Sheets · revalidación diaria
      </footer>
    </div>
  );
}

function EmptyDataState() {
  return (
    <div className="mx-auto max-w-screen-xl px-6 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <h2 className="text-sm font-semibold text-slate-700">
          No hay datos para mostrar
        </h2>
        <p className="mt-2 text-xs text-slate-500">
          La planilla CL devolvió 0 filas. Verifica que la hoja contenga datos
          chilenos y que la Service Account tenga acceso de lectura.
        </p>
      </div>
    </div>
  );
}

function DataErrorState({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-screen-xl px-6 py-16">
      <div className="rounded-2xl border border-red-200 bg-red-50/60 p-10 shadow-sm">
        <div className="flex items-start gap-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-red-900">
              No fue posible cargar los datos
            </h2>
            <p className="text-xs text-red-800/90">
              La llamada a Google Sheets falló. Mensaje: <code>{message}</code>
            </p>
            <div className="rounded-lg border border-red-200 bg-white p-4 text-xs text-slate-600">
              <p className="mb-2 font-medium text-slate-800">Checklist</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  Crear <code>.env.local</code> a partir de{" "}
                  <code>.env.example</code>.
                </li>
                <li>
                  Completar{" "}
                  <code>GOOGLE_SERVICE_ACCOUNT_EMAIL</code>,{" "}
                  <code>GOOGLE_PRIVATE_KEY</code> y{" "}
                  <code>GOOGLE_SHEET_ID_COBRANZAS</code>.
                </li>
                <li>
                  La Service Account debe tener permiso de lectura sobre la
                  planilla &quot;Cobranza Canon · Regional&quot;.
                </li>
                <li>
                  Reiniciar el proceso de Next.js tras editar las variables.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
