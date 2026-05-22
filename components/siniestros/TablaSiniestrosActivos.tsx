"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Download, ExternalLink, Search } from "lucide-react";

import {
  ESTADO_GARANTIA_COLORS,
  ESTADO_GARANTIA_LABELS,
  ESTADOS_GARANTIA,
} from "@/lib/business-rules";
import { formatCLP, formatNumber } from "@/lib/format";
import type {
  AseguradoraSiniestro,
  CasoSiniestroActivo,
  EstadoGarantia,
  SegmentoSiniestro,
} from "@/lib/types";

interface Props {
  casos: readonly CasoSiniestroActivo[];
  ejecutivos: readonly string[];
}

type SortKey =
  | "contractId"
  | "ejecutivo"
  | "comuna"
  | "canon"
  | "cuotas"
  | "deuda"
  | "multa"
  | "mesesGarantizados"
  | "aseguradora"
  | "segmento";

type SortDir = "asc" | "desc";

const PAGE_SIZE = 50;

const SEGMENTO_LABEL: Record<SegmentoSiniestro, string> = {
  SINIESTRO_ACTIVO_LEASED: "Activo · LEASED",
  SINIESTRO_FINALIZADO_FINISHED: "Activo · FINISHED",
};

const SEGMENTO_PILL: Record<SegmentoSiniestro, { bg: string; text: string }> = {
  SINIESTRO_ACTIVO_LEASED: { bg: "#E6F1FB", text: "#042C53" },
  SINIESTRO_FINALIZADO_FINISHED: { bg: "#FAECE7", text: "#4A1B0C" },
};

/**
 * Tabla operacional con los siniestros activos (H='Siniestros') para gestión
 * diaria del equipo. Filtros por aseguradora, ejecutivo y estado de garantía.
 *
 * @domain siniestros
 */
