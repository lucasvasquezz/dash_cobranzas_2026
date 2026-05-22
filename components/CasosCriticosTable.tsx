"use client";

import { useMemo, useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import {
  CUOTAS_BUCKETS,
  CUOTAS_BUCKET_LABELS,
} from "@/lib/business-rules";
import type {
  CasoCritico,
  CuotasBucket,
  EstadoContrato,
  SemaphoreBucket,
} from "@/lib/types";
import { SIN_ASIGNAR } from "@/lib/types";
import { formatCLP, formatNumber } from "@/lib/format";

interface Props {
  casos: readonly CasoCritico[];
  ejecutivos: readonly string[];
  tipificaciones: readonly string[];
  /** Cuando se pasa, la tabla arranca con `criticoSolo=false` y oculta el toggle de "Solo críticos". */
  initialMode?: "criticos" | "todos";
  /** Filtro inicial de segmento. */
  initialSegmento?: EstadoContrato | "__all__";
  /** Filtros iniciales por bucket de cuotas. */
  initialCuotas?: readonly CuotasBucket[];
  /** Si true, inicia con el toggle "Sólo sin asignar" activo. */
  initialSinAsignar?: boolean;
}

type SortKey =
  | "contractId"
  | "ejecutivo"
  | "comuna"
  | "deuda"
  | "cuotas"
  | "dias"
  | "tipificacion"
  | "segmento";

type SortDir = "asc" | "desc";

const PAGE_SIZE = 50;

const BUCKET_META: Record<
  SemaphoreBucket,
  { label: string; dot: string; pill: string }
> = {
  verde: {
    label: "Al día",
    dot: "bg-green-500",
    pill: "bg-green-50 text-green-700 border-green-200",
  },
  amarillo: {
    label: "Atención",
    dot: "bg-amber-400",
    pill: "bg-amber-50 text-amber-700 border-amber-200",
  },
  rojo: {
    label: "Retrasado",
    dot: "bg-red-500",
    pill: "bg-red-50 text-red-700 border-red-200",
  },
  sin_contactar: {
    label: "Sin contactar",
    dot: "bg-slate-500",
    pill: "bg-slate-50 text-slate-700 border-slate-200",
  },
};

const BUCKETS: readonly SemaphoreBucket[] = [
  "verde",
  "amarillo",
  "rojo",
  "sin_contactar",
];

const SEGMENTO_OPTIONS: readonly { value: EstadoContrato; label: string }[] = [
  { value: "LEASED", label: "Vigente (LEASED)" },
  { value: "FINISHED_PROPERLY", label: "Terminado (FINISHED)" },
  { value: "OTHER", label: "Otro estado" },
];

const SEGMENTO_PILL: Record<
  EstadoContrato,
  { bg: string; text: string; label: string }
> = {
  LEASED: { bg: "#E6F1FB", text: "#042C53", label: "Vigente" },
  FINISHED_PROPERLY: {
    bg: "#FAECE7",
    text: "#4A1B0C",
    label: "Terminado",
  },
  OTHER: { bg: "#F1F5F9", text: "#475569", label: "Otro" },
};

const CRITICO_MIN_MONTO = 1_000_000;
const CRITICO_MIN_DIAS = 30;

export default function CasosCriticosTable({
  casos,
  ejecutivos,
  tipificaciones,
  initialMode = "criticos",
  initialSegmento = "__all__",
  initialCuotas = [],
  initialSinAsignar = false,
}: Props) {
  const [search, setSearch] = useState("");
  const [ejecutivoFilter, setEjecutivoFilter] = useState<string>("__all__");
  const [segmentoFilter, setSegmentoFilter] = useState<
    EstadoContrato | "__all__"
  >(initialSegmento);
  const [bucketFilter, setBucketFilter] = useState<Set<SemaphoreBucket>>(
    new Set(),
  );
  const [cuotasFilter, setCuotasFilter] = useState<Set<CuotasBucket>>(
    new Set(initialCuotas),
  );
  const [tipiFilter, setTipiFilter] = useState<Set<string>>(new Set());
  const [criticoSolo, setCriticoSolo] = useState(initialMode === "criticos");
  const [sinAsignarSolo, setSinAsignarSolo] = useState(initialSinAsignar);
  const [sortKey, setSortKey] = useState<SortKey>("deuda");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(1);

  function toggleBucket(b: SemaphoreBucket) {
    setBucketFilter((prev) => {
      const next = new Set(prev);
      if (next.has(b)) next.delete(b);
      else next.add(b);
      return next;
    });
    setPage(1);
  }

  function toggleCuotas(c: CuotasBucket) {
    setCuotasFilter((prev) => {
      const next = new Set(prev);
      if (next.has(c)) next.delete(c);
      else next.add(c);
      return next;
    });
    setPage(1);
  }

  function toggleTipi(t: string) {
    setTipiFilter((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t);
      else next.add(t);
      return next;
    });
    setPage(1);
  }

  function setSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(
        key === "contractId" || key === "ejecutivo" || key === "segmento"
          ? "asc"
          : "desc",
      );
    }
    setPage(1);
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return casos.filter((c) => {
      if (criticoSolo) {
        if (c.deuda <= CRITICO_MIN_MONTO) return false;
        const dias = c.diasSinGestion;
        if (dias !== null && dias <= CRITICO_MIN_DIAS) return false;
      }
      if (sinAsignarSolo && c.ejecutivo !== SIN_ASIGNAR) return false;
      if (q) {
        const hay =
          c.contractId.toLowerCase().includes(q) ||
          (c.tenantName ?? "").toLowerCase().includes(q);
        if (!hay) return false;
      }
      if (
        ejecutivoFilter !== "__all__" &&
        c.ejecutivo !== ejecutivoFilter
      ) {
        return false;
      }
      if (segmentoFilter !== "__all__" && c.segmento !== segmentoFilter) {
        return false;
      }
      if (bucketFilter.size > 0 && !bucketFilter.has(c.bucket)) return false;
      if (cuotasFilter.size > 0) {
        if (!c.cuotasBucket) return false;
        if (!cuotasFilter.has(c.cuotasBucket)) return false;
      }
      if (tipiFilter.size > 0) {
        const t = c.tipificacion ?? "Sin tipificar";
        if (!tipiFilter.has(t)) return false;
      }
      return true;
    });
  }, [
    casos,
    search,
    ejecutivoFilter,
    segmentoFilter,
    bucketFilter,
    cuotasFilter,
    tipiFilter,
    criticoSolo,
    sinAsignarSolo,
  ]);

  const sorted = useMemo(() => {
    const dir = sortDir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const getNum = (c: CasoCritico): number => {
        if (sortKey === "deuda") return c.deuda;
        if (sortKey === "cuotas") return c.cuotasVencidas ?? 0;
        if (sortKey === "dias")
          return c.diasSinGestion === null
            ? Number.MAX_SAFE_INTEGER
            : c.diasSinGestion;
        return 0;
      };
      const getStr = (c: CasoCritico): string => {
        if (sortKey === "contractId") return c.contractId;
        if (sortKey === "ejecutivo") return c.ejecutivo;
        if (sortKey === "comuna") return c.comuna ?? "";
        if (sortKey === "tipificacion") return c.tipificacion ?? "";
        if (sortKey === "segmento") return c.segmento;
        return "";
      };
      if (
        sortKey === "deuda" ||
        sortKey === "cuotas" ||
        sortKey === "dias"
      ) {
        return (getNum(a) - getNum(b)) * dir;
      }
      return getStr(a).localeCompare(getStr(b)) * dir;
    });
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = sorted.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="mb-1 flex items-baseline justify-between gap-3">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
          Casos críticos
        </h2>
        <p className="text-xs font-semibold tabular-nums text-slate-500">
          {formatNumber(sorted.length)} resultado
          {sorted.length === 1 ? "" : "s"} · página {safePage} de {totalPages}
        </p>
      </div>
      <p className="mb-4 text-xs font-medium text-slate-400">
        {criticoSolo
          ? "Default: morosos con > 30 días sin gestión (o sin contactar) y deuda superior a $1.000.000 CLP"
          : "Mostrando todos los casos morosos · ajusta filtros para acotar"}
      </p>

      {/* Controles primarios */}
      <div className="mb-4 grid grid-cols-1 gap-3 lg:grid-cols-[1fr_auto_auto_auto]">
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
            placeholder="Buscar por contract_id o arrendatario"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#FF6701] focus:outline-none focus:ring-1 focus:ring-[#FF6701]/40"
          />
        </div>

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
          value={segmentoFilter}
          onChange={(e) => {
            setSegmentoFilter(e.target.value as EstadoContrato | "__all__");
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#FF6701] focus:outline-none focus:ring-1 focus:ring-[#FF6701]/40"
        >
          <option value="__all__">Todos los segmentos</option>
          {SEGMENTO_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>

        <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">
          <input
            type="checkbox"
            checked={criticoSolo}
            onChange={(e) => {
              setCriticoSolo(e.target.checked);
              setPage(1);
            }}
            className="h-3.5 w-3.5 accent-[#FF6701]"
          />
          Solo críticos
        </label>
      </div>

      {/* Filtros cuotas y sin asignar */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Cuotas
        </span>
        {CUOTAS_BUCKETS.map((b) => {
          const active = cuotasFilter.has(b);
          return (
            <button
              key={b}
              type="button"
              onClick={() => toggleCuotas(b)}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                active
                  ? "border-[#FF6701]/40 bg-[#FF6701]/10 text-[#FF6701]"
                  : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
              }`}
            >
              {CUOTAS_BUCKET_LABELS[b]}
            </button>
          );
        })}
        <label className="ml-2 inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700">
          <input
            type="checkbox"
            checked={sinAsignarSolo}
            onChange={(e) => {
              setSinAsignarSolo(e.target.checked);
              setPage(1);
            }}
            className="h-3.5 w-3.5 accent-[#FF6701]"
          />
          Solo sin asignar
        </label>
      </div>

      {/* Filtros semáforo */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Semáforo
        </span>
        {BUCKETS.map((b) => {
          const meta = BUCKET_META[b];
          const active = bucketFilter.has(b);
          return (
            <button
              key={b}
              type="button"
              onClick={() => toggleBucket(b)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                active
                  ? meta.pill
                  : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
              {meta.label}
            </button>
          );
        })}
      </div>

      {/* Filtros tipificación */}
      {tipificaciones.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Tipificación
          </span>
          {tipificaciones.map((t) => {
            const active = tipiFilter.has(t);
            return (
              <button
                key={t}
                type="button"
                onClick={() => toggleTipi(t)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-[#FF6701]/40 bg-[#FF6701]/10 text-[#FF6701]"
                    : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>
      )}

      {/* Tabla */}
      <div className="overflow-x-auto rounded-lg border border-slate-100">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50 text-left">
              <Th
                onClick={() => setSort("contractId")}
                active={sortKey === "contractId"}
                dir={sortDir}
              >
                Contract ID
              </Th>
              <Th
                onClick={() => setSort("segmento")}
                active={sortKey === "segmento"}
                dir={sortDir}
              >
                Segmento
              </Th>
              <Th
                onClick={() => setSort("ejecutivo")}
                active={sortKey === "ejecutivo"}
                dir={sortDir}
              >
                Ejecutivo
              </Th>
              <Th
                onClick={() => setSort("comuna")}
                active={sortKey === "comuna"}
                dir={sortDir}
              >
                Comuna
              </Th>
              <Th
                onClick={() => setSort("deuda")}
                active={sortKey === "deuda"}
                dir={sortDir}
                align="right"
              >
                Deuda
              </Th>
              <Th
                onClick={() => setSort("cuotas")}
                active={sortKey === "cuotas"}
                dir={sortDir}
                align="right"
              >
                Cuotas
              </Th>
              <Th
                onClick={() => setSort("dias")}
                active={sortKey === "dias"}
                dir={sortDir}
                align="right"
              >
                Días s/g
              </Th>
              <Th
                onClick={() => setSort("tipificacion")}
                active={sortKey === "tipificacion"}
                dir={sortDir}
              >
                Tipificación
              </Th>
              <th className="px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginated.length === 0 ? (
              <tr>
                <td
                  colSpan={9}
                  className="px-3 py-8 text-center text-xs text-slate-400"
                >
                  No se encontraron casos con los filtros actuales.
                </td>
              </tr>
            ) : (
              paginated.map((c) => {
                const meta = BUCKET_META[c.bucket];
                const seg = SEGMENTO_PILL[c.segmento];
                return (
                  <tr key={c.contractId} className="hover:bg-slate-50/60">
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
                        {seg.label}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-xs font-semibold text-slate-700">
                      {c.ejecutivo}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-medium text-slate-500">
                      {c.comuna ?? "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right text-xs font-bold tabular-nums text-slate-800">
                      {formatCLP(c.deuda)}
                    </td>
                    <td className="px-3 py-2.5 text-right text-xs font-semibold tabular-nums text-slate-600">
                      {c.cuotasVencidas !== null
                        ? formatNumber(c.cuotasVencidas)
                        : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right text-xs">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-semibold ${meta.pill}`}
                        title={meta.label}
                      >
                        <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                        <span className="font-bold tabular-nums">
                          {c.diasSinGestion === null
                            ? "—"
                            : c.diasSinGestion}
                        </span>
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-xs font-medium text-slate-600">
                      {c.tipificacion ?? "—"}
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

      {/* Paginación */}
      {totalPages > 1 && (
        <div className="mt-3 flex items-center justify-end gap-2 text-xs">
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
  onClick: () => void;
  active: boolean;
  dir: SortDir;
  align?: "left" | "right";
}

function Th({ children, onClick, active, dir, align = "left" }: ThProps) {
  const arrow = active ? (dir === "asc" ? "▲" : "▼") : "";
  return (
    <th
      onClick={onClick}
      className={`cursor-pointer select-none px-3 py-2.5 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500 transition-colors hover:text-slate-700 ${
        align === "right" ? "text-right" : "text-left"
      }`}
    >
      <span className="inline-flex items-center gap-1">
        {children}
        {arrow && (
          <span className="text-[10px] text-slate-400">{arrow}</span>
        )}
      </span>
    </th>
  );
}
