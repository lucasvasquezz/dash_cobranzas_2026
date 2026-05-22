/**
 * Paleta oficial del dashboard de Cobranzas.
 *
 * Centraliza todos los hex usados en componentes y gráficos para mantener
 * consistencia visual entre los segmentos LEASED (azul) y FINISHED_PROPERLY
 * (coral), y los buckets de cuotas morosas.
 *
 * @domain cobranzas
 */

export const COLORS = {
  // Brand Houm
  houmOrange: "#FF5C00",
  houmOrangeBright: "#FF6701",

  // Estado de morosidad
  alDia: {
    bg: "#FFFFFF",
    text: "#3B6D11",
    accent: "#22C55E",
    border: "#E5E7EB",
  },
  moroso: {
    bg: "#FEE2E2",
    text: "#7F1D1D",
    accent: "#DC2626",
    border: "#FCA5A5",
  },

  // Segmento por estado de contrato
  leased: {
    bg: "#E6F1FB",
    bgSoft: "#F2F8FE",
    text: "#042C53",
    accent: "#185FA5",
    border: "#B5D4F4",
  },
  finished: {
    bg: "#FAECE7",
    bgSoft: "#FDF6F2",
    text: "#4A1B0C",
    accent: "#993C1D",
    border: "#F5C4B3",
  },

  // Buckets de cuotas morosas (orden semántico ascendente)
  cuota1: "#97C459",
  cuota23: "#EF9F27",
  cuota46: "#D85A30",
  cuota7mas: "#A32D2D",

  // Alertas operacionales
  alertBg: "#FAEEDA",
  alertText: "#633806",
  alertBorder: "#BA7517",

  // Exposición a garantía (5 estados)
  garantia: {
    indefinida: "#888780",
    sinGarantia: "#EF9F27",
    conMargen: "#97C459",
    agotada: "#D85A30",
    excedida: "#A32D2D",
  },

  // Neutrales
  slate50: "#F8FAFC",
  slate100: "#F1F5F9",
  slate200: "#E2E8F0",
  slate400: "#94A3B8",
  slate500: "#64748B",
  slate700: "#334155",
  slate800: "#1E293B",
} as const;
