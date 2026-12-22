"use client";

import React, { RefObject } from "react";
import { SanitasiRecord, STATION_MASTER } from "../data";

interface OverviewVisualRowProps {
  pieCanvasRef: RefObject<HTMLCanvasElement | null>;
  inSpecCount: number;
  outSpecCount: number;
  inSpecPct: number;
  outSpecPct: number;
  stationData: any[];
  allFilteredData: SanitasiRecord[];
}

const fmtDate = (d?: string | null) => {
  if (!d) return "-";
  const dt = new Date(d + "T00:00:00");
  if (isNaN(dt.getTime())) return d;
  const months = [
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
  ];
  return `${dt.getDate()} ${months[dt.getMonth()]} ${dt.getFullYear()}`;
};

export function OverviewVisualRow({
  pieCanvasRef,
  inSpecCount,
  outSpecCount,
  inSpecPct,
  outSpecPct,
  stationData,
  allFilteredData,
}: OverviewVisualRowProps) {
  // ── Timeline Sorting (A6, D12, D14) ──
  const statusOrder = (s?: string) => {
    if (!s) return 99;
    if (s === "OVERDUE" || s.startsWith("OVERDUE")) return 0;
    if (s === "DUE_TODAY" || s === "DUE TODAY") return 1;
    if (s === "EARLY_WARNING" || s.startsWith("H-")) return 2;
    if (s === "ON_SCHEDULE" || s === "COMPLETED") return 3;
    if (s === "BELUM_ADA_DATA") return 4;
    return 5;
  };

  const sortedTimeline = [...stationData].sort(
    (a, b) => statusOrder(a.statusJadwal) - statusOrder(b.statusJadwal),
  );

  // ── Leaderboards Sorting ──
  const sortedIn = [...allFilteredData]
    .filter(
      (x) =>
        (x.statusTpc === "In Spec" || x.status === "In Spec") &&
        (x.resultTpc ?? 0) <= (x.stdTpc || 100),
    )
    .sort((a, b) => (a.resultTpc ?? 0) - (b.resultTpc ?? 0))
    .slice(0, 10);

  const outSpecItems = [...allFilteredData]
    .filter(
      (x) =>
        x.statusTpc === "Out Spec" ||
        x.status === "Out Spec" ||
        (x.resultTpc ?? 0) > (x.stdTpc || 100),
    )
    .sort((a, b) => (b.resultTpc ?? 0) - (a.resultTpc ?? 0));
  const nonOutItems = [...allFilteredData]
    .filter(
      (x) =>
        (x.resultTpc ?? 0) <= (x.stdTpc || 100) &&
        x.status !== "Out Spec" &&
        x.statusTpc !== "Out Spec",
    )
    .sort((a, b) => (b.resultTpc ?? 0) - (a.resultTpc ?? 0));
  const sortedOut = [...outSpecItems, ...nonOutItems].slice(0, 10);

  // ── Early Warning Stats ──
  // Out Spec lab diambil dari catatan aktivitas riil (allFilteredData)
  const outList = allFilteredData.filter(
    (x) =>
      x.status === "Out Spec" ||
      x.statusTpc === "Out Spec" ||
      (x.resultTpc ?? 0) > (x.stdTpc || 100),
  );
  // Alert jadwal diambil dari stationData (StationScheduleStatus)
  const overdueList = stationData.filter(
    (x) =>
      x.statusJadwal &&
      (x.statusJadwal === "OVERDUE" || x.statusJadwal.startsWith("OVERDUE")),
  );
  const todayList = stationData.filter(
    (x) => x.statusJadwal === "DUE_TODAY" || x.statusJadwal === "DUE TODAY",
  );
  const soonList = stationData.filter(
    (x) =>
      x.statusJadwal === "H-1" ||
      (x.statusJadwal === "EARLY_WARNING" && x.daysLeft === 1),
  );
  const h3List = stationData.filter(
    (x) =>
      x.statusJadwal === "H-2" ||
      x.statusJadwal === "H-3" ||
      (x.statusJadwal === "EARLY_WARNING" &&
        (x.daysLeft === 2 || x.daysLeft === 3)),
  );

  const tileOutSpecNum = outList.length;
  const tileOverdueNum = overdueList.length;
  const tileSoonNum = soonList.length + todayList.length;

  const totalAlertsCount =
    overdueList.length +
    outList.length +
    todayList.length +
    soonList.length +
    h3List.length;

  return (
    <section className="visual-row" id="sectionOverviewVisuals">
      {/* WIDGET 1: PIE CHART */}
      <div className="widget-box">
        <div className="widget-title-bar">
          <div className="widget-title">
            <span>🎯</span> Proporsi Status Sanitasi (In Spec vs Out Spec)
          </div>
          <span
            style={{
              fontSize: "10px",
              color: "var(--text-muted)",
              fontWeight: 700,
            }}
          >
            AKTIVITAS SANITASI
          </span>
        </div>
        <div
          className="widget-body"
          style={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            padding: "8px 10px",
            minHeight: 0,
          }}
        >
          <div
            style={{
              flex: 1,
              minHeight: 0,
              position: "relative",
              width: "100%",
              minWidth: 0,
              overflow: "hidden",
            }}
          >
            <canvas id="chartPieStatus" ref={pieCanvasRef}></canvas>
          </div>
          <div
            className="pie-legend"
            style={{ flexShrink: 0, paddingTop: "8px", gap: "5px" }}
          >
            <div className="pie-leg-item">
              <span>
                <span
                  className="leg-dot"
                  style={{ background: "var(--color-in-spec)" }}
                ></span>
                <b>In Spec (&le;100 CFU)</b>
              </span>
              <b id="legInSpecTxt" style={{ color: "var(--color-in-spec)" }}>
                {`${inSpecCount} Aktivitas (${inSpecPct}%)`}
              </b>
            </div>
            <div className="pie-leg-item">
              <span>
                <span
                  className="leg-dot"
                  style={{ background: "var(--color-out-spec)" }}
                ></span>
                <b>Out Spec (&gt;100 CFU)</b>
              </span>
              <b id="legOutSpecTxt" style={{ color: "var(--color-out-spec)" }}>
                {`${outSpecCount} Aktivitas (${outSpecPct}%)`}
              </b>
            </div>
            <div
              style={{
                fontSize: "10px",
                color: "var(--text-muted)",
                paddingLeft: "16px",
                marginTop: "2px",
              }}
              id="legOutSpecSub"
            >
              {`↳ Total ${outSpecCount} aktivitas memerlukan tindak lanjut sesuai prosedur`}
            </div>
          </div>
        </div>
      </div>

      {/* HIDDEN - WIDGET 2: TIMELINE SIKLUS: STATUS JADWAL
          Ubah false menjadi true atau hapus wrapper {false && (...)} untuk enable kembali.
      */}
      {false && (
        <div className="widget-box">
          <div className="widget-title-bar">
            <div className="widget-title">
              <span>⏱️</span> Timeline Siklus: Status Jadwal
            </div>
            <span
              style={{
                fontSize: "10px",
                color: "var(--text-muted)",
                fontWeight: 700,
              }}
            >
              {sortedTimeline.filter((x: any) => x.periodic !== "Batch").length}{" "}
              STATION
            </span>
          </div>
          {/* Bar Guide / Penjelasan Panjang-Pendek Bar */}
          <div
            style={{
              padding: "3px 8px",
              fontSize: "9px",
              color: "var(--text-muted)",
              display: "flex",
              justifyContent: "space-between",
              background: "var(--card-header)",
              borderBottom: "1px solid var(--card-border)",
            }}
          >
            <span>
              🟩 <b>Aman:</b> Terjadwal &gt;3 Hari
            </span>
            <span>
              🟨 <b>H-1/H-3:</b> Mendekati Jadwal
            </span>
            <span>
              ⬛ <b>Penuh:</b> Hari H / Terlewat
            </span>
          </div>
          <div className="widget-body">
            <div className="timeline-list" id="timelineListContainer">
              {sortedTimeline.map((item, idx) => {
                const stId = item.stationId || item.stationKey || String(idx);
                const meta = STATION_MASTER[stId];
                const stName = meta ? meta.name : item.stationName || stId;
                const stDesc = meta ? meta.desc : "";
                const kat = item.kategori || item.category || "CIP";
                const periodic = item.periodic || "Week";
                const satuan =
                  item.satuan || (kat === "COP" ? "CFU/swab" : "CFU/mL");
                const hasRecord = item.hasRecord ?? !!item.tanggalPelaksanaan;

                const catTag =
                  kat === "CIP" ? (
                    <span
                      className="tag-pill tp-cip"
                      style={{ fontSize: "9px", padding: "1px 5px" }}
                    >
                      CIP
                    </span>
                  ) : (
                    <span
                      className="tag-pill tp-cop"
                      style={{ fontSize: "9px", padding: "1px 5px" }}
                    >
                      COP
                    </span>
                  );

                const perTag = (
                  <span
                    style={{
                      fontSize: "9px",
                      fontWeight: 700,
                      color: "var(--pbi-blue)",
                      background: "rgba(59,130,246,0.12)",
                      borderRadius: "3px",
                      padding: "1px 5px",
                    }}
                  >
                    {periodic}
                  </span>
                );

                // ── Status Jadwal Badge (A6, D12, D14) ──
                const sj = item.statusJadwal || "ON_SCHEDULE";
                let sjBadge: React.ReactNode;
                let barClass = "in-spec";
                let pct = 100;

                if (
                  sj === "OVERDUE" ||
                  (typeof sj === "string" && sj.startsWith("OVERDUE"))
                ) {
                  const overdueDays = Math.abs(item.daysLeft ?? 0);
                  sjBadge = (
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: 700,
                        color: "#fff",
                        background: "#dc2626",
                        borderRadius: "4px",
                        padding: "2px 6px",
                      }}
                    >
                      ⚫ OVERDUE{" "}
                      {overdueDays > 0 ? `(+${overdueDays} Hari)` : ""}
                    </span>
                  );
                  barClass = "due";
                  pct = 100;
                } else if (sj === "DUE_TODAY" || sj === "DUE TODAY") {
                  sjBadge = (
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: 700,
                        color: "#fff",
                        background: "#b45309",
                        borderRadius: "4px",
                        padding: "2px 6px",
                      }}
                    >
                      ⚡ DUE TODAY
                    </span>
                  );
                  barClass = "due";
                  pct = 95;
                } else if (
                  sj === "EARLY_WARNING" ||
                  (typeof sj === "string" && sj.startsWith("H-"))
                ) {
                  const d =
                    item.daysLeft !== undefined
                      ? item.daysLeft
                      : parseInt(String(sj).replace("H-", "")) || 1;
                  sjBadge = (
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: 700,
                        color: "#fff",
                        background: d === 1 ? "#ca8a04" : "#0284c7",
                        borderRadius: "4px",
                        padding: "2px 6px",
                      }}
                    >
                      {d === 1 ? "🟡 H-1" : `🔵 H-${d}`}
                    </span>
                  );
                  barClass = d === 1 ? "warn" : "in-spec";
                  pct = Math.max(30, 100 - d * 15);
                } else if (sj === "BELUM_ADA_DATA") {
                  sjBadge = (
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: 700,
                        color: "var(--text-muted)",
                        border: "1px solid var(--card-border)",
                        borderRadius: "4px",
                        padding: "2px 6px",
                      }}
                    >
                      ⚪ BELUM ADA DATA
                    </span>
                  );
                  barClass = "pending";
                  pct = 0;
                } else {
                  // ON_SCHEDULE / Aman
                  sjBadge = (
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: 700,
                        color: "#fff",
                        background: "#16a34a",
                        borderRadius: "4px",
                        padding: "2px 6px",
                      }}
                    >
                      🟢 AMAN (
                      {item.daysLeft !== undefined
                        ? `${item.daysLeft} Hari`
                        : "Jadwal Sesuai"}
                      )
                    </span>
                  );
                  barClass = "in-spec";
                  pct = Math.max(
                    20,
                    Math.min(100, 100 - (item.daysLeft ?? 5) * 4),
                  );
                }

                // ── Status Hasil TPC & Spec Badge ──
                const lastStatus =
                  item.lastRecordStatus || item.status || item.statusTpc;
                let specBadge: React.ReactNode;
                if (!hasRecord) {
                  specBadge = (
                    <span
                      style={{
                        fontSize: "9px",
                        fontWeight: 600,
                        color: "var(--text-muted)",
                        fontStyle: "italic",
                      }}
                    >
                      {item.statusJadwalLabel || "Belum ada catatan"}
                    </span>
                  );
                } else if (lastStatus === "In Spec") {
                  specBadge = <span className="badge-in-spec">🟢 In Spec</span>;
                } else if (lastStatus === "Out Spec") {
                  specBadge = (
                    <span className="badge-out-spec">🔴 Out Spec</span>
                  );
                } else {
                  specBadge = (
                    <span
                      style={{
                        fontSize: "9px",
                        fontWeight: 700,
                        color: "#92200e",
                        background: "#fef3c7",
                        borderRadius: "3px",
                        padding: "1px 5px",
                      }}
                    >
                      🟡 {lastStatus || "Perlu Tinjauan"}
                    </span>
                  );
                }

                const tglPelaksanaan = item.lastRecordDate
                  ? fmtDate(item.lastRecordDate)
                  : item.tanggalPelaksanaan
                    ? fmtDate(item.tanggalPelaksanaan)
                    : "-";

                const tglJadwal = item.dueDate
                  ? fmtDate(item.dueDate)
                  : item.jadwalCleaning
                    ? fmtDate(item.jadwalCleaning)
                    : "-";

                const tpcDisplay = hasRecord
                  ? `${item.lastRecordResult !== null && item.lastRecordResult !== undefined ? item.lastRecordResult : item.lastRecordNilaiAsli || item.resultTpc || "-"} ${satuan}`
                  : "-";

                return (
                  <div
                    key={stId}
                    className="timeline-item"
                    style={{
                      gridTemplateColumns: "1fr",
                      gap: "3px",
                      padding: "5px 2px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "5px",
                        flexWrap: "wrap",
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 800,
                          fontSize: "11px",
                          color: "var(--text-main)",
                        }}
                        title={stDesc}
                      >
                        {stName}
                      </span>
                      {catTag}
                      {perTag}
                      {(item.lastProduct || item.product) && (
                        <span
                          style={{
                            fontSize: "9.5px",
                            color: "var(--text-muted)",
                            marginLeft: "auto",
                          }}
                        >
                          {item.lastProduct || item.product}
                        </span>
                      )}
                    </div>
                    <div className="tl-bar-track" style={{ margin: "2px 0" }}>
                      <div
                        className={`tl-bar-fill ${barClass}`}
                        style={{ width: `${pct}%` }}
                      ></div>
                    </div>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fit, minmax(130px, 1fr))",
                        gap: "2px 8px",
                        fontSize: "9.5px",
                        color: "var(--text-muted)",
                      }}
                    >
                      <span>
                        📅 Jadwal:{" "}
                        <b style={{ color: "var(--text-main)" }}>{tglJadwal}</b>
                      </span>
                      <span>
                        ✅ Pelaksanaan:{" "}
                        <b style={{ color: "var(--text-main)" }}>
                          {tglPelaksanaan}
                        </b>
                      </span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "5px",
                        flexWrap: "wrap",
                        marginTop: "2px",
                      }}
                    >
                      {sjBadge}
                      {specBadge}
                      <span
                        style={{
                          fontSize: "9px",
                          color: "var(--text-muted)",
                          marginLeft: "auto",
                        }}
                      >
                        TPC: {tpcDisplay}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* WIDGET 3: TOP 10 IN SPEC & TOP 10 OUT SPEC */}
      <div className="widget-box" id="widgetTopRanking">
        <div className="widget-title-bar">
          <div className="widget-title">
            <span>🏆</span> Peringkat TPC: Top 10 In Spec &amp; Out Spec
          </div>
          <span
            style={{
              fontSize: "10px",
              color: "var(--text-muted)",
              fontWeight: 700,
            }}
          >
            HASIL LAB TPC
          </span>
        </div>
        <div
          className="widget-body"
          style={{
            padding: "7px 8px",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div className="fg-top-grid">
            {/* Kolom Kiri: Top In Spec */}
            <div className="leaderboard-col">
              <div
                className="lb-title"
                style={{ color: "var(--color-in-spec)" }}
              >
                Top 10 In Spec (Terbersih)
              </div>
              <div className="lb-list" id="topInSpecList">
                {sortedIn.length === 0 ? (
                  <div
                    style={{
                      fontSize: "10px",
                      color: "var(--text-muted)",
                      fontStyle: "italic",
                      padding: "24px 6px",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      flex: 1,
                      textAlign: "center",
                    }}
                  >
                    Tidak ada data In Spec
                  </div>
                ) : (
                  sortedIn.map((item, idx) => {
                    const isSpecial200 = item.stdTpc === 200;
                    const name =
                      STATION_MASTER[item.stationKey]?.name ||
                      item.stationName ||
                      item.stationKey;
                    const prod = item.product
                      ? item.product.split(" (")[0]
                      : "";
                    return (
                      <div className="lb-item" key={`in-${item.no}-${idx}`}>
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            minWidth: 0,
                            flex: 1,
                            overflow: "hidden",
                          }}
                        >
                          <span
                            style={{
                              fontWeight: 700,
                              fontSize: "9.5px",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            <b
                              style={{
                                color: isSpecial200
                                  ? "#7e22ce"
                                  : "var(--color-in-spec)",
                              }}
                            >
                              #{idx + 1}
                            </b>{" "}
                            {name}
                          </span>
                          <span
                            style={{
                              fontSize: "8.5px",
                              color: "var(--text-muted)",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {prod ? `${prod} • ` : ""}
                            {item.category}
                          </span>
                        </div>
                        <span
                          className="lb-val"
                          style={{
                            color: isSpecial200
                              ? "#7e22ce"
                              : "var(--color-in-spec)",
                            background: isSpecial200
                              ? "#f3e8ff"
                              : "var(--color-in-spec-bg)",
                          }}
                        >
                          {item.resultTpc} CFU
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Kolom Kanan: Top Out Spec */}
            <div className="leaderboard-col">
              <div
                className="lb-title"
                style={{ color: "var(--color-out-spec)" }}
              >
                Top 10 Out Spec (Perhatian)
              </div>
              <div className="lb-list" id="topOutSpecList">
                {sortedOut.length === 0 ? (
                  <div
                    style={{
                      fontSize: "10px",
                      color: "var(--color-in-spec)",
                      fontStyle: "italic",
                      padding: "24px 6px",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      flex: 1,
                      textAlign: "center",
                    }}
                  >
                    ✨ Semua Station Memenuhi Standar
                  </div>
                ) : (
                  sortedOut.map((item, idx) => {
                    const isSpecial200 = item.stdTpc === 200;
                    const isBad =
                      (item.resultTpc ?? 0) > (item.stdTpc || 100) ||
                      item.status === "Out Spec" ||
                      item.statusTpc === "Out Spec";
                    const name =
                      STATION_MASTER[item.stationKey]?.name ||
                      item.stationName ||
                      item.stationKey;
                    const prod = item.product
                      ? item.product.split(" (")[0]
                      : "";
                    return (
                      <div
                        className="lb-item"
                        key={`out-${item.no}-${idx}`}
                        style={{
                          borderLeft: `3px solid ${isSpecial200 ? "#ea580c" : "var(--color-out-spec)"}`,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            minWidth: 0,
                            flex: 1,
                            overflow: "hidden",
                          }}
                        >
                          <span
                            style={{
                              fontWeight: 700,
                              fontSize: "9.5px",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            <b
                              style={{
                                color: isBad
                                  ? isSpecial200
                                    ? "#ea580c"
                                    : "var(--color-out-spec)"
                                  : "var(--text-muted)",
                              }}
                            >
                              #{idx + 1}
                            </b>{" "}
                            {name}
                          </span>
                          <span
                            style={{
                              fontSize: "8.5px",
                              color: "var(--text-muted)",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {prod ? `${prod} • ` : ""}
                            {item.category}
                          </span>
                        </div>
                        <span
                          className="lb-val"
                          style={{
                            color: isBad
                              ? isSpecial200
                                ? "#ea580c"
                                : "var(--color-out-spec)"
                              : "var(--text-muted)",
                            background: isBad
                              ? isSpecial200
                                ? "#ffedd5"
                                : "var(--color-out-spec-bg)"
                              : "var(--card-header)",
                          }}
                        >
                          {item.resultTpc} CFU
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* WIDGET 4: PEMBERITAHUAN TEMUAN SANITASI (OUT SPEC) */}
      <div className="widget-box" id="widgetPemberitahuanOutSpec">
        <div className="widget-title-bar">
          <div className="widget-title">
            <span>📢</span> Pemberitahuan Temuan Sanitasi (Out Spec)
          </div>
          <span
            style={{
              fontSize: "10px",
              color:
                outList.length > 0
                  ? "var(--color-out-spec)"
                  : "var(--color-in-spec)",
              fontWeight: 700,
            }}
          >
            {outList.length > 0
              ? `${outList.length} TEMUAN OUT SPEC`
              : "SEMUA NORMAL"}
          </span>
        </div>
        <div
          className="widget-body"
          style={{
            padding: "7px 8px",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Ringkasan Angka Out Spec */}
          <div className="risk-grid" style={{ gridTemplateColumns: "1fr" }}>
            <div
              className="risk-tile red"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "6px 12px",
              }}
            >
              <div>
                <div
                  className="risk-tile-lbl"
                  style={{ fontSize: "11px", fontWeight: 700 }}
                >
                  Total Aktivitas Out Spec
                </div>
                <div
                  style={{ fontSize: "9px", opacity: 0.85, marginTop: "2px" }}
                >
                  Temuan hasil TPC melebihi batas standar &le;100 / &le;200 CFU
                </div>
              </div>
              <div
                className="risk-tile-num"
                id="tileOutSpecNum"
                style={{ fontSize: "20px" }}
              >
                {outList.length}
              </div>
            </div>
          </div>

          {/* Daftar Pemberitahuan Alert Out Spec */}
          <div className="risk-feed" id="riskFeedContainer">
            {outList.length === 0 ? (
              <div
                style={{
                  textAlign: "center",
                  padding: "22px 10px",
                  color: "var(--color-in-spec)",
                  fontSize: "11px",
                }}
              >
                <div style={{ fontSize: "22px", marginBottom: "4px" }}>✅</div>
                <b>Kondisi Sanitasi Prima</b>
                <div
                  style={{
                    fontSize: "9.5px",
                    color: "var(--text-muted)",
                    marginTop: "2px",
                  }}
                >
                  Seluruh station dalam kondisi In Spec pada periode filter ini.
                </div>
              </div>
            ) : (
              outList.map((item, idx) => {
                const stKey = item.stationKey || String(idx);
                const meta = STATION_MASTER[stKey];
                const stName = meta ? meta.name : item.stationName || stKey;
                const unit = item.category === "COP" ? "CFU/swab" : "CFU/mL";
                const isSpecial200 = Number(item.stdTpc) === 200;
                const isFgGood =
                  item.statusFg === "Good" || item.statusFg === "Layak";
                const recId = item.no || `${stKey}-${idx}`;
                const tglFmt = fmtDate(item.tanggal);
                return (
                  <div
                    key={`out-${recId}`}
                    className={`risk-feed-item ${isSpecial200 ? "alert-out-spec-200" : "alert-out-spec"}`}
                    style={isSpecial200 ? { borderLeft: "3px solid #ea580c" } : undefined}
                  >
                    <div className="rf-header">
                      <span className="rf-station">
                        {isSpecial200 ? "🟠" : "🔴"} Out Spec: {stName}
                      </span>
                      <span
                        className={`badge-out-spec ${isSpecial200 ? "out-spec-200" : ""}`}
                        style={
                          isSpecial200
                            ? {
                                background: "rgba(234, 88, 12, 0.12)",
                                color: "#ea580c",
                                borderColor: "rgba(234, 88, 12, 0.35)",
                              }
                            : undefined
                        }
                      >
                        TPC {item.resultTpc ?? item.nilaiAsli} {unit}
                      </span>
                    </div>
                    <div className="rf-desc">
                      📅 <b>{tglFmt}</b> • Shift {item.shift} • Produk:{" "}
                      <b>{item.product || "-"}</b> (PIC: {item.pic || "-"})
                    </div>
                    <div
                      className="rf-action"
                      style={{
                        color: isSpecial200
                          ? "#ea580c"
                          : "var(--color-out-spec)",
                      }}
                    >
                      ⚠️ Hasil TPC melebihi batas maksimum (&le;
                      {item.stdTpc ||
                        (item.stationKey === "StickInserter" ||
                        item.stationKey === "FinalExtractor"
                          ? 200
                          : 100)}{" "}
                      {unit}).
                      <span style={{ color: "#000" }}>
                        Status FG:{" "}
                        <b
                          style={{
                            color: isFgGood
                              ? "var(--color-in-spec)"
                              : "var(--color-out-spec)",
                          }}
                        >
                          {isFgGood ? "Good" : "Not Good"}
                        </b>
                      </span>
                    </div>
                  </div>
                );
              })
            )}

            {/* HIDDEN - Schedule Alerts (Overdue, Hari H, H-1, H-3): ganti false menjadi true bila jadwal periodic diaktifkan kembali */}
            {false && (
              <>
                {overdueList.map((item, idx) => {
                  const stId = item.stationId || item.stationKey || String(idx);
                  const meta = STATION_MASTER[stId];
                  const stName = meta ? meta.name : item.stationName || stId;
                  const overdueDays = Math.abs(item.daysLeft ?? 0);
                  const spvName = item.lastSpv || item.spv || "-";
                  return (
                    <div
                      key={`overdue-${stId}`}
                      className="risk-feed-item alert-overdue"
                    >
                      <div className="rf-header">
                        <span className="rf-station">
                          ⚫ Cleaning Terlambat: {stName}
                        </span>
                        <span className="badge-due-date">
                          Telat +{overdueDays} Hari
                        </span>
                      </div>
                      <div className="rf-desc">
                        Periodic: <b>{item.periodic}</b> • SPV: {spvName}
                      </div>
                    </div>
                  );
                })}
                {todayList.map((item, idx) => {
                  const stId = item.stationId || item.stationKey || String(idx);
                  const meta = STATION_MASTER[stId];
                  const stName = meta ? meta.name : item.stationName || stId;
                  return (
                    <div
                      key={`today-${stId}`}
                      className="risk-feed-item alert-overdue"
                    >
                      <div className="rf-header">
                        <span className="rf-station">⚫ Hari H: {stName}</span>
                        <span className="badge-due-date">Jadwal Hari Ini</span>
                      </div>
                    </div>
                  );
                })}
                {soonList.map((item, idx) => {
                  const stId = item.stationId || item.stationKey || String(idx);
                  const meta = STATION_MASTER[stId];
                  const stName = meta ? meta.name : item.stationName || stId;
                  return (
                    <div
                      key={`soon-${stId}`}
                      className="risk-feed-item alert-h1"
                    >
                      <div className="rf-header">
                        <span className="rf-station">
                          🟡 Reminder H-1: {stName}
                        </span>
                        <span className="badge-warning">
                          Besok ({item.dueDate})
                        </span>
                      </div>
                    </div>
                  );
                })}
                {h3List.map((item, idx) => {
                  const stId = item.stationId || item.stationKey || String(idx);
                  const meta = STATION_MASTER[stId];
                  const stName = meta ? meta.name : item.stationName || stId;
                  return (
                    <div key={`h3-${stId}`} className="risk-feed-item">
                      <div className="rf-header">
                        <span className="rf-station">
                          🔵 Reminder H-3: {stName}
                        </span>
                        <span>{item.daysLeft} Hari Lagi</span>
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
