"use client";

import React from "react";

interface KpiRowProps {
  totalStations: number;
  activityCount: number;
  avgTpc: number;
  numericTpcCount: number;
  selectedLine?: string;
}

export function KpiRow({
  totalStations,
  activityCount,
  avgTpc,
  numericTpcCount,
  selectedLine = "all",
}: KpiRowProps) {
  const lineLabel = selectedLine === "all" ? "Semua Line" : selectedLine;
  return (
    <section className="kpi-row" id="sectionKPIs">
      <div className="kpi-card">
        <div className="kpi-header">Total Station ({lineLabel})</div>
        <div className="kpi-val" id="kpiTotalStations">
          {totalStations}
        </div>
        <div className="kpi-delta in-spec">
          {`${totalStations} Station (${activityCount} Aktivitas Tercatat)`}
        </div>
      </div>

      {/* HIDDEN - Jatuh Tempo (Overdue): uncomment untuk enable kembali */}
      {/*
      <div className="kpi-card">
        <div className="kpi-header">Jatuh Tempo (Overdue)</div>
        <div
          className="kpi-val"
          id="kpiDueCount"
          style={{ color: "var(--color-due-date)" }}
        >
          {dueCount}
        </div>
        <div className="kpi-delta due" id="kpiDueDelta">
          {dueCount > 0 ? (
            `⚫ ${dueCount} Jadwal Terlewat`
          ) : (
            `🟢 Tidak Ada Jadwal Terlewat`
          )}
        </div>
      </div>

      <div className="kpi-card">
        <div className="kpi-header">Peringatan Jatuh Tempo (H-1)</div>
        <div
          className="kpi-val"
          id="kpiWarnCount"
          style={{ color: "var(--color-warning)" }}
        >
          {warnCount}
        </div>
        <div className="kpi-delta warn" id="kpiWarnDelta">
          {warnCount > 0 ? (
            `🟡 ${warnCount} Jadwal Hari H / H-1`
          ) : (
            `🟢 Tidak Ada Jadwal Dekat`
          )}
        </div>
      </div>
      */}

      <div className="kpi-card">
        <div className="kpi-header">Rata-Rata TPC Aktual</div>
        <div
          className="kpi-val"
          id="kpiAvgTpc"
          style={{ color: "var(--pbi-blue)" }}
        >
          {avgTpc}
        </div>
        <div className="kpi-delta">
          {numericTpcCount} hasil angka dari {activityCount} aktivitas (
          {activityCount - numericTpcCount} tanpa hasil angka).
        </div>
      </div>
    </section>
  );
}
