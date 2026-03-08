import React, { useEffect, useState, useCallback } from "react";

export interface ToastMessage {
  id: number;
  text: string;
  type: "success" | "error" | "info";
}

let toastId = 0;
let addToastFn: ((msg: Omit<ToastMessage, "id">) => void) | null = null;

export function showToast(text: string, type: ToastMessage["type"] = "info") {
  addToastFn?.({ text, type });
}

const Toast: React.FC = () => {
  const [messages, setMessages] = useState<ToastMessage[]>([]);

  const addToast = useCallback((msg: Omit<ToastMessage, "id">) => {
    const id = ++toastId;
    setMessages((prev) => [...prev, { ...msg, id }]);
    setTimeout(() => {
      setMessages((prev) => prev.filter((m) => m.id !== id));
    }, 3000);
  }, []);

  useEffect(() => {
    addToastFn = addToast;
    return () => { addToastFn = null; };
  }, [addToast]);

  if (messages.length === 0) return null;

  return (
    <div style={containerStyle}>
      {messages.map((m) => (
        <div key={m.id} style={{ ...toastStyle, background: bgMap[m.type] }}>
          {m.text}
        </div>
      ))}
    </div>
  );
};

const bgMap: Record<string, string> = {
  success: "var(--toast-success-bg)",
  error: "var(--toast-error-bg)",
  info: "var(--toast-info-bg)",
};

const containerStyle: React.CSSProperties = {
  position: "fixed",
  bottom: "calc(var(--tab-height) + var(--space-md))",
  left: "50%",
  transform: "translateX(-50%)",
  zIndex: 1000,
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-sm)",
  maxWidth: "90vw",
};

const toastStyle: React.CSSProperties = {
  padding: "var(--space-sm) var(--space-md)",
  borderRadius: "var(--radius)",
  color: "var(--text-white)",
  fontSize: "var(--font-size-sm)",
  fontWeight: 600,
  textAlign: "center",
  animation: "toast-in 0.2s ease-out",
};

export default Toast;
