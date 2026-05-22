"use client";

import { useMemo, useState } from "react";
import { Download, ExternalLink, Search } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  EDAD_MORA_MES_BUCKETS_LABELS,
  ESTADO_GARANTIA_SIMPLE_COLORS,
  ESTADO_GARANTIA_SIMPLE_LABELS,
} from "@/lib/business-rules";
import { formatCLP, formatNumber } from "@/lib/format";
import type {
  CasoAcumuladoDetalle,
  EdadMoraMesBucket,
  EstadoGarantiaSimple,
} from "@/lib/types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bucket: EdadMoraMesBucket | null;
  garantia: EstadoGarantiaSimple | null;
  casos: readonly CasoAcumuladoDetalle[];
}

const PAGE_SIZE = 50;

export default function DetalleCasosBucket({
  open,
  onOpenChange,
  bucket,
  garantia,
  casos,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] !max-w-6xl overflow-hidden p-0">
        {open && bucket && (
          <DetalleBody
            key={`${bucket}-${garantia ?? "all"}`}
            bucket={bucket}
            initialGarantia={garantia}
            casos={casos}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

interface BodyProps {
  bucket: EdadMoraMesBucket;
  initialGarantia: EstadoGarantiaSimple | null;
  casos: readonly CasoAcumuladoDetalle[];
}

function DetalleBody({ bucket, initialGarantia, casos }: BodyProps) {
  const [search, setSearch] = useState("");
  const [aseguradoraFilter, setAseguradoraFilter] = useState<string>("__all__");
  const [garantiaFilter, setGarantiaFilter] = useState<
    EstadoGarantiaSimple | "__all__"
  >(initialGarantia ?? "__all__");
  const [page, setPage] = useState(1);

  const filtradoPorBucket = useMemo(
    () => casos.filter((c) => c.bucket === bucket),
    [casos, bucket],
  );

  const aseguradorasDisponibles = useMemo(() => {
    const set = new Set<string>();
    for (const c of filtradoPorBucket) {
      const a = c.aseguradora?.trim();
      if (a) set.add(a);
    }
    return Array.from(set).sort();
  }, [filtradoPorBucket]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return filtradoPorBucket.filter((c) => {
      if (garantiaFilter !== "__all__" && c.garantiaSimple !== garantiaFilter) {
        return false;
      }
      if (aseguradoraFilter !== "__all__") {
        const a = c.aseguradora?.trim() ?? "";
        if (a !== aseguradoraFilter) return false;
      }
      if (q) {
        const hay =
          c.contractId.toLowerCase().includes(q) ||
          (c.tenantName ?? "").toLowerCase().includes(q) ||
          (c.ejecutivo ?? "").toLowerCase().includes(q) ||
          (c.comuna ?? "").toLowerCase().includes(q);
        if (!hay) return false;
      }
      return true;
    });
  }, [filtradoPorBucket, search, aseguradoraFilter, garantiaFilter]);

  const totalDeuda = useMemo(
    () => filtered.reduce((acc, c) => acc + c.deuda, 0),
    [filtered],
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const garantiaLabel =
    initialGarantia !== null
      ? ESTADO_GARANTIA_SIMPLE_LABELS[initialGarantia].toLowerCase()
      : "todos los estados de garantía";

  const titulo = `Detalle de casos · ${EDAD_MORA_MES_BUCKETS_LABELS[bucket]} · ${garantiaLabel}`;

  function exportCsv() {
    const headers = [
      "contract_id",
      "arrendatario",
      "comuna",
      "canon_clp",
      "cuotas_morosas_z",
      "edad_mora_meses",
      "deuda_clp",
      "aseguradora",
      "meses_garantizados_au",
      "estado_garantia",
      "ejecutivo",
      "bucket_edad_mora",
      "link_kustomer",
    ];

    const escape = (v: unknown): string => {
      const s = v === null || v === undefined ? "" : String(v);
      const needsQuotes = /[";\r\n]/.test(s);
      const escaped = s.replace(/"/g, '""');
      return needsQuotes ? `"${escaped}"` : escaped;
    };

    const rows = filtered.map((c) => [
      c.contractId,
      c.tenantName ?? "",
      c.comuna ?? "",
      c.canon ?? "",
      c.cuotasMorosas ?? "",
      c.edadMoraMeses ?? "",
      Math.round(c.deuda),
      c.aseguradora ?? "",
      c.mesesGarantizados ?? "",
      ESTADO_GARANTIA_SIMPLE_LABELS[c.garantiaSimple],
      c.ejecutivo,
      EDAD_MORA_MES_BUCKETS_LABELS[c.bucket],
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
    const slugBucket = bucket.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const slugGarantia = initialGarantia
      ? initialGarantia.toLowerCase()
      : "todas";
    a.href = url;
    a.download = `acumulado-leased_${slugBucket}_${slugGarantia}_${ts}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex h-full max-h-[90vh] flex-col">
      <DialogHeader className="border-b border-slate-100 px-6 py-4">
        <DialogTitle className="text-lg font-extrabold text-slate-900">
          {titulo}
        </DialogTitle>
        <DialogDescription className="!mt-1 text-xs font-medium text-slate-500">
          {formatNumber(filtered.length)} casos · {formatCLP(totalDeuda)} en
          deuda · ordenado por deuda descendente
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
            value={garantiaFilter}
            onChange={(e) => {
              setGarantiaFilter(
                e.target.value as EstadoGarantiaSimple | "__all__",
              );
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#FF6701] focus:outline-none focus:ring-1 focus:ring-[#FF6701]/40"
          >
            <option value="__all__">Todas las garantías</option>
            <option value="CON_GARANTIA">Con garantía</option>
            <option value="SIN_GARANTIA">Sin garantía</option>
            <option value="INDEFINIDA">Indefinida</option>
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
          {formatNumber(filtered.length)} de{" "}
          {formatNumber(filtradoPorBucket.length)} casos del bucket · página{" "}
          {safePage} de {totalPages}
        </p>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-slate-50">
            <tr className="border-b border-slate-100 text-left">
              <Th>#</Th>
              <Th>Contract / Arrendatario</Th>
              <Th>Comuna</Th>
              <Th align="right">Canon</Th>
              <Th align="right">Cuotas (Z)</Th>
              <Th align="right">Edad mora (meses)</Th>
              <Th align="right">Deuda</Th>
              <Th>Aseguradora</Th>
              <Th align="right">Meses garant. (AU)</Th>
              <Th>Garantía</Th>
              <Th>Ejecutivo</Th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginated.length === 0 ? (
              <tr>
                <td
                  colSpan={12}
                  className="px-3 py-8 text-center text-xs text-slate-400"
                >
                  No se encontraron casos con los filtros actuales.
                </td>
              </tr>
            ) : (
              paginated.map((c, i) => {
                const indefinida = c.garantiaSimple === "INDEFINIDA";
                return (
                  <tr
                    key={c.contractId}
                    className={
                      indefinida
                        ? "bg-amber-50/40 hover:bg-amber-100/40"
                        : "hover:bg-slate-50/60"
                    }
                  >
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
                    <td className="px-3 py-2.5 text-xs font-medium text-slate-500">
                      {c.comuna ?? "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right text-xs tabular-nums text-slate-600">
                      {c.canon !== null ? formatCLP(c.canon) : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right text-xs font-semibold tabular-nums text-slate-700">
                      {c.cuotasMorosas !== null
                        ? formatNumber(c.cuotasMorosas)
                        : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right text-xs font-semibold tabular-nums text-slate-700">
                      {c.edadMoraMeses !== null
                        ? formatNumber(c.edadMoraMeses)
                        : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right text-xs font-bold tabular-nums text-slate-800">
                      {formatCLP(c.deuda)}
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
                          backgroundColor: `${ESTADO_GARANTIA_SIMPLE_COLORS[c.garantiaSimple]}1F`,
                          color: ESTADO_GARANTIA_SIMPLE_COLORS[c.garantiaSimple],
                        }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{
                            backgroundColor:
                              ESTADO_GARANTIA_SIMPLE_COLORS[c.garantiaSimple],
                          }}
                        />
                        {ESTADO_GARANTIA_SIMPLE_LABELS[c.garantiaSimple]}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-xs font-semibold text-slate-700">
                      {c.ejecutivo}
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
