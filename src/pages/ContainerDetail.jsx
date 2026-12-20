import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import LogViewer from "../components/LogViewer";
import {
  Button,
  ConfirmDialog,
  DataTable,
  DetailList,
  EmptyState,
  PageHeader,
  Panel,
  Spinner,
  StatStrip,
  StatusBadge,
  Tabs,
  Tag,
} from "../components/ui";
import { formatBytes } from "../lib/format";
import { useToast } from "../lib/toast";

export default function ContainerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showError } = useToast();
  const [container, setContainer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [actionLoading, setActionLoading] = useState(null);
  const [stats, setStats] = useState(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  useEffect(() => {
    loadContainer();
  }, [id]);

  useEffect(() => {
    if (!container || container.State?.Status !== "running") return;

    let cancelled = false;
    async function streamStats() {
      try {
        const token = api.getToken();
        const res = await fetch(`/api/containers/${id}/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (!cancelled) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";
          for (const line of lines) {
            if (line.startsWith("data: ")) {
              try {
                const data = JSON.parse(line.slice(6));
                if (!cancelled) setStats(data);
              } catch {
                /* ignore */
              }
            }
          }
        }
        reader.cancel();
      } catch {
        /* ignore */
      }
    }

    streamStats();
    return () => {
      cancelled = true;
    };
  }, [container?.State?.Status, id]);

  async function loadContainer() {
    try {
      const data = await api.inspectContainer(id);
      setContainer(data);
    } catch (err) {
      console.error("Failed to load container:", err);
    }
    setLoading(false);
  }

  const name = container?.Name?.replace(/^\//, "") || id.substring(0, 12);

  async function doAction(action) {
    setActionLoading(action);
    try {
      if (action === "start") await api.startContainer(id);
      if (action === "stop") await api.stopContainer(id);
      if (action === "restart") await api.restartContainer(id);
      await loadContainer();
    } catch (err) {
      showError(`Couldn't ${action} ${name}`, err);
    }
    setActionLoading(null);
  }

  async function removeContainer() {
    setActionLoading("remove");
    try {
      await api.removeContainer(id, true);
      navigate("/containers");
    } catch (err) {
      showError(`Couldn't remove ${name}`, err);
      setConfirmRemove(false);
      setActionLoading(null);
    }
  }

  if (loading) return <Spinner />;

  if (!container) {
    return (
      <EmptyState
        icon="alert"
        title="Container not found"
        action={
          <Button
            variant="primary"
            icon="back"
            onClick={() => navigate("/containers")}
          >
            Back to containers
          </Button>
        }
      >
        It may have been removed or recreated with a new ID.
      </EmptyState>
    );
  }

  const isRunning = container.State?.Status === "running";
  const config = container.Config || {};
  const hostConfig = container.HostConfig || {};
  const networkSettings = container.NetworkSettings || {};

  const ports = [];
  if (networkSettings.Ports) {
    Object.entries(networkSettings.Ports).forEach(
      ([containerPort, bindings]) => {
        if (bindings) {
          bindings.forEach((b) => {
            ports.push(`${b.HostPort} → ${containerPort}`);
          });
        } else {
          ports.push(`${containerPort} (not published)`);
        }
      },
    );
  }

  const mounts = container.Mounts || [];

  const networks = networkSettings.Networks
    ? Object.entries(networkSettings.Networks).map(([netName, netInfo]) => ({
        name: netName,
        ip: netInfo.IPAddress,
        gateway: netInfo.Gateway,
        mac: netInfo.MacAddress,
      }))
    : [];

  const env = (config.Env || []).map((entry) => {
    const eqIdx = entry.indexOf("=");
    return eqIdx >= 0
      ? { key: entry.substring(0, eqIdx), value: entry.substring(eqIdx + 1) }
      : { key: entry, value: "" };
  });

  const labels = Object.entries(config.Labels || {});
  const restartPolicy = hostConfig.RestartPolicy;
  const formatDate = (value) =>
    value ? new Date(value).toLocaleString() : "—";

  const tabs = [
    { key: "overview", label: "Overview" },
    { key: "logs", label: "Logs" },
    { key: "env", label: "Environment" },
    { key: "mounts", label: "Mounts" },
    { key: "network", label: "Network" },
  ];

  return (
    <>
      <PageHeader
        title={name}
        badge={<StatusBadge status={container.State?.Status} />}
        description={
          <>
            {config.Image} <span className="mono">{id.substring(0, 12)}</span>
          </>
        }
        back={
          <Button
            variant="quiet"
            size="sm"
            icon="back"
            onClick={() => navigate("/containers")}
          >
            Containers
          </Button>
        }
      >
        {isRunning ? (
          <>
            <Button
              icon="stop"
              disabled={!!actionLoading}
              loading={actionLoading === "stop"}
              onClick={() => doAction("stop")}
            >
              Stop
            </Button>
            <Button
              icon="restart"
              disabled={!!actionLoading}
              loading={actionLoading === "restart"}
              onClick={() => doAction("restart")}
            >
              Restart
            </Button>
          </>
        ) : (
          <Button
            variant="primary"
            icon="play"
            disabled={!!actionLoading}
            loading={actionLoading === "start"}
            onClick={() => doAction("start")}
          >
            Start
          </Button>
        )}
        <Button
          variant="danger-quiet"
          icon="trash"
          disabled={!!actionLoading}
          onClick={() => setConfirmRemove(true)}
        >
          Remove
        </Button>
      </PageHeader>

      {isRunning && stats && (
        <StatStrip
          minWidth="240px"
          items={[
            { label: "CPU", value: `${stats.cpu}%`, meter: stats.cpu },
            {
              label: "Memory",
              value: `${stats.memoryPercent}%`,
              detail: `${formatBytes(stats.memory)} of ${formatBytes(stats.memoryLimit)}`,
              meter: stats.memoryPercent,
            },
            {
              label: "Network received",
              value: formatBytes(stats.netIn),
              detail: `${formatBytes(stats.netOut)} sent`,
            },
          ]}
        />
      )}

      <Panel flush>
        <Tabs
          label="Container details"
          tabs={tabs}
          active={activeTab}
          onChange={setActiveTab}
        >
          {activeTab === "overview" && (
            <div className="panel__body">
              <DetailList
                items={[
                  ["Container ID", container.Id, { mono: true }],
                  ["Image", config.Image],
                  ["Image ID", container.Image, { mono: true }],
                  [
                    "Command",
                    config.Cmd?.join(" ") ||
                      config.Entrypoint?.join(" ") ||
                      "—",
                    { mono: true },
                  ],
                  [
                    "Entrypoint",
                    config.Entrypoint?.join(" ") || "—",
                    { mono: true },
                  ],
                  [
                    "Working directory",
                    config.WorkingDir || "/",
                    { mono: true },
                  ],
                  ["Created", formatDate(container.Created)],
                  ["Started", formatDate(container.State?.StartedAt)],
                  !isRunning && [
                    "Finished",
                    formatDate(container.State?.FinishedAt),
                  ],
                  !isRunning && ["Exit code", container.State?.ExitCode],
                  [
                    "Restart policy",
                    `${restartPolicy?.Name || "no"}${
                      restartPolicy?.MaximumRetryCount
                        ? ` (max: ${restartPolicy.MaximumRetryCount})`
                        : ""
                    }`,
                  ],
                  ["Network mode", hostConfig.NetworkMode],
                  [
                    "Ports",
                    ports.length > 0
                      ? ports.map((p, i) => <div key={i}>{p}</div>)
                      : "—",
                    { mono: true },
                  ],
                  [
                    "Labels",
                    labels.length > 0 ? (
                      <>
                        {labels.slice(0, 10).map(([k, v]) => (
                          <div key={k}>
                            <span className="muted">{k}:</span> {v}
                          </div>
                        ))}
                        {labels.length > 10 && (
                          <div className="muted">
                            and {labels.length - 10} more
                          </div>
                        )}
                      </>
                    ) : (
                      "—"
                    ),
                    { mono: true },
                  ],
                ]}
              />
            </div>
          )}

          {activeTab === "logs" && (
            <div className="panel__body">
              <LogViewer containerId={id} />
            </div>
          )}

          {activeTab === "env" &&
            (env.length > 0 ? (
              <DataTable
                caption="Environment variables"
                rows={env}
                columns={[
                  {
                    key: "key",
                    header: "Variable",
                    kind: "primary",
                    mono: true,
                    render: (e) => e.key,
                  },
                  {
                    key: "value",
                    header: "Value",
                    mono: true,
                    render: (e) => e.value,
                  },
                ]}
              />
            ) : (
              <EmptyState title="No environment variables" />
            ))}

          {activeTab === "mounts" &&
            (mounts.length > 0 ? (
              <DataTable
                caption="Mounts"
                rows={mounts}
                columns={[
                  {
                    key: "destination",
                    header: "Mounted at",
                    kind: "primary",
                    mono: true,
                    render: (m) => m.Destination,
                  },
                  {
                    key: "source",
                    header: "Source",
                    mono: true,
                    render: (m) => m.Source || m.Name || "—",
                  },
                  {
                    key: "type",
                    header: "Type",
                    render: (m) => <Tag>{m.Type}</Tag>,
                  },
                  {
                    key: "mode",
                    header: "Access",
                    kind: "nowrap",
                    render: (m) => (m.RW ? "Read and write" : "Read only"),
                  },
                ]}
              />
            ) : (
              <EmptyState title="No volumes or bind mounts" />
            ))}

          {activeTab === "network" &&
            (networks.length > 0 ? (
              <DataTable
                caption="Networks"
                rows={networks}
                rowKey={(n) => n.name}
                columns={[
                  {
                    key: "name",
                    header: "Network",
                    kind: "primary",
                    render: (n) => n.name,
                  },
                  {
                    key: "ip",
                    header: "IP address",
                    mono: true,
                    render: (n) => n.ip || "—",
                  },
                  {
                    key: "gateway",
                    header: "Gateway",
                    mono: true,
                    render: (n) => n.gateway || "—",
                  },
                  {
                    key: "mac",
                    header: "MAC address",
                    mono: true,
                    render: (n) => n.mac || "—",
                  },
                ]}
              />
            ) : (
              <EmptyState title="Not connected to a network" />
            ))}
        </Tabs>
      </Panel>

      {confirmRemove && (
        <ConfirmDialog
          title="Remove container?"
          confirmLabel="Remove container"
          loading={actionLoading === "remove"}
          onConfirm={removeContainer}
          onClose={() => setConfirmRemove(false)}
        >
          <p>
            <strong>{name}</strong> will be force-removed, even if it is
            running.
          </p>
          <p className="muted">This can't be undone.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
