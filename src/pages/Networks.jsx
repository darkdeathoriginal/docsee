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
  Tag,
} from "../components/ui";
import { errorText } from "../lib/errors";
import { useToast } from "../lib/toast";

export default function Networks() {
  const { showError } = useToast();
  const [networks, setNetworks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDriver, setNewDriver] = useState("bridge");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState(null);
  const [confirmRemove, setConfirmRemove] = useState(null);
  const [removing, setRemoving] = useState({});

  useEffect(() => {
    loadNetworks();
  }, []);

  async function loadNetworks() {
    try {
      const data = await api.getNetworks();
      setNetworks(data);
    } catch (err) {
      console.error("Failed to load networks:", err);
    }
    setLoading(false);
  }

  async function createNetwork(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    setCreateError(null);
    try {
      await api.createNetwork(newName, newDriver);
      setShowCreate(false);
      setNewName("");
      await loadNetworks();
    } catch (err) {
      setCreateError(errorText(err));
    }
    setCreating(false);
  }

  function closeCreate() {
    setShowCreate(false);
    setCreateError(null);
  }

  async function removeNetwork(network) {
    const id = network.Id;
    setRemoving((prev) => ({ ...prev, [id]: true }));
    try {
      await api.removeNetwork(id);
      await loadNetworks();
    } catch (err) {
      showError(`Couldn't remove ${network.Name}`, err);
    }
    setConfirmRemove(null);
    setRemoving((prev) => ({ ...prev, [id]: false }));
  }

  // Filter out default networks that shouldn't be removed
  const defaultNetworks = ["bridge", "host", "none"];

  if (loading) return <Spinner />;

  const isDefault = (n) => defaultNetworks.includes(n.Name);

  const columns = [
    {
      key: "name",
      header: "Name",
      kind: "primary",
      render: (n) => (
        <>
          {n.Name} {isDefault(n) && <Tag>Default</Tag>}
        </>
      ),
    },
    {
      key: "id",
      header: "ID",
      mono: true,
      render: (n) => n.Id?.substring(0, 12),
    },
    { key: "driver", header: "Driver", render: (n) => n.Driver },
    { key: "scope", header: "Scope", render: (n) => n.Scope },
    {
      key: "subnet",
      header: "Subnet",
      mono: true,
      render: (n) => n.IPAM?.Config?.[0]?.Subnet || "—",
    },
    {
      key: "actions",
      header: "Actions",
      kind: "actions",
      render: (n) =>
        !isDefault(n) && (
          <div className="btn-row">
            <IconButton
              icon="trash"
              label="Remove"
              variant="danger-quiet"
              disabled={removing[n.Id]}
              onClick={() => setConfirmRemove(n)}
            />
          </div>
        ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Networks"
        description="Networks that connect your containers"
      >
        <Button
          variant="primary"
          icon="plus"
          onClick={() => setShowCreate(true)}
        >
          Create network
        </Button>
      </PageHeader>

      <Panel flush>
        {networks.length === 0 ? (
          <EmptyState icon="network" title="No networks yet">
            Create a network so containers can reach each other.
          </EmptyState>
        ) : (
          <DataTable
            caption="Networks"
            columns={columns}
            rows={networks}
            rowKey={(n) => n.Id}
          />
        )}
      </Panel>

      {showCreate && (
        <Modal
          title="Create network"
          onClose={closeCreate}
          footer={
            <>
              <Button onClick={closeCreate}>Cancel</Button>
              <Button
                variant="primary"
                type="submit"
                form="create-network"
                loading={creating}
                disabled={!newName.trim()}
              >
                Create network
              </Button>
            </>
          }
        >
          {createError !== null && (
            <Notice title="Couldn't create the network">{createError}</Notice>
          )}
          <form id="create-network" onSubmit={createNetwork}>
            <Field
              label="Network name"
              placeholder="my-network"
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
          title="Remove network?"
          confirmLabel="Remove network"
          loading={removing[confirmRemove.Id]}
          onConfirm={() => removeNetwork(confirmRemove)}
          onClose={() => setConfirmRemove(null)}
        >
          <p>
            Containers attached to <strong>{confirmRemove.Name}</strong> will
            lose connectivity.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
