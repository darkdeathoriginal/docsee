import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import LogViewer from "../components/LogViewer";
import {
  Button,
  ConfirmDialog,
  DataTable,
  DetailList,
  EmptyState,
  IconButton,
  Meter,
  Modal,
  PageHeader,
  Panel,
  SegmentedControl,
  Spinner,
  StatStrip,
  StatusBadge,
} from "../components/ui";
import { formatBytes, formatUptime } from "../lib/format";
import { useToast } from "../lib/toast";

export default function PM2() {
  const { showError } = useToast();
  const [processes, setProcesses] = useState([]);
  const [liveStats, setLiveStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState({});
  const [filter, setFilter] = useState("all");
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [logsModal, setLogsModal] = useState(null);
  const [detailModal, setDetailModal] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [error, setError] = useState(null);
  const eventSourceRef = useRef(null);

  async function loadProcesses() {
    try {
      setError(null);
      const data = await api.getPm2Processes();
      setProcesses(data);
    } catch (err) {
      setError(err.message);
      console.error("Failed to load PM2 processes:", err);
    }
    setLoading(false);
  }

  useEffect(() => {
    // Initial data load (async, setState happens in callback)
    let cancelled = false;
    (async () => {
      try {
        setError(null);
        const data = await api.getPm2Processes();
        if (!cancelled) setProcesses(data);
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
          console.error("Failed to load PM2 processes:", err);
        }
      }
      if (!cancelled) setLoading(false);
    })();

    // Connect to PM2 stats SSE
    const es = api.streamPm2Stats();
    eventSourceRef.current = es;
    es.onmessage = (e) => {
      try {
        setLiveStats(JSON.parse(e.data));
      } catch {
        /* ignore parse errors */
      }
    };
    es.onerror = () => {};

    return () => {
      cancelled = true;
      es.close();
    };
  }, []);

  async function doAction(proc, action) {
    const id = proc.pm_id;
    setActionLoading((prev) => ({ ...prev, [id]: action }));
    try {
      if (action === "start") await api.pm2Start(id);
      if (action === "stop") await api.pm2Stop(id);
      if (action === "restart") await api.pm2Restart(id);
      if (action === "reload") await api.pm2Reload(id);
      await loadProcesses();
    } catch (err) {
      showError(`Couldn't ${action} ${proc.name}`, err);
    }
    setActionLoading((prev) => ({ ...prev, [id]: null }));
  }

  async function deleteProcess(proc) {
    const id = proc.pm_id;
    setActionLoading((prev) => ({ ...prev, [id]: "delete" }));
    try {
      await api.pm2Delete(id);
      await loadProcesses();
    } catch (err) {
      showError(`Couldn't delete ${proc.name}`, err);
    }
    setConfirmDelete(null);
    setActionLoading((prev) => ({ ...prev, [id]: null }));
  }

  function openLogs(proc) {
    setLogsModal(proc);
  }

  async function flushLogs(id) {
    await api.pm2Flush(id);
  }

  async function openDetail(proc) {
    setDetailModal(proc);
    setDetailData(null);
    try {
      const data = await api.pm2Describe(proc.pm_id);
      setDetailData(data);
    } catch (err) {
      setDetailModal(null);
      showError(`Couldn't load details for ${proc.name}`, err);
    }
  }

  // Merge static process list with live stats
  const mergedProcesses = processes.map((p) => {
    const live = liveStats?.processes?.find((s) => s.pm_id === p.pm_id);
    return {
      ...p,
      cpu: live?.cpu ?? p.cpu,
      memory: live?.memory ?? p.memory,
      status: live?.status ?? p.status,
    };
  });

  const summary = liveStats?.summary || {
    total: processes.length,
    online: processes.filter((p) => p.status === "online").length,
    stopped: processes.filter(
      (p) => p.status === "stopped" || p.status === "errored",
    ).length,
    totalCpu: "0.0",
    totalMemory: 0,
  };

  const filtered = mergedProcesses.filter((p) => {
    if (filter === "online") return p.status === "online";
    if (filter === "stopped")
      return p.status === "stopped" || p.status === "errored";
    return true;
  });

  function reload() {
    setLoading(true);
    loadProcesses();
  }

  if (loading) return <Spinner />;

  if (error) {
    return (
      <>
        <PageHeader title="PM2 processes" />
        <Panel flush>
          <EmptyState
            icon="alert"
            title="PM2 isn't available"
            action={
              <Button variant="primary" icon="restart" onClick={reload}>
                Try again
              </Button>
            }
          >
            {error}
          </EmptyState>
        </Panel>
      </>
    );
  }

  const columns = [
    {
      key: "name",
      header: "Name",
      kind: "primary",
      render: (p) => (
        <>
          <button type="button" className="link" onClick={() => openDetail(p)}>
            {p.name}
          </button>
          <span className="cell-sub mono">
            ID {p.pm_id}, PID {p.pid || "—"}
          </span>
        </>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (p) => <StatusBadge status={p.status} />,
    },
    {
      key: "cpu",
      header: "CPU",
      render: (p) => (
        <div>
          {p.cpu}%
          <Meter value={p.cpu} label={`${p.name} CPU`} size="sm" />
        </div>
      ),
    },
    {
      key: "memory",
      header: "Memory",
      kind: "nowrap",
      render: (p) => formatBytes(p.memory),
    },
    {
      key: "restarts",
      header: "Restarts",
      render: (p) =>
        p.restarts > 10 ? (
          <StatusBadge status="restarting">{p.restarts}</StatusBadge>
        ) : (
          p.restarts
        ),
    },
    {
      key: "uptime",
      header: "Uptime",
      kind: "nowrap",
      render: (p) => (p.uptime ? formatUptime(p.uptime) : "—"),
    },
    {
      key: "actions",
      header: "Actions",
      kind: "actions",
      render: (p) => {
        const busy = actionLoading[p.pm_id];
        const action = (name, icon, label) => (
          <IconButton
            icon={icon}
            label={label}
            disabled={!!busy}
            loading={busy === name}
            onClick={() => doAction(p, name)}
          />
        );
        return (
          <div className="btn-row">
            {p.status === "online" ? (
              <>
                {action("stop", "stop", "Stop")}
                {action("restart", "restart", "Restart")}
                {action("reload", "reload", "Reload")}
              </>
            ) : (
              action("start", "play", "Start")
            )}
            <IconButton icon="logs" label="Logs" onClick={() => openLogs(p)} />
            <IconButton
              icon="trash"
              label="Delete"
              variant="danger-quiet"
              disabled={!!busy}
              onClick={() => setConfirmDelete(p)}
            />
          </div>
        );
      },
    },
  ];

  const pm2Env = detailData?.pm2_env;

  return (
    <>
      <PageHeader
        title="PM2 processes"
        description="Node processes managed by PM2 on this host"
      >
        <SegmentedControl
          label="Filter processes"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All" },
            { value: "online", label: "Online" },
            { value: "stopped", label: "Stopped" },
          ]}
        />
        <Button icon="restart" onClick={reload}>
          Refresh
        </Button>
      </PageHeader>

      <StatStrip
        items={[
          { label: "Processes", value: summary.total },
          {
            label: "Online",
            value: summary.online,
            tone: summary.online > 0 ? "running" : undefined,
          },
          {
            label: "Stopped or errored",
            value: summary.stopped,
            tone: summary.stopped > 0 ? "danger" : undefined,
          },
          { label: "Total CPU", value: `${summary.totalCpu}%` },
          { label: "Total memory", value: formatBytes(summary.totalMemory) },
        ]}
      />

      <Panel flush>
        {filtered.length === 0 ? (
          <EmptyState icon="process" title="No processes found">
            PM2 has no {filter !== "all" ? `${filter} ` : ""}processes on this
            host.
          </EmptyState>
        ) : (
          <DataTable
            caption="PM2 processes"
            columns={columns}
            rows={filtered}
            rowKey={(p) => p.pm_id}
          />
        )}
      </Panel>

      {detailModal && (
        <Modal
          title={detailModal.name}
          onClose={() => setDetailModal(null)}
          footer={<Button onClick={() => setDetailModal(null)}>Close</Button>}
        >
          {detailData ? (
            <DetailList
              items={[
                ["PM2 ID", detailData.pm_id],
                ["PID", detailData.pid || "—"],
                ["Status", pm2Env?.status || "unknown"],
                ["Script", pm2Env?.pm_exec_path || "—", { mono: true }],
                ["Working directory", pm2Env?.pm_cwd || "—", { mono: true }],
                ["Exec mode", pm2Env?.exec_mode || "—"],
                ["Interpreter", pm2Env?.exec_interpreter || "—"],
                ["Node version", pm2Env?.node_version || "—"],
                ["Instances", pm2Env?.instances || 1],
                ["Restarts", pm2Env?.restart_time || 0],
                ["Unstable restarts", pm2Env?.unstable_restarts || 0],
                [
                  "Uptime",
                  pm2Env?.pm_uptime ? formatUptime(pm2Env.pm_uptime) : "—",
                ],
                [
                  "Created",
                  pm2Env?.created_at
                    ? new Date(pm2Env.created_at).toLocaleString()
                    : "—",
                ],
                ["CPU", `${detailData.monit?.cpu ?? 0}%`],
                ["Memory", formatBytes(detailData.monit?.memory || 0)],
                ["Auto restart", pm2Env?.autorestart ? "Yes" : "No"],
                ["Watch mode", pm2Env?.watch ? "Enabled" : "Disabled"],
                ["Version", pm2Env?.version || "—"],
              ]}
            />
          ) : (
            <Spinner />
          )}
        </Modal>
      )}

      {logsModal && (
        <Modal
          title={`${logsModal.name} logs`}
          size="lg"
          onClose={() => setLogsModal(null)}
        >
          <LogViewer
            streamUrl={`/api/pm2/${logsModal.pm_id}/logs/stream`}
            onFlush={() => flushLogs(logsModal.pm_id)}
          />
        </Modal>
      )}

      {confirmDelete && (
        <ConfirmDialog
          title="Delete process?"
          confirmLabel="Delete process"
          loading={actionLoading[confirmDelete.pm_id] === "delete"}
          onConfirm={() => deleteProcess(confirmDelete)}
          onClose={() => setConfirmDelete(null)}
        >
          <p>
            <strong>{confirmDelete.name}</strong> will be stopped and removed
            from PM2. You can add it again later.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
