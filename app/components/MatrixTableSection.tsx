"use client";

/**
 * app/components/MatrixTableSection.tsx
 * Matriks Kontrol Sanitasi:
 * - Kolom Before tepat sebelum Result (After) dengan indikator pensil bila diisi manual (Poin 10).
 * - Tidak ada kolom atau input Waktu dan Durasi (Poin 1 & 6).
 * - No Batch dipertahankan (Poin 6).
 * - Edit modal: Periodic bebas diganti, Before manual / kembali ke otomatis (Poin 8 & 23).
 * - Hak akses Admin: Tombol Edit/Delete dan Floating Action Bar hanya tampil saat mode Edit (isAdmin=true) tanpa merusak layout (Poin 20 & 23).
 * - Hapus seluruh pemakaian ADMIN_KEY; otorisasi menggunakan sesi Admin (Poin 21).
 */

import React, { useState, useMemo, useEffect } from "react";
import { SanitasiRecord, STATION_MASTER } from "../data";

interface MatrixTableSectionProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onResetSearch: () => void;
  recordCountText: string;
  filteredRecords: SanitasiRecord[];
  isAdmin?: boolean;
  onDeleteRecord?: (id: number) => Promise<void>;
  onBulkDeleteRecords?: (ids: number[]) => Promise<void>;
  onEditRecord?: (id: number, patch: any) => Promise<void>;
  onOpenInputModal?: () => void;
  onDeleteAllRecords?: () => Promise<void>;
}

