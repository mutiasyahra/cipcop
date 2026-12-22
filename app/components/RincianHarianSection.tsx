"use client";

import React, { useState, useEffect, useMemo } from "react";
import { SanitasiRecord, STATION_MASTER } from "../data";
import { getWeekPabrik } from "@/lib/sanitasi-helpers";

interface RincianHarianProps {
  currentWeek: string;
  currentDate: string;
  dataset: SanitasiRecord[];
  targetOpenDate?: string | null;
}

export function RincianHarianSection({
  currentWeek,
  currentDate,
  dataset,
  targetOpenDate,
}: RincianHarianProps) {
  const [openWeek, setOpenWeek] = useState<number | null>(null);
  const [openDate, setOpenDate] = useState<string | null>(null);

  // Toggle Perbesar / Perkecil: default ringkas (320px), saat perbesar 70vh
  const [isExpanded, setIsExpanded] = useState(false);

  // 1. Ekstrak daftar Week teragregasi langsung dari dataset terfilter (Real-Time)
  const weeks = useMemo(() => {
    const weekMap = new Map<number, SanitasiRecord[]>();
    dataset.forEach((item) => {
      const wk =
        item.weekPabrik != null && item.weekPabrik > 0
          ? item.weekPabrik
          : getWeekPabrik(item.tanggal);
      if (!weekMap.has(wk)) weekMap.set(wk, []);
      weekMap.get(wk)!.push(item);
    });

    return Array.from(weekMap.entries())
      .sort(([a], [b]) => b - a)
      .map(([wNum, items]) => {
        const sortedDates = items
          .map((x) => x.tanggal)
          .filter(Boolean)
          .sort();
        const minTgl = sortedDates[0] || "-";
        const maxTgl = sortedDates[sortedDates.length - 1] || "-";

        const inSpecCount = items.filter((x) => x.status === "In Spec").length;
        const outSpecCount = items.filter(
          (x) => x.status === "Out Spec",
        ).length;
        const reviewCount = items.filter(
          (x) => x.status === "Perlu Tinjauan",
        ).length;
        const validTotal = inSpecCount + outSpecCount;
        const inSpecPct =
          validTotal > 0 ? Math.round((inSpecCount / validTotal) * 100) : 100;

        return {
          weekPabrik: wNum,
          minTanggal: minTgl,
          maxTanggal: maxTgl,
          totalAktivitas: items.length,
          inSpecCount,
          outSpecCount,
          reviewCount,
          inSpecPct,
          hasOutSpec: outSpecCount > 0,
        };
      });
  }, [dataset]);

  // Sinkronisasi otomatis openWeek & openDate saat filter slicer berubah
  useEffect(() => {
    if (currentWeek !== "all") {
      const wNum = parseInt(currentWeek);
      if (!isNaN(wNum)) setOpenWeek(wNum);
    } else if (weeks.length > 0) {
      setOpenWeek((prev) =>
        prev && weeks.some((w) => w.weekPabrik === prev)
          ? prev
          : weeks[0].weekPabrik,
      );
    } else {
      setOpenWeek(null);
    }
  }, [currentWeek, weeks]);

  useEffect(() => {
    if (currentDate !== "all") {
      setOpenDate(currentDate);
    }
  }, [currentDate]);

  // Efek jika scatter atau grafik tren diklik untuk membuka tanggal tertentu
  useEffect(() => {
    if (targetOpenDate) {
      setOpenDate(targetOpenDate);
      const match = dataset.find((x) => x.tanggal === targetOpenDate);
      if (match && match.weekPabrik != null) {
        setOpenWeek(match.weekPabrik);
      }
    }
  }, [targetOpenDate, dataset]);

  // 2. Ekstrak data hari untuk week yang sedang terbuka (Real-Time)
  const daysForOpenWeek = useMemo(() => {
    if (openWeek === null) return [];
    const itemsInWeek = dataset.filter(
      (x) => (x.weekPabrik || getWeekPabrik(x.tanggal)) === openWeek,
    );
    const dayMap = new Map<string, SanitasiRecord[]>();

    itemsInWeek.forEach((item) => {
      if (!dayMap.has(item.tanggal)) dayMap.set(item.tanggal, []);
      dayMap.get(item.tanggal)!.push(item);
    });

    return Array.from(dayMap.entries())
      .sort(([a], [b]) => b.localeCompare(a)) // Hari terbaru di atas
      .map(([dStr, dayItems]) => {
        // Kelompokkan per station untuk kotak station
        const stationMap = new Map<string, SanitasiRecord[]>();
        dayItems.forEach((x) => {
          const sKey = x.stationKey || x.stationName || "unknown";
          if (!stationMap.has(sKey)) stationMap.set(sKey, []);
          stationMap.get(sKey)!.push(x);
        });

        const stations = Array.from(stationMap.entries()).map(
          ([stKey, stItems]) => {
            const sortedSt = [...stItems].sort(
              (a, b) => (b.resultTpc ?? 0) - (a.resultTpc ?? 0),
            );
            const highest = sortedSt[0];
            const outCount = stItems.filter(
              (x) => x.status === "Out Spec",
            ).length;
            const reviewCount = stItems.filter(
              (x) => x.status === "Perlu Tinjauan",
            ).length;

            return {
              stationId: highest.stationKey,
              stationNama:
                STATION_MASTER[highest.stationKey]?.name ||
                highest.stationName ||
                highest.stationKey,
              kategori: highest.category || "CIP",
              periodic: highest.periodic || "Batch",
              satuan: highest.category === "COP" ? "CFU/swab" : "CFU/mL",
              maxTpc: highest.resultTpc,
              maxNilaiAsli: highest.nilaiAsli,
              recordCount: stItems.length,
              outCount,
              reviewCount,
              isOut:
                outCount > 0 ||
                (highest.resultTpc != null &&
                  highest.resultTpc > (highest.stdTpc || 200)),
              isRev: reviewCount > 0,
            };
          },
        );

        const inSpecCount = dayItems.filter(
          (x) => x.status === "In Spec",
        ).length;
        const outSpecCount = dayItems.filter(
          (x) => x.status === "Out Spec",
        ).length;

        return {
          tanggal: dStr,
          totalAktivitas: dayItems.length,
          inSpecCount,
          outSpecCount,
          stations,
          records: dayItems,
        };
      });
  }, [dataset, openWeek]);

  const toggleWeek = (w: number) => {
    setOpenWeek((prev) => (prev === w ? null : w));
  };

  const toggleDay = (dStr: string) => {
    setOpenDate((prev) => (prev === dStr ? null : dStr));
  };

  const formatHariTanggal = (dStr: string) => {
    const d = new Date(dStr + "T00:00:00");
    if (isNaN(d.getTime())) return dStr;
    const hari = [
      "Minggu",
      "Senin",
      "Selasa",
      "Rabu",
      "Kamis",
      "Jumat",
      "Sabtu",
    ][d.getDay()];
    const bulan = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "Mei",
      "Jun",
      "Jul",
      "Agu",
      "Sep",
      "Okt",
      "Nov",
      "Des",
    ][d.getMonth()];
    return `${hari}, ${d.getDate()} ${bulan} ${d.getFullYear()}`;
  };

  return (
    <section
      className="widget-box"
      id="sectionRincianHarian"
      style={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        marginBottom: 0,
      }}
    >
      {/* ── HEADER KARTU: DI LUAR AREA SCROLL, TETAP TERLIHAT ── */}
      <div
        className="widget-title-bar"
        style={{ flexWrap: "wrap", gap: "6px" }}
      >
        <div className="widget-title">
          <span>📅</span> Rincian Harian per Station
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            marginLeft: "auto",
          }}
        >
          <span
            style={{
              fontSize: "10px",
              color: "var(--text-muted)",
              fontWeight: 600,
            }}
          >
            {weeks.length} Week Terdata ({dataset.length} Aktivitas)
          </span>
          {/* Tombol Perbesar / Perkecil */}
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            style={{
              padding: "2px 8px",
              fontSize: "9.5px",
              fontWeight: 600,
              border: "1px solid var(--card-border)",
              borderRadius: "3px",
              background: isExpanded ? "var(--pbi-blue)" : "var(--card-bg)",
              color: isExpanded ? "#fff" : "var(--text-main)",
              cursor: "pointer",
            }}
            title={
              isExpanded
                ? "Kembalikan ke tampilan ringkas"
                : "Perbesar area scroll"
            }
          >
            {isExpanded ? "⤡ Perkecil" : "⤢ Perbesar"}
          </button>
        </div>
      </div>

      {/*
        ── SATU-SATUNYA AREA SCROLL (TIDAK ADA SCROLL BERSARANG) ──
        max-height: 340px (default) atau 70vh (saat Perbesar).
        overscroll-behavior: auto agar wheel lanjut scroll halaman utama saat di ujung.
        padding-bottom: 16px agar hari terakhir (Senin 5 Okt) tidak mepet atau terpotong.
      */}
      <div
        className="widget-body"
        style={{
          maxHeight: isExpanded ? "70vh" : "384px",
          overflowY: "auto",
          overscrollBehavior: "auto",
          padding: "6px 8px 16px 8px",
          display: "flex",
          flexDirection: "column",
          gap: "4px",
        }}
      >
        {weeks.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "16px",
              color: "var(--text-muted)",
              fontStyle: "italic",
              fontSize: "11px",
            }}
          >
            Belum ada catatan sanitasi pada filter ini.
          </div>
        ) : (
          weeks.map((w) => {
            const isWeekOpen = openWeek === w.weekPabrik;
            const days = isWeekOpen ? daysForOpenWeek : [];

            return (
              <div
                key={w.weekPabrik}
                style={{
                  border: "1px solid var(--card-border)",
                  borderRadius: "4px",
                  background: "var(--card-bg)",
                }}
              >
                {/* ── TINGKAT A: HEADER WEEK (STICKY DI DALAM AREA SCROLL) ── */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => toggleWeek(w.weekPabrik)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ")
                      toggleWeek(w.weekPabrik);
                  }}
                  style={{
                    position: "sticky",
                    top: 0,
                    zIndex: 4,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "5px 10px",
                    background: isWeekOpen
                      ? "var(--card-header)"
                      : "var(--card-bg)",
                    cursor: "pointer",
                    userSelect: "none",
                    borderLeft: `3px solid ${w.hasOutSpec ? "var(--color-out-spec)" : "var(--color-in-spec)"}`,
                    borderRadius: "4px 4px 0 0",
                    boxShadow: isWeekOpen
                      ? "0 1px 2px rgba(0,0,0,0.06)"
                      : "none",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <span style={{ fontSize: "10.5px", fontWeight: 700 }}>
                      {isWeekOpen ? "▼" : "▶"} Wk {w.weekPabrik}
                    </span>
                    <span
                      style={{ fontSize: "9.5px", color: "var(--text-muted)" }}
                    >
                      {w.minTanggal} – {w.maxTanggal}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      fontSize: "10px",
                    }}
                  >
                    <span>
                      <b>{w.totalAktivitas}</b> akt
                    </span>
                    <span
                      style={{ color: "var(--color-in-spec)", fontWeight: 700 }}
                    >
                      {w.inSpecPct}% IS
                    </span>
                    {w.outSpecCount > 0 && (
                      <span
                        className="badge-out-spec"
                        style={{ fontSize: "9px", padding: "1px 5px" }}
                      >
                        ⚠️ {w.outSpecCount} OS
                      </span>
                    )}
                    {w.reviewCount > 0 && (
                      <span
                        className="badge-warn"
                        style={{ fontSize: "9px", padding: "1px 5px" }}
                      >
                        {w.reviewCount} TNTC
                      </span>
                    )}
                  </div>
                </div>

                {/* ── TINGKAT B: DAFTAR HARI (INLINE, TUMBUH SESUAI ISI) ── */}
                {isWeekOpen && (
                  <div
                    style={{
                      padding: "4px 8px 6px",
                      background: "var(--card-bg)",
                      borderTop: "1px solid var(--card-border)",
                    }}
                  >
                    {days.length === 0 ? (
                      <div
                        style={{
                          fontSize: "10px",
                          color: "var(--text-muted)",
                          fontStyle: "italic",
                          padding: "4px",
                        }}
                      >
                        Tidak ada aktivitas tercatat pada minggu ini.
                      </div>
                    ) : (
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "4px",
                        }}
                      >
                        {days.map((day) => {
                          const isDayOpen = openDate === day.tanggal;
                          const cipStations = day.stations.filter(
                            (s) => s.kategori === "CIP",
                          );
                          const copStations = day.stations.filter(
                            (s) => s.kategori === "COP",
                          );
                          const records = day.records;

                          return (
                            <div
                              key={day.tanggal}
                              style={{
                                border: "1px solid var(--card-border)",
                                borderRadius: "3px",
                                background: "#fafafa",
                                padding: "4px 6px",
                              }}
                            >
                              {/* Row header hari */}
                              <div
                                role="button"
                                tabIndex={0}
                                onClick={() => toggleDay(day.tanggal)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === " ")
                                    toggleDay(day.tanggal);
                                }}
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  cursor: "pointer",
                                  marginBottom: "3px",
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "5px",
                                  }}
                                >
                                  <span
                                    style={{
                                      fontSize: "10px",
                                      fontWeight: 700,
                                      color: "var(--text-main)",
                                    }}
                                  >
                                    {isDayOpen ? "▼" : "▶"}{" "}
                                    {formatHariTanggal(day.tanggal)}
                                  </span>
                                  <span
                                    style={{
                                      fontSize: "9px",
                                      color: "var(--text-muted)",
                                    }}
                                  >
                                    ({day.totalAktivitas} akt)
                                  </span>
                                </div>
                                <div>
                                  {day.outSpecCount > 0 ? (
                                    <span
                                      style={{
                                        fontSize: "9px",
                                        color: "var(--color-out-spec)",
                                        fontWeight: 700,
                                      }}
                                    >
                                      🔴 {day.outSpecCount} OS
                                    </span>
                                  ) : (
                                    <span
                                      style={{
                                        fontSize: "9px",
                                        color: "var(--color-in-spec)",
                                        fontWeight: 600,
                                      }}
                                    >
                                      🟢 IS
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Kotak-kotak kecil Station (CIP & COP) - Font 11px, gap 4px */}
                              <div
                                style={{
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: "3px",
                                }}
                              >
                                {cipStations.length > 0 && (
                                  <div
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "4px",
                                      flexWrap: "wrap",
                                    }}
                                  >
                                    <span
                                      style={{
                                        fontSize: "9px",
                                        fontWeight: 700,
                                        color: "var(--text-muted)",
                                        minWidth: "28px",
                                      }}
                                    >
                                      CIP:
                                    </span>
                                    <div
                                      style={{
                                        display: "flex",
                                        gap: "4px",
                                        flexWrap: "wrap",
                                      }}
                                    >
                                      {cipStations.map((st) => {
                                        const bg = st.isOut
                                          ? "#fee2e2"
                                          : st.isRev
                                            ? "#fef3c7"
                                            : "#dcfce7";
                                        const border = st.isOut
                                          ? "#ef4444"
                                          : st.isRev
                                            ? "#f59e0b"
                                            : "#22c55e";
                                        const txtColor = st.isOut
                                          ? "#991b1b"
                                          : st.isRev
                                            ? "#92400e"
                                            : "#166534";
                                        const valStr =
                                          st.maxTpc !== null
                                            ? st.maxTpc
                                            : st.maxNilaiAsli || "-";
                                        return (
                                          <div
                                            key={st.stationId}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              toggleDay(day.tanggal);
                                            }}
                                            title={`${st.stationNama}: TPC ${valStr} CFU/mL (${st.recordCount} catatan)`}
                                            style={{
                                              padding: "1px 6px",
                                              borderRadius: "3px",
                                              border: `1px solid ${border}`,
                                              background: bg,
                                              color: txtColor,
                                              fontSize: "11px",
                                              fontWeight: 700,
                                              cursor: "pointer",
                                              display: "flex",
                                              alignItems: "center",
                                              gap: "3px",
                                            }}
                                          >
                                            <span>{st.stationNama}:</span>
                                            <span>{valStr}</span>
                                            {st.recordCount > 1 && (
                                              <span
                                                style={{
                                                  fontSize: "9px",
                                                  opacity: 0.8,
                                                }}
                                              >
                                                ×{st.recordCount}
                                              </span>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}

                                {copStations.length > 0 && (
                                  <div
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "4px",
                                      flexWrap: "wrap",
                                    }}
                                  >
                                    <span
                                      style={{
                                        fontSize: "9px",
                                        fontWeight: 700,
                                        color: "var(--text-muted)",
                                        minWidth: "28px",
                                      }}
                                    >
                                      COP:
                                    </span>
                                    <div
                                      style={{
                                        display: "flex",
                                        gap: "4px",
                                        flexWrap: "wrap",
                                      }}
                                    >
                                      {copStations.map((st) => {
                                        const bg = st.isOut
                                          ? "#fee2e2"
                                          : st.isRev
                                            ? "#fef3c7"
                                            : "#dcfce7";
                                        const border = st.isOut
                                          ? "#ef4444"
                                          : st.isRev
                                            ? "#f59e0b"
                                            : "#22c55e";
                                        const txtColor = st.isOut
                                          ? "#991b1b"
                                          : st.isRev
                                            ? "#92400e"
                                            : "#166534";
                                        const valStr =
                                          st.maxTpc !== null
                                            ? st.maxTpc
                                            : st.maxNilaiAsli || "-";
                                        return (
                                          <div
                                            key={st.stationId}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              toggleDay(day.tanggal);
                                            }}
                                            title={`${st.stationNama}: TPC ${valStr} CFU/swab (${st.recordCount} catatan)`}
                                            style={{
                                              padding: "1px 6px",
                                              borderRadius: "3px",
                                              border: `1px solid ${border}`,
                                              background: bg,
                                              color: txtColor,
                                              fontSize: "11px",
                                              fontWeight: 700,
                                              cursor: "pointer",
                                              display: "flex",
                                              alignItems: "center",
                                              gap: "3px",
                                            }}
                                          >
                                            <span>{st.stationNama}:</span>
                                            <span>{valStr}</span>
                                            {st.recordCount > 1 && (
                                              <span
                                                style={{
                                                  fontSize: "9px",
                                                  opacity: 0.8,
                                                }}
                                              >
                                                ×{st.recordCount}
                                              </span>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* ── TINGKAT C: TABEL CATATAN (INLINE, TIDAK ADA SCROLL SENDIRI) ── */}
                              {isDayOpen && (
                                <div
                                  style={{
                                    marginTop: "5px",
                                    borderTop: "1px dashed var(--card-border)",
                                    paddingTop: "4px",
                                  }}
                                >
                                  <div
                                    style={{
                                      fontSize: "9.5px",
                                      fontWeight: 700,
                                      color: "var(--pbi-blue)",
                                      marginBottom: "3px",
                                    }}
                                  >
                                    📝 Catatan Rinci — {day.tanggal} (
                                    {records.length} aktivitas)
                                  </div>
                                  {records.length === 0 ? (
                                    <div
                                      style={{
                                        fontSize: "9.5px",
                                        color: "var(--text-muted)",
                                        fontStyle: "italic",
                                      }}
                                    >
                                      Tidak ada catatan pada tanggal ini.
                                    </div>
                                  ) : (
                                    <div style={{ overflowX: "auto" }}>
                                      <table
                                        style={{
                                          width: "100%",
                                          fontSize: "9px",
                                          borderCollapse: "collapse",
                                        }}
                                      >
                                        <thead>
                                          <tr
                                            style={{
                                              background: "#f1f5f9",
                                              textAlign: "left",
                                              color: "var(--text-muted)",
                                            }}
                                          >
                                            <th style={{ padding: "2px 4px" }}>
                                              Shift
                                            </th>
                                            <th style={{ padding: "2px 4px" }}>
                                              Station
                                            </th>
                                            <th style={{ padding: "2px 4px" }}>
                                              Periodic
                                            </th>
                                            <th style={{ padding: "2px 4px" }}>
                                              Produk
                                            </th>
                                            <th style={{ padding: "2px 4px" }}>
                                              Batch
                                            </th>
                                            <th style={{ padding: "2px 4px" }}>
                                              Hasil
                                            </th>
                                            <th style={{ padding: "2px 4px" }}>
                                              Status
                                            </th>
                                            <th style={{ padding: "2px 4px" }}>
                                              PIC / SPV
                                            </th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {records.map((r) => {
                                            const sat =
                                              r.category === "COP"
                                                ? "CFU/swab"
                                                : "CFU/mL";
                                            const val =
                                              r.nilaiAsli ||
                                              (r.resultTpc !== null
                                                ? `${r.resultTpc} ${sat}`
                                                : "-");
                                            const isOut =
                                              r.status === "Out Spec";
                                            return (
                                              <tr
                                                key={
                                                  r.no ||
                                                  r.tanggal +
                                                    r.stationKey +
                                                    r.shift
                                                }
                                                style={{
                                                  borderBottom:
                                                    "1px solid #e2e8f0",
                                                }}
                                              >
                                                <td
                                                  style={{
                                                    padding: "2px 4px",
                                                    fontWeight: 700,
                                                  }}
                                                >
                                                  S{r.shift}
                                                </td>
                                                <td
                                                  style={{
                                                    padding: "2px 4px",
                                                    fontWeight: 600,
                                                  }}
                                                >
                                                  {STATION_MASTER[r.stationKey]
                                                    ?.name ||
                                                    r.stationName ||
                                                    r.stationKey}
                                                </td>
                                                <td
                                                  style={{ padding: "2px 4px" }}
                                                >
                                                  <span
                                                    style={{
                                                      fontSize: "8.5px",
                                                      padding: "1px 4px",
                                                      borderRadius: "3px",
                                                      background:
                                                        r.periodic === "Batch"
                                                          ? "#e0f2fe"
                                                          : r.periodic ===
                                                              "Week"
                                                            ? "#fef3c7"
                                                            : "#ede9fe",
                                                      color:
                                                        r.periodic === "Batch"
                                                          ? "#0369a1"
                                                          : r.periodic ===
                                                              "Week"
                                                            ? "#b45309"
                                                            : "#6d28d9",
                                                      fontWeight: 700,
                                                    }}
                                                  >
                                                    {r.periodic || "Batch"}
                                                  </span>
                                                </td>
                                                <td
                                                  style={{ padding: "2px 4px" }}
                                                >
                                                  {r.product || "-"}
                                                </td>
                                                <td
                                                  style={{
                                                    padding: "2px 4px",
                                                    fontFamily:
                                                      "var(--font-mono)",
                                                  }}
                                                >
                                                  {r.batchId || "-"}
                                                </td>
                                                <td
                                                  style={{
                                                    padding: "2px 4px",
                                                    fontWeight: 700,
                                                    color: isOut
                                                      ? "var(--color-out-spec)"
                                                      : "var(--color-in-spec)",
                                                  }}
                                                >
                                                  {val}
                                                </td>
                                                <td
                                                  style={{ padding: "2px 4px" }}
                                                >
                                                  {isOut ? (
                                                    <span
                                                      className="badge-out-spec"
                                                      style={{
                                                        fontSize: "8px",
                                                        padding: "1px 3px",
                                                      }}
                                                    >
                                                      OS
                                                    </span>
                                                  ) : (
                                                    <span
                                                      className="badge-in-spec"
                                                      style={{
                                                        fontSize: "8px",
                                                        padding: "1px 3px",
                                                      }}
                                                    >
                                                      IS
                                                    </span>
                                                  )}
                                                </td>
                                                <td
                                                  style={{ padding: "2px 4px" }}
                                                >
                                                  {r.pic} ·{" "}
                                                  <span
                                                    style={{
                                                      color: "var(--pbi-blue)",
                                                    }}
                                                  >
                                                    {r.spv}
                                                  </span>
                                                </td>
                                              </tr>
                                            );
                                          })}
                                        </tbody>
                                      </table>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
