"use client";

import React, { useEffect, useState } from "react";

export type ToastType = "success" | "error" | "warning" | "info" | "delete";

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  message: string;
  duration?: number;
}

interface ToastNotificationProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

const TYPE_CONFIG: Record<
  ToastType,
  {
    icon: string;
    accentColor: string;
    badgeBg: string;
    border: string;
    label: string;
  }
> = {
  success: {
    icon: "✅",
    accentColor: "#10b981",
    badgeBg: "rgba(16, 185, 129, 0.15)",
    border: "rgba(16, 185, 129, 0.35)",
    label: "BERHASIL",
  },
  delete: {
    icon: "🗑️",
    accentColor: "#f43f5e",
    badgeBg: "rgba(244, 63, 94, 0.15)",
    border: "rgba(244, 63, 94, 0.4)",
    label: "DATA DIHAPUS",
  },
  error: {
    icon: "❌",
    accentColor: "#ef4444",
    badgeBg: "rgba(239, 68, 68, 0.15)",
    border: "rgba(239, 68, 68, 0.35)",
    label: "GAGAL",
  },
  warning: {
    icon: "⚠️",
    accentColor: "#f59e0b",
    badgeBg: "rgba(245, 158, 11, 0.15)",
    border: "rgba(245, 158, 11, 0.35)",
    label: "PERINGATAN",
  },
  info: {
    icon: "ℹ️",
    accentColor: "#3b82f6",
    badgeBg: "rgba(59, 130, 246, 0.15)",
    border: "rgba(59, 130, 246, 0.35)",
    label: "INFORMASI",
  },
};

function ToastCard({
  toast,
  onDismiss,
}: {
  toast: ToastItem;
  onDismiss: (id: string) => void;
}) {
  const config = TYPE_CONFIG[toast.type] || TYPE_CONFIG.info;
  const duration = toast.duration || 4500;
  const [progress, setProgress] = useState(100);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const interval = 50;
    const step = (interval / duration) * 100;

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev <= step) {
          clearInterval(timer);
          // Defer dismiss to avoid setState-during-render warning
          setTimeout(() => onDismiss(toast.id), 0);
          return 0;
        }
        return prev - step;
      });
    }, interval);

    return () => clearInterval(timer);
  }, [duration, isPaused, onDismiss, toast.id]);

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      style={{
        width: "min(400px, 92vw)",
        background: "rgba(15, 23, 42, 0.95)",
        backdropFilter: "blur(12px)",
        color: "#f8fafc",
        borderRadius: "14px",
        border: `1px solid ${config.border}`,
        boxShadow: "0 18px 40px -10px rgba(0, 0, 0, 0.55), 0 0 1px 1px rgba(255, 255, 255, 0.08)",
        overflow: "hidden",
        position: "relative",
        display: "flex",
        flexDirection: "column",
        transition: "all 0.25s ease-out",
        animation: "slideInRight 0.28s cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: "10px", padding: "14px 16px" }}>
        <div
          style={{
            fontSize: "20px",
            lineHeight: 1,
            padding: "4px",
            borderRadius: "8px",
            background: config.badgeBg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {config.icon}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "3px" }}>
            <span
              style={{
                fontSize: "9.5px",
                fontWeight: 800,
                color: config.accentColor,
                letterSpacing: "0.5px",
                textTransform: "uppercase",
              }}
            >
              {config.label}
            </span>
          </div>
          <h4
            style={{
              margin: 0,
              fontSize: "13px",
              fontWeight: 700,
              color: "#ffffff",
              lineHeight: 1.3,
            }}
          >
            {toast.title}
          </h4>
          <p
            style={{
              margin: "4px 0 0 0",
              fontSize: "11.5px",
              color: "#cbd5e1",
              lineHeight: 1.45,
              wordBreak: "break-word",
              whiteSpace: "pre-line",
            }}
          >
            {toast.message}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onDismiss(toast.id)}
          aria-label="Tutup notifikasi"
          style={{
            background: "transparent",
            border: "none",
            color: "#94a3b8",
            cursor: "pointer",
            fontSize: "14px",
            lineHeight: 1,
            padding: "4px",
            borderRadius: "6px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transition: "color 0.15s ease",
          }}
          onMouseOver={(e) => ((e.currentTarget as HTMLElement).style.color = "#ffffff")}
          onMouseOut={(e) => ((e.currentTarget as HTMLElement).style.color = "#94a3b8")}
        >
          ✕
        </button>
      </div>

      {/* Progress countdown bar */}
      <div
        style={{
          height: "3px",
          width: "100%",
          background: "rgba(255, 255, 255, 0.08)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${progress}%`,
            background: config.accentColor,
            transition: isPaused ? "none" : "width 50ms linear",
          }}
        />
      </div>
    </div>
  );
}

export function ToastContainer({
  toasts,
  onDismiss,
}: ToastNotificationProps) {
  if (toasts.length === 0) return null;

  return (
    <>
      <style>{`
        @keyframes slideInRight {
          from {
            opacity: 0;
            transform: translateX(30px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
        }
      `}</style>
      <div
        style={{
          position: "fixed",
          top: "24px",
          right: "24px",
          zIndex: 99999,
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          pointerEvents: "auto",
        }}
      >
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} onDismiss={onDismiss} />
        ))}
      </div>
    </>
  );
}
