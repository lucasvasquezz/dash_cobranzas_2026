"use client";

import type { ReactNode } from "react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatNumber } from "@/lib/format";

interface TabSpec {
  value: string;
  label: string;
  badge?: number;
  /** Color de la pestaña activa (opcional, default = naranja Houm). */
  accent?: "leased" | "finished" | "houm" | "muted" | "danger";
  content: ReactNode;
}

interface Props {
  tabs: readonly TabSpec[];
  defaultValue?: string;
}

const ACCENT_CLASSES: Record<NonNullable<TabSpec["accent"]>, string> = {
  houm:
    "data-active:bg-[#FF6701] data-active:text-white data-active:border-[#FF6701]/40",
  leased:
    "data-active:bg-[#185FA5] data-active:text-white data-active:border-[#185FA5]/40",
  finished:
    "data-active:bg-[#993C1D] data-active:text-white data-active:border-[#993C1D]/40",
  muted:
    "data-active:bg-slate-800 data-active:text-white data-active:border-slate-700",
  danger:
    "data-active:bg-[#A32D2D] data-active:text-white data-active:border-[#A32D2D]/40",
};

export default function SegmentacionTabs({ tabs, defaultValue }: Props) {
  const fallbackValue = defaultValue ?? tabs[0]?.value ?? "resumen";

  return (
    <Tabs defaultValue={fallbackValue} className="w-full">
      <TabsList
        variant="default"
        className="!h-auto w-full overflow-x-auto rounded-2xl border border-slate-100 bg-white p-1.5 shadow-sm"
      >
        {tabs.map((tab) => (
          <TabsTrigger
            key={tab.value}
            value={tab.value}
            className={`px-4 !py-2 text-xs font-bold uppercase tracking-[0.06em] ${
              ACCENT_CLASSES[tab.accent ?? "houm"]
            }`}
          >
            <span>{tab.label}</span>
            {tab.badge !== undefined && tab.badge > 0 && (
              <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold tabular-nums text-slate-600 group-data-[state=active]/tabs-trigger:bg-white/20 group-data-[state=active]/tabs-trigger:text-white">
                {formatNumber(tab.badge)}
              </span>
            )}
          </TabsTrigger>
        ))}
      </TabsList>

      {tabs.map((tab) => (
        <TabsContent
          key={tab.value}
          value={tab.value}
          className="mt-6 space-y-6"
        >
          {tab.content}
        </TabsContent>
      ))}
    </Tabs>
  );
}
