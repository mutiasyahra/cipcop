"use client";

import React, { useState, useRef, useEffect } from "react";

interface SlicerRibbonProps {
  year: string[];
  onYearChange: (y: string[]) => void;
  month: string[];
  onMonthChange: (m: string[]) => void;
  week: string[];
  weekOptions: Array<{ value: string; label: string }>;
  onWeekChange: (w: string[]) => void;
  date: string;
  dateOptions: Array<{ value: string; label: string }>;
  onDateChange: (d: string) => void;
  periodic: string;
  onSetPeriodic: (p: string) => void;
  category: string;
  onCategoryChange: (c: string) => void;
  line: string;
  onLineChange: (l: string) => void;
  product: string[];
  productOptions: string[];
  onProductChange: (p: string[]) => void;
  shift: string[];
  onShiftChange: (s: string[]) => void;
  status: string;
  onStatusChange: (s: string) => void;
  onResetFilters: () => void;
  countBadgeText: string;
}

// ── Multi-Select Dropdown (checkbox list) ──────────────────────────────────────
export function MultiSelectDropdown({
  options,
  selected,
  onChange,
  placeholder,
  minWidth = "130px",
}: {
  options: Array<{ value: string; label: string; group?: string }>;
  selected: string[];
  onChange: (vals: string[]) => void;
  placeholder: string;
  minWidth?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const toggle = (val: string) => {
    if (selected.includes(val)) onChange(selected.filter((v) => v !== val));
    else onChange([...selected, val]);
  };

  const displayText =
    selected.length === 0
      ? placeholder
      : selected.length === 1
      ? options.find((o) => o.value === selected[0])?.label ?? selected[0]
      : `${selected.length} terpilih`;

  return (
    <div ref={ref} style={{ position: "relative", display: "inline-block" }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="slicer-select"
        style={{
          minWidth,
          textAlign: "left",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "4px",
          border: selected.length > 0 ? "1px solid var(--pbi-blue)" : undefined,
          background: selected.length > 0 ? "rgba(2,132,199,0.07)" : undefined,
          color: selected.length > 0 ? "var(--pbi-blue)" : undefined,
          fontWeight: selected.length > 0 ? 700 : undefined,
        }}
      >
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {displayText}
        </span>
        <span style={{ fontSize: "9px", flexShrink: 0 }}>{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            zIndex: 9999,
            background: "var(--card-bg, #fff)",
            border: "1px solid var(--card-border, #e2e8f0)",
            borderRadius: "6px",
            boxShadow: "0 4px 16px rgba(0,0,0,0.15)",
            minWidth: "160px",
            maxHeight: "220px",
            overflowY: "auto",
            padding: "4px 0",
          }}
        >
          <div
            style={{
              padding: "4px 10px",
              borderBottom: "1px solid var(--card-border, #e2e8f0)",
              display: "flex",
              gap: "6px",
            }}
          >
            <button
              type="button"
              onClick={() => onChange(options.map((o) => o.value))}
              style={{
                fontSize: "10px", fontWeight: 700, border: "none", background: "none",
                color: "var(--pbi-blue)", cursor: "pointer", padding: 0, textDecoration: "underline",
              }}
            >
              Pilih Semua
            </button>
            <span style={{ color: "var(--text-muted)" }}>|</span>
            <button
              type="button"
              onClick={() => onChange([])}
              style={{
                fontSize: "10px", fontWeight: 700, border: "none", background: "none",
                color: "#e11d48", cursor: "pointer", padding: 0, textDecoration: "underline",
              }}
            >
              Kosongkan
            </button>
          </div>
          {options.map((opt, index) => (
            <React.Fragment key={opt.value}>
              {opt.group && opt.group !== options[index - 1]?.group && (
                <div
                  style={{
                    padding: "6px 10px 3px",
                    fontSize: "10px",
                    fontWeight: 700,
                    color: "var(--text-muted)",
                    borderTop: index > 0 ? "1px solid var(--card-border, #e2e8f0)" : undefined,
                  }}
                >
                  {opt.group}
                </div>
              )}
              <label
                style={{
                  display: "flex", alignItems: "center", gap: "6px",
                  padding: "4px 10px", cursor: "pointer", fontSize: "11px",
                  background: selected.includes(opt.value) ? "rgba(2,132,199,0.07)" : undefined,
                  fontWeight: selected.includes(opt.value) ? 700 : undefined,
                }}
              >
                <input
                  type="checkbox"
                  checked={selected.includes(opt.value)}
                  onChange={() => toggle(opt.value)}
                  style={{ cursor: "pointer", width: "13px", height: "13px", flexShrink: 0 }}
                />
                {opt.label}
              </label>
            </React.Fragment>
          ))}
          {options.length === 0 && (
            <div style={{ padding: "8px 10px", color: "var(--text-muted)", fontSize: "10px" }}>
              Tidak ada pilihan
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const YEAR_OPTIONS = [
  { value: "2024", label: "2024" },
  { value: "2025", label: "2025" },
  { value: "2026", label: "2026" },
];

const MONTH_OPTIONS = [
  { value: "1", label: "Januari" },
  { value: "2", label: "Februari" },
  { value: "3", label: "Maret" },
  { value: "4", label: "April" },
  { value: "5", label: "Mei" },
  { value: "6", label: "Juni" },
  { value: "7", label: "Juli" },
  { value: "8", label: "Agustus" },
  { value: "9", label: "September" },
  { value: "10", label: "Oktober" },
  { value: "11", label: "November" },
  { value: "12", label: "Desember" },
];

const SHIFT_OPTIONS = [
  { value: "1", label: "Shift 1" },
  { value: "2", label: "Shift 2" },
  { value: "3", label: "Shift 3" },
];

export function SlicerRibbon({
  year,
  onYearChange,
  month,
  onMonthChange,
  week,
  weekOptions,
  onWeekChange,
  date,
  dateOptions,
  onDateChange,
  periodic,
  onSetPeriodic,
  category,
  onCategoryChange,
  line,
  onLineChange,
  product,
  productOptions,
  onProductChange,
  shift,
  onShiftChange,
  status,
  onStatusChange,
  onResetFilters,
  countBadgeText,
}: SlicerRibbonProps) {
  const productOpts = productOptions.map((p) => ({ value: p, label: p }));

  return (
    <section className="slicer-ribbon" id="mainFilterRibbon">
      <div
        className="slicer-group"
        style={{
          flexWrap: "wrap",
          gap: "4px",
          width: "100%",
          borderBottom: "1px solid var(--card-border)",
          paddingBottom: "5px",
          marginBottom: "4px",
        }}
      >
        {/* Tahun */}
        <div className="slicer-item">
          <span className="slicer-label">📅 Tahun:</span>
          <MultiSelectDropdown
            options={YEAR_OPTIONS}
            selected={year}
            onChange={onYearChange}
            placeholder="Semua Tahun"
            minWidth="120px"
          />
        </div>

        <span className="slicer-sep"></span>

        {/* Bulan */}
        <div className="slicer-item">
          <span className="slicer-label">📆 Bulan:</span>
          <MultiSelectDropdown
            options={MONTH_OPTIONS}
            selected={month}
            onChange={onMonthChange}
            placeholder="Semua Bulan"
            minWidth="120px"
          />
        </div>

        <span className="slicer-sep"></span>

        {/* Week */}
        <div className="slicer-item">
          <span className="slicer-label">🗓️ Week:</span>
          <MultiSelectDropdown
            options={weekOptions}
            selected={week}
            onChange={onWeekChange}
            placeholder="Semua Week"
            minWidth="120px"
          />
        </div>

        <span className="slicer-sep"></span>

        {/* Tanggal */}
        <div className="slicer-item">
          <span className="slicer-label">📌 Tanggal:</span>
          <select
            id="slicerDate"
            className="slicer-select"
            value={date}
            onChange={(e) => onDateChange(e.target.value)}
            style={{ minWidth: "130px" }}
          >
            <option value="all">Semua Tanggal</option>
            {dateOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* HIDDEN - Filter Periodic disembunyikan sementara karena semua data saat ini berbasis Batch. Uncomment jika ada update Week/Month. */}
        {false && (
          <>
            <span className="slicer-label">⏳ Periodic:</span>
            <button
              className={`slicer-btn ${periodic === "all" ? "active" : ""}`}
              data-period="all"
              onClick={() => onSetPeriodic("all")}
            >
              Semua
            </button>
            <button
              className={`slicer-btn ${periodic === "Batch" ? "active" : ""}`}
              data-period="Batch"
              onClick={() => onSetPeriodic("Batch")}
            >
              Batch
            </button>
          </>
        )}

        <span className="slicer-sep"></span>

        {/* Kategori */}
        <div className="slicer-item">
          <span className="slicer-label">⚙️ Kategori:</span>
          <select
            id="slicerCategory"
            className="slicer-select"
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
          >
            <option value="all">CIP &amp; COP</option>
            <option value="CIP">CIP</option>
            <option value="COP">COP</option>
          </select>
        </div>

        <span className="slicer-sep"></span>

        {/* Line */}
        <div className="slicer-item">
          <span className="slicer-label">🏭 Line:</span>
          <select
            id="slicerLine"
            className="slicer-select"
            value={line}
            onChange={(e) => onLineChange(e.target.value)}
            style={{
              minWidth: "120px",
              border: line !== "all" ? "1px solid var(--pbi-blue)" : undefined,
              background: line !== "all" ? "rgba(2,132,199,0.07)" : undefined,
              color: line !== "all" ? "var(--pbi-blue)" : undefined,
              fontWeight: line !== "all" ? 700 : undefined,
            }}
          >
            <option value="all">Semua Line</option>
            <option value="Line Alpha">Line Alpha</option>
            <option value="Line Beta">Line Beta</option>
            <option value="Line Gamma">Line Gamma</option>
          </select>
        </div>

        <span className="slicer-sep"></span>

        {/* Produk */}
        <div className="slicer-item">
          <span className="slicer-label">🍦 Produk:</span>
          <MultiSelectDropdown
            options={productOpts}
            selected={product}
            onChange={onProductChange}
            placeholder="Semua Produk"
            minWidth="150px"
          />
        </div>

        <span className="slicer-sep"></span>

        {/* Shift */}
        <div className="slicer-item">
          <span className="slicer-label">⏱️ Shift:</span>
          <MultiSelectDropdown
            options={SHIFT_OPTIONS}
            selected={shift}
            onChange={onShiftChange}
            placeholder="Semua Shift"
            minWidth="120px"
          />
        </div>

        <span className="slicer-sep"></span>

        {/* Status */}
        <div className="slicer-item">
          <span className="slicer-label">🎯 Status:</span>
          <select
            id="slicerStatus"
            className="slicer-select"
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
          >
            <option value="all">Semua Status</option>
            <option value="In Spec">✅ In Spec (Sesuai Standar)</option>
            <option value="Out Spec">🔴 Out Spec (Melebihi Standar)</option>
            <option value="In Spec:std100">✅ In Spec ≤100 CFU/mL (CIP)</option>
            <option value="In Spec:std200">✅ In Spec ≤200 CFU/swab (COP Khusus)</option>
          </select>
        </div>

        {/* Reset & Badge */}
        <div className="slicer-item">
          <button
            className="slicer-btn"
            onClick={onResetFilters}
            title="Reset semua filter"
            style={{
              marginLeft: "4px",
              color: "var(--color-out-spec)",
              borderColor: "var(--color-out-spec)",
            }}
          >
            ↺ Reset
          </button>
          <span
            id="filterCountBadge"
            style={{
              fontSize: "10px",
              color: "var(--text-muted)",
              fontWeight: 700,
              whiteSpace: "nowrap",
              padding: "2px 6px",
              background: "var(--card-header)",
              borderRadius: "3px",
              border: "1px solid var(--card-border)",
            }}
          >
            {countBadgeText}
          </span>
        </div>
      </div>
    </section>
  );
}
