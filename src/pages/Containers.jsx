import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import {
  BreakPath,
  ConfirmDialog,
  DataTable,
  EmptyState,
  IconButton,
  PageHeader,
  Panel,
  SegmentedControl,
  Spinner,
  StatusBadge,
} from "../components/ui";
import { containerName, formatPorts, timeAgo } from "../lib/format";
import { useToast } from "../lib/toast";

export default function Containers() {
  const navigate = useNavigate();
  const { showError } = useToast();
  const [containers, setContainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState({});
  const [expandedId, setExpandedId] = useState(null);
  const [detailTab, setDetailTab] = useState("logs");
  const [inspectData, setInspectData] = useState(null);
  const [confirmRemove, setConfirmRemove] = useState(null);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    loadContainers();
    const interval = setInterval(loadContainers, 5000);
    return () => clearInterval(interval);
  }, []);

  async function loadContainers() {
    try {
      const data = await api.getContainers();
      setContainers(data);
    } catch (err) {
      console.error("Failed to load containers:", err);
    }
    setLoading(false);
  }

  async function doAction(container, action) {
    const id = container.Id;
    setActionLoading((prev) => ({ ...prev, [id]: action }));
    try {
      if (action === "start") await api.startContainer(id);
      if (action === "stop") await api.stopContainer(id);
      if (action === "restart") await api.restartContainer(id);
      await loadContainers();
    } catch (err) {
      showError(`Couldn't ${action} ${containerName(container)}`, err);
    }
    setActionLoading((prev) => ({ ...prev, [id]: null }));
  }

  async function removeContainer(container) {
    const id = container.Id;
    setActionLoading((prev) => ({ ...prev, [id]: "remove" }));
    try {
      await api.removeContainer(id, true);
      await loadContainers();
    } catch (err) {
      showError(`Couldn't remove ${containerName(container)}`, err);
    }
    setConfirmRemove(null);
    setActionLoading((prev) => ({ ...prev, [id]: null }));
  }

  async function toggleExpand(id) {
    if (expandedId === id) {
      setExpandedId(null);
      setInspectData(null);
      return;
    }
    setExpandedId(id);
    setDetailTab("logs");
    try {
      const data = await api.inspectContainer(id);
      setInspectData(data);
    } catch {
      /* ignore */
    }
  }

  const filtered = containers.filter((c) => {
    if (filter === "running") return c.State === "running";
    if (filter === "stopped") return c.State === "exited";
    return true;
  });

  if (loading) return <Spinner />;

  const countOf = (state) => containers.filter((c) => c.State === state).length;

  const columns = [
    {
      key: "name",
      header: "Name",
      kind: "primary",
      render: (c) => (
        <>
          <Link to={`/containers/${c.Id}`} onClick={(e) => e.stopPropagation()}>
            {containerName(c)}
          </Link>
          <span className="cell-sub mono">{c.Id.substring(0, 12)}</span>
        </>
      ),
    },
    { key: "image", header: "Image", render: (c) => <BreakPath>{c.Image}</BreakPath> },
    {
      key: "status",
      header: "Status",
      render: (c) => <StatusBadge status={c.State} />,
    },
    {
      key: "ports",
      header: "Ports",
      mono: true,
      render: (c) => formatPorts(c.Ports),
    },
    {
      key: "created",
      header: "Created",
      kind: "nowrap",
      render: (c) => timeAgo(c.Created),
    },
    {
      key: "actions",
      header: "Actions",
      kind: "actions",
      render: (c) => {
        const busy = actionLoading[c.Id];
        return (
          <div className="btn-row">
            {c.State === "running" ? (
              <>
                <IconButton
                  icon="stop"
                  label="Stop"
                  disabled={!!busy}
                  loading={busy === "stop"}
                  onClick={() => doAction(c, "stop")}
                />
                <IconButton
                  icon="restart"
                  label="Restart"
                  disabled={!!busy}
                  loading={busy === "restart"}
                  onClick={() => doAction(c, "restart")}
                />
              </>
            ) : (
              <IconButton
                icon="play"
                label="Start"
                disabled={!!busy}
                loading={busy === "start"}
                onClick={() => doAction(c, "start")}
              />
            )}
            <IconButton
              icon="trash"
              label="Remove"
              variant="danger-quiet"
              disabled={!!busy}
              onClick={() => setConfirmRemove(c)}
            />
          </div>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader title="Containers" description="Every container on this host">
        <SegmentedControl
          label="Filter containers"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All", count: containers.length },
            { value: "running", label: "Running", count: countOf("running") },
            { value: "stopped", label: "Stopped", count: countOf("exited") },
          ]}
        />
      </PageHeader>

      <Panel flush>
        {filtered.length === 0 ? (
          <EmptyState icon="container" title="No containers found">
            There are no {filter !== "all" ? `${filter} ` : ""}containers on
            this host.
          </EmptyState>
        ) : (
          <DataTable
            caption="Containers"
            columns={columns}
            rows={filtered}
            rowKey={(c) => c.Id}
            onRowClick={(c) => navigate(`/containers/${c.Id}`)}
          />
        )}
      </Panel>

      {confirmRemove && (
        <ConfirmDialog
          title="Remove container?"
          confirmLabel="Remove container"
          loading={actionLoading[confirmRemove.Id] === "remove"}
          onConfirm={() => removeContainer(confirmRemove)}
          onClose={() => setConfirmRemove(null)}
        >
          <p>
            <strong>{containerName(confirmRemove)}</strong> will be
            force-removed, even if it is running.
          </p>
          <p className="muted">This can't be undone.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
