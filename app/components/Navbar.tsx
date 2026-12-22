"use client";

import React, { useRef } from "react";

interface NavbarProps {
  isMounted?: boolean;
  liveClockDisplay: string;
  dbStatus?: string;
  isAdmin?: boolean;
  adminName?: string;
  onOpenLoginModal?: () => void;
  onLogout?: () => void;
  onExcelImport: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onDownloadTemplate: () => void;
  onExportExcel: () => void;
  onOpenInputModal: () => void;
  onToggleTheme: () => void;
  onToggleFullScreen: () => void;
}

export function Navbar({
  isMounted = true,
  liveClockDisplay,
  dbStatus,
  isAdmin = false,
  adminName,
  onOpenLoginModal,
  onLogout,
  onExcelImport,
  onDownloadTemplate,
  onExportExcel,
  onOpenInputModal,
  onToggleTheme,
  onToggleFullScreen,
}: NavbarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <header className="pbi-navbar">
      <div className="brand-section">
        <div className="brand-logo">CIP/COP ANALYTICS</div>
        <span className="brand-divider">|</span>
        <div className="dashboard-title-text">
          Sanitation &amp; Cleaning Control Executive Dashboard
        </div>
      </div>

      <div className="navbar-actions">
        {/* Mode Status & Admin Login (Poin 20) */}
        {isMounted && isAdmin ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              background: "rgba(16, 185, 129, 0.15)",
              border: "1px solid rgba(16, 185, 129, 0.35)",
              borderRadius: "4px",
              padding: "3px 8px",
              fontSize: "11px",
              fontWeight: 600,
              color: "#10b981",
            }}
          >
            <span>🛡️</span>
            <span>{adminName || "Admin"}</span>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                style={{
                  background: "none",
                  border: "none",
                  color: "#ef4444",
                  cursor: "pointer",
                  fontSize: "11px",
                  marginLeft: "4px",
                  padding: "0 2px",
                  fontWeight: 700,
                  textDecoration: "underline",
                }}
                title="Keluar dari mode admin"
              >
                Logout
              </button>
            )}
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            {onOpenLoginModal && (
              <button
                type="button"
                className="nav-btn primary"
                onClick={onOpenLoginModal}
                style={{
                  padding: "4px 10px",
                  fontSize: "11px",
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
                title="Masuk sebagai admin untuk mengedit, menambah, atau menghapus data"
              >
                🔐 Login Admin
              </button>
            )}
          </div>
        )}

        {dbStatus && (
          <div
            id="dbStatusBar"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              background: "rgba(16, 185, 129, 0.12)",
              border: "1px solid rgba(16, 185, 129, 0.35)",
              borderRadius: "4px",
              padding: "3px 9px",
              fontSize: "11px",
              fontWeight: 600,
              color: "#10b981",
              whiteSpace: "nowrap",
            }}
            title="Status koneksi database MySQL aktif"
          >
            <span
              style={{
                display: "inline-block",
                width: "8px",
                height: "8px",
                borderRadius: "50%",
                background: "#10b981",
                boxShadow: "0 0 6px #10b981",
              }}
            />
            <span>{dbStatus}</span>
          </div>
        )}

        <div className="clock-badge" id="liveClockDisplay">
          {liveClockDisplay}
        </div>

        {/* Excel Action Buttons */}
        <input
          type="file"
          id="excelFileInput"
          ref={fileInputRef}
          accept=".xlsx, .xls, .csv"
          style={{ display: "none" }}
          onChange={onExcelImport}
        />
        {isMounted && isAdmin && (
          <>
            <button
              className="nav-btn excel"
              onClick={() => fileInputRef.current?.click()}
              title="Input / Import Data Langsung dari File Excel (.xlsx, .csv)"
            >
              📥
            </button>
            <button
              className="nav-btn"
              onClick={onDownloadTemplate}
              title="Unduh Template Format Input Excel Line Alpha"
            >
              📋
            </button>
            <button
              className="nav-btn"
              onClick={onExportExcel}
              title="Ekspor Seluruh Matriks ke File Excel"
            >
              📤
            </button>
            <button
              className="nav-btn primary"
              id="btnOpenInputModal"
              onClick={onOpenInputModal}
              title="Tambah Data Sanitasi Baru"
            >
              ➕
            </button>
          </>
        )}
        <button className="nav-btn" onClick={onToggleFullScreen}>
          ⛶
        </button>
      </div>
    </header>
  );
}
