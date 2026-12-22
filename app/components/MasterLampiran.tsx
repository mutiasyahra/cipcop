"use client";

import React, { useState, useMemo } from "react";
import { MASTER_STATION_DATA } from "@/lib/master-station-data";

interface MasterLampiranProps {
  forceOpen?: boolean;
}

export interface StationVerificationItem {
  id: string;
  line: "Line Alpha" | "Line Beta" | "Line Gamma";
  namaForm: string;
  stationName: string;
  desc: string;
  kategori: "CIP" | "COP";
  klasifikasi: "Kontak Produk" | "Non-Kontak Produk";
  periodic: string;
  standar: string;
  keterangan: string;
}

export const MASTER_LAMPIRAN_C_DATA: StationVerificationItem[] = MASTER_STATION_DATA.map((st) => {
  const isSpecial200 = st.id === "DepositorProduct" || st.id === "StickInserter" || st.id === "FinalExtractor";
  const unit = st.kategori === "CIP" ? "CFU/mL" : "CFU/cm²";
  return {
    id: st.nama,
    line: (st.line as "Line Alpha" | "Line Beta" | "Line Gamma") || "Line Alpha",
    namaForm: st.nama,
    stationName: st.nama,
    desc: `${st.nama} (${st.line || "Line Alpha"})`,
    kategori: st.kategori,
    klasifikasi: st.kontakProduk ? "Kontak Produk" : "Non-Kontak Produk",
    periodic: st.periodic,
    standar: `≤ ${isSpecial200 ? 200 : 100} ${unit}`,
    keterangan: isSpecial200
      ? "Data dummy portofolio - Standar khusus ≤ 200"
      : "Data dummy portofolio - Terverifikasi aman",
  };
});

