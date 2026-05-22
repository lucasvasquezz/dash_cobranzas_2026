import { Banknote, Info } from "lucide-react";

import { formatCLP, formatCLPCompact, formatNumber } from "@/lib/format";
import type { ExposicionGarantiaStats } from "@/lib/types";

interface Props {
  leased: ExposicionGarantiaStats;
  finished: ExposicionGarantiaStats;
}

export default function DineroEnLaCalleCard({ leased, finished }: Props) {
  const totalDescubierto =
    leased.totales.descubierto + finished.totales.descubierto;
  const casosIndefinida =
    leased.porEstado.GARANTIA_INDEFINIDA.casos +
    finished.porEstado.GARANTIA_INDEFINIDA.casos;
  const casosSinGarantia =
    leased.porEstado.SIN_GARANTIA.casos +
    finished.porEstado.SIN_GARANTIA.casos;
  const casosExcedida =
    leased.porEstado.EXCEDIDA.casos + finished.porEstado.EXCEDIDA.casos;

  const deudaIndefinida =
    leased.porEstado.GARANTIA_INDEFINIDA.descubierto +
    finished.porEstado.GARANTIA_INDEFINIDA.descubierto;
  const deudaSinGarantia =
    leased.porEstado.SIN_GARANTIA.descubierto +
    finished.porEstado.SIN_GARANTIA.descubierto;
  const deudaExcedida =
    leased.porEstado.EXCEDIDA.descubierto +
    finished.porEstado.EXCEDIDA.descubierto;

  const totalDeuda = leased.totalDeuda + finished.totalDeuda;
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
            Dinero en la calle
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
            de la deuda morosa total
          </p>
        </div>
        <div className="hidden text-right sm:block">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-red-700">
            Vigentes
          </p>
          <p className="text-lg font-bold tabular-nums text-red-900">
            {formatCLPCompact(leased.totales.descubierto)}
          </p>
          <p className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-red-700">
            Terminados
          </p>
          <p className="text-lg font-bold tabular-nums text-red-900">
            {formatCLPCompact(finished.totales.descubierto)}
          </p>
        </div>
      </div>

      {/* Composición del total */}
      <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg border border-red-200 bg-white/60 p-3 sm:grid-cols-3">
        <ComposicionItem
          label="Indefinida"
          casos={casosIndefinida}
          monto={deudaIndefinida}
          tooltip="Casos donde AU (meses garantizados) viene vacía. Se cuenta toda la deuda como descubierta porque no podemos confirmar cobertura."
        />
        <ComposicionItem
          label="Sin garantía"
          casos={casosSinGarantia}
          monto={deudaSinGarantia}
          tooltip="Casos con AU = 0 explícito (decisión de negocio sin cobertura). Toda la deuda es pérdida directa de Houm."
        />
        <ComposicionItem
          label="Excedida"
          casos={casosExcedida}
          monto={deudaExcedida}
          tooltip="Casos donde Z > AU. Solo se descubre el excedente: P × (Z − AU)."
        />
      </div>

      {/* Nota explicativa del cálculo */}
      <div className="mt-3 flex items-start gap-2 rounded-lg bg-white/40 px-3 py-2 text-[11px] font-medium text-red-800/85">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <p>
          <span className="font-bold">Cómo se calcula:</span> sumamos la deuda
          completa de los casos sin cobertura (INDEFINIDA + SIN_GARANTIA) más{" "}
          <code className="rounded bg-red-100 px-1 font-bold">P × (Z − AU)</code>{" "}
          en los casos EXCEDIDA. Los casos CON_MARGEN y AGOTADA no aportan al
          monto descubierto.
        </p>
      </div>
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
