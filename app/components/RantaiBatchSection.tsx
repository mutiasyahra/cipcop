"use client";

import React, { useMemo, useState } from "react";
import { SanitasiRecord, STATION_MASTER } from "../data";
import { getWeekPabrik } from "@/lib/sanitasi-helpers";

interface RantaiBatchSectionProps {
  dataset: SanitasiRecord[];
  onSelectDate?: (tanggal: string) => void;
}

export function RantaiBatchSection({
  dataset,
  onSelectDate,
}: RantaiBatchSectionProps) {
  const [selectedStation, setSelectedStation] = useState<string>("all");

  // Filter hanya catatan berperiodic Batch dan urutkan kronologis
  const batchRecords = useMemo(() => {
    return dataset
      .filter((r) => (r.periodic || "Batch") === "Batch")
      .sort((a, b) => {
        const dComp = a.tanggal.localeCompare(b.tanggal);
        if (dComp !== 0) return dComp;
        const sComp = (a.shift || 0) - (b.shift || 0);
        if (sComp !== 0) return sComp;
        return (a.no || 0) - (b.no || 0);
      });
  }, [dataset]);

  // Statistik Ringkas
  const stats = useMemo(() => {
    const total = batchRecords.length;
    const inSpec = batchRecords.filter(
      (r) =>
        (r.status === "In Spec" || r.statusTpc === "In Spec") &&
        (r.resultTpc === null || r.resultTpc <= (r.stdTpc || 200))
    ).length;
    const outSpec = batchRecords.filter(
      (r) =>
        r.status === "Out Spec" ||
        r.statusTpc === "Out Spec" ||
        (r.resultTpc !== null && r.resultTpc > (r.stdTpc || 200))
    ).length;
    const inSpecPct = total > 0 ? Math.round((inSpec / total) * 100) : 100;
    return { total, inSpec, outSpec, inSpecPct };
  }, [batchRecords]);

  // Kelompokkan per Station -> per Week Pabrik
  const groupedData = useMemo(() => {
    const stationMap = new Map<string, SanitasiRecord[]>();
    batchRecords.forEach((r) => {
      const sKey = r.stationKey;
      if (!stationMap.has(sKey)) stationMap.set(sKey, []);
      stationMap.get(sKey)!.push(r);
    });

    const result: Array<{
      stationKey: string;
      stationName: string;
      kategori: string;
      satuan: string;
      totalBatches: number;
      inSpecCount: number;
      outSpecCount: number;
      weeks: Array<{
        weekNum: number;
        carryOverBefore: number | string | null;
        prevWeekNum: number | null;
        records: SanitasiRecord[];
      }>;
    }> = [];

    stationMap.forEach((records, stKey) => {
      const meta = STATION_MASTER[stKey];
      const stName = meta?.name || records[0]?.stationName || stKey;
      const kat = meta?.cat || records[0]?.category || "CIP";
      const sat = kat === "COP" ? "CFU/swab" : "CFU/mL";

      const weekMap = new Map<number, SanitasiRecord[]>();
      records.forEach((r) => {
        const wk = r.weekPabrik || getWeekPabrik(r.tanggal);
        if (!weekMap.has(wk)) weekMap.set(wk, []);
        weekMap.get(wk)!.push(r);
      });

      const sortedWeeks = Array.from(weekMap.keys()).sort((a, b) => a - b);
      const weekList: Array<{
        weekNum: number;
        carryOverBefore: number | string | null;
        prevWeekNum: number | null;
        records: SanitasiRecord[];
      }> = [];

      let lastWeekAfter: number | string | null = null;
      let lastWeekNum: number | null = null;
      let inCount = 0;
      let outCount = 0;

      sortedWeeks.forEach((wk) => {
        const wkRecs = weekMap.get(wk)!;
        wkRecs.forEach((r) => {
          if (r.status === "Out Spec" || r.statusTpc === "Out Spec" || (r.resultTpc !== null && r.resultTpc > (r.stdTpc || 200))) {
            outCount++;
          } else {
            inCount++;
          }
        });

        weekList.push({
          weekNum: wk,
          carryOverBefore: lastWeekAfter,
          prevWeekNum: lastWeekNum,
          records: wkRecs,
        });

        const lastRec = wkRecs[wkRecs.length - 1];
        lastWeekAfter = lastRec.nilaiAsli || lastRec.resultTpc;
        lastWeekNum = wk;
      });

      result.push({
        stationKey: stKey,
        stationName: stName,
        kategori: kat,
        satuan: sat,
        totalBatches: records.length,
        inSpecCount: inCount,
        outSpecCount: outCount,
        weeks: weekList,
      });
    });

    return result;
  }, [batchRecords]);

  const displayedStations = useMemo(() => {
    if (selectedStation === "all") return groupedData;
    return groupedData.filter((s) => s.stationKey === selectedStation);
  }, [groupedData, selectedStation]);

  if (batchRecords.length === 0) {
    return (
      <section
        className="widget-box"
        id="sectionRantaiBatch"
        style={{ height: "100%", display: "flex", flexDirection: "column", marginBottom: 0 }}
      >
        <div className="widget-title-bar">
          <div className="widget-title">
            <span>🔗</span> Rantai Batch (Before ➔ After)
          </div>
        </div>
        <div
          className="widget-body"
          style={{
            padding: "30px 16px",
            textAlign: "center",
            color: "var(--text-muted)",
            fontSize: "11px",
            fontStyle: "italic",
          }}
        >
          Belum ada catatan aktivitas periodic Batch pada filter aktif.
        </div>
      </section>
    );
  }

  return (
    <section
      className="widget-box"
      id="sectionRantaiBatch"
      style={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        marginBottom: 0,
      }}
    >
      {/* ── HEADER KARTU DENGAN STATS RINGKAS ── */}
      <div className="widget-title-bar" style={{ flexWrap: "wrap", gap: "6px" }}>
        <div className="widget-title" style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <span style={{ fontSize: "14px" }}>🔗</span>
          <span style={{ fontWeight: 800 }}>Rantai Batch (Before ➔ After)</span>
        </div>

        {/* Ringkasan Angka Cepat di Header */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginLeft: "auto" }}>
          <span
            style={{
              fontSize: "10px",
              fontWeight: 700,
              padding: "2px 7px",
              borderRadius: "12px",
              background: "rgba(16, 185, 129, 0.12)",
              color: "#059669",
              border: "1px solid rgba(16, 185, 129, 0.3)",
            }}
          >
            {stats.inSpecPct}% In Spec
          </span>
          <span style={{ fontSize: "10px", color: "var(--text-muted)", fontWeight: 600 }}>
            {stats.total} Batch Terdata
          </span>
        </div>
      </div>

      {/* ── SUB-BAR: TABS PEMILIH STATION (PILL STYLE) ── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "5px",
          padding: "5px 8px",
          background: "var(--card-header)",
          borderBottom: "1px solid var(--card-border)",
          overflowX: "auto",
          whiteSpace: "nowrap",
        }}
      >
        <button
          type="button"
          onClick={() => setSelectedStation("all")}
          style={{
            padding: "2px 8px",
            fontSize: "9.5px",
            fontWeight: 700,
            borderRadius: "12px",
            border: selectedStation === "all" ? "1px solid var(--pbi-blue)" : "1px solid var(--card-border)",
            background: selectedStation === "all" ? "var(--pbi-blue)" : "var(--card-bg)",
            color: selectedStation === "all" ? "#fff" : "var(--text-main)",
            cursor: "pointer",
            transition: "all 0.15s ease",
          }}
        >
          Semua ({groupedData.length})
        </button>

        {groupedData.map((st) => {
          const isSelected = selectedStation === st.stationKey;
          const hasOut = st.outSpecCount > 0;
          return (
            <button
              key={st.stationKey}
              type="button"
              onClick={() => setSelectedStation(st.stationKey)}
              style={{
                padding: "2px 8px",
                fontSize: "9.5px",
                fontWeight: 600,
                borderRadius: "12px",
                border: isSelected
                  ? "1px solid var(--pbi-blue)"
                  : hasOut
                  ? "1px solid rgba(239, 68, 68, 0.4)"
                  : "1px solid var(--card-border)",
                background: isSelected
                  ? "var(--pbi-blue)"
                  : hasOut
                  ? "rgba(239, 68, 68, 0.06)"
                  : "var(--card-bg)",
                color: isSelected ? "#fff" : hasOut ? "#dc2626" : "var(--text-main)",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                transition: "all 0.15s ease",
              }}
            >
              <span>{st.stationName}</span>
              <span
                style={{
                  fontSize: "8.5px",
                  padding: "0 4px",
                  borderRadius: "8px",
                  background: isSelected ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.06)",
                  fontWeight: 700,
                }}
              >
                {st.totalBatches}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── AREA ALUR RANTAI BATCH (SINGLE SCROLLABLE PIPELINE) ── */}
      <div
        className="widget-body"
        style={{
          maxHeight: "340px",
          overflowY: "auto",
          overscrollBehavior: "auto",
          padding: "8px 10px",
          display: "flex",
          flexDirection: "column",
          gap: "10px",
        }}
      >
        {displayedStations.map((st) => (
          <div
            key={st.stationKey}
            style={{
              flexShrink: 0,
              background: "var(--card-bg)",
              border: "1px solid var(--card-border)",
              borderRadius: "6px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
              overflow: "hidden",
            }}
          >
            {/* Header Station Bar */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "6px 10px",
                background: "var(--card-header)",
                borderBottom: "1px solid var(--card-border)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ fontWeight: 800, fontSize: "11px", color: "var(--text-main)" }}>
                  {st.stationName}
                </span>
                <span
                  className={`tag-pill ${st.kategori === "CIP" ? "tp-cip" : "tp-cop"}`}
                  style={{ fontSize: "8.5px", padding: "1px 5px" }}
                >
                  {st.kategori}
                </span>
                <span style={{ fontSize: "9px", color: "var(--text-muted)" }}>
                  ({st.satuan})
                </span>
              </div>
              <div style={{ fontSize: "9px", color: "var(--text-muted)", fontWeight: 600 }}>
                {st.inSpecCount} In Spec · {st.outSpecCount} Out Spec
              </div>
            </div>

            {/* List Weeks & Batch Chains */}
            <div style={{ padding: "8px 10px", display: "flex", flexDirection: "column", gap: "8px" }}>
              {st.weeks.map((wk) => (
                <div key={wk.weekNum} style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                  {/* Week Separator Line */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      fontSize: "9px",
                      fontWeight: 700,
                      color: "var(--pbi-blue)",
                    }}
                  >
                    <span
                      style={{
                        padding: "1px 6px",
                        borderRadius: "3px",
                        background: "rgba(2, 132, 199, 0.1)",
                        border: "1px solid rgba(2, 132, 199, 0.25)",
                        letterSpacing: "0.3px",
                      }}
                    >
                      WEEK {wk.weekNum}
                    </span>

                    {/* Carry Over Tag dari Week Sebelumnya */}
                    {wk.carryOverBefore !== null && wk.prevWeekNum !== null && (
                      <span
                        style={{
                          fontSize: "8.5px",
                          fontWeight: 600,
                          color: "#64748b",
                          padding: "1px 6px",
                          borderRadius: "3px",
                          background: "#f1f5f9",
                          border: "1px dashed #cbd5e1",
                        }}
                        title={`Nilai After dari akhir Week ${wk.prevWeekNum} (${wk.carryOverBefore}) otomatis berlanjut sebagai Before awal Week ${wk.weekNum}`}
                      >
                        ↳ Sambungan dari Week {wk.prevWeekNum}: <b>{wk.carryOverBefore}</b>
                      </span>
                    )}

                    <div style={{ flex: 1, height: "1px", background: "var(--card-border)" }} />
                  </div>

                  {/* Flow Pipeline of Batches (Horizontal Track with Scroll) */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      overflowX: "auto",
                      padding: "4px 2px",
                      minHeight: "56px",
                      scrollbarWidth: "thin",
                    }}
                  >
                    {wk.records.map((r, idx) => {
                      const afterVal = r.nilaiAsli || (r.resultTpc !== null ? r.resultTpc : "-");
                      const beforeVal =
                        r.beforeEffective !== null && r.beforeEffective !== undefined
                          ? r.beforeEffective
                          : r.beforeManual !== null && r.beforeManual !== undefined
                          ? r.beforeManual
                          : "-";

                      const isOut = r.status === "Out Spec" || r.statusTpc === "Out Spec" || (r.resultTpc !== null && r.resultTpc > (r.stdTpc || 200));
                      const isReview = r.status === "Perlu Tinjauan";

                      const statusTheme = isOut
                        ? {
                            cardBg: "#fef2f2",
                            border: "#fca5a5",
                            badgeBg: "#fee2e2",
                            badgeText: "#b91c1c",
                            afterColor: "#dc2626",
                            label: "Out Spec",
                          }
                        : isReview
                        ? {
                            cardBg: "#fffbeb",
                            border: "#fcd34d",
                            badgeBg: "#fef3c7",
                            badgeText: "#92400e",
                            afterColor: "#d97706",
                            label: "Tinjauan",
                          }
                        : {
                            cardBg: "#f0fdf4",
                            border: "#86efac",
                            badgeBg: "#dcfce7",
                            badgeText: "#15803d",
                            afterColor: "#16a34a",
                            label: "In Spec",
                          };

                      return (
                        <React.Fragment key={r.no ? `batch-${r.no}` : `${r.batchId || "b"}-${r.tanggal}-${idx}`}>
                          {/* Node Kartu Batch Visual */}
                          <div
                            onClick={() => onSelectDate && onSelectDate(r.tanggal)}
                            style={{
                              flexShrink: 0,
                              background: statusTheme.cardBg,
                              border: `1px solid ${statusTheme.border}`,
                              borderRadius: "5px",
                              padding: "4px 8px",
                              display: "flex",
                              flexDirection: "column",
                              gap: "2px",
                              cursor: onSelectDate ? "pointer" : "default",
                              boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
                              transition: "transform 0.12s ease, box-shadow 0.12s ease",
                              minWidth: "128px",
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.transform = "translateY(-1px)";
                              e.currentTarget.style.boxShadow = "0 3px 6px rgba(0,0,0,0.08)";
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.transform = "translateY(0)";
                              e.currentTarget.style.boxShadow = "0 1px 2px rgba(0,0,0,0.03)";
                            }}
                            title={`Tanggal: ${r.tanggal} (Shift ${r.shift}) | Produk: ${r.product || "-"} | Klik untuk buka Rincian Harian`}
                          >
                            {/* Baris Atas: Batch ID & Status Pill */}
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: "4px",
                              }}
                            >
                              <span
                                style={{
                                  fontFamily: "var(--font-mono)",
                                  fontWeight: 700,
                                  fontSize: "9px",
                                  color: "var(--text-main)",
                                }}
                              >
                                {r.batchId ? `#${r.batchId}` : `Shift ${r.shift}`}
                              </span>
                              <span
                                style={{
                                  fontSize: "8px",
                                  fontWeight: 700,
                                  padding: "0 4px",
                                  borderRadius: "3px",
                                  background: statusTheme.badgeBg,
                                  color: statusTheme.badgeText,
                                }}
                              >
                                {statusTheme.label}
                              </span>
                            </div>

                            {/* Baris Tengah: Alur Before ➔ After */}
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: "4px",
                                marginTop: "1px",
                              }}
                            >
                              <div style={{ display: "flex", flexDirection: "column" }}>
                                <span style={{ fontSize: "7.5px", color: "var(--text-muted)", textTransform: "uppercase" }}>
                                  Before
                                </span>
                                <span style={{ fontFamily: "var(--font-mono)", fontSize: "10px", fontWeight: 600, color: "var(--text-main)" }}>
                                  {beforeVal}
                                  {r.isBeforeOverridden && <span title="Override Manual">✏️</span>}
                                </span>
                              </div>

                              <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 700 }}>
                                ➔
                              </span>

                              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                                <span style={{ fontSize: "7.5px", color: "var(--text-muted)", textTransform: "uppercase" }}>
                                  After
                                </span>
                                <span style={{ fontFamily: "var(--font-mono)", fontSize: "10.5px", fontWeight: 800, color: statusTheme.afterColor }}>
                                  {afterVal}
                                </span>
                              </div>
                            </div>

                            {/* Baris Bawah: Shift & Tanggal Ringkas */}
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                fontSize: "8px",
                                color: "var(--text-muted)",
                                borderTop: "1px dashed rgba(0,0,0,0.08)",
                                paddingTop: "2px",
                                marginTop: "1px",
                              }}
                            >
                              <span>S{r.shift}</span>
                              <span>{r.tanggal.slice(5)}</span>
                            </div>
                          </div>

                          {/* Arrow Connector ke Batch Berikutnya */}
                          {idx < wk.records.length - 1 && (
                            <span
                              style={{
                                fontSize: "12px",
                                color: "#94a3b8",
                                fontWeight: 700,
                                userSelect: "none",
                              }}
                            >
                              ➔
                            </span>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