export function MasterLampiran({ forceOpen }: MasterLampiranProps) {
  const [activeTab, setActiveTab] = useState<"A" | "B" | "C">("C");
  const [lineFilter, setLineFilter] = useState<string>("ALL");
  const [kategoriFilter, setKategoriFilter] = useState<string>("ALL");
  const [klasifikasiFilter, setKlasifikasiFilter] = useState<string>("ALL");

  const filteredC = useMemo(() => {
    return MASTER_LAMPIRAN_C_DATA.filter((item) => {
      if (lineFilter !== "ALL" && item.line !== lineFilter) return false;
      if (kategoriFilter !== "ALL" && item.kategori !== kategoriFilter) return false;
      if (klasifikasiFilter !== "ALL" && item.klasifikasi !== klasifikasiFilter) return false;
      return true;
    });
  }, [lineFilter, kategoriFilter, klasifikasiFilter]);

  return (
    <section
      className="section-card"
      style={{
        marginTop: "16px",
        background: "var(--card-bg, #ffffff)",
        border: "1px solid var(--border-color, #e2e8f0)",
        borderRadius: "10px",
        padding: "16px 20px",
        boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          paddingBottom: "12px",
          borderBottom: "1px solid var(--border-color, #e2e8f0)",
          marginBottom: "14px",
        }}
      >
        <div>
          <h2 style={{ fontSize: "15px", fontWeight: 700, margin: 0 }}>
            📚 Master Lampiran & Standar Sanitasi (Data Dummy Portofolio)
          </h2>
          <p style={{ fontSize: "12px", color: "var(--text-muted, #64748b)", margin: "4px 0 0" }}>
            Referensi prosedur CIP, COP, dan verifikasi station menggunakan data simulasi.
          </p>
        </div>
        <div style={{ display: "flex", gap: "6px" }}>
          {(["A", "B", "C"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`nav-btn ${activeTab === tab ? "primary" : ""}`}
              style={{
                padding: "6px 14px",
                fontSize: "12px",
                fontWeight: 700,
                borderRadius: "6px",
              }}
            >
              Lampiran {tab}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "A" && (
        <div style={{ fontSize: "12px", lineHeight: 1.6 }}>
          <h3 style={{ fontSize: "13px", fontWeight: 700, marginBottom: "8px" }}>
            Lampiran A: Prosedur Standar CIP (Clean-In-Place)
          </h3>
          <div style={{ overflowX: "auto" }}>
            <table className="matrix-table" style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", padding: "8px 10px" }}>Tahap</th>
                  <th style={{ textAlign: "left", padding: "8px 10px" }}>Media / Larutan</th>
                  <th style={{ textAlign: "left", padding: "8px 10px" }}>Suhu Target</th>
                  <th style={{ textAlign: "left", padding: "8px 10px" }}>Durasi</th>
                  <th style={{ textAlign: "left", padding: "8px 10px" }}>Catatan</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ padding: "8px 10px" }}>1. Pre-Rinse</td>
                  <td style={{ padding: "8px 10px" }}>Air Bersih</td>
                  <td style={{ padding: "8px 10px" }}>25 - 35 °C</td>
                  <td style={{ padding: "8px 10px" }}>5 - 10 Menit</td>
                  <td style={{ padding: "8px 10px" }}>Membilas sisa produk awal</td>
                </tr>
                <tr>
                  <td style={{ padding: "8px 10px" }}>2. Caustic Wash</td>
                  <td style={{ padding: "8px 10px" }}>Larutan Alkali 1.5%</td>
                  <td style={{ padding: "8px 10px" }}>70 - 75 °C</td>
                  <td style={{ padding: "8px 10px" }}>15 - 20 Menit</td>
                  <td style={{ padding: "8px 10px" }}>Menghilangkan residu organik</td>
                </tr>
                <tr>
                  <td style={{ padding: "8px 10px" }}>3. Intermediate Rinse</td>
                  <td style={{ padding: "8px 10px" }}>Air Bersih</td>
                  <td style={{ padding: "8px 10px" }}>25 - 35 °C</td>
                  <td style={{ padding: "8px 10px" }}>5 - 10 Menit</td>
                  <td style={{ padding: "8px 10px" }}>Membilas sisa larutan alkali hingga netral</td>
                </tr>
                <tr>
                  <td style={{ padding: "8px 10px" }}>4. Acid / Sanitizer</td>
                  <td style={{ padding: "8px 10px" }}>Larutan Sanitasi Standar</td>
                  <td style={{ padding: "8px 10px" }}>60 - 65 °C</td>
                  <td style={{ padding: "8px 10px" }}>10 - 15 Menit</td>
                  <td style={{ padding: "8px 10px" }}>Desinfeksi akhir sebelum produksi</td>
                </tr>
                <tr>
                  <td style={{ padding: "8px 10px" }}>5. Final Rinse</td>
                  <td style={{ padding: "8px 10px" }}>Air Steril / RO</td>
                  <td style={{ padding: "8px 10px" }}>20 - 30 °C</td>
                  <td style={{ padding: "8px 10px" }}>5 Menit</td>
                  <td style={{ padding: "8px 10px" }}>Pengambilan sampel uji mikrobiologi (TPC)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "B" && (
        <div style={{ fontSize: "12px", lineHeight: 1.6 }}>
          <h3 style={{ fontSize: "13px", fontWeight: 700, marginBottom: "8px" }}>
            Lampiran B: Prosedur Standar COP (Clean-Out-of-Place)
          </h3>
          <div style={{ overflowX: "auto" }}>
            <table className="matrix-table" style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", padding: "8px 10px" }}>Tahap</th>
                  <th style={{ textAlign: "left", padding: "8px 10px" }}>Metode</th>
                  <th style={{ textAlign: "left", padding: "8px 10px" }}>Standar Kebersihan</th>
                  <th style={{ textAlign: "left", padding: "8px 10px" }}>Frekuensi</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ padding: "8px 10px" }}>1. Pembongkaran</td>
                  <td style={{ padding: "8px 10px" }}>Manual oleh Operator</td>
                  <td style={{ padding: "8px 10px" }}>Komponen terpisah aman</td>
                  <td style={{ padding: "8px 10px" }}>Setiap ganti batch</td>
                </tr>
                <tr>
                  <td style={{ padding: "8px 10px" }}>2. Perendaman & Sikat</td>
                  <td style={{ padding: "8px 10px" }}>Detergen Food-Grade</td>
                  <td style={{ padding: "8px 10px" }}>Bebas residu visual</td>
                  <td style={{ padding: "8px 10px" }}>Setiap ganti batch</td>
                </tr>
                <tr>
                  <td style={{ padding: "8px 10px" }}>3. Pembilasan & Sanitasi</td>
                  <td style={{ padding: "8px 10px" }}>Air Bersih + Sanitizer</td>
                  <td style={{ padding: "8px 10px" }}>Swab Test ≤ 100 CFU/cm²</td>
                  <td style={{ padding: "8px 10px" }}>Setiap ganti batch</td>
                </tr>
                <tr>
                  <td style={{ padding: "8px 10px" }}>4. Pengeringan & Pasang</td>
                  <td style={{ padding: "8px 10px" }}>Angin Bersih / Rak Kering</td>
                  <td style={{ padding: "8px 10px" }}>Kering sempurna sebelum rakit</td>
                  <td style={{ padding: "8px 10px" }}>Sebelum start produksi</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "C" && (
        <div style={{ fontSize: "12px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
              marginBottom: "12px",
            }}
          >
            <h3 style={{ fontSize: "13px", fontWeight: 700, margin: 0 }}>
              Lampiran C: Verifikasi Station & Klasifikasi Kontak Produk
            </h3>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <select
                className="filter-input"
                style={{ padding: "5px 10px", fontSize: "12px", width: "auto" }}
                value={lineFilter}
                onChange={(e) => setLineFilter(e.target.value)}
              >
                <option value="ALL">Semua Line</option>
                <option value="Line Alpha">Line Alpha</option>
                <option value="Line Beta">Line Beta</option>
                <option value="Line Gamma">Line Gamma</option>
              </select>

              <select
                className="filter-input"
                style={{ padding: "5px 10px", fontSize: "12px", width: "auto" }}
                value={kategoriFilter}
                onChange={(e) => setKategoriFilter(e.target.value)}
              >
                <option value="ALL">Semua Kategori</option>
                <option value="CIP">CIP</option>
                <option value="COP">COP</option>
              </select>

              <select
                className="filter-input"
                style={{ padding: "5px 10px", fontSize: "12px", width: "auto" }}
                value={klasifikasiFilter}
                onChange={(e) => setKlasifikasiFilter(e.target.value)}
              >
                <option value="ALL">Semua Klasifikasi</option>
                <option value="Kontak Produk">Kontak Produk</option>
                <option value="Non-Kontak Produk">Non-Kontak Produk</option>
              </select>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table className="matrix-table" style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", padding: "8px 10px" }}>ID Station</th>
                  <th style={{ textAlign: "left", padding: "8px 10px" }}>Line</th>
                  <th style={{ textAlign: "left", padding: "8px 10px" }}>Nama Station</th>
                  <th style={{ textAlign: "left", padding: "8px 10px" }}>Kategori</th>
                  <th style={{ textAlign: "left", padding: "8px 10px" }}>Klasifikasi</th>
                  <th style={{ textAlign: "left", padding: "8px 10px" }}>Periodic</th>
                  <th style={{ textAlign: "left", padding: "8px 10px" }}>Standar</th>
                  <th style={{ textAlign: "left", padding: "8px 10px" }}>Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {filteredC.map((item) => (
                  <tr key={item.id}>
                    <td style={{ padding: "8px 10px" }}><code>{item.stationName}</code></td>
                    <td style={{ padding: "8px 10px" }}>{item.line}</td>
                    <td style={{ padding: "8px 10px" }}><strong>{item.stationName}</strong></td>
                    <td style={{ padding: "8px 10px" }}>
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: "4px",
                          fontSize: "11px",
                          fontWeight: 700,
                          background: item.kategori === "CIP" ? "rgba(14,165,233,0.12)" : "rgba(168,85,247,0.12)",
                          color: item.kategori === "CIP" ? "#0284c7" : "#7e22ce",
                        }}
                      >
                        {item.kategori}
                      </span>
                    </td>
                    <td style={{ padding: "8px 10px" }}>{item.klasifikasi}</td>
                    <td style={{ padding: "8px 10px" }}>{item.periodic}</td>
                    <td style={{ padding: "8px 10px" }}>{item.standar}</td>
                    <td style={{ padding: "8px 10px", color: "var(--text-muted, #64748b)" }}>{item.keterangan}</td>
                  </tr>
                ))}
                {filteredC.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ textAlign: "center", padding: "16px", color: "var(--text-muted)" }}>
                      Tidak ada station yang sesuai filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
