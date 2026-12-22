"use client";

import React from "react";

interface SubnavProps {
  activeTab: "overview" | "matrix" | "lampiran";
  onSwitchTab: (tab: "overview" | "matrix" | "lampiran") => void;
  onDownloadOverview?: () => void;
  isDownloadingOverview?: boolean;
}

export function Subnav({
  activeTab,
  onSwitchTab,
  onDownloadOverview,
  isDownloadingOverview,
}: SubnavProps) {
  return (
    <nav className="pbi-subnav">
      <div className="tab-pills">
        <button
          className={`tab-pill ${activeTab === "overview" ? "active" : ""}`}
          onClick={() => onSwitchTab("overview")}
        >
          📊 Executive Overview
        </button>
        <button
          className={`tab-pill ${activeTab === "matrix" ? "active" : ""}`}
          onClick={() => onSwitchTab("matrix")}
        >
          📋 Matriks Kontrol Sanitasi
        </button>
        <button
          className={`tab-pill ${activeTab === "lampiran" ? "active" : ""}`}
          onClick={() => onSwitchTab("lampiran")}
        >
          📖 Master Lampiran (CIP, COP &amp; SOP 4T)
        </button>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          marginLeft: "auto",
          flexWrap: "wrap",
        }}
      >
        {activeTab === "overview" && onDownloadOverview && (
          <button
            type="button"
            onClick={onDownloadOverview}
            disabled={isDownloadingOverview}
            title="Unduh seluruh tampilan Executive Overview (tanpa tabel matriks) sebagai gambar JPG untuk laporan"
            style={{
              padding: "3px 10px",
              fontSize: "11px",
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              gap: "5px",
              background: isDownloadingOverview ? "#475569" : "#0284c7",
              color: "#ffffff",
              border: "1px solid rgba(255, 255, 255, 0.2)",
              borderRadius: "4px",
              cursor: isDownloadingOverview ? "not-allowed" : "pointer",
              boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
              transition: "background 0.15s ease",
            }}
          >
            <span>{isDownloadingOverview ? "⏳" : "⬇️"}</span>
            <span>{isDownloadingOverview ? "Memproses..." : "Unduh"}</span>
          </button>
        )}
      </div>
    </nav>
  );
}