export function MatrixTableSection({
  searchQuery,
  onSearchChange,
  onResetSearch,
  recordCountText,
  filteredRecords,
  isAdmin = false,
  onDeleteRecord,
  onBulkDeleteRecords,
  onEditRecord,
  onOpenInputModal,
  onDeleteAllRecords,
}: MatrixTableSectionProps) {
  // Pagination state (default 25 baris per halaman, tersimpan saat refresh)
  const [currentPage, setCurrentPage] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("cip_cop_matrix_page");
      const p = saved ? parseInt(saved, 10) : 1;
      return !isNaN(p) && p > 0 ? p : 1;
    }
    return 1;
  });

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    if (typeof window !== "undefined") {
      localStorage.setItem("cip_cop_matrix_page", String(page));
    }
  };
  const pageSize = 25;
  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pagedRecords = filteredRecords.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  // Multi-Selection State (Set of record IDs)
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // Modal Edit State
  const [editItem, setEditItem] = useState<SanitasiRecord | null>(null);
  const [editForm, setEditForm] = useState({
    product: "",
    batchId: "",
    periodic: "Batch",
    beforeManual: "",
    resultTpc: "",
    statusFg: "Good",
    pic: "",
    spv: "",
  });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Modal Delete State (Single, Bulk, or All)
  const [deleteData, setDeleteData] = useState<{
    isOpen: boolean;
    isBulk: boolean;
    isAll?: boolean;
    ids: number[];
    previewItems: SanitasiRecord[];
    loading: boolean;
    error: string | null;
  }>({
    isOpen: false,
    isBulk: false,
    isAll: false,
    ids: [],
    previewItems: [],
    loading: false,
    error: null,
  });

  // ── Helper ID Record ──
  const getRecId = (item: SanitasiRecord): number => {
    return Number((item as any).id || item.no || 0);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && deleteData.isOpen && !deleteData.loading) {
        setDeleteData((prev) => ({ ...prev, isOpen: false, error: null }));
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [deleteData.isOpen, deleteData.loading]);

  // ── Checkbox Selection Handlers ──
  const currentPageIds = useMemo(() => {
    return pagedRecords.map(getRecId).filter((id) => id > 0);
  }, [pagedRecords]);

  const isAllCurrentPageSelected =
    currentPageIds.length > 0 &&
    currentPageIds.every((id) => selectedIds.has(id));

  const handleToggleSelectAll = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (isAllCurrentPageSelected) {
        currentPageIds.forEach((id) => next.delete(id));
      } else {
        currentPageIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const handleToggleSelectOne = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleClearSelection = () => {
    setSelectedIds(new Set());
  };

  // ── Edit Handlers ──
  const handleOpenEdit = (item: SanitasiRecord) => {
    setEditItem(item);
    const beforeVal =
      item.beforeManual != null
        ? String(item.beforeManual)
        : item.beforeManualTeks || "";

    setEditForm({
      product: item.product || "",
      batchId: item.batchId || "",
      periodic: item.periodic || "Batch",
      beforeManual: beforeVal,
      resultTpc:
        item.nilaiAsli ||
        (item.resultTpc != null ? String(item.resultTpc) : ""),
      statusFg:
        item.statusFg || (item.status === "Out Spec" ? "Not Good" : "Good"),
      pic: item.pic || "",
      spv: item.spv || "",
    });
    setEditError(null);
  };

  const handleCloseEdit = () => {
    if (editLoading) return;
    setEditItem(null);
    setEditError(null);
  };

  const handleConfirmEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem || !onEditRecord) return;
    const recId = getRecId(editItem);
    if (!recId) return;

    setEditLoading(true);
    setEditError(null);

    try {
      const trimmedRes = editForm.resultTpc.trim();
      let resTpc: number | null = null;
      let nilaiAsliVal: string | null = null;
      const upperRes = trimmedRes.toUpperCase();

      if (
        upperRes === "TNTC" ||
        upperRes === "<10" ||
        upperRes.includes("TNTC")
      ) {
        resTpc = null;
        nilaiAsliVal = upperRes;
      } else {
        const num = Number(trimmedRes);
        if (isNaN(num))
          throw new Error(`Nilai Result "${trimmedRes}" tidak valid`);
        if (num < 0) throw new Error("Nilai TPC tidak boleh negatif");
        resTpc = num;
        nilaiAsliVal = String(num);
      }

      // Before Manual
      let beforeManualVal: number | null = null;
      let beforeManualTeksVal: string | null = null;
      if (editForm.beforeManual.trim()) {
        const bTrim = editForm.beforeManual.trim();
        const bUpper = bTrim.toUpperCase();
        if (bUpper === "TNTC" || bUpper === "<10" || bUpper.includes("TNTC")) {
          beforeManualTeksVal = bUpper;
        } else {
          const bNum = Number(bTrim);
          if (isNaN(bNum) || bNum < 0)
            throw new Error("Nilai Before harus angka >= 0 atau TNTC");
          beforeManualVal = bNum;
          beforeManualTeksVal = String(bNum);
        }
      }

      const patch = {
        product: editForm.product.trim(),
        batchId: editForm.batchId.trim() || null,
        periodic: editForm.periodic,
        beforeManual: beforeManualVal,
        beforeManualTeks: beforeManualTeksVal,
        resultTpc: resTpc,
        nilaiAsli: nilaiAsliVal,
        statusFg: editForm.statusFg,
        pic: editForm.pic.trim(),
        spv: editForm.spv.trim(),
      };

      await onEditRecord(recId, patch);
      handleCloseEdit();
    } catch (err: any) {
      setEditError(err.message || "Gagal menyimpan perubahan record");
    } finally {
      setEditLoading(false);
    }
  };

  // ── Delete Handlers ──
  const handleOpenSingleDelete = (item: SanitasiRecord) => {
    setDeleteData({
      isOpen: true,
      isBulk: false,
      isAll: false,
      ids: [getRecId(item)],
      previewItems: [item],
      loading: false,
      error: null,
    });
  };

  const handleOpenBulkDelete = () => {
    if (selectedIds.size === 0) return;
    const targetItems = filteredRecords.filter((r) =>
      selectedIds.has(getRecId(r)),
    );
    setDeleteData({
      isOpen: true,
      isBulk: true,
      isAll: false,
      ids: Array.from(selectedIds),
      previewItems: targetItems.slice(0, 5),
      loading: false,
      error: null,
    });
  };

  const handleOpenDeleteAll = () => {
    setDeleteData({
      isOpen: true,
      isBulk: false,
      isAll: true,
      ids: [],
      previewItems: filteredRecords.slice(0, 5),
      loading: false,
      error: null,
    });
  };

  const handleCloseDelete = () => {
    if (deleteData.loading) return;
    setDeleteData((prev) => ({ ...prev, isOpen: false, error: null }));
  };

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteData((prev) => ({ ...prev, loading: true, error: null }));

    try {
      if (deleteData.isAll) {
        if (!onDeleteAllRecords)
          throw new Error("Delete all handler belum tersedia");
        await onDeleteAllRecords();
        setSelectedIds(new Set());
      } else if (deleteData.isBulk) {
        if (!onBulkDeleteRecords)
          throw new Error("Bulk delete handler belum tersedia");
        await onBulkDeleteRecords(deleteData.ids);
        setSelectedIds(new Set());
      } else {
        if (!onDeleteRecord) throw new Error("Delete handler belum tersedia");
        await onDeleteRecord(deleteData.ids[0]);
        setSelectedIds((prev) => {
          const next = new Set(prev);
          next.delete(deleteData.ids[0]);
          return next;
        });
      }
      handleCloseDelete();
    } catch (err: any) {
      setDeleteData((prev) => ({
        ...prev,
        loading: false,
        error: err.message || "Gagal menghapus data",
      }));
    }
  };

  const defaultStationPeriod = editItem
    ? STATION_MASTER[editItem.stationKey]?.defaultPeriod || "Batch"
    : "Batch";
  const isEditPeriodicDifferent =
    editItem && editForm.periodic !== defaultStationPeriod;

  return (
    <section
      className="widget-box"
      id="sectionMatrixTable"
      style={{ marginBottom: "20px" }}
    >
      {/* ── Header Bar Matriks Kontrol (Sesuai Desain Asli) ── */}
      <div
        className="widget-title-bar"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          padding: "8px 12px",
          background: "var(--card-header)",
          borderBottom: "1px solid var(--card-border)",
          flexWrap: "wrap",
        }}
      >
        <div
          className="widget-title"
          style={{
            fontSize: "12px",
            fontWeight: 800,
            color: "var(--text-main)",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            whiteSpace: "nowrap",
          }}
        >
          <span>📋</span> Matriks Kontrol Sanitasi
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            flexWrap: "wrap",
            marginLeft: "auto",
          }}
        >
          <div
            className="search-wrap"
            style={{ minWidth: "220px", maxWidth: "300px" }}
          >
            <input
              type="text"
              id="tblSearch"
              className="filter-input"
              style={{
                width: "100%",
                height: "28px",
                fontSize: "11px",
                padding: "4px 8px",
              }}
              placeholder="🔍 Cari station / produk / Batch ID..."
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                handlePageChange(1);
              }}
            />
          </div>
          <button
            className="nav-btn"
            id="btnResetTbl"
            style={{
              height: "28px",
              padding: "0 10px",
              fontSize: "11px",
              whiteSpace: "nowrap",
            }}
            onClick={() => {
              onResetSearch();
              handlePageChange(1);
            }}
            title="Reset pencarian matriks"
          >
            ↺ Reset
          </button>
          {isAdmin && onDeleteAllRecords && (
            <button
              type="button"
              className="nav-btn"
              style={{
                height: "28px",
                padding: "0 10px",
                fontSize: "11px",
                whiteSpace: "nowrap",
                background: "#dc2626",
                color: "#fff",
                border: "none",
              }}
              onClick={handleOpenDeleteAll}
              title="Hapus seluruh data sanitasi (Soft Delete)"
            >
              🗑️ Hapus All Data
            </button>
          )}
          <span
            className="count-badge"
            id="recordCountBadge"
            style={{ whiteSpace: "nowrap", fontSize: "11px" }}
          >
            {recordCountText}
          </span>
        </div>
      </div>

      {/* ── Floating Action Bar Saat Multi-Select (Admin Only) ── */}
      {isAdmin && selectedIds.size > 0 && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "#eff6ff",
            border: "1px solid #bfdbfe",
            borderRadius: "6px",
            padding: "8px 14px",
            marginBottom: "10px",
            fontSize: "12px",
            fontWeight: 600,
            color: "#1e40af",
            animation: "fadeIn 0.2s ease-in-out",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span>☑️</span>
            <span>
              <b>{selectedIds.size}</b> baris data sanitasi dipilih
            </span>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              type="button"
              onClick={handleClearSelection}
              style={{
                background: "none",
                border: "1px solid #93c5fd",
                color: "#1d4ed8",
                padding: "4px 10px",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "11px",
                fontWeight: 600,
              }}
            >
              Batal Pilih
            </button>
            <button
              type="button"
              onClick={handleOpenBulkDelete}
              style={{
                background: "#e11d48",
                border: "none",
                color: "#ffffff",
                padding: "4px 12px",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "11px",
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.15)",
              }}
            >
              🗑️ Hapus ({selectedIds.size})
            </button>
          </div>
        </div>
      )}

      {/* ── Matrix Table Container ── */}
      <div
        className="table-responsive"
        style={{ maxHeight: "580px", overflowY: "auto" }}
      >
        <table className="pbi-table" id="matrixTable">
          <thead>
            <tr>
              {isAdmin && (
                <th
                  rowSpan={2}
                  style={{
                    width: "32px",
                    textAlign: "center",
                    verticalAlign: "middle",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={isAllCurrentPageSelected}
                    onChange={handleToggleSelectAll}
                    title="Pilih Semua di Halaman Ini"
                    style={{ cursor: "pointer", width: "14px", height: "14px" }}
                  />
                </th>
              )}
              <th className="col-sticky-no" rowSpan={2}>
                No
              </th>
              <th rowSpan={2}>Tanggal</th>
              <th rowSpan={2}>Shift</th>
              <th rowSpan={2}>Nama Produk (Finished Goods)</th>
              <th rowSpan={2}>No. Batch</th>
              <th className="col-sticky-station" rowSpan={2}>
                Station Mesin
              </th>
              <th rowSpan={2}>Kategori CIP/COP</th>
              <th rowSpan={2}>Periodic</th>
              <th
                colSpan={3}
                style={{ background: "#e0f2fe", color: "#0369a1" }}
              >
                Data Hasil CIP / COP
              </th>
              <th rowSpan={2}>Status Finished Good</th>
              <th rowSpan={2}>PIC (Person in Charge)</th>
              <th rowSpan={2}>SPV (Supervisor)</th>
              {isAdmin && (
                <th rowSpan={2} style={{ width: "135px", textAlign: "center" }}>
                  Aksi
                </th>
              )}
            </tr>
            <tr>
              <th
                title="Batas Maksimum Standar TPC"
                style={{ background: "#e0f2fe", color: "#0369a1" }}
              >
                Std. TPC
              </th>
              <th
                title="Nilai Aktual TPC Hasil Sanitasi"
                style={{ background: "#e0f2fe", color: "#0369a1" }}
              >
                Result
              </th>
              <th
                title="Status Kelulusan Sanitasi"
                style={{ background: "#e0f2fe", color: "#0369a1" }}
              >
                Status
              </th>
            </tr>
          </thead>
          <tbody id="matrixTableBody">
            {pagedRecords.length === 0 ? (
              <tr>
                <td
                  colSpan={isAdmin ? 16 : 15}
                  style={{
                    textAlign: "center",
                    padding: "18px",
                    color: "var(--text-muted)",
                    fontStyle: "italic",
                  }}
                >
                  Belum ada data sanitasi pada filter ini.
                </td>
              </tr>
            ) : (
              pagedRecords.map((item, idx) => {
                const recId = getRecId(item);
                const isSelected = selectedIds.has(recId);
                const globalIndex = (safePage - 1) * pageSize + idx + 1;
                const meta = STATION_MASTER[item.stationKey];
                const statusTpc =
                  item.statusTpc ||
                  item.status ||
                  (item.resultTpc !== null && item.resultTpc !== undefined
                    ? item.resultTpc <= (item.stdTpc || 200)
                      ? "In Spec"
                      : "Out Spec"
                    : item.nilaiAsli
                      ? "Perlu Tinjauan"
                      : "Belum Ada Data");

                const isOk = statusTpc === "In Spec";
                const isOut = statusTpc === "Out Spec";
                const isReview = statusTpc === "Perlu Tinjauan";
                const isSpecial400 = Number(item.stdTpc) === 400;

                const statusBadge = isOk ? (
                  <span
                    className={`badge-status ${isSpecial400 ? "in-spec-400" : "in-spec"}`}
                  >
                    {isSpecial400 ? "🟣" : "🟢"} In Spec
                  </span>
                ) : isOut ? (
                  <span
                    className={`badge-status ${isSpecial400 ? "out-spec-400" : "out-spec"}`}
                  >
                    {isSpecial400 ? "🟠" : "🔴"} Out Spec
                  </span>
                ) : isReview ? (
                  <span className="badge-status warning">
                    ⚠️ Perlu Tinjauan
                  </span>
                ) : (
                  <span className="badge-status">-</span>
                );

                const catPill =
                  item.category === "CIP" ? (
                    <span className="badge-cat cip">CIP</span>
                  ) : (
                    <span className="badge-cat cop">COP</span>
                  );

                const tpcResultColor = isOk
                  ? isSpecial400
                    ? "var(--color-in-spec-400, #7e22ce)"
                    : "var(--color-in-spec)"
                  : isOut
                    ? isSpecial400
                      ? "var(--color-out-spec-400, #ea580c)"
                      : "var(--color-out-spec)"
                    : isReview
                      ? "var(--color-warning)"
                      : "var(--text-muted)";

                const tglDisplay =
                  item.tanggalPelaksanaan || item.tanggal || "-";

                const resultText =
                  item.nilaiAsli ||
                  (item.resultTpc !== null && item.resultTpc !== undefined
                    ? String(item.resultTpc)
                    : "-");

                const satuanLabel =
                  item.category === "COP" ? "CFU/swab" : "CFU/mL";

                const beforeVal =
                  item.beforeManual != null
                    ? item.beforeManual
                    : item.beforeManualTeks || item.beforeEffective || "-";

                return (
                  <tr
                    key={`${recId}-${idx}`}
                    style={{
                      background: isSelected
                        ? "rgba(2, 132, 199, 0.08)"
                        : undefined,
                      transition: "background 0.15s ease",
                    }}
                  >
                    {/* Checkbox Per Baris (Admin Only) */}
                    {isAdmin && (
                      <td
                        style={{
                          textAlign: "center",
                          verticalAlign: "middle",
                          padding: "4px",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectOne(recId)}
                          style={{
                            cursor: "pointer",
                            width: "14px",
                            height: "14px",
                          }}
                        />
                      </td>
                    )}
                    <td
                      className="col-sticky-no"
                      style={{
                        fontWeight: 700,
                        fontFamily: "var(--font-mono)",
                      }}
                    >
                      {globalIndex}
                    </td>
                    <td
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: "11px",
                      }}
                    >
                      {tglDisplay}
                    </td>
                    <td>
                      <b>Shift {item.shift}</b>
                    </td>
                    <td style={{ textAlign: "left", fontWeight: 600 }}>
                      <div>{item.product}</div>
                    </td>
                    <td
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: "11px",
                        color: "var(--pbi-blue)",
                        fontWeight: 600,
                      }}
                    >
                      {item.batchId || "-"}
                    </td>
                    <td
                      className="col-sticky-station"
                      style={{ textAlign: "left" }}
                    >
                      <div style={{ fontWeight: 800 }}>
                        {meta ? meta.name : item.stationName}
                      </div>
                    </td>
                    <td>{catPill}</td>
                    <td>
                      <span style={{ fontWeight: 600 }}>{item.periodic}</span>
                    </td>
                    <td
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontWeight: 700,
                      }}
                    >
                      &le; {item.stdTpc || 200}
                    </td>
                    {/* Kolom Result */}
                    <td
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontWeight: 800,
                        color: tpcResultColor,
                        fontSize: "12px",
                      }}
                      title={`After Sanitasi: ${satuanLabel}`}
                    >
                      {resultText}
                    </td>
                    <td>{statusBadge}</td>
                    <td>
                      {(() => {
                        const fgVal =
                          item.statusFg ||
                          (isOk ? "Good" : isOut ? "Not Good" : "-");
                        if (fgVal === "Good" || fgVal === "Layak") {
                          return (
                            <span
                              className="badge-status in-spec"
                              title="Finished Good - Good"
                            >
                              🟢 Good
                            </span>
                          );
                        } else if (
                          fgVal === "Not Good" ||
                          fgVal === "Tidak Layak"
                        ) {
                          return (
                            <span
                              className="badge-status out-spec"
                              title="Finished Good - Not Good / Hold"
                            >
                              🔴 Not Good
                            </span>
                          );
                        }
                        return <span className="badge-status">-</span>;
                      })()}
                    </td>
                    <td style={{ fontWeight: 600 }}>{item.pic}</td>
                    <td style={{ fontWeight: 600, color: "var(--pbi-blue)" }}>
                      {item.spv}
                    </td>
                    {/* Tombol Aksi (Admin Only) */}
                    {isAdmin && (
                      <td style={{ textAlign: "center" }}>
                        <div
                          style={{
                            display: "inline-flex",
                            gap: "4px",
                            alignItems: "center",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(item)}
                            title="Edit Record Sanitasi"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "3px",
                              padding: "3px 8px",
                              fontSize: "10.5px",
                              fontWeight: 600,
                              borderRadius: "4px",
                              border: "1px solid rgba(2, 132, 199, 0.25)",
                              background: "rgba(2, 132, 199, 0.08)",
                              color: "#0284c7",
                              cursor: "pointer",
                              transition: "all 0.15s ease",
                            }}
                          >
                            <span>✏️</span>
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenSingleDelete(item)}
                            title="Hapus Record Sanitasi"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "3px",
                              padding: "3px 8px",
                              fontSize: "10.5px",
                              fontWeight: 600,
                              borderRadius: "4px",
                              border: "1px solid rgba(225, 29, 72, 0.25)",
                              background: "rgba(225, 29, 72, 0.08)",
                              color: "#e11d48",
                              cursor: "pointer",
                              transition: "all 0.15s ease",
                            }}
                          >
                            <span>🗑️</span>
                            <span>Hapus</span>
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ── Pagination Footer ── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 14px",
          borderTop: "1px solid var(--card-border)",
          background: "var(--card-header, #f8fafc)",
          fontSize: "11px",
          color: "var(--text-muted)",
          flexWrap: "wrap",
          gap: "8px",
        }}
      >
        <div>
          Menampilkan baris{" "}
          <b>{(safePage - 1) * pageSize + (pagedRecords.length > 0 ? 1 : 0)}</b>{" "}
          s/d <b>{(safePage - 1) * pageSize + pagedRecords.length}</b> dari
          total <b>{filteredRecords.length}</b> data
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <button
            type="button"
            className="nav-btn"
            disabled={safePage <= 1}
            onClick={() => handlePageChange(Math.max(1, safePage - 1))}
            style={{ padding: "3px 10px", fontSize: "11px" }}
          >
            &laquo; Sebelumnya
          </button>
          <span style={{ fontWeight: 700, padding: "0 6px" }}>
            Halaman {safePage} / {totalPages}
          </span>
          <button
            type="button"
            className="nav-btn"
            disabled={safePage >= totalPages}
            onClick={() => handlePageChange(Math.min(totalPages, safePage + 1))}
            style={{ padding: "3px 10px", fontSize: "11px" }}
          >
            Berikutnya &raquo;
          </button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════
          MODAL EDIT RECORD (Admin)
      ══════════════════════════════════════════════════════════ */}
      {editItem && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(0, 0, 0, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !editLoading) handleCloseEdit();
          }}
        >
          <div
            style={{
              background: "var(--card-bg, #ffffff)",
              color: "var(--text-main, #0f172a)",
              borderRadius: "12px",
              border: "1px solid var(--card-border, #cbd5e1)",
              boxShadow: "0 10px 40px rgba(0,0,0,0.3)",
              width: "min(540px, 95vw)",
              maxHeight: "90vh",
              overflow: "auto",
              padding: "22px 26px",
            }}
          >
            {/* Header Modal */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderBottom: "1px solid var(--card-border)",
                paddingBottom: "12px",
                marginBottom: "14px",
              }}
            >
              <div
                style={{ display: "flex", alignItems: "center", gap: "8px" }}
              >
                <span style={{ fontSize: "18px" }}>✏️</span>
                <div>
                  <h3 style={{ margin: 0, fontSize: "14px", fontWeight: 800 }}>
                    Edit Catatan Sanitasi #{getRecId(editItem)}
                  </h3>
                  <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                    Station:{" "}
                    <b>
                      {STATION_MASTER[editItem.stationKey]?.name ||
                        editItem.stationName}
                    </b>{" "}
                    ({editItem.tanggal} • Shift {editItem.shift})
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseEdit}
                disabled={editLoading}
                style={{
                  background: "none",
                  border: "none",
                  fontSize: "20px",
                  cursor: "pointer",
                  color: "var(--text-muted)",
                }}
              >
                &times;
              </button>
            </div>

            {/* Error Message */}
            {editError && (
              <div
                style={{
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#991b1b",
                  padding: "8px 12px",
                  borderRadius: "6px",
                  fontSize: "11.5px",
                  marginBottom: "14px",
                }}
              >
                ⚠️ {editError}
              </div>
            )}

            <form onSubmit={handleConfirmEdit}>
              {/* Produk & Batch ID */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1.2fr 1fr",
                  gap: "10px",
                  marginBottom: "12px",
                }}
              >
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "10.5px",
                      fontWeight: 700,
                      color: "var(--text-muted)",
                      marginBottom: "4px",
                    }}
                  >
                    Nama Produk
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.product}
                    onChange={(e) =>
                      setEditForm({ ...editForm, product: e.target.value })
                    }
                    className="filter-input"
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "10.5px",
                      fontWeight: 700,
                      color: "var(--text-muted)",
                      marginBottom: "4px",
                    }}
                  >
                    No Batch (Opsional)
                  </label>
                  <input
                    type="text"
                    placeholder="Boleh kosong"
                    value={editForm.batchId}
                    onChange={(e) =>
                      setEditForm({ ...editForm, batchId: e.target.value })
                    }
                    className="filter-input"
                  />
                </div>
              </div>

              {/* Periodic (Bebas ganti) */}
              <div style={{ marginBottom: "12px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "10.5px",
                    fontWeight: 700,
                    color: "var(--text-muted)",
                    marginBottom: "4px",
                  }}
                >
                  Periodic Catatan Ini
                </label>
                <select
                  value={editForm.periodic}
                  onChange={(e) =>
                    setEditForm({ ...editForm, periodic: e.target.value })
                  }
                  className="filter-select"
                  style={{ width: "100%", fontWeight: 600 }}
                >
                  <option value="Batch">Batch</option>
                  <option value="Week">Week</option>
                  <option value="Month">Month</option>
                </select>
                {isEditPeriodicDifferent && (
                  <div
                    style={{
                      fontSize: "10px",
                      color: "#d97706",
                      marginTop: "4px",
                    }}
                  >
                    ⚠️ Berbeda dari default station ({defaultStationPeriod}).
                  </div>
                )}
              </div>

              {/* Before (Opsional) */}
              <div
                style={{
                  background: "rgba(2, 132, 199, 0.04)",
                  border: "1px solid var(--card-border)",
                  borderRadius: "6px",
                  padding: "10px",
                  marginBottom: "12px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "4px",
                  }}
                >
                  <label
                    style={{
                      fontSize: "10.5px",
                      fontWeight: 700,
                      color: "var(--pbi-blue)",
                    }}
                  >
                    Before TPC (Opsional)
                  </label>
                  {editForm.beforeManual && (
                    <button
                      type="button"
                      onClick={() =>
                        setEditForm({ ...editForm, beforeManual: "" })
                      }
                      style={{
                        background: "none",
                        border: "none",
                        fontSize: "10px",
                        color: "#0284c7",
                        cursor: "pointer",
                        textDecoration: "underline",
                      }}
                    >
                      Kembalikan ke otomatis
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  placeholder="Kosongkan untuk otomatis dari After sebelumnya"
                  value={editForm.beforeManual}
                  onChange={(e) =>
                    setEditForm({ ...editForm, beforeManual: e.target.value })
                  }
                  className="filter-input"
                />
                <div
                  style={{
                    fontSize: "9.5px",
                    color: "var(--text-muted)",
                    marginTop: "3px",
                  }}
                >
                  💡 Kosongkan untuk otomatis dari catatan Batch sebelumnya di
                  station yang sama.
                </div>
              </div>

              {/* Result (After) TPC */}
              <div style={{ marginBottom: "12px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "10.5px",
                    fontWeight: 700,
                    color: "var(--text-muted)",
                    marginBottom: "4px",
                  }}
                >
                  Result (After) TPC Aktual (Std: &le; {editItem.stdTpc || 200})
                  *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: 18 atau TNTC"
                  value={editForm.resultTpc}
                  onChange={(e) =>
                    setEditForm({ ...editForm, resultTpc: e.target.value })
                  }
                  className="filter-input"
                  style={{ fontFamily: "var(--font-mono)" }}
                />
              </div>

              {/* Status Finished Good */}
              <div style={{ marginBottom: "12px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "10.5px",
                    fontWeight: 700,
                    color: "var(--text-muted)",
                    marginBottom: "4px",
                  }}
                >
                  Status Finished Good (FG) *
                </label>
                <select
                  value={editForm.statusFg}
                  onChange={(e) =>
                    setEditForm({ ...editForm, statusFg: e.target.value })
                  }
                  className="filter-select"
                  style={{
                    width: "100%",
                    fontWeight: 700,
                    color:
                      editForm.statusFg === "Good" ||
                      editForm.statusFg === "Layak"
                        ? "var(--color-in-spec)"
                        : "var(--color-out-spec)",
                  }}
                >
                  <option value="Good">🟢 Good</option>
                  <option value="Not Good">🔴 Not Good</option>
                </select>
                <div
                  style={{
                    fontSize: "9.5px",
                    color: "var(--text-muted)",
                    marginTop: "3px",
                  }}
                >
                  💡 Fleksibel dapat diatur menjadi Good meskipun hasil sanitasi
                  Out Spec.
                </div>
              </div>

              {/* PIC & SPV */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "10px",
                  marginBottom: "18px",
                }}
              >
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "10.5px",
                      fontWeight: 700,
                      color: "var(--text-muted)",
                      marginBottom: "4px",
                    }}
                  >
                    PIC (Pelaksana) *
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.pic}
                    onChange={(e) =>
                      setEditForm({ ...editForm, pic: e.target.value })
                    }
                    className="filter-input"
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "10.5px",
                      fontWeight: 700,
                      color: "var(--text-muted)",
                      marginBottom: "4px",
                    }}
                  >
                    SPV (Supervisor) *
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.spv}
                    onChange={(e) =>
                      setEditForm({ ...editForm, spv: e.target.value })
                    }
                    className="filter-input"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "8px",
                }}
              >
                <button
                  type="button"
                  onClick={handleCloseEdit}
                  disabled={editLoading}
                  className="nav-btn"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  className="nav-btn primary"
                >
                  {editLoading ? "Menyimpan..." : "💾 Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          MODAL KONFIRMASI HAPUS DATA SANITASI (CIP/COP DESIGN SYSTEM)
      ══════════════════════════════════════════════════════════ */}
      {deleteData.isOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            background: "rgba(15, 23, 42, 0.72)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleteData.loading)
              handleCloseDelete();
          }}
        >
          <div
            style={{
              background: "var(--card-bg, #ffffff)",
              color: "var(--text-main, #0f172a)",
              borderRadius: "14px",
              border: "1px solid var(--card-border, #e2e8f0)",
              boxShadow:
                "0 25px 50px -12px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(225, 29, 72, 0.15)",
              width: "min(520px, 95vw)",
              maxHeight: "90vh",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            {/* Header Modal */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "16px 20px",
                background: "var(--card-header, #f8fafc)",
                borderBottom: "1px solid var(--card-border, #e2e8f0)",
              }}
            >
              <div
                style={{ display: "flex", alignItems: "center", gap: "12px" }}
              >
                <div
                  style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "10px",
                    background: deleteData.isAll
                      ? "rgba(220, 38, 38, 0.15)"
                      : "rgba(225, 29, 72, 0.12)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "20px",
                    border: "1px solid rgba(225, 29, 72, 0.25)",
                    flexShrink: 0,
                  }}
                >
                  {deleteData.isAll ? "⚠️" : "🗑️"}
                </div>
                <div>
                  <h3
                    style={{
                      margin: 0,
                      fontSize: "15px",
                      fontWeight: 800,
                      color: "var(--text-main, #0f172a)",
                      lineHeight: 1.25,
                    }}
                  >
                    {deleteData.isAll
                      ? "Konfirmasi Hapus Seluruh Data"
                      : deleteData.isBulk
                        ? `Hapus ${deleteData.ids.length} Record`
                        : `Hapus Record #${deleteData.ids[0]}`}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseDelete}
                disabled={deleteData.loading}
                aria-label="Tutup"
                style={{
                  background: "transparent",
                  border: "none",
                  color: "var(--text-muted, #64748b)",
                  fontSize: "18px",
                  lineHeight: 1,
                  padding: "6px",
                  borderRadius: "6px",
                  cursor: deleteData.loading ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "background 0.15s ease",
                }}
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div
              style={{
                padding: "18px 20px",
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
                gap: "12px",
              }}
            >
              {/* Alert Callout Box */}
              <div
                style={{
                  background: "rgba(220, 38, 38, 0.08)",
                  border: "1px solid rgba(220, 38, 38, 0.3)",
                  borderRadius: "8px",
                  padding: "10px 14px",
                  fontSize: "12px",
                  color: "var(--text-main)",
                  lineHeight: 1.45,
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "10px",
                }}
              >
                <span style={{ fontSize: "16px", lineHeight: 1 }}>
                  {deleteData.isAll ? "🚨" : "⚠️"}
                </span>
                <div>
                  {deleteData.isAll ? (
                    <>
                      Anda akan menghapus <b>seluruh record data sanitasi</b> (
                      {filteredRecords.length} data). Data yang terhapus tidak
                      dapat dikembalikan.
                    </>
                  ) : deleteData.isBulk ? (
                    <>
                      Sebanyak <b>{deleteData.ids.length} record</b> akan
                      dihapus dan tidak dapat dikembalikan.
                    </>
                  ) : (
                    <>Record ini akan dihapus dan tidak dapat dikembalikan.</>
                  )}
                </div>
              </div>

              {/* Data Preview */}
              {!deleteData.isAll && deleteData.previewItems.length > 0 && (
                <div
                  style={{
                    background: "var(--card-header, #f8fafc)",
                    border: "1px solid var(--card-border, #e2e8f0)",
                    borderRadius: "8px",
                    padding: "12px 14px",
                    fontSize: "11.5px",
                  }}
                >
                  <div
                    style={{
                      fontSize: "10px",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                      color: "var(--text-muted)",
                      marginBottom: "8px",
                    }}
                  >
                    {deleteData.isBulk
                      ? `Pratinjau Data Terpilih (${deleteData.ids.length} Item):`
                      : "Detail Data yang Akan Dihapus:"}
                  </div>

                  {!deleteData.isBulk && deleteData.previewItems[0] ? (
                    (() => {
                      const item = deleteData.previewItems[0];
                      const meta = STATION_MASTER[item.stationKey];
                      const stName =
                        meta?.name || item.stationName || item.stationKey;
                      const kat = item.category || meta?.cat || "CIP";
                      const isCOP = kat === "COP";
                      const unit = isCOP ? "CFU/swab" : "CFU/mL";
                      const isOut = item.status === "Out Spec";
                      return (
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "6px",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: "8px",
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "6px",
                              }}
                            >
                              <span
                                className={`tag-pill ${isCOP ? "tp-cop" : "tp-cip"}`}
                                style={{
                                  fontSize: "9.5px",
                                  padding: "1px 6px",
                                }}
                              >
                                {kat}
                              </span>
                              <span
                                style={{ fontWeight: 800, fontSize: "13px" }}
                              >
                                {stName}
                              </span>
                            </div>
                            <span
                              className={
                                isOut ? "badge-out-spec" : "badge-in-spec"
                              }
                              style={{ fontSize: "10.5px", padding: "2px 7px" }}
                            >
                              TPC {item.resultTpc ?? item.nilaiAsli ?? "-"}{" "}
                              {unit}
                            </span>
                          </div>

                          <div
                            style={{
                              display: "grid",
                              gridTemplateColumns: "1fr 1fr",
                              gap: "4px 8px",
                              fontSize: "11px",
                              color: "var(--text-muted)",
                            }}
                          >
                            <div>
                              📅 <b>Tanggal:</b> {item.tanggal} (Shift{" "}
                              {item.shift})
                            </div>
                            <div>
                              🍦 <b>Produk:</b> {item.product || "-"}
                            </div>
                            <div>
                              🏷️ <b>Batch:</b> {item.batchId || "-"}
                            </div>
                            <div>
                              👤 <b>PIC / SPV:</b> {item.pic || "-"} /{" "}
                              {item.spv || "-"}
                            </div>
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "6px",
                        maxHeight: "160px",
                        overflowY: "auto",
                        paddingRight: "4px",
                      }}
                    >
                      {deleteData.previewItems.map((item, idx) => {
                        const meta = STATION_MASTER[item.stationKey];
                        const stName =
                          meta?.name || item.stationName || item.stationKey;
                        const isOut = item.status === "Out Spec";
                        return (
                          <div
                            key={idx}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              padding: "4px 8px",
                              background: "var(--card-bg)",
                              border: "1px solid var(--card-border)",
                              borderRadius: "4px",
                              fontSize: "11px",
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "6px",
                                minWidth: 0,
                              }}
                            >
                              <span style={{ fontWeight: 700 }}>
                                • {stName}
                              </span>
                              <span
                                style={{
                                  color: "var(--text-muted)",
                                  fontSize: "10px",
                                }}
                              >
                                {item.tanggal} • Shift {item.shift}
                              </span>
                            </div>
                            <span
                              className={
                                isOut ? "badge-out-spec" : "badge-in-spec"
                              }
                              style={{
                                fontSize: "9px",
                                padding: "1px 5px",
                                flexShrink: 0,
                              }}
                            >
                              {item.resultTpc ?? item.nilaiAsli}
                            </span>
                          </div>
                        );
                      })}
                      {deleteData.ids.length > 5 && (
                        <div
                          style={{
                            fontStyle: "italic",
                            color: "var(--text-muted)",
                            fontSize: "10.5px",
                            marginTop: "2px",
                          }}
                        >
                          ... dan {deleteData.ids.length - 5} data lainnya
                          terpilih.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {deleteData.error && (
                <div
                  style={{
                    background: "rgba(220, 38, 38, 0.1)",
                    border: "1px solid rgba(220, 38, 38, 0.3)",
                    color: "#dc2626",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <span>⚠️</span>
                  <span>{deleteData.error}</span>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <form onSubmit={handleConfirmDelete}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  gap: "10px",
                  padding: "14px 20px",
                  background: "var(--card-header, #f8fafc)",
                  borderTop: "1px solid var(--card-border, #e2e8f0)",
                }}
              >
                <button
                  type="button"
                  onClick={handleCloseDelete}
                  disabled={deleteData.loading}
                  className="nav-btn"
                  style={{ padding: "6px 14px", fontSize: "12px" }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={deleteData.loading}
                  style={{
                    padding: "7px 20px",
                    fontSize: "12px",
                    fontWeight: 700,
                    borderRadius: "6px",
                    border: "none",
                    background: deleteData.isAll ? "#dc2626" : "#e11d48",
                    color: "#ffffff",
                    cursor: deleteData.loading ? "not-allowed" : "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    boxShadow: "0 2px 4px rgba(0,0,0,0.15)",
                    transition: "opacity 0.15s ease",
                    opacity: deleteData.loading ? 0.7 : 1,
                  }}
                >
                  {deleteData.loading
                    ? "Menghapus..."
                    : deleteData.isAll
                      ? "⚠️ Ya, Hapus Semua Data"
                      : deleteData.isBulk
                        ? `🗑️ Hapus ${deleteData.ids.length} Record`
                        : "🗑️ Ya, Hapus Record Ini"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
