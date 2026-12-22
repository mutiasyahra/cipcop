"use client";

import React, { useState, useEffect } from "react";
import { STATION_MASTER, SanitasiRecord } from "../data";

interface InputModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitRecord: (newRecord: SanitasiRecord) => void;
}

export function InputModal({
  isOpen,
  onClose,
  onSubmitRecord,
}: InputModalProps) {
  const [date, setDate] = useState("");
  const [shift, setShift] = useState("1");
  const [selectedLine, setSelectedLine] = useState("Line Alpha");
  const [product, setProduct] = useState("Kul Kul Fruity Manggo");
  const [stationKey, setStationKey] = useState("AT623");
  const [category, setCategory] = useState("CIP");
  const [periodic, setPeriodic] = useState("Batch");
  const [stdTpc, setStdTpc] = useState<number>(200);
  const [batchId, setBatchId] = useState("");
  const [beforeManual, setBeforeManual] = useState("");
  const [resultTpc, setResultTpc] = useState("");
  const [statusFg, setStatusFg] = useState("Good");
  const [isFgManuallyChanged, setIsFgManuallyChanged] = useState(false);
  const [picName, setPicName] = useState("");
  const [spvName, setSpvName] = useState("");
  const [picList, setPicList] = useState<string[]>([
    "Dodik",
    "Ispa",
    "Iyus",
    "Iin",
    "Andriana",
    "Irfan F",
    "Deri",
    "Firmansyah",
    "Budi",
    "Wahyu",
    "Yanda",
    "Suryono",
    "Urip",
    "Margono",
    "Wardoyo",
    "Firman",
    "Yanto",
    "Anwar",
    "Zaenal",
    "Hilman",
  ]);
  const [spvList, setSpvList] = useState<string[]>([
    "Satim",
    "Haeruman",
    "Bayu",
    "Partono",
    "Moga",
    "Parman",
  ]);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setValidationError(null);
    }
  }, [isOpen]);

  // Load daftar personil dari database
  useEffect(() => {
    fetch("/api/personil")
      .then((r) => r.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data)) {
          const pics = json.data
            .filter((p: any) => p.peran === "pic" || p.peran === "both")
            .map((p: any) => p.nama);
          const spvs = json.data
            .filter((p: any) => p.peran === "spv" || p.peran === "both")
            .map((p: any) => p.nama);
          if (pics.length > 0) setPicList(pics);
          if (spvs.length > 0) setSpvList(spvs);
        }
      })
      .catch(() => {});
  }, []);

  // Initialize date when opened (WIB Jakarta)
  useEffect(() => {
    if (isOpen) {
      const todayWib = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
      }).format(new Date());
      setDate(todayWib);
      setSelectedLine("Line Alpha");
      handleStationChange("AT623");
      setBeforeManual("");
      setResultTpc("");
      setStatusFg("Good");
      setIsFgManuallyChanged(false);
      setBatchId("");
    }
  }, [isOpen]);

  const handleStationChange = (st: string) => {
    setStationKey(st);
    const meta = STATION_MASTER[st];
    if (meta) {
      setCategory(meta.cat);
      setPeriodic("Batch");
      setStdTpc(st === "StickInserter" || st === "FinalExtractor" ? 400 : 200);
    }
  };

  const defaultStationPeriod = "Batch";
  const isPeriodicDifferent = false;

  const renderTpcPreview = () => {
    if (!resultTpc.trim()) return null;
    const currentLimit = stdTpc > 0 ? stdTpc : (stationKey === "StickInserter" || stationKey === "FinalExtractor" ? 400 : 200);
    const upper = resultTpc.trim().toUpperCase();
    if (upper === "TNTC" || upper === "<10" || upper.includes("TNTC")) {
      return (
        <span
          className="badge-warn"
          style={{ fontSize: "10px", padding: "2px 7px" }}
        >
          ⚠️ PERLU TINJAUAN ({upper})
        </span>
      );
    }
    const val = parseFloat(resultTpc);
    if (isNaN(val)) {
      return (
        <span
          style={{
            fontSize: "10px",
            color: "var(--color-out-spec)",
            fontWeight: 700,
          }}
        >
          ❌ Nilai Tidak Valid
        </span>
      );
    }
    if (val <= currentLimit) {
      return (
        <span
          className="badge-in-spec"
          style={{ fontSize: "10px", padding: "2px 7px" }}
        >
          🟢 IN SPEC (&le; {currentLimit})
        </span>
      );
    } else {
      return (
        <span
          className="badge-out-spec"
          style={{ fontSize: "10px", padding: "2px 7px" }}
        >
          🔴 OUT SPEC (&gt; {currentLimit})
        </span>
      );
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const dateVal = date;
    const todayJkt = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
    }).format(new Date());

    if (dateVal > todayJkt) {
      setValidationError(`Tanggal ${dateVal} tidak boleh di masa depan (hari ini: ${todayJkt})`);
      return;
    }

    const shiftVal = Number(shift);
    const prodVal = product;
    const periodicVal = periodic;
    const picVal = picName.trim();
    const batchIdVal = batchId.trim() || null;

    const spvVal = spvName.trim();

    const meta = STATION_MASTER[stationKey];
    const cat = meta ? meta.cat : category;

    // Validasi Result TPC (After)
    let resTpc: number | null = null;
    let nilaiAsliVal: string | null = null;
    let statusTpc: string = "In Spec";

    const trimmedRes = resultTpc.trim();
    const currentStd =
      stdTpc > 0 ? stdTpc : (stationKey === "StickInserter" || stationKey === "FinalExtractor" ? 400 : 200);

    const upperRes = trimmedRes.toUpperCase();

    if (upperRes === "TNTC" || upperRes === "<10" || upperRes.includes("TNTC")) {
      resTpc = null;
      nilaiAsliVal = upperRes;
      statusTpc = "Perlu Tinjauan";
    } else {
      const num = Number(trimmedRes);
      if (isNaN(num)) {
        setValidationError(`Nilai Result "${trimmedRes}" tidak valid. Masukkan angka >= 0 atau "TNTC".`);
        return;
      }
      if (num < 0) {
        setValidationError("Nilai TPC tidak boleh negatif (minimal 0).");
        return;
      }
      resTpc = num;
      nilaiAsliVal = String(num);
      statusTpc = num <= currentStd ? "In Spec" : "Out Spec";
    }

    // Validasi Before (opsional)
    let bManualNum: number | null = null;
    let bManualTeks: string | null = null;
    if (beforeManual.trim()) {
      const bTrimmed = beforeManual.trim();
      const bUpper = bTrimmed.toUpperCase();
      if (bUpper === "TNTC" || bUpper === "<10" || bUpper.includes("TNTC")) {
        bManualTeks = bUpper;
      } else {
        const bNum = Number(bTrimmed);
        if (isNaN(bNum) || bNum < 0) {
          setValidationError(`Nilai Before "${bTrimmed}" tidak valid. Masukkan angka >= 0 atau "TNTC".`);
          return;
        }
        bManualNum = bNum;
        bManualTeks = String(bNum);
      }
    }

    let jadwalCleaning: string | null = null;
    if (periodicVal === "Week") {
      const d = new Date(dateVal + "T00:00:00");
      d.setDate(d.getDate() + 7);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const dt = String(d.getDate()).padStart(2, "0");
      jadwalCleaning = `${y}-${m}-${dt}`;
    } else if (periodicVal === "Month") {
      const d = new Date(dateVal + "T00:00:00");
      d.setDate(d.getDate() + 30);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const dt = String(d.getDate()).padStart(2, "0");
      jadwalCleaning = `${y}-${m}-${dt}`;
    }

    const newRecord: SanitasiRecord = {
      no: 0,
      tanggal: dateVal,
      shift: shiftVal,
      product: prodVal,
      stationKey,
      stationName: meta ? meta.name : stationKey,
      category: cat,
      periodic: periodicVal,
      batchId: batchIdVal,
      stdTpc: currentStd,
      resultTpc: resTpc,
      status: statusTpc,
      statusTpc,
      statusFg,
      pic: picVal,
      spv: spvVal,
      line: meta?.line || "Line Alpha",
      isContact: meta?.isContact ?? true,
      jadwalCleaning,
      tanggalPelaksanaan: dateVal,
      nilaiAsli: nilaiAsliVal,
      beforeManual: bManualNum,
      beforeManualTeks: bManualTeks,
      isBeforeOverridden: bManualNum !== null || bManualTeks !== null,
    };

    // Otomatis daftarkan personil baru jika belum ada di database
    if (picVal && !picList.includes(picVal)) {
      setPicList((prev) => [...prev, picVal]);
      fetch("/api/personil", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama: picVal, peran: "pic" }),
      }).catch(() => {});
    }
    if (spvVal && !spvList.includes(spvVal)) {
      setSpvList((prev) => [...prev, spvVal]);
      fetch("/api/personil", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama: spvVal, peran: "spv" }),
      }).catch(() => {});
    }

    onSubmitRecord(newRecord);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      id="modalOverlay"
      className="modal-backdrop active"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-window"
        style={{ maxWidth: "560px", width: "95%", borderRadius: "8px" }}
      >
        <div className="modal-header">
          <div className="modal-title">
            <span>📝</span> Catat Aktivitas Sanitasi CIP / COP
          </div>
          <button
            type="button"
            className="modal-close-btn"
            id="closeInputModalBtn"
            onClick={onClose}
          >
            &times;
          </button>
        </div>

        <div className="modal-body" style={{ padding: "14px 18px" }}>
          {validationError && (
            <div
              style={{
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#991b1b",
                borderRadius: "6px",
                padding: "8px 12px",
                fontSize: "11px",
                fontWeight: 600,
                marginBottom: "12px",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <span>⚠️</span> {validationError}
            </div>
          )}

          <form id="sanitasiInputForm" onSubmit={handleSubmit}>
            {/* BAGIAN 1: IDENTITAS OPERASIONAL */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "8px",
                marginBottom: "8px",
              }}
            >
              <div>
                <label
                  style={{
                    fontSize: "10.5px",
                    fontWeight: 700,
                    color: "var(--text-muted)",
                  }}
                >
                  Tanggal Pelaksanaan *
                </label>
                <input
                  type="date"
                  id="inpTanggal"
                  className="filter-input"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div>
                <label
                  style={{
                    fontSize: "10.5px",
                    fontWeight: 700,
                    color: "var(--text-muted)",
                  }}
                >
                  Shift Kerja *
                </label>
                <select
                  id="inpShift"
                  className="filter-select"
                  required
                  value={shift}
                  onChange={(e) => setShift(e.target.value)}
                >
                  <option value="1">Shift 1</option>
                  <option value="2">Shift 2</option>
                  <option value="3">Shift 3</option>
                </select>
              </div>
            </div>

            {/* PILIH LINE */}
            <div style={{ marginBottom: "8px" }}>
              <label style={{ fontSize: "10.5px", fontWeight: 700, color: "var(--text-muted)" }}>
                🏭 Line Produksi *
              </label>
              <select
                id="inpLine"
                className="filter-select"
                required
                value={selectedLine}
                onChange={(e) => {
                  const newLine = e.target.value;
                  setSelectedLine(newLine);
                  // Reset station & produk sesuai line baru
                  if (newLine === "Line Alpha") { handleStationChange("AT623"); setProduct("Kul Kul Fruity Manggo"); }
                  else if (newLine === "Line Beta") { handleStationChange("PC_FillerPC"); setProduct("Tam-Tam Chocolate"); }
                  else if (newLine === "Line Gamma") { handleStationChange("FL_FillerFlex"); setProduct("Choc Rocks Cone Vanilla"); }
                }}
              >
                <option value="Line Alpha">Line Alpha</option>
                <option value="Line Beta">Line Beta</option>
                <option value="Line Gamma">Line Gamma</option>
              </select>
            </div>

            <div style={{ marginBottom: "8px" }}>
              <label
                style={{
                  fontSize: "10.5px",
                  fontWeight: 700,
                  color: "var(--text-muted)",
                }}
              >
                Nama Produk (Finished Goods) *
              </label>
              <select
                id="inpProduct"
                className="filter-select"
                required
                value={product}
                onChange={(e) => setProduct(e.target.value)}
              >
                {selectedLine === "Line Alpha" && (<>
                  <optgroup label="── Choc Rocks Bar ──">
                    <option value="Choc Rocks Bar Chocolate">Choc Rocks Bar Chocolate</option>
                    <option value="Choc Rocks Bar DalgonaCoffe">Choc Rocks Bar DalgonaCoffe</option>
                    <option value="Choc Rocks Bar Peach Mochi">Choc Rocks Bar Peach Mochi</option>
                    <option value="Choc Rocks Bar Vanilla">Choc Rocks Bar Vanilla</option>
                    <option value="Choc Rocks Bar Red Velvet">Choc Rocks Bar Red Velvet</option>
                    <option value="CRB Korean Choco Min">CRB Korean Choco Min</option>
                    <option value="CRB Korean Goguma">CRB Korean Goguma</option>
                  </optgroup>
                  <optgroup label="── Kul Kul Fruity & Igloo ──">
                    <option value="Kul Iglo Choco Flakes">Kul Iglo Choco Flakes</option>
                    <option value="Kul Iglo Chocolate">Kul Iglo Chocolate</option>
                    <option value="Kul Iglo Vanilla">Kul Iglo Vanilla</option>
                    <option value="Kul Kul Choco Sprinklez">Kul Kul Choco Sprinklez</option>
                    <option value="Kul Kul Fruity B Berry+Puree">Kul Kul Fruity B Berry+Puree</option>
                    <option value="Kul Kul Fruity Grape+Puree">Kul Kul Fruity Grape+Puree</option>
                    <option value="Kul Kul Fruity Manggo">Kul Kul Fruity Manggo</option>
                    <option value="Kul Kul Fruity Orange">Kul Kul Fruity Orange</option>
                    <option value="Kul Kul Fruity Strawberry">Kul Kul Fruity Strawberry</option>
                  </optgroup>
                  <optgroup label="── Lokarasa ──">
                    <option value="Lokarasa Kelapa Durian">Lokarasa Kelapa Durian</option>
                    <option value="Lokarasa Kelapa Kopyor">Lokarasa Kelapa Kopyor</option>
                    <option value="Lokarasa Rujak">Lokarasa Rujak</option>
                  </optgroup>
                </>)}
                {selectedLine === "Line Beta" && (<>
                  <optgroup label="── Tam-Tam ──">
                    <option value="Tam-Tam Chocolate">Tam-Tam Chocolate</option>
                    <option value="Tam-Tam Caramello">Tam-Tam Caramello</option>
                    <option value="Tam-Tam Sweet Corn">Tam-Tam Sweet Corn</option>
                    <option value="Tam-Tam Choco Strawberry Chips">Tam-Tam Choco Strawberry Chips</option>
                    <option value="Tam-Tam Choco Vanilla Chips">Tam-Tam Choco Vanilla Chips</option>
                  </optgroup>
                </>)}
                {selectedLine === "Line Gamma" && (<>
                  <optgroup label="── Choc Rock Cone ──">
                    <option value="Choc Rocks Cone Vanilla">Choc Rocks Cone Vanilla</option>
                    <option value="Choc Rocks Cone Chocolate">Choc Rocks Cone Chocolate</option>
                  </optgroup>
                </>)}
              </select>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "8px",
                marginBottom: "8px",
              }}
            >
              <div>
                <label
                  style={{
                    fontSize: "10.5px",
                    fontWeight: 700,
                    color: "var(--text-muted)",
                  }}
                >
                  Station Mesin *
                </label>
                <select
                  id="inpStation"
                  className="filter-select"
                  required
                  value={stationKey}
                  onChange={(e) => handleStationChange(e.target.value)}
                >
                  {selectedLine === "Line Alpha" && (<>
                    <optgroup label="── CIP (Line Alpha) ──">
                      <option value="AT623">AT 623</option>
                      <option value="AT624">AT 624</option>
                      <option value="AT625">AT 625</option>
                      <option value="AT626">AT 626</option>
                      <option value="AT504">AT 504</option>
                      <option value="Line531">Line 531</option>
                      <option value="Line532">Line 532</option>
                      <option value="Line518">Line 518</option>
                    </optgroup>
                    <optgroup label="── COP (Line Alpha) ──">
                      <option value="Filler">Filler</option>
                      <option value="Mould">Mould</option>
                      <option value="TangkiChocolate">Tangki Chocolate</option>
                      <option value="BakingChocolate">Baking Chocolate</option>
                      <option value="DepositorProduct">Depositor Product</option>
                      <option value="StickInserter">Stick Inserter</option>
                      <option value="OutputFreezer">Output Freezer</option>
                      <option value="FinalExtractor">Final Extractor</option>
                      <option value="FruitFeeder">Fruit Feeder</option>
                    </optgroup>
                  </>)}
                  {selectedLine === "Line Beta" && (
                    <optgroup label="── COP (Line Beta) ──">
                      <option value="PC_FillerPC">Filler PC</option>
                      <option value="PC_FruitFeeder">Fruit Feeder PC</option>
                      <option value="PC_ByPassValve">By Pass Valve</option>
                    </optgroup>
                  )}
                  {selectedLine === "Line Gamma" && (
                    <optgroup label="── COP (Line Gamma) ──">
                      <option value="FL_FillerFlex">Filler Flex</option>
                      <option value="FL_ChocoTank">Choco Tank</option>
                      <option value="FL_ChocoBowlSpray">Choco Bowl Spray</option>
                      <option value="FL_ChocoToppingDryTop">Choco Topping &amp; Dry Topping</option>
                    </optgroup>
                  )}
                </select>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "6px",
                }}
              >
                <div>
                  <label
                    style={{
                      fontSize: "10.5px",
                      fontWeight: 700,
                      color: "var(--text-muted)",
                    }}
                  >
                    Kategori (Terkunci)
                  </label>
                  <input
                    type="text"
                    id="inpCatDisplay"
                    className="filter-input"
                    readOnly
                    value={category}
                    style={{
                      background: "#f1f5f9",
                      fontWeight: 700,
                      textAlign: "center",
                    }}
                  />
                </div>
                <div>
                  <label
                    style={{
                      fontSize: "10.5px",
                      fontWeight: 700,
                      color: "var(--text-muted)",
                    }}
                  >
                    Periodic *
                  </label>
                  <input
                    id="inpPeriodic"
                    className="filter-select"
                    value={periodic}
                    onChange={(e) => setPeriodic(e.target.value)}
                    style={{
                      fontWeight: 600,
                    }}
                  />
                </div>
              </div>
            </div>

            {isPeriodicDifferent && (
              <div
                style={{
                  fontSize: "10px",
                  color: "#d97706",
                  background: "#fffbeb",
                  border: "1px solid #fde68a",
                  padding: "4px 8px",
                  borderRadius: "4px",
                  marginBottom: "8px",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <span>⚠️</span> Berbeda dari default station ({defaultStationPeriod}).
              </div>
            )}

            {/* Field Batch ID (Opsional) */}
            <div id="wrapBatchId" style={{ display: "block", marginBottom: "10px" }}>
              <label
                id="lblModalBatchId"
                style={{
                  fontSize: "10.5px",
                  fontWeight: 700,
                  color: "var(--text-muted)",
                }}
              >
                No Batch (Opsional)
              </label>
              <input
                type="text"
                id="inpBatchId"
                className="filter-input"
                placeholder="Contoh: B39-CRB-01 (Boleh kosong)"
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
              />
            </div>

            {/* BAGIAN 2: VERIFIKASI TPC (BEFORE & AFTER) */}
            <div
              style={{
                background: "rgba(2, 132, 199, 0.05)",
                border: "1px solid var(--card-border)",
                padding: "10px",
                borderRadius: "4px",
                marginBottom: "10px",
              }}
            >
              <div
                style={{
                  fontSize: "11px",
                  fontWeight: 800,
                  marginBottom: "8px",
                  color: "var(--pbi-blue)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span>🧫 Verifikasi TPC (Before &amp; After)</span>
                <span id="previewModalStatusTpc">{renderTpcPreview()}</span>
              </div>

              {/* Before (Opsional) */}
              <div style={{ marginBottom: "8px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2px" }}>
                  <label
                    style={{
                      fontSize: "10px",
                      color: "var(--text-muted)",
                      fontWeight: 700,
                    }}
                  >
                    Before TPC (Opsional)
                  </label>
                  {beforeManual && (
                    <button
                      type="button"
                      onClick={() => setBeforeManual("")}
                      style={{
                        background: "none",
                        border: "none",
                        fontSize: "9.5px",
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
                  id="inpBeforeTpc"
                  className="filter-input"
                  placeholder="Kosongkan untuk otomatis dari After sebelumnya"
                  value={beforeManual}
                  onChange={(e) => setBeforeManual(e.target.value)}
                />
                <div style={{ fontSize: "9.5px", color: "var(--text-muted)", marginTop: "2px" }}>
                  💡 Kosongkan untuk otomatis dari After sebelumnya (salinan otomatis catatan Batch sebelumnya).
                </div>
              </div>

              {/* Std TPC & Result (After) */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "10px",
                }}
              >
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <label
                      style={{
                        fontSize: "10px",
                        color: "var(--text-muted)",
                        fontWeight: 700,
                      }}
                    >
                      Std. TPC (Batas Maksimum) *
                    </label>
                    <span
                      style={{ fontSize: "9px", color: "var(--pbi-blue)", cursor: "pointer", textDecoration: "underline" }}
                      onClick={() => setStdTpc(stationKey === "StickInserter" || stationKey === "FinalExtractor" ? 400 : 200)}
                      title="Reset ke standar default alat"
                    >
                      Default
                    </span>
                  </div>
                  <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                    <span style={{ position: "absolute", left: "8px", fontWeight: 700, color: "var(--text-muted)", fontSize: "11px" }}>≤</span>
                    <input
                      type="number"
                      id="inpStdTpc"
                      className="filter-input"
                      value={stdTpc}
                      onChange={(e) => {
                        const newStd = Number(e.target.value) || 0;
                        setStdTpc(newStd);
                        if (!isFgManuallyChanged && resultTpc) {
                          const num = Number(resultTpc.trim());
                          const isOut = (!isNaN(num) && num > newStd) || resultTpc.toUpperCase().includes("TNTC");
                          setStatusFg(isOut ? "Not Good" : "Good");
                        }
                      }}
                      required
                      min={1}
                      style={{
                        paddingLeft: "20px",
                        paddingRight: "60px",
                        fontWeight: 700,
                        textAlign: "right",
                      }}
                    />
                    <span style={{ position: "absolute", right: "8px", fontSize: "9.5px", color: "var(--text-muted)", pointerEvents: "none" }}>
                      {category === "CIP" ? "CFU/mL" : "CFU/swab"}
                    </span>
                  </div>
                </div>
                <div>
                  <label
                    style={{
                      fontSize: "10px",
                      color: "var(--text-muted)",
                      fontWeight: 700,
                    }}
                  >
                    Result (After) Aktual ({category === "CIP" ? "CFU/mL" : "CFU/swab"}) *
                  </label>
                  <input
                    type="text"
                    id="inpResultTpc"
                    className="filter-input"
                    placeholder="Contoh: 15 atau TNTC"
                    required
                    value={resultTpc}
                    onChange={(e) => {
                      const val = e.target.value;
                      setResultTpc(val);
                      if (!isFgManuallyChanged) {
                        const num = Number(val.trim());
                        const isOut = (!isNaN(num) && num > stdTpc) || val.toUpperCase().includes("TNTC");
                        setStatusFg(isOut ? "Not Good" : "Good");
                      }
                    }}
                  />
                </div>
              </div>

              {/* Status Finished Good (FG) */}
              <div style={{ marginTop: "10px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "10px",
                    color: "var(--text-muted)",
                    fontWeight: 700,
                    marginBottom: "3px",
                  }}
                >
                  Status Finished Good (FG) *
                </label>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <select
                    id="inpStatusFg"
                    className="filter-select"
                    value={statusFg}
                    onChange={(e) => {
                      setStatusFg(e.target.value);
                      setIsFgManuallyChanged(true);
                    }}
                    style={{
                      flex: 1,
                      fontWeight: 700,
                      color: statusFg === "Good" ? "var(--color-in-spec)" : "var(--color-out-spec)",
                    }}
                  >
                    <option value="Good">🟢 Good</option>
                    <option value="Not Good">🔴 Not Good</option>
                  </select>
                  {isFgManuallyChanged && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsFgManuallyChanged(false);
                        const num = Number(resultTpc.trim());
                        const isOut = (!isNaN(num) && num > (stationKey === "StickInserter" || stationKey === "FinalExtractor" ? 400 : 200)) || resultTpc.toUpperCase().includes("TNTC");
                        setStatusFg(isOut ? "Not Good" : "Good");
                      }}
                      style={{
                        background: "none",
                        border: "none",
                        fontSize: "9.5px",
                        color: "#0284c7",
                        cursor: "pointer",
                        textDecoration: "underline",
                        whiteSpace: "nowrap",
                      }}
                    >
                      Reset Otomatis
                    </button>
                  )}
                </div>
                <div style={{ fontSize: "9.5px", color: "var(--text-muted)", marginTop: "2px" }}>
                  💡 Default otomatis mengikuti hasil TPC (Out Spec = Not Good), namun fleksibel dapat diubah manual menjadi Good jika ada persetujuan QA.
                </div>
              </div>
            </div>

            {/* BAGIAN 3: PERSONIL BERTANGGUNG JAWAB */}
            <div
              style={{
                fontSize: "11px",
                fontWeight: 800,
                color: "var(--pbi-blue)",
                marginBottom: "6px",
                display: "flex",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <span>👤</span> Personil Bertanggung Jawab
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "8px",
                marginBottom: "14px",
              }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2px" }}>
                  <label
                    style={{
                      fontSize: "10.5px",
                      fontWeight: 700,
                      color: "var(--text-muted)",
                    }}
                  >
                    PIC (Person in Charge) *
                  </label>
                  {picName && (
                    <button
                      type="button"
                      onClick={() => setPicName("")}
                      style={{ border: "none", background: "none", color: "#dc2626", fontSize: "10px", cursor: "pointer", padding: 0 }}
                      title="Hapus / Kosongkan untuk ketik baru"
                    >
                      ✕ Hapus
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  id="inpPicName"
                  list="picDatalist"
                  className="filter-input"
                  placeholder="Pilih atau ketik nama PIC..."
                  required
                  value={picName}
                  onChange={(e) => setPicName(e.target.value)}
                />
                <datalist id="picDatalist">
                  {picList.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
              </div>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2px" }}>
                  <label
                    style={{
                      fontSize: "10.5px",
                      fontWeight: 700,
                      color: "var(--text-muted)",
                    }}
                  >
                    SPV (Supervisor) *
                  </label>
                  {spvName && (
                    <button
                      type="button"
                      onClick={() => setSpvName("")}
                      style={{ border: "none", background: "none", color: "#dc2626", fontSize: "10px", cursor: "pointer", padding: 0 }}
                      title="Hapus / Kosongkan untuk ketik baru"
                    >
                      ✕ Hapus
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  id="inpSpvName"
                  list="spvDatalist"
                  className="filter-input"
                  placeholder="Pilih atau ketik nama SPV..."
                  required
                  value={spvName}
                  onChange={(e) => setSpvName(e.target.value)}
                />
                <datalist id="spvDatalist">
                  {spvList.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "8px",
                paddingTop: "8px",
                borderTop: "1px solid var(--card-border)",
              }}
            >
              <button type="button" className="nav-btn" onClick={onClose}>
                Batal
              </button>
              <button type="submit" className="nav-btn primary">
                ✅ Simpan Laporan
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
