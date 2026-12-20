import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { errorText } from "../lib/errors";
import { ToastContext } from "../lib/toast";
import { Icon, IconButton } from "./ui";

const ICONS = { success: "check", error: "alert", info: "info" };
// Errors stay longer because there is a reason to read
const DURATION = { success: 4000, error: 10000, info: 4000 };

function ToastMessage({ toast, onDismiss }) {
  const { id, type, title, detail } = toast;

  useEffect(() => {
    const timer = setTimeout(() => onDismiss(id), DURATION[type]);
    return () => clearTimeout(timer);
  }, [id, type, onDismiss]);

  return (
    <div
      className={`toast toast--${type}`}
      role={type === "error" ? "alert" : "status"}
    >
      <Icon name={ICONS[type]} />
      <div className="toast__text">
        <div>{title}</div>
        {detail && <div className="toast__detail">{detail}</div>}
      </div>
      <IconButton icon="close" label="Dismiss" onClick={() => onDismiss(id)} />
    </div>
  );
}

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const value = useMemo(() => {
    function showToast({ type = "info", title, detail }) {
      const toast = { id: nextId.current++, type, title, detail };
      // Repeating a failed action replaces its toast instead of stacking up
      setToasts((prev) => [...prev.filter((t) => t.title !== title), toast]);
    }
    function showError(title, err) {
      console.error(title, err);
      showToast({ type: "error", title, detail: errorText(err) });
    }
    return { showToast, showError };
  }, []);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toasts">
        {toasts.map((toast) => (
          <ToastMessage key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
