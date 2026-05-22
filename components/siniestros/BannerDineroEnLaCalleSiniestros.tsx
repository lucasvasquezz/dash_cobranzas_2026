import { Banknote, Info } from "lucide-react";

import { formatCLP, formatCLPCompact, formatNumber } from "@/lib/format";
import type { SiniestrosExposicionStats } from "@/lib/types";

interface Props {
  activos: SiniestrosExposicionStats;
  finalizados: SiniestrosExposicionStats;
}

/**
 * Banner rojo con el monto consolidado de "dinero en la calle" sumando los
 * dos segmentos focales (activos LEASED + finalizados FINISHED).
 *
 * Paralelo a `DineroEnLaCalleCard` de cobranzas pero adaptado al universo de
 * siniestros (mucho menor en casos pero similar en monto descubierto).
 *
 * @domain siniestros
 */
export default function BannerDineroEnLaCalleSiniestros({
  activos,
  finalizados,
}: Props) {
  const totalDescubierto = activos.dineroEnLaCalle + finalizados.dineroEnLaCalle;
  const totalDeuda = activos.totalDeuda + finalizados.totalDeuda;

  const casosIndefinida =
    activos.porEstadoGarantia.GARANTIA_INDEFINIDA.casos +
    finalizados.porEstadoGarantia.GARANTIA_INDEFINIDA.casos;
  const casosSinGarantia =
    activos.porEstadoGarantia.SIN_GARANTIA.casos +
    finalizados.porEstadoGarantia.SIN_GARANTIA.casos;
  const casosExcedida =
    activos.porEstadoGarantia.EXCEDIDA.casos +
    finalizados.porEstadoGarantia.EXCEDIDA.casos;

  const deudaIndefinida =
    activos.porEstadoGarantia.GARANTIA_INDEFINIDA.descubierto +
    finalizados.porEstadoGarantia.GARANTIA_INDEFINIDA.descubierto;
  const deudaSinGarantia =
    activos.porEstadoGarantia.SIN_GARANTIA.descubierto +
    finalizados.porEstadoGarantia.SIN_GARANTIA.descubierto;
  const deudaExcedida =
    activos.porEstadoGarantia.EXCEDIDA.descubierto +
    finalizados.porEstadoGarantia.EXCEDIDA.descubierto;

  const pctDescubierto =
    totalDeuda > 0 ? (totalDescubierto / totalDeuda) * 100 : 0;

  return (
    <section className="rounded-2xl border border-red-100 border-l-4 border-l-red-600 bg-red-50 p-5 shadow-sm">
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700">
          <Banknote className="h-6 w-6" />
        </span>
        <div className="flex-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-red-700">
            Dinero en la calle · Siniestros
          </p>
          <p
            className="mt-1 text-3xl font-extrabold leading-tight tabular-nums text-red-900"
            title={formatCLP(totalDescubierto)}
          >
            {formatCLPCompact(totalDescubierto)}
          </p>
          <p className="mt-1 text-sm font-medium text-red-800/90">
            Sin cobertura efectiva por garantía ·{" "}
            <span className="font-bold tabular-nums">
              {pctDescubierto.toFixed(1)}%
            </span>{" "}
            de la deuda total siniestrada
          </p>
        </div>
        <div className="hidden text-right sm:block">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-red-700">
            Activos · LEASED
          </p>
          <p className="text-lg font-bold tabular-nums text-red-900">
            {formatCLPCompact(activos.dineroEnLaCalle)}
          </p>
          <p className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-red-700">
            Finalizados
          </p>
          <p className="text-lg font-bold tabular-nums text-red-900">
            {formatCLPCompact(finalizados.dineroEnLaCalle)}
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg border border-red-200 bg-white/60 p-3 sm:grid-cols-3">
        <ComposicionItem
          label="Indefinida (AW vacío)"
          casos={casosIndefinida}
          monto={deudaIndefinida}
          tooltip="Casos donde AW (meses garantizados) viene vacía. Se cuenta toda la deuda como descubierta porque no podemos confirmar cobertura efectiva. Foco de auditoría."
        />
        <ComposicionItem
          label="Sin garantía (AW = 0)"
          casos={casosSinGarantia}
          monto={deudaSinGarantia}
          tooltip="Casos con AW = 0 explícito. Decisión registrada de no contratar garantía: toda la deuda es pérdida directa."
        />
        <ComposicionItem
          label="Excedida (Y > AW)"
          casos={casosExcedida}
          monto={deudaExcedida}
          tooltip="Casos donde las cuotas morosas superaron los meses garantizados. Solo se descubre el excedente: P × (Y − AW)."
        />
      </div>

      <div className="mt-3 flex items-start gap-2 rounded-lg bg-white/40 px-3 py-2 text-[11px] font-medium text-red-800/85">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <p>
          <span className="font-bold">Cómo se calcula:</span> sumamos la deuda
          completa de los casos sin cobertura (INDEFINIDA + SIN_GARANTIA) más{" "}
          <code className="rounded bg-red-100 px-1 font-bold">
            P × (Y − AW)
          </code>{" "}
          en los casos EXCEDIDA. Los casos CON_MARGEN y AGOTADA están cubiertos
          y no aportan al monto descubierto.{" "}
          <b>P</b> = canon (col O), <b>Y</b> = cuotas morosas (col Y), <b>AW</b>{" "}
          = meses garantizados reales (col AW, no AT).
        </p>
      </div>

      <p className="mt-2 text-[11px] font-semibold tabular-nums text-red-700">
        {formatNumber(casosIndefinida)} indefinidos ·{" "}
        {formatNumber(casosSinGarantia)} sin garantía ·{" "}
        {formatNumber(casosExcedida)} excedidos
      </p>
    </section>
  );
}

interface CompProps {
  label: string;
  casos: number;
  monto: number;
  tooltip: string;
}

function ComposicionItem({ label, casos, monto, tooltip }: CompProps) {
  return (
    <div title={tooltip} className="cursor-help">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-red-700">
        {label}
      </p>
      <p className="mt-0.5 text-sm font-bold tabular-nums text-red-900">
        {formatNumber(casos)} casos
      </p>
      <p className="mt-0.5 text-[11px] font-medium text-red-800/80 tabular-nums">
        {formatCLPCompact(monto)} descubiertos
      </p>
    </div>
  );
}
