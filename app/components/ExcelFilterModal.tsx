"use client";

/**
 * app/components/ExcelFilterModal.tsx
 * Modal dialog filter sebelum Export Excel atau Download Template.
 * Menampilkan semua opsi filter yang sama dengan slicer ribbon utama,
 * sehingga user bisa pilih scope data sebelum ekspor/unduh template.
 */

import React, { useMemo, useState, useEffect } from "react";
import { MASTER_STATION_DATA } from "@/lib/master-station-data";
import { getWeekPabrik } from "@/lib/sanitasi-helpers";

export type ExcelModalMode = "export" | "template";

export interface ExcelFilterState {
  year: string;
  month: string;
  week: string;
  tanggal: string;
  kategori: string;
  station: string;
  status: string;
  shift: string;
}

interface ExcelFilterModalProps {
  mode: ExcelModalMode;
  /** Dataset lengkap untuk menyusun opsi filter dinamis */
  dataset: any[];
  isOpen: boolean;
  onClose: () => void;
  onExport: (filters: ExcelFilterState) => void;
  onDownloadTemplate: () => void;
  todayJkt: string;
}

const BULAN_NAMA = [
  "Januari","Februari","Maret","April","Mei","Juni",
  "Juli","Agustus","September","Oktober","November","Desember",
];

const INIT_FILTER: ExcelFilterState = {
  year: "all", month: "all", week: "all", tanggal: "all",
  kategori: "all", station: "all", status: "all", shift: "all",
};

