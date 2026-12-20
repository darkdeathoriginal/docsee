import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api";
import { errorText } from "../lib/errors";
import { Button, Notice, StatusBadge } from "./ui";

export default function LogViewer({ containerId, streamUrl, onFlush }) {
  const [logs, setLogs] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState(null);
  const [flushError, setFlushError] = useState(null);
  const logsEndRef = useRef(null);
  const abortControllerRef = useRef(null);

  const endpoint =
    streamUrl || (containerId ? `/api/containers/${containerId}/logs` : null);

  const stopStreaming = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  }, []);

  const startStreaming = useCallback(async () => {
    if (!endpoint) return;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsStreaming(true);
    setError(null);

    try {
      const token = api.getToken();
      const res = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Failed to stream logs (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (!controller.signal.aborted) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        const batch = [];
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.log !== undefined) {
                batch.push({
                  text: data.log,
                  stream: data.stream || "stdout",
                });
              }
            } catch {
              /* ignore */
            }
          }
        }

        if (batch.length > 0) {
          setLogs((prev) => {
            const next = [...prev, ...batch];
            return next.length > 500 ? next.slice(-500) : next;
          });
        }
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        console.error("Log streaming error:", err);
        setError(err.message || "Log stream disconnected");
      }
    }

    if (abortControllerRef.current === controller) {
      abortControllerRef.current = null;
      setIsStreaming(false);
    }
  }, [endpoint]);

  useEffect(() => {
    const startTimer = setTimeout(() => {
      setLogs([]);
      startStreaming();
    }, 0);

    return () => {
      clearTimeout(startTimer);
      stopStreaming();
    };
  }, [startStreaming, stopStreaming]);

  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs]);

  async function handleFlush() {
    if (!onFlush) return;
    setFlushError(null);
    try {
      await onFlush();
      setLogs([]);
    } catch (err) {
      setFlushError(errorText(err));
    }
  }

  function handleToggleStream() {
    if (isStreaming) {
      stopStreaming();
    } else {
      setLogs([]);
      startStreaming();
    }
  }

  return (
    <div>
      <div className="console-bar">
        <StatusBadge status={isStreaming ? "running" : "paused"}>
          {isStreaming ? "Live" : "Paused"}
        </StatusBadge>
        <div className="btn-row">
          {onFlush && (
            <Button
              variant="danger-quiet"
              size="sm"
              icon="trash"
              onClick={handleFlush}
            >
              Flush log files
            </Button>
          )}
          <Button variant="quiet" size="sm" onClick={() => setLogs([])}>
            Clear view
          </Button>
          <Button
            size="sm"
            icon={isStreaming ? "pause" : "play"}
            onClick={handleToggleStream}
          >
            {isStreaming ? "Pause" : "Resume"}
          </Button>
        </div>
      </div>
      {flushError !== null && (
        <Notice title="Couldn't flush the log files">{flushError}</Notice>
      )}
      <div className="console" tabIndex={0} role="log" aria-label="Log output">
        {error ? (
          <div className="console__line--stderr">{error}</div>
        ) : logs.length === 0 ? (
          <div className="console__hint">Waiting for logs</div>
        ) : (
          logs.map((entry, i) => (
            <div
              key={i}
              className={
                entry.stream === "stderr" ? "console__line--stderr" : undefined
              }
            >
              {entry.text}
            </div>
          ))
        )}
        <div ref={logsEndRef} />
      </div>
    </div>
  );
}
