import { useEffect, useState } from "react";
import { api } from "../api";
import {
  Button,
  ConfirmDialog,
  DataTable,
  EmptyState,
  Field,
  IconButton,
  Modal,
  Notice,
  PageHeader,
  Panel,
  Spinner,
} from "../components/ui";
import { errorText } from "../lib/errors";
import { useToast } from "../lib/toast";

export default function Volumes() {
  const { showError } = useToast();
  const [volumes, setVolumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDriver, setNewDriver] = useState("local");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState(null);
  const [confirmRemove, setConfirmRemove] = useState(null);
  const [removing, setRemoving] = useState({});

  useEffect(() => {
    loadVolumes();
  }, []);

  async function loadVolumes() {
    try {
      const data = await api.getVolumes();
      setVolumes(data);
    } catch (err) {
      console.error("Failed to load volumes:", err);
    }
    setLoading(false);
  }

  async function createVolume(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    setCreateError(null);
    try {
      await api.createVolume(newName, newDriver);
      setShowCreate(false);
      setNewName("");
      await loadVolumes();
    } catch (err) {
      setCreateError(errorText(err));
    }
    setCreating(false);
  }

  function closeCreate() {
    setShowCreate(false);
    setCreateError(null);
  }

  async function removeVolume(volume) {
    const name = volume.Name;
    setRemoving((prev) => ({ ...prev, [name]: true }));
    try {
      await api.removeVolume(name, true);
      await loadVolumes();
    } catch (err) {
      showError(`Couldn't remove ${volume.Name}`, err);
    }
    setConfirmRemove(null);
    setRemoving((prev) => ({ ...prev, [name]: false }));
  }

  if (loading) return <Spinner />;

  const columns = [
    { key: "name", header: "Name", kind: "primary", render: (v) => v.Name },
    { key: "driver", header: "Driver", render: (v) => v.Driver },
    {
      key: "mountpoint",
      header: "Mount point",
      mono: true,
      render: (v) => v.Mountpoint,
    },
    {
      key: "created",
      header: "Created",
      kind: "nowrap",
      render: (v) =>
        v.CreatedAt ? new Date(v.CreatedAt).toLocaleDateString() : "—",
    },
    {
      key: "actions",
      header: "Actions",
      kind: "actions",
      render: (v) => (
        <div className="btn-row">
          <IconButton
            icon="trash"
            label="Remove"
            variant="danger-quiet"
            disabled={removing[v.Name]}
            onClick={() => setConfirmRemove(v)}
          />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Volumes"
        description="Data that outlives your containers"
      >
        <Button
          variant="primary"
          icon="plus"
          onClick={() => setShowCreate(true)}
        >
          Create volume
        </Button>
      </PageHeader>

      <Panel flush>
        {volumes.length === 0 ? (
          <EmptyState icon="volume" title="No volumes yet">
            Create a volume to keep data between container rebuilds.
          </EmptyState>
        ) : (
          <DataTable
            caption="Volumes"
            columns={columns}
            rows={volumes}
            rowKey={(v) => v.Name}
          />
        )}
      </Panel>

      {showCreate && (
        <Modal
          title="Create volume"
          onClose={closeCreate}
          footer={
            <>
              <Button onClick={closeCreate}>Cancel</Button>
              <Button
                variant="primary"
                type="submit"
                form="create-volume"
                loading={creating}
                disabled={!newName.trim()}
              >
                Create volume
              </Button>
            </>
          }
        >
          {createError !== null && (
            <Notice title="Couldn't create the volume">{createError}</Notice>
          )}
          <form id="create-volume" onSubmit={createVolume}>
            <Field
              label="Volume name"
              placeholder="my-volume"
              value={newName}
              onChange={setNewName}
              data-autofocus
            />
            <Field label="Driver" value={newDriver} onChange={setNewDriver} />
          </form>
        </Modal>
      )}

      {confirmRemove && (
        <ConfirmDialog
          title="Remove volume?"
          confirmLabel="Remove volume"
          loading={removing[confirmRemove.Name]}
          onConfirm={() => removeVolume(confirmRemove)}
          onClose={() => setConfirmRemove(null)}
        >
          <p>
            All data in <strong>{confirmRemove.Name}</strong> will be lost.
          </p>
          <p className="muted">This can't be undone.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