export function ExcelFilterModal({
  mode,
  dataset,
  isOpen,
  onClose,
  onExport,
  onDownloadTemplate,
  todayJkt,
}: ExcelFilterModalProps) {
  const [filters, setFilters] = useState<ExcelFilterState>(INIT_FILTER);

  // Reset ke "all" setiap kali modal dibuka
  useEffect(() => {
    if (isOpen) setFilters(INIT_FILTER);
  }, [isOpen]);

  // ── Opsi dinamis dari dataset ──────────────────────────────────
  const yearOptions = useMemo(() => {
    const s = new Set<string>();
    dataset.forEach((x) => { if (x.tanggal) s.add(x.tanggal.slice(0, 4)); });
    return Array.from(s).sort().reverse();
  }, [dataset]);

  const monthOptions = useMemo(() => {
    if (filters.year === "all") return [];
    const s = new Set<number>();
    dataset.forEach((x) => {
      if (!x.tanggal) return;
      const d = new Date(x.tanggal + "T00:00:00");
      if (d.getFullYear() !== parseInt(filters.year)) return;
      s.add(d.getMonth() + 1);
    });
    return Array.from(s).sort((a, b) => a - b);
  }, [dataset, filters.year]);

  const weekOptions = useMemo(() => {
    const s = new Set<number>();
    dataset.forEach((x) => {
      if (!x.tanggal) return;
      const d = new Date(x.tanggal + "T00:00:00");
      if (filters.year !== "all" && d.getFullYear() !== parseInt(filters.year)) return;
      if (filters.month !== "all" && d.getMonth() + 1 !== parseInt(filters.month)) return;
      s.add(getWeekPabrik(x.tanggal));
    });
    return Array.from(s).sort((a, b) => a - b);
  }, [dataset, filters.year, filters.month]);

  const tanggalOptions = useMemo(() => {
    const s = new Set<string>();
    dataset.forEach((x) => {
      if (!x.tanggal) return;
      const d = new Date(x.tanggal + "T00:00:00");
      if (filters.year !== "all" && d.getFullYear() !== parseInt(filters.year)) return;
      if (filters.month !== "all" && d.getMonth() + 1 !== parseInt(filters.month)) return;
      if (filters.week !== "all" && getWeekPabrik(x.tanggal) !== parseInt(filters.week)) return;
      s.add(x.tanggal);
    });
    return Array.from(s).sort().reverse();
  }, [dataset, filters.year, filters.month, filters.week]);

  // Hitung preview jumlah data yang akan dieksport
  const previewCount = useMemo(() => {
    return dataset.filter((x) => {
      if (filters.year !== "all") {
        const d = new Date(x.tanggal + "T00:00:00");
        if (d.getFullYear() !== parseInt(filters.year)) return false;
      }
      if (filters.month !== "all") {
        const d = new Date(x.tanggal + "T00:00:00");
        if (d.getMonth() + 1 !== parseInt(filters.month)) return false;
      }
      if (filters.week !== "all" && getWeekPabrik(x.tanggal) !== parseInt(filters.week)) return false;
      if (filters.tanggal !== "all" && x.tanggal !== filters.tanggal) return false;
      if (filters.kategori !== "all" && x.category !== filters.kategori) return false;
      if (filters.station !== "all" && x.stationKey !== filters.station) return false;
      if (
        filters.status !== "all" &&
        x.status !== filters.status &&
        !(filters.status === "Out Spec" && x.status === "Perlu Tinjauan")
      ) {
        return false;
      }
      if (filters.shift !== "all" && String(x.shift) !== filters.shift) return false;
      return true;
    }).length;
  }, [dataset, filters]);

  const set = (key: keyof ExcelFilterState) => (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setFilters((prev) => {
      const next = { ...prev, [key]: val };
      // Cascading reset
      if (key === "year")  { next.month = "all"; next.week = "all"; next.tanggal = "all"; }
      if (key === "month") { next.week = "all"; next.tanggal = "all"; }
      if (key === "week")  { next.tanggal = "all"; }
      return next;
    });
  };

  if (!isOpen) return null;

  const handleAction = () => {
    if (mode === "export") {
      onExport(filters);
    } else {
      onDownloadTemplate();
    }
    onClose();
  };

  const handleReset = () => setFilters(INIT_FILTER);

  const stationOptions = MASTER_STATION_DATA.filter((s) =>
    filters.kategori === "all" ? true : s.kategori === filters.kategori
  );

  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 9999,
        background: "rgba(0,0,0,0.55)", display: "flex",
        alignItems: "center", justifyContent: "center",
        backdropFilter: "blur(3px)",
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        style={{
          background: "var(--card-bg, #fff)",
          borderRadius: 12,
          boxShadow: "0 8px 40px rgba(0,0,0,0.28)",
          width: "min(560px, 95vw)",
          maxHeight: "90vh",
          overflow: "auto",
          padding: "24px 28px 20px",
          fontFamily: "inherit",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
          <span style={{ fontSize: 22 }}>{mode === "export" ? "📤" : "📋"}</span>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, color: "var(--text-primary, #1e293b)" }}>
              {mode === "export" ? "Export Data ke Excel" : "Download Template Excel"}
            </div>
            <div style={{ fontSize: 11, color: "var(--text-muted, #64748b)", marginTop: 2 }}>
              {mode === "export"
                ? "Pilih filter data yang ingin diekspor"
                : "Template sudah berisi dropdown sesuai pilihan filter di bawah"}
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              marginLeft: "auto", background: "none", border: "none",
              fontSize: 18, cursor: "pointer", color: "var(--text-muted, #94a3b8)",
              lineHeight: 1, padding: "2px 6px",
            }}
          >✕</button>
        </div>

        {/* Filter grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "12px 16px",
            marginBottom: 16,
          }}
        >
          {/* Tahun */}
          <FilterRow label="📅 Tahun">
            <select value={filters.year} onChange={set("year")}>
              <option value="all">Semua Tahun</option>
              {yearOptions.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </FilterRow>

          {/* Bulan */}
          <FilterRow label="📅 Bulan">
            <select value={filters.month} onChange={set("month")} disabled={filters.year === "all"}>
              <option value="all">Semua Bulan</option>
              {monthOptions.map((m) => (
                <option key={m} value={String(m)}>{BULAN_NAMA[m - 1]}</option>
              ))}
            </select>
          </FilterRow>

          {/* Week */}
          <FilterRow label="📅 Week">
            <select value={filters.week} onChange={set("week")}>
              <option value="all">Semua Week</option>
              {weekOptions.map((w) => (
                <option key={w} value={String(w)}>Week {w}</option>
              ))}
            </select>
          </FilterRow>

          {/* Tanggal */}
          <FilterRow label="📅 Tanggal">
            <select value={filters.tanggal} onChange={set("tanggal")}>
              <option value="all">Semua Tanggal</option>
              {tanggalOptions.map((d) => (
                <option key={d} value={d}>
                  {d === todayJkt ? `⚡ ${d} (Hari Ini)` : d}
                </option>
              ))}
            </select>
          </FilterRow>

          {/* Kategori */}
          <FilterRow label="🏷️ Kategori">
            <select value={filters.kategori} onChange={set("kategori")}>
              <option value="all">CIP &amp; COP</option>
              <option value="CIP">CIP saja</option>
              <option value="COP">COP saja</option>
            </select>
          </FilterRow>

          {/* Station */}
          <FilterRow label="🏭 Station Mesin">
            <select value={filters.station} onChange={set("station")}>
              <option value="all">Semua Station</option>
              {stationOptions.map((s) => (
                <option key={s.id} value={s.id}>{s.nama}</option>
              ))}
            </select>
          </FilterRow>

          {/* Status TPC */}
          <FilterRow label="✅ Status TPC">
            <select value={filters.status} onChange={set("status")}>
              <option value="all">Semua Status</option>
              <option value="In Spec">In Spec ✅</option>
              <option value="Out Spec">Out Spec ❌</option>
            </select>
          </FilterRow>

          {/* Shift */}
          <FilterRow label="⏱️ Shift">
            <select value={filters.shift} onChange={set("shift")}>
              <option value="all">Semua Shift</option>
              <option value="1">Shift 1</option>
              <option value="2">Shift 2</option>
              <option value="3">Shift 3</option>
            </select>
          </FilterRow>
        </div>

        {/* Preview count (hanya mode export) */}
        {mode === "export" && (
          <div
            style={{
              background: "var(--bg-secondary, #f1f5f9)",
              borderRadius: 8,
              padding: "10px 14px",
              marginBottom: 16,
              fontSize: 12,
              color: "var(--text-secondary, #475569)",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span style={{ fontSize: 16 }}>📊</span>
            <span>
              <b style={{ color: previewCount > 0 ? "#059669" : "#dc2626", fontSize: 14 }}>
                {previewCount}
              </b>{" "}
              baris data akan diekspor
              {previewCount === 0 && (
                <span style={{ color: "#dc2626" }}> — ubah filter agar ada data</span>
              )}
            </span>
            {filters.year !== "all" || filters.month !== "all" || filters.week !== "all" ||
             filters.tanggal !== "all" || filters.kategori !== "all" || filters.station !== "all" ||
             filters.status !== "all" || filters.shift !== "all" ? (
              <button
                onClick={handleReset}
                style={{
                  marginLeft: "auto",
                  fontSize: 11,
                  background: "none",
                  border: "1px solid #cbd5e1",
                  borderRadius: 5,
                  padding: "3px 8px",
                  cursor: "pointer",
                  color: "#64748b",
                }}
              >
                Reset Filter
              </button>
            ) : null}
          </div>
        )}

        {/* Tombol aksi */}
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <button
            onClick={onClose}
            style={{
              padding: "8px 18px", borderRadius: 7, fontSize: 13, cursor: "pointer",
              background: "var(--bg-secondary, #f1f5f9)",
              border: "1px solid var(--border-color, #e2e8f0)",
              color: "var(--text-secondary, #475569)",
              fontWeight: 500,
            }}
          >
            Batal
          </button>
          <button
            onClick={handleAction}
            disabled={mode === "export" && previewCount === 0}
            style={{
              padding: "8px 22px", borderRadius: 7, fontSize: 13, cursor: mode === "export" && previewCount === 0 ? "not-allowed" : "pointer",
              background: mode === "export" && previewCount === 0 ? "#94a3b8" : "#0f172a",
              border: "none",
              color: "#fff",
              fontWeight: 600,
              display: "flex", alignItems: "center", gap: 6,
            }}
          >
            <span>{mode === "export" ? "📤" : "📋"}</span>
            <span>{mode === "export" ? "Export Excel" : "Download Template"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/** Sub-komponen baris filter kecil */
function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label
        style={{
          display: "block",
          fontSize: 11,
          fontWeight: 600,
          color: "var(--text-muted, #64748b)",
          marginBottom: 5,
          textTransform: "uppercase",
          letterSpacing: "0.04em",
        }}
      >
        {label}
      </label>
      <div
        style={{
          display: "block",
        }}
      >
        {React.cloneElement(children as React.ReactElement<any>, {
          style: {
            width: "100%",
            padding: "7px 10px",
            borderRadius: 7,
            border: "1px solid var(--border-color, #e2e8f0)",
            background: "var(--input-bg, #f8fafc)",
            color: "var(--text-primary, #1e293b)",
            fontSize: 12,
            outline: "none",
            cursor: "pointer",
          },
        })}
      </div>
    </div>
  );
}