export default function TablaSiniestrosActivos({ casos, ejecutivos }: Props) {
  const [search, setSearch] = useState("");
  const [aseguradoraFilter, setAseguradoraFilter] = useState<
    AseguradoraSiniestro | "SIN_ASEGURADORA" | "__all__"
  >("__all__");
  const [ejecutivoFilter, setEjecutivoFilter] = useState<string>("__all__");
  const [garantiaFilter, setGarantiaFilter] = useState<
    EstadoGarantia | "__all__"
  >("__all__");
  const [segmentoFilter, setSegmentoFilter] = useState<
    SegmentoSiniestro | "__all__"
  >("__all__");
  const [sortKey, setSortKey] = useState<SortKey>("deuda");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return casos.filter((c) => {
      if (q) {
        const hay =
          c.contractId.toLowerCase().includes(q) ||
          (c.tenantName ?? "").toLowerCase().includes(q) ||
          (c.ejecutivo ?? "").toLowerCase().includes(q) ||
          (c.comuna ?? "").toLowerCase().includes(q) ||
          (c.tipoSiniestro ?? "").toLowerCase().includes(q) ||
          (c.etapaSiniestro ?? "").toLowerCase().includes(q);
        if (!hay) return false;
      }
      if (aseguradoraFilter !== "__all__") {
        if (aseguradoraFilter === "SIN_ASEGURADORA") {
          if (c.aseguradora !== null) return false;
        } else if (c.aseguradora !== aseguradoraFilter) return false;
      }
      if (ejecutivoFilter !== "__all__" && c.ejecutivo !== ejecutivoFilter) {
        return false;
      }
      if (
        garantiaFilter !== "__all__" &&
        c.estadoGarantia !== garantiaFilter
      ) {
        return false;
      }
      if (segmentoFilter !== "__all__" && c.segmento !== segmentoFilter) {
        return false;
      }
      return true;
    });
  }, [
    casos,
    search,
    aseguradoraFilter,
    ejecutivoFilter,
    garantiaFilter,
    segmentoFilter,
  ]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    const dir = sortDir === "asc" ? 1 : -1;

    arr.sort((a, b) => {
      switch (sortKey) {
        case "contractId":
          return a.contractId.localeCompare(b.contractId) * dir;
        case "ejecutivo":
          return a.ejecutivo.localeCompare(b.ejecutivo) * dir;
        case "comuna":
          return (a.comuna ?? "").localeCompare(b.comuna ?? "") * dir;
        case "canon":
          return ((a.canon ?? 0) - (b.canon ?? 0)) * dir;
        case "cuotas":
          return ((a.cuotasMorosas ?? 0) - (b.cuotasMorosas ?? 0)) * dir;
        case "deuda":
          return (a.deuda - b.deuda) * dir;
        case "multa":
          return (a.multa - b.multa) * dir;
        case "mesesGarantizados":
          return (
            ((a.mesesGarantizados ?? -1) - (b.mesesGarantizados ?? -1)) * dir
          );
        case "aseguradora":
          return (
            (a.aseguradora ?? "").localeCompare(b.aseguradora ?? "") * dir
          );
        case "segmento":
          return a.segmento.localeCompare(b.segmento) * dir;
        default:
          return 0;
      }
    });
    return arr;
  }, [filtered, sortKey, sortDir]);

  const totalDeuda = useMemo(
    () => sorted.reduce((acc, c) => acc + c.deuda, 0),
    [sorted],
  );
  const totalMulta = useMemo(
    () => sorted.reduce((acc, c) => acc + c.multa, 0),
    [sorted],
  );

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = sorted.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
    setPage(1);
  }

  function exportCsv() {
    const headers = [
      "contract_id",
      "arrendatario",
      "comuna",
      "ejecutivo",
      "segmento_siniestro",
      "estado_contrato",
      "canon_clp",
      "cuotas_morosas_y",
      "deuda_clp",
      "multa_clp",
      "aseguradora",
      "meses_garantizados_aw",
      "estado_garantia",
      "tipo_siniestro_bd",
      "etapa_siniestro_be",
      "link_kustomer",
    ];

    const escape = (v: unknown): string => {
      const s = v === null || v === undefined ? "" : String(v);
      const needsQuotes = /[";\r\n]/.test(s);
      const escaped = s.replace(/"/g, '""');
      return needsQuotes ? `"${escaped}"` : escaped;
    };

    const rows = sorted.map((c) => [
      c.contractId,
      c.tenantName ?? "",
      c.comuna ?? "",
      c.ejecutivo,
      SEGMENTO_LABEL[c.segmento],
      c.estadoContrato,
      c.canon ?? "",
      c.cuotasMorosas ?? "",
      Math.round(c.deuda),
      Math.round(c.multa),
      c.aseguradora ?? "",
      c.mesesGarantizados ?? "",
      ESTADO_GARANTIA_LABELS[c.estadoGarantia],
      c.tipoSiniestro ?? "",
      c.etapaSiniestro ?? "",
      c.linkKustomer ?? "",
    ]);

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
    a.href = url;
    a.download = `siniestros-activos_${ts}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
      <header className="border-b border-slate-100 px-5 py-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-slate-900">
              Tabla operacional · siniestros activos
            </h2>
            <p className="mt-0.5 text-xs font-medium text-slate-500">
              Casos con <code className="rounded bg-slate-100 px-1">H = &apos;Siniestros&apos;</code>{" "}
              en cualquiera de los dos segmentos focales. Para gestión diaria
              del equipo.
            </p>
          </div>
          <p className="text-xs font-semibold tabular-nums text-slate-500">
            {formatNumber(sorted.length)} casos · {formatCLP(totalDeuda)} en
            deuda · {formatCLP(totalMulta)} en multas
          </p>
        </div>
      </header>

      <div className="space-y-3 border-b border-slate-100 px-5 py-3">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_auto_auto_auto_auto_auto]">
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
              placeholder="Buscar por contract_id, arrendatario, ejecutivo, comuna, tipo o etapa"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#FF6701] focus:outline-none focus:ring-1 focus:ring-[#FF6701]/40"
            />
          </div>

          <select
            value={segmentoFilter}
            onChange={(e) => {
              setSegmentoFilter(
                e.target.value as SegmentoSiniestro | "__all__",
              );
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#FF6701] focus:outline-none focus:ring-1 focus:ring-[#FF6701]/40"
          >
            <option value="__all__">Todos los segmentos</option>
            <option value="SINIESTRO_ACTIVO_LEASED">Activo · LEASED</option>
            <option value="SINIESTRO_FINALIZADO_FINISHED">
              Activo · FINISHED
            </option>
          </select>

          <select
            value={aseguradoraFilter}
            onChange={(e) => {
              setAseguradoraFilter(
                e.target.value as
                  | AseguradoraSiniestro
                  | "SIN_ASEGURADORA"
                  | "__all__",
              );
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#FF6701] focus:outline-none focus:ring-1 focus:ring-[#FF6701]/40"
          >
            <option value="__all__">Todas las aseguradoras</option>
            <option value="Avla">Avla</option>
            <option value="Houm">Houm</option>
            <option value="SIN_ASEGURADORA">Sin aseguradora</option>
          </select>

          <select
            value={ejecutivoFilter}
            onChange={(e) => {
              setEjecutivoFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#FF6701] focus:outline-none focus:ring-1 focus:ring-[#FF6701]/40"
          >
            <option value="__all__">Todos los ejecutivos</option>
            {ejecutivos.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </select>

          <select
            value={garantiaFilter}
            onChange={(e) => {
              setGarantiaFilter(e.target.value as EstadoGarantia | "__all__");
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#FF6701] focus:outline-none focus:ring-1 focus:ring-[#FF6701]/40"
          >
            <option value="__all__">Toda la garantía</option>
            {ESTADOS_GARANTIA.map((g) => (
              <option key={g} value={g}>
                {ESTADO_GARANTIA_LABELS[g]}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={exportCsv}
            disabled={sorted.length === 0}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#FF6701]/40 bg-[#FF6701]/10 px-3 py-2 text-xs font-bold text-[#FF6701] transition-colors hover:bg-[#FF6701]/20 disabled:cursor-not-allowed disabled:opacity-50"
            title="Descargar CSV con las filas filtradas"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
        </div>

        <p className="text-[11px] font-medium text-slate-400">
          {formatNumber(sorted.length)} de {formatNumber(casos.length)} casos ·
          página {safePage} de {totalPages}
        </p>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-slate-50">
            <tr className="border-b border-slate-100 text-left">
              <Th>#</Th>
              <ThSort
                sortKey={sortKey}
                sortDir={sortDir}
                col="contractId"
                onClick={() => toggleSort("contractId")}
              >
                Contract / Arrendatario
              </ThSort>
              <ThSort
                sortKey={sortKey}
                sortDir={sortDir}
                col="segmento"
                onClick={() => toggleSort("segmento")}
              >
                Segmento
              </ThSort>
              <ThSort
                sortKey={sortKey}
                sortDir={sortDir}
                col="comuna"
                onClick={() => toggleSort("comuna")}
              >
                Comuna
              </ThSort>
              <ThSort
                sortKey={sortKey}
                sortDir={sortDir}
                col="ejecutivo"
                onClick={() => toggleSort("ejecutivo")}
              >
                Ejecutivo
              </ThSort>
              <ThSort
                sortKey={sortKey}
                sortDir={sortDir}
                col="canon"
                onClick={() => toggleSort("canon")}
                align="right"
              >
                Canon
              </ThSort>
              <ThSort
                sortKey={sortKey}
                sortDir={sortDir}
                col="cuotas"
                onClick={() => toggleSort("cuotas")}
                align="right"
              >
                Cuotas (Y)
              </ThSort>
              <ThSort
                sortKey={sortKey}
                sortDir={sortDir}
                col="deuda"
                onClick={() => toggleSort("deuda")}
                align="right"
              >
                Deuda
              </ThSort>
              <ThSort
                sortKey={sortKey}
                sortDir={sortDir}
                col="multa"
                onClick={() => toggleSort("multa")}
                align="right"
              >
                Multa
              </ThSort>
              <ThSort
                sortKey={sortKey}
                sortDir={sortDir}
                col="aseguradora"
                onClick={() => toggleSort("aseguradora")}
              >
                Aseguradora
              </ThSort>
              <ThSort
                sortKey={sortKey}
                sortDir={sortDir}
                col="mesesGarantizados"
                onClick={() => toggleSort("mesesGarantizados")}
                align="right"
              >
                Meses (AW)
              </ThSort>
              <Th>Estado garantía</Th>
              <Th>Tipo (BD)</Th>
              <Th>Etapa (BE)</Th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginated.length === 0 ? (
              <tr>
                <td
                  colSpan={15}
                  className="px-3 py-8 text-center text-xs text-slate-400"
                >
                  No se encontraron siniestros con los filtros actuales.
                </td>
              </tr>
            ) : (
              paginated.map((c, i) => {
                const seg = SEGMENTO_PILL[c.segmento];
                const garantiaColor = ESTADO_GARANTIA_COLORS[c.estadoGarantia];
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
                    <td className="px-3 py-2.5 text-xs font-medium text-slate-500">
                      {c.comuna ?? "—"}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-semibold text-slate-700">
                      {c.ejecutivo}
                    </td>
                    <td className="px-3 py-2.5 text-right text-xs tabular-nums text-slate-600">
                      {c.canon !== null ? formatCLP(c.canon) : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right text-xs font-semibold tabular-nums text-slate-700">
                      {c.cuotasMorosas !== null
                        ? formatNumber(c.cuotasMorosas)
                        : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right text-xs font-bold tabular-nums text-slate-800">
                      {formatCLP(c.deuda)}
                    </td>
                    <td className="px-3 py-2.5 text-right text-xs font-medium tabular-nums text-slate-500">
                      {c.multa > 0 ? formatCLP(c.multa) : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-semibold text-slate-700">
                      {c.aseguradora ?? "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right text-xs tabular-nums text-slate-600">
                      {c.mesesGarantizados !== null
                        ? formatNumber(c.mesesGarantizados)
                        : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: `${garantiaColor}1F`,
                          color: garantiaColor,
                        }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: garantiaColor }}
                        />
                        {ESTADO_GARANTIA_LABELS[c.estadoGarantia]}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-xs font-medium text-slate-500">
                      {c.tipoSiniestro ?? "—"}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-medium text-slate-500">
                      {c.etapaSiniestro ?? "—"}
                    </td>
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
        <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-5 py-3 text-xs">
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
    </section>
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

interface ThSortProps {
  children: React.ReactNode;
  col: SortKey;
  sortKey: SortKey;
  sortDir: SortDir;
  onClick: () => void;
  align?: "left" | "right";
}

function ThSort({
  children,
  col,
  sortKey,
  sortDir,
  onClick,
  align = "left",
}: ThSortProps) {
  const active = sortKey === col;
  return (
    <th
      className={`px-3 py-2.5 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500 ${
        align === "right" ? "text-right" : "text-left"
      }`}
    >
      <button
        type="button"
        onClick={onClick}
        className={`inline-flex items-center gap-1 ${align === "right" ? "ml-auto" : ""} ${active ? "text-slate-800" : "text-slate-500"} hover:text-slate-700`}
      >
        {children}
        {active &&
          (sortDir === "asc" ? (
            <ChevronUp className="h-3 w-3" />
          ) : (
            <ChevronDown className="h-3 w-3" />
          ))}
      </button>
    </th>
  );
}
