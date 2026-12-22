"use client";

import React, { useState } from "react";

interface LoginAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: { id: number; username: string; namaTampil: string }) => void;
}

export function LoginAdminModal({
  isOpen,
  onClose,
  onLoginSuccess,
}: LoginAdminModalProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMessage(data.message || "Username atau password salah.");
        setLoading(false);
        return;
      }

      setUsername("");
      setPassword("");
      onLoginSuccess(data.user);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal menghubungi server.");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setErrorMessage(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demo: true }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMessage(data.message || "Gagal login sebagai Demo Admin.");
        setLoading(false);
        return;
      }

      setUsername("");
      setPassword("");
      onLoginSuccess(data.user);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || "Gagal menghubungi server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="modal-overlay active"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 10000,
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.55)",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-box"
        style={{
          maxWidth: "400px",
          width: "92%",
          borderRadius: "8px",
          background: "var(--card-bg, #ffffff)",
          boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
        }}
      >
        <div className="modal-header">
          <div className="modal-title">
            <span>🔐</span> Login Admin (Mode Edit)
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
          >
            &times;
          </button>
        </div>

        <div className="modal-body" style={{ padding: "16px 20px" }}>
          {errorMessage && (
            <div
              style={{
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#991b1b",
                borderRadius: "6px",
                padding: "8px 12px",
                fontSize: "11px",
                fontWeight: 600,
                marginBottom: "14px",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <span>⚠️</span> {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: "12px" }}>
              <label
                style={{
                  display: "block",
                  fontSize: "11px",
                  fontWeight: 700,
                  marginBottom: "4px",
                  color: "var(--text-muted)",
                }}
              >
                Username
              </label>
              <input
                type="text"
                className="filter-input"
                style={{ width: "100%", padding: "7px 10px", fontSize: "12px" }}
                required
                autoFocus
                placeholder="Masukkan username admin"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div style={{ marginBottom: "16px" }}>
              <label
                style={{
                  display: "block",
                  fontSize: "11px",
                  fontWeight: 700,
                  marginBottom: "4px",
                  color: "var(--text-muted)",
                }}
              >
                Password
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPassword ? "text" : "password"}
                  className="filter-input"
                  style={{ width: "100%", padding: "7px 32px 7px 10px", fontSize: "12px" }}
                  required
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: "absolute",
                    right: "8px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    fontSize: "13px",
                    padding: 0,
                    opacity: 0.7,
                  }}
                  title={showPassword ? "Sembunyikan" : "Tampilkan"}
                >
                  {showPassword ? "🙈" : "👁️"}
                </button>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={onClose}
                  disabled={loading}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="nav-btn primary"
                  style={{ padding: "6px 16px", borderRadius: "4px", fontWeight: 700 }}
                  disabled={loading}
                >
                  {loading ? "Memproses..." : "Masuk"}
                </button>
              </div>

              <div
                style={{
                  borderTop: "1px dashed var(--border-color, #e2e8f0)",
                  paddingTop: "10px",
                  marginTop: "4px",
                  textAlign: "center",
                }}
              >
                <button
                  type="button"
                  onClick={handleDemoLogin}
                  disabled={loading}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border: "1px solid #0ea5e9",
                    background: "rgba(14, 165, 233, 0.08)",
                    color: "#0284c7",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: loading ? "not-allowed" : "pointer",
                  }}
                >
                  🚀 Login sebagai Demo Admin (Tanpa Password)
                </button>
                <div
                  style={{
                    fontSize: "10px",
                    color: "var(--text-muted)",
                    marginTop: "6px",
                  }}
                >
                  Atau gunakan akun demo: <code>admin</code> / <code>admin123</code>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
