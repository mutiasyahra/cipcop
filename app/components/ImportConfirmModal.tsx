"use client";

import React from "react";

export interface ImportPreviewData {
  totalRows: number;
  validCount: number;
  invalidCount: number;
  invalidRows?: Array<{ rowNum: number; alasan: string }>;
  validRows?: any[];
}

interface ImportConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading: boolean;
  preview: ImportPreviewData | null;
}

export function ImportConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  loading,
  preview,
}: ImportConfirmModalProps) {
  if (!isOpen || !preview) return null;

  const { totalRows, validCount, invalidCount, invalidRows = [] } = preview;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 99998,
        background: "rgba(0, 0, 0, 0.65)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div
        style={{
          background: "var(--card-bg, #ffffff)",
          color: "var(--text-main, #0f172a)",
          borderRadius: "16px",
          border: "1px solid var(--card-border, #e2e8f0)",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.4)",
          width: "min(560px, 95vw)",
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "18px 22px",
            borderBottom: "1px solid var(--card-border, #e2e8f0)",
            background: "var(--table-header-bg, #f8fafc)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                background: "rgba(0, 45, 85, 0.08)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "18px",
              }}
            >
              📥
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 800, color: "var(--text-main, #0f172a)" }}>
                Konfirmasi Import Data Sanitasi
              </h3>
              <p style={{ margin: "2px 0 0 0", fontSize: "11px", color: "var(--text-muted, #64748b)" }}>
                Hasil validasi file Excel Line Alpha
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            style={{
              background: "none",
              border: "none",
              fontSize: "16px",
              cursor: "pointer",
              color: "var(--text-muted, #64748b)",
              padding: "4px 8px",
              borderRadius: "6px",
            }}
          >
            ✕
          </button>
        </div>

        {/* Body Content */}
        <div style={{ padding: "20px 22px", overflowY: "auto", flex: 1 }}>
          {/* Summary Cards Grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "10px",
              marginBottom: "16px",
            }}
          >
            <div
              style={{
                background: "var(--table-header-bg, #f8fafc)",
                border: "1px solid var(--card-border, #e2e8f0)",
                borderRadius: "10px",
                padding: "10px",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "10px", fontWeight: 700, color: "var(--text-muted, #64748b)" }}>
                TOTAL BARIS
              </div>
              <div style={{ fontSize: "18px", fontWeight: 800, marginTop: "2px" }}>{totalRows}</div>
            </div>

            <div
              style={{
                background: "rgba(16, 185, 129, 0.08)",
                border: "1px solid rgba(16, 185, 129, 0.25)",
                borderRadius: "10px",
                padding: "10px",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "10px", fontWeight: 700, color: "#059669" }}>
                BARIS VALID
              </div>
              <div style={{ fontSize: "18px", fontWeight: 800, color: "#059669", marginTop: "2px" }}>
                {validCount}
              </div>
            </div>

            <div
              style={{
                background: invalidCount > 0 ? "rgba(239, 68, 68, 0.08)" : "var(--table-header-bg, #f8fafc)",
                border: invalidCount > 0 ? "1px solid rgba(239, 68, 68, 0.25)" : "1px solid var(--card-border, #e2e8f0)",
                borderRadius: "10px",
                padding: "10px",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  color: invalidCount > 0 ? "#dc2626" : "var(--text-muted, #64748b)",
                }}
              >
                DITOLAK
              </div>
              <div
                style={{
                  fontSize: "18px",
                  fontWeight: 800,
                  color: invalidCount > 0 ? "#dc2626" : "var(--text-muted, #64748b)",
                  marginTop: "2px",
                }}
              >
                {invalidCount}
              </div>
            </div>
          </div>

          {/* Warning if any rows are invalid */}
          {invalidCount > 0 && (
            <div
              style={{
                background: "rgba(245, 158, 11, 0.08)",
                border: "1px solid rgba(245, 158, 11, 0.3)",
                borderRadius: "10px",
                padding: "12px 14px",
                marginBottom: "16px",
              }}
            >
              <div
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  color: "#b45309",
                  marginBottom: "6px",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <span>⚠️</span> Terdapat {invalidCount} baris yang tidak memenuhi standar validasi:
              </div>
              <div
                style={{
                  maxHeight: "130px",
                  overflowY: "auto",
                  fontSize: "11px",
                  color: "#78350f",
                  lineHeight: 1.5,
                  paddingLeft: "10px",
                }}
              >
                {invalidRows.map((item, idx) => (
                  <div key={idx} style={{ marginBottom: "3px" }}>
                    • <strong>Baris {item.rowNum}:</strong> {item.alasan}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Validation Notice or Confirmation Prompt */}
          {validCount === 0 ? (
            <div
              style={{
                background: "rgba(239, 68, 68, 0.08)",
                border: "1px solid rgba(239, 68, 68, 0.25)",
                borderRadius: "10px",
                padding: "14px",
                color: "#b91c1c",
                fontSize: "12px",
                lineHeight: 1.5,
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "20px", marginBottom: "4px" }}>❌</div>
              <strong>Tidak ada baris data yang valid untuk disimpan.</strong>
              <div style={{ marginTop: "4px", fontSize: "11px", color: "var(--text-muted)" }}>
                Silakan perbaiki file Excel Anda sesuai petunjuk pada template resmi lalu unggah ulang.
              </div>
            </div>
          ) : (
            <div
              style={{
                background: "rgba(0, 45, 85, 0.04)",
                border: "1px solid rgba(0, 45, 85, 0.12)",
                borderRadius: "10px",
                padding: "12px 14px",
                fontSize: "12px",
                color: "var(--text-main, #0f172a)",
                lineHeight: 1.5,
              }}
            >
              ℹ️ Anda akan menyimpan <strong>{validCount} baris data sanitasi</strong> ke database sistem CIP/COP Line Alpha. Data yang tersimpan akan langsung diperbarui di grafik dan matriks kontrol.
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "10px",
            padding: "14px 22px",
            borderTop: "1px solid var(--card-border, #e2e8f0)",
            background: "var(--table-header-bg, #f8fafc)",
          }}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              border: "1px solid var(--card-border, #cbd5e1)",
              background: "#ffffff",
              color: "var(--text-main, #334155)",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {validCount === 0 ? "Tutup" : "Batalkan"}
          </button>

          {validCount > 0 && (
            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              style={{
                padding: "8px 18px",
                borderRadius: "8px",
                border: "none",
                background: loading ? "#64748b" : "#002D55",
                color: "#ffffff",
                fontSize: "12px",
                fontWeight: 700,
                cursor: loading ? "not-allowed" : "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                boxShadow: "0 2px 6px rgba(0, 45, 85, 0.25)",
              }}
            >
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm" /> Menyimpan Data...
                </>
              ) : (
                <>
                  <span>💾</span> Simpan {validCount} Baris ke Database
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
