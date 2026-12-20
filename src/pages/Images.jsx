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
  PageHeader,
  Panel,
  Spinner,
} from "../components/ui";
import { errorText } from "../lib/errors";
import { formatBytes } from "../lib/format";
import { useToast } from "../lib/toast";

export default function Images() {
  const { showError } = useToast();
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showPull, setShowPull] = useState(false);
  const [pullImage, setPullImage] = useState("");
  const [pulling, setPulling] = useState(false);
  const [pullProgress, setPullProgress] = useState([]);
  const [confirmRemove, setConfirmRemove] = useState(null);
  const [removing, setRemoving] = useState({});

  useEffect(() => {
    loadImages();
  }, []);

  async function loadImages() {
    try {
      const data = await api.getImages();
      setImages(data);
    } catch (err) {
      console.error("Failed to load images:", err);
    }
    setLoading(false);
  }

  async function handlePull(e) {
    e.preventDefault();
    if (!pullImage.trim()) return;
    setPulling(true);
    setPullProgress([]);

    try {
      const res = await api.pullImage(pullImage);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Request failed: ${res.status}`);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.complete) {
                setPullProgress((prev) => [...prev, "Pull complete"]);
                await loadImages();
              } else if (data.error) {
                setPullProgress((prev) => [
                  ...prev,
                  `Error: ${errorText({ message: data.error })}`,
                ]);
              } else if (data.status) {
                const msg = data.id
                  ? `${data.id}: ${data.status} ${data.progress || ""}`
                  : data.status;
                setPullProgress((prev) => {
                  const next = [...prev];
                  const idx = next.findIndex((l) =>
                    l.startsWith(data.id + ":"),
                  );
                  if (idx >= 0 && data.id) {
                    next[idx] = msg;
                  } else {
                    next.push(msg);
                  }
                  return next.slice(-20);
                });
              }
            } catch {
              /* ignore */
            }
          }
        }
      }
    } catch (err) {
      setPullProgress((prev) => [...prev, `Error: ${errorText(err)}`]);
    }
    setPulling(false);
  }

  async function removeImage(image) {
    const id = image.Id;
    setRemoving((prev) => ({ ...prev, [id]: true }));
    try {
      await api.removeImage(id, true);
      await loadImages();
    } catch (err) {
      showError(`Couldn't remove ${image.RepoTags?.[0] || "the image"}`, err);
    }
    setConfirmRemove(null);
    setRemoving((prev) => ({ ...prev, [id]: false }));
  }

  function closePull() {
    setShowPull(false);
    setPullProgress([]);
  }

  if (loading) return <Spinner />;

  const columns = [
    {
      key: "tag",
      header: "Repository and tag",
      kind: "primary",
      render: (img) => img.RepoTags?.[0] || "<none>:<none>",
    },
    {
      key: "id",
      header: "ID",
      mono: true,
      render: (img) => (img.Id || "").replace("sha256:", "").substring(0, 12),
    },
    {
      key: "size",
      header: "Size",
      kind: "nowrap",
      render: (img) => formatBytes(img.Size),
    },
    {
      key: "created",
      header: "Created",
      kind: "nowrap",
      render: (img) => new Date(img.Created * 1000).toLocaleDateString(),
    },
    {
      key: "actions",
      header: "Actions",
      kind: "actions",
      render: (img) => (
        <div className="btn-row">
          <IconButton
            icon="trash"
            label="Remove"
            variant="danger-quiet"
            disabled={removing[img.Id]}
            onClick={() => setConfirmRemove(img)}
          />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Images" description="Images stored on this host">
        <Button
          variant="primary"
          icon="download"
          onClick={() => setShowPull(true)}
        >
          Pull image
        </Button>
      </PageHeader>

      <Panel flush>
        {images.length === 0 ? (
          <EmptyState icon="image" title="No images yet">
            Pull an image to get started.
          </EmptyState>
        ) : (
          <DataTable
            caption="Images"
            columns={columns}
            rows={images}
            rowKey={(img) => img.Id}
          />
        )}
      </Panel>

      {showPull && (
        <Modal
          title="Pull image"
          onClose={closePull}
          footer={
            <>
              {!pulling && <Button onClick={closePull}>Close</Button>}
              <Button
                variant="primary"
                onClick={handlePull}
                loading={pulling}
                disabled={!pullImage.trim()}
              >
                {pulling ? "Pulling" : "Pull image"}
              </Button>
            </>
          }
        >
          <div className="stack">
            <form onSubmit={handlePull}>
              <Field
                label="Image name"
                placeholder="nginx:latest"
                value={pullImage}
                onChange={setPullImage}
                disabled={pulling}
                data-autofocus
              />
            </form>
            {pullProgress.length > 0 && (
              <div className="console" role="log">
                {pullProgress.map((line, i) => (
                  <div
                    key={i}
                    className={
                      line.startsWith("Error: ")
                        ? "console__line--stderr"
                        : undefined
                    }
                  >
                    {line}
                  </div>
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}

      {confirmRemove && (
        <ConfirmDialog
          title="Remove image?"
          confirmLabel="Remove image"
          loading={removing[confirmRemove.Id]}
          onConfirm={() => removeImage(confirmRemove)}
          onClose={() => setConfirmRemove(null)}
        >
          <p>
            <strong>
              {confirmRemove.RepoTags?.[0] || "This untagged image"}
            </strong>{" "}
            will be force-removed from this host.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
