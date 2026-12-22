"use client";

import React, { RefObject } from "react";
import { STATION_MASTER } from "../data";
import { MultiSelectDropdown } from "./SlicerRibbon";

export type TrendGranularity = "hari" | "week" | "bulan";

interface TrendChartSectionProps {
  comboCanvasRef: RefObject<HTMLCanvasElement | null>;
  tpcCanvasRef: RefObject<HTMLCanvasElement | null>;
  selectedChartStations: string[];
  onMachineFilterChange: (stations: string[]) => void;
  showGranularitySelector: boolean;
  selectedGranularity: "week" | "bulan";
  onGranularityChange: (granularity: "week" | "bulan") => void;
  chartScopeNote?: string;
  insightContent: React.ReactNode;
  onDownloadCombo?: () => void;
  onDownloadTpc?: () => void;
  selectedLine?: string;
}

export function TrendChartSection({
  comboCanvasRef,
  tpcCanvasRef,
  selectedChartStations,
  onMachineFilterChange,
  showGranularitySelector,
  selectedGranularity,
  onGranularityChange,
  chartScopeNote,
  insightContent,
  onDownloadCombo,
  onDownloadTpc,
  selectedLine = "all",
}: TrendChartSectionProps) {
  const stationOptions = Object.entries(STATION_MASTER)
    .filter(
      ([, station]) => selectedLine === "all" || station.line === selectedLine,
    )
    .map(([value, station]) => ({
      value,
      label: station.name,
      group:
        station.line !== "all"
          ? `${station.line} – ${station.cat === "CIP" ? "CIP" : "COP"}`
          : station.cat === "CIP"
            ? "CIP (Sirkulasi Otomatis)"
            : "COP (Bongkar Part)",
    }));
  const isAll =
    selectedChartStations.length === 0 ||
    selectedChartStations.length === stationOptions.length;
  const hasSpecial200 = selectedChartStations.some(
    (station) => station === "StickInserter" || station === "FinalExtractor",
  );
  const hasStandard100 = selectedChartStations.some(
    (station) => station !== "StickInserter" && station !== "FinalExtractor",
  );
  const isSpecial200 = hasSpecial200 && !hasStandard100;

  const limitLabel =
    isAll || (hasSpecial200 && hasStandard100)
      ? "Garis Batas: ≤100 CFU/mL & ≤200 CFU/swab"
      : isSpecial200
        ? "Garis Batas: ≤200 CFU/swab"
        : "Garis Batas: ≤100 CFU/mL";

  const outSpecLabel = isSpecial200
    ? "🟠 Out Spec (>200 CFU/swab)"
    : "🔴 Out Spec (>100 CFU/mL)";
  return (
    <section className="widget-box" id="sectionTrendChart">
      <div
        className="widget-title-bar"
        style={{ flexWrap: "wrap", gap: "8px" }}
      >
        <div className="widget-title">
          <span>📈</span> Evaluasi Tren Kepatuhan &amp; Hasil Sanitasi
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            marginLeft: "auto",
          }}
        >
          {showGranularitySelector && (
            <>
              <label
                htmlFor="trendGranularity"
                style={{
                  fontSize: "11px",
                  color: "var(--text-muted)",
                  fontWeight: 700,
                }}
              >
                Tampilan:
              </label>
              <select
                id="trendGranularity"
                className="slicer-select"
                value={selectedGranularity}
                onChange={(event) =>
                  onGranularityChange(event.target.value as "week" | "bulan")
                }
                aria-label="Agregasi grafik tren"
              >
                <option value="week">Week</option>
                <option value="bulan">Bulan</option>
              </select>
            </>
          )}
          <label
            style={{
              fontSize: "11px",
              color: "var(--text-muted)",
              fontWeight: 700,
            }}
          >
            Filter Station:
          </label>
          <MultiSelectDropdown
            options={stationOptions}
            selected={selectedChartStations}
            onChange={onMachineFilterChange}
            placeholder={`Semua Mesin (Agregat ${stationOptions.length} Alat)`}
            minWidth="190px"
          />
        </div>
      </div>

      {chartScopeNote && (
        <div
          style={{
            padding: "6px 12px",
            fontSize: "10px",
            color: "var(--text-muted)",
            background: "var(--card-bg, #fff)",
          }}
        >
          {chartScopeNote}
        </div>
      )}

      {/* 1 Kalimat Insight Otomatis */}
      <div id="trendInsightBox" className="trend-insight-box">
        {insightContent}
      </div>

      <div className="trend-charts-grid">
        {/* Chart 1: Hasil TPC Aktual terhadap Batas Maksimum (Posisi Kiri) */}
        <div className="trend-chart-card">
          <div className="trend-chart-header">
            <span>🧫 Hasil TPC Aktual terhadap Batas Maksimum</span>
            <span
              style={{
                fontSize: "9.5px",
                color: "var(--color-out-spec)",
                fontWeight: 700,
              }}
            >
              {limitLabel}
            </span>
            {onDownloadTpc && (
              <button
                onClick={onDownloadTpc}
                title="Unduh grafik sebagai PNG"
                style={{
                  marginLeft: "auto",
                  padding: "3px 8px",
                  fontSize: "10px",
                  fontWeight: 600,
                  background: "var(--color-primary, #3b82f6)",
                  color: "#fff",
                  border: "none",
                  borderRadius: "4px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                ⬇️ Unduh
              </button>
            )}
          </div>
          <div
            style={{
              height: "175px",
              position: "relative",
              width: "100%",
              minWidth: 0,
              overflow: "hidden",
            }}
          >
            <canvas id="chartTpcActual" ref={tpcCanvasRef}></canvas>
          </div>
          <div
            style={{
              marginTop: "4px",
              fontSize: "9.5px",
              color: "var(--text-muted)",
              display: "flex",
              gap: "8px",
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            {isAll || (hasSpecial200 && hasStandard100) ? (
              <>
                <span>🟢 In Spec (≤100)</span>
                <span>🟣 In Spec (≤200)</span>
                <span>🔴 Out Spec (&gt;100)</span>
                <span>🟠 Out Spec (&gt;200)</span>
              </>
            ) : isSpecial200 ? (
              <>
                <span>🟣 In Spec (≤200 CFU/swab)</span>
                <span>{outSpecLabel}</span>
              </>
            ) : (
              <>
                <span>🟢 In Spec (≤100 CFU/mL)</span>
                <span>🔴 Out Spec (&gt;100 CFU/mL)</span>
              </>
            )}
            <span style={{ fontWeight: 600, marginLeft: "auto" }}>
              Hover titik untuk detail PIC &amp; Nilai
            </span>
          </div>
        </div>

        {/* Chart 2: Tren Kesiapan Unit & Rasio Konsistensi Lolos (Posisi Kanan) */}
        <div className="trend-chart-card">
          <div className="trend-chart-header">
            <span>📊 Tren Kesiapan Unit &amp; Rasio Konsistensi Lolos</span>
            {onDownloadCombo && (
              <button
                onClick={onDownloadCombo}
                title="Unduh grafik sebagai PNG"
                style={{
                  marginLeft: "auto",
                  padding: "3px 8px",
                  fontSize: "10px",
                  fontWeight: 600,
                  background: "var(--color-primary, #3b82f6)",
                  color: "#fff",
                  border: "none",
                  borderRadius: "4px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                ⬇️ Unduh
              </button>
            )}
          </div>
          <div
            style={{
              height: "175px",
              position: "relative",
              width: "100%",
              minWidth: 0,
              overflow: "hidden",
            }}
          >
            <canvas id="chartTrendCombo" ref={comboCanvasRef}></canvas>
          </div>
        </div>
      </div>
    </section>
  );
}
