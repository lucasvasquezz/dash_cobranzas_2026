"use client";

import { useMemo, useState } from "react";
import { Download, ExternalLink, Search } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ESTADO_GARANTIA_LABELS } from "@/lib/business-rules";
import { formatCLP, formatNumber } from "@/lib/format";
import type { CasoGarantiaAuditoria, EstadoContrato } from "@/lib/types";

type Variant = "indefinida" | "critica";

interface Props {
  variant: Variant;
  casos: readonly CasoGarantiaAuditoria[];
  trigger: React.ReactNode;
  title?: string;
  description?: string;
}

const PAGE_SIZE = 50;

const SEGMENTO_LABEL: Record<EstadoContrato, string> = {
  LEASED: "Vigente",
  FINISHED_PROPERLY: "Terminado",
  OTHER: "Otro",
};

const SEGMENTO_PILL: Record<
  EstadoContrato,
  { bg: string; text: string }
> = {
  LEASED: { bg: "#E6F1FB", text: "#042C53" },
  FINISHED_PROPERLY: { bg: "#FAECE7", text: "#4A1B0C" },
  OTHER: { bg: "#F1F5F9", text: "#475569" },
};

export default function CasosGarantiaDialog({
  variant,
  casos,
  trigger,
  title,
  description,
}: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [segmentoFilter, setSegmentoFilter] = useState<
    EstadoContrato | "__all__"
  >("__all__");
  const [aseguradoraFilter, setAseguradoraFilter] = useState<string>("__all__");
  const [page, setPage] = useState(1);

  const aseguradorasDisponibles = useMemo(() => {
    const set = new Set<string>();
    for (const c of casos) {
      const a = c.aseguradora?.trim();
      if (a) set.add(a);
    }
    return Array.from(set).sort();
  }, [casos]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return casos.filter((c) => {
      if (q) {
        const hay =
          c.contractId.toLowerCase().includes(q) ||
          (c.tenantName ?? "").toLowerCase().includes(q) ||
          (c.ejecutivo ?? "").toLowerCase().includes(q) ||
          (c.comuna ?? "").toLowerCase().includes(q);
        if (!hay) return false;
      }
      if (segmentoFilter !== "__all__" && c.segmento !== segmentoFilter) {
        return false;
      }
      if (aseguradoraFilter !== "__all__") {
        const a = c.aseguradora?.trim() ?? "";
        if (a !== aseguradoraFilter) return false;
      }
      return true;
    });
  }, [casos, search, segmentoFilter, aseguradoraFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const defaultTitle =
    variant === "indefinida"
      ? "Casos con garantía indefinida"
      : "Casos críticos para finanzas (garantía consumida o excedida)";

  const defaultDescription =
    variant === "indefinida"
      ? "Casos donde la planilla tiene aseguradora asignada pero falta el dato AU · meses garantizados. Probablemente sí tienen cobertura; revisar con el equipo para confirmar."
      : "Casos que ya consumieron toda la garantía contratada (AGOTADA) o que excedieron el límite (EXCEDIDA). Foco de Finanzas: pérdida certera.";

  function exportCsv() {
    const isCritica = variant === "critica";
    const headers = isCritica
      ? [
          "contract_id",
          "arrendatario",
          "comuna",
          "estado_contrato",
          "estado_garantia",
          "aseguradora",
          "meses_garantizados",
          "cuotas_morosas",
          "cuotas_excedentes",
          "monto_excedente_clp",
          "canon_clp",
          "deuda_clp",
          "ejecutivo",
          "edad_mora_dias",
          "link_kustomer",
        ]
      : [
          "contract_id",
          "arrendatario",
          "comuna",
          "estado_contrato",
          "estado_garantia",
          "aseguradora",
          "canon_clp",
          "cuotas_morosas",
          "deuda_clp",
          "ejecutivo",
          "link_kustomer",
        ];

    const escape = (v: unknown): string => {
      const s = v === null || v === undefined ? "" : String(v);
      const needsQuotes = /[";\r\n]/.test(s);
      const escaped = s.replace(/"/g, '""');
      return needsQuotes ? `"${escaped}"` : escaped;
    };

    const rows = filtered.map((c) => {
      if (isCritica) {
        return [
          c.contractId,
          c.tenantName ?? "",
          c.comuna ?? "",
          c.segmento,
          c.estado,
          c.aseguradora ?? "",
          c.mesesGarantizados ?? "",
          c.cuotasMorosas ?? "",
          c.cuotasExcedentes ?? "",
          Math.round(c.montoExcedente),
          c.canon ?? "",
          Math.round(c.deuda),
          c.ejecutivo,
          c.edadMoraDias ?? "",
          c.linkKustomer ?? "",
        ];
      }
      return [
        c.contractId,
        c.tenantName ?? "",
        c.comuna ?? "",
        c.segmento,
        c.estado,
        c.aseguradora ?? "",
        c.canon ?? "",
        c.cuotasMorosas ?? "",
        Math.round(c.deuda),
        c.ejecutivo,
        c.linkKustomer ?? "",
      ];
    });

    const csv = [headers, ...rows]
      .map((line) => line.map(escape).join(";"))
      .join("\r\n");

    const bom = "\uFEFF";
    const blob = new Blob([bom + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const ts = new Date().toISOString().slice(0, 10);
    const prefix = isCritica ? "garantia-critica" : "garantia-indefinida";
    a.href = url;
    a.download = `${prefix}_${ts}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] !max-w-6xl overflow-hidden p-0">
        <div className="flex h-full max-h-[90vh] flex-col">
          <DialogHeader className="border-b border-slate-100 px-6 py-4">
            <DialogTitle className="text-lg font-extrabold text-slate-900">
              {title ?? defaultTitle}
            </DialogTitle>
            <DialogDescription className="!mt-1 text-xs font-medium text-slate-500">
              {description ?? defaultDescription}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 border-b border-slate-100 px-6 py-3">
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_auto_auto_auto]">
              <div className="relative">
                <Search
                  className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Buscar por contract_id, arrendatario, ejecutivo o comuna"
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#FF6701] focus:outline-none focus:ring-1 focus:ring-[#FF6701]/40"
                />
              </div>

              <select
                value={segmentoFilter}
                onChange={(e) => {
                  setSegmentoFilter(
                    e.target.value as EstadoContrato | "__all__",
                  );
                  setPage(1);
                }}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#FF6701] focus:outline-none focus:ring-1 focus:ring-[#FF6701]/40"
              >
                <option value="__all__">Todos los segmentos</option>
                <option value="LEASED">Vigente (LEASED)</option>
                <option value="FINISHED_PROPERLY">
                  Terminado (FINISHED)
                </option>
                <option value="OTHER">Otro estado</option>
              </select>

              <select
                value={aseguradoraFilter}
                onChange={(e) => {
                  setAseguradoraFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#FF6701] focus:outline-none focus:ring-1 focus:ring-[#FF6701]/40"
              >
                <option value="__all__">Todas las aseguradoras</option>
                {aseguradorasDisponibles.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={exportCsv}
                disabled={filtered.length === 0}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#FF6701]/40 bg-[#FF6701]/10 px-3 py-2 text-xs font-bold text-[#FF6701] transition-colors hover:bg-[#FF6701]/20 disabled:cursor-not-allowed disabled:opacity-50"
                title="Descargar CSV con las filas filtradas"
              >
                <Download className="h-3.5 w-3.5" />
                Exportar CSV
              </button>
            </div>

            <p className="text-[11px] font-medium text-slate-400">
              {formatNumber(filtered.length)} de {formatNumber(casos.length)}{" "}
              casos · página {safePage} de {totalPages}
            </p>
          </div>

          <div className="flex-1 overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10 bg-slate-50">
                <tr className="border-b border-slate-100 text-left">
                  <Th>#</Th>
                  <Th>Contract / Arrendatario</Th>
                  <Th>Segmento</Th>
                  <Th>Aseguradora</Th>
                  <Th>Comuna</Th>
                  {variant === "critica" && <Th align="right">Meses (AU)</Th>}
                  <Th align="right">Cuotas (Z)</Th>
                  {variant === "critica" && (
                    <>
                      <Th align="right">Excedentes</Th>
                      <Th align="right">Excedente CLP</Th>
                      <Th align="right">Edad mora</Th>
                    </>
                  )}
                  <Th align="right">Canon</Th>
                  <Th align="right">Deuda</Th>
                  <Th>Ejecutivo</Th>
                  {variant === "indefinida" && <Th>Estado garantía</Th>}
                  <th className="px-3 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.length === 0 ? (
                  <tr>
                    <td
                      colSpan={20}
                      className="px-3 py-8 text-center text-xs text-slate-400"
                    >
                      No se encontraron casos con los filtros actuales.
                    </td>
                  </tr>
                ) : (
                  paginated.map((c, i) => {
                    const seg = SEGMENTO_PILL[c.segmento];
                    return (
                      <tr key={c.contractId} className="hover:bg-slate-50/60">
                        <td className="px-3 py-2.5 text-xs font-bold tabular-nums text-slate-400">
                          {(safePage - 1) * PAGE_SIZE + i + 1}
                        </td>
                        <td className="px-3 py-2.5 text-xs font-bold tabular-nums text-slate-700">
                          {c.contractId}
                          {c.tenantName && (
                            <div className="text-[11px] font-medium text-slate-400">
                              {c.tenantName}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-xs">
                          <span
                            className="inline-flex items-center rounded-md px-2 py-0.5 font-semibold"
                            style={{ backgroundColor: seg.bg, color: seg.text }}
                          >
                            {SEGMENTO_LABEL[c.segmento]}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-xs font-semibold text-slate-700">
                          {c.aseguradora ?? "—"}
                        </td>
                        <td className="px-3 py-2.5 text-xs font-medium text-slate-500">
                          {c.comuna ?? "—"}
                        </td>
                        {variant === "critica" && (
                          <td className="px-3 py-2.5 text-right text-xs tabular-nums text-slate-600">
                            {c.mesesGarantizados !== null
                              ? formatNumber(c.mesesGarantizados)
                              : "—"}
                          </td>
                        )}
                        <td className="px-3 py-2.5 text-right text-xs font-semibold tabular-nums text-slate-700">
                          {c.cuotasMorosas !== null
                            ? formatNumber(c.cuotasMorosas)
                            : "—"}
                        </td>
                        {variant === "critica" && (
                          <>
                            <td className="px-3 py-2.5 text-right text-xs font-semibold tabular-nums text-slate-700">
                              {c.cuotasExcedentes !== null
                                ? formatNumber(c.cuotasExcedentes)
                                : "—"}
                            </td>
                            <td className="px-3 py-2.5 text-right text-xs font-bold tabular-nums text-[#A32D2D]">
                              {c.montoExcedente > 0
                                ? formatCLP(c.montoExcedente)
                                : "—"}
                            </td>
                            <td className="px-3 py-2.5 text-right text-xs font-medium tabular-nums text-slate-600">
                              {c.edadMoraDias !== null
                                ? formatNumber(c.edadMoraDias)
                                : "—"}
                            </td>
                          </>
                        )}
                        <td className="px-3 py-2.5 text-right text-xs tabular-nums text-slate-600">
                          {c.canon !== null ? formatCLP(c.canon) : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-right text-xs font-bold tabular-nums text-slate-800">
                          {formatCLP(c.deuda)}
                        </td>
                        <td className="px-3 py-2.5 text-xs font-semibold text-slate-700">
                          {c.ejecutivo}
                        </td>
                        {variant === "indefinida" && (
                          <td className="px-3 py-2.5 text-xs font-medium text-slate-500">
                            {ESTADO_GARANTIA_LABELS[c.estado]}
                          </td>
                        )}
                        <td className="px-3 py-2.5 text-right">
                          {c.linkKustomer ? (
                            <a
                              href={c.linkKustomer}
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
                  })
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-6 py-3 text-xs">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage === 1}
                className="rounded-md border border-slate-200 px-2.5 py-1 text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40"
              >
                ← Anterior
              </button>
              <span className="tabular-nums text-slate-500">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage === totalPages}
                className="rounded-md border border-slate-200 px-2.5 py-1 text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40"
              >
                Siguiente →
              </button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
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
