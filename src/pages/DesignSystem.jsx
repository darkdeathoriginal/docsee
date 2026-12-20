import { useState } from "react";
import Yard from "../components/Yard";
import {
  Button,
  ConfirmDialog,
  DataTable,
  DetailList,
  EmptyState,
  Field,
  IconButton,
  Modal,
  Notice,
  PageHeader,
  Panel,
  SegmentedControl,
  StatStrip,
  StatusBadge,
  Tabs,
  Tag,
} from "../components/ui";
import { currentTheme, setTheme } from "../lib/theme";
import { useToast } from "../lib/toast";

const COLOURS = {
  Surfaces: [
    "ground",
    "surface",
    "surface-sunken",
    "surface-hover",
    "line",
    "line-strong",
  ],
  Text: ["ink", "ink-2", "ink-3"],
  Brand: ["hull", "primary", "primary-hover", "accent"],
  Status: ["running", "stopped", "warning", "danger", "info"],
  Paint: ["paint-running", "paint-warning", "paint-danger", "paint-info"],
};

const TYPE = [
  ["text-2xl", "font-display", "Page title"],
  ["text-xl", "font-display", "128.4 MB"],
  ["text-lg", "font-display", "Panel title"],
  ["text-md", "font-body", "Body text, buttons and table cells"],
  ["text-sm", "font-body", "Labels and supporting detail"],
  ["text-xs", "font-mono", "sha256:4f9c01be77aa"],
];

const SAMPLE = [
  ["web", "running", "Up 3 days", "nginx:1.27"],
  ["backup", "exited", "Exited (0) 2 hours ago", "restic:0.17"],
  ["queue", "paused", "Up 1 hour (Paused)", "redis:7"],
  ["worker", "dead", "Dead", "worker:2.1"],
  ["next", "created", "Created", "web:3.0"],
].map(([name, State, Status, Image]) => ({
  Id: `sample-${name}`,
  Names: [`/${name}`],
  State,
  Status,
  Image,
}));

const TABLE_COLUMNS = [
  {
    key: "name",
    header: "Name",
    kind: "primary",
    render: (c) => c.Names[0].slice(1),
  },
  { key: "image", header: "Image", render: (c) => c.Image },
  {
    key: "status",
    header: "Status",
    render: (c) => <StatusBadge status={c.State} />,
  },
  {
    key: "actions",
    header: "Actions",
    kind: "actions",
    render: () => (
      <div className="btn-row">
        <IconButton icon="restart" label="Restart" />
        <IconButton icon="trash" label="Remove" variant="danger-quiet" />
      </div>
    ),
  },
];

export default function DesignSystem() {
  const [theme, setThemeState] = useState(currentTheme);
  const [filter, setFilter] = useState("all");
  const [tab, setTab] = useState("details");
  const [text, setText] = useState("");
  const [open, setOpen] = useState(null);
  const { showToast, showError } = useToast();
  const close = () => setOpen(null);

  function changeTheme(next) {
    setTheme(next);
    setThemeState(next);
  }

  return (
    <div className="app__page">
      <PageHeader
        title="Design system"
        description="Every token and component, live. The rules are in DESIGN.md."
      >
        <SegmentedControl
          label="Theme"
          value={theme}
          onChange={changeTheme}
          options={[
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
          ]}
        />
      </PageHeader>

      <Panel title="Colour">
        <div className="stack">
          {Object.entries(COLOURS).map(([group, names]) => (
            <div key={group}>
              <p className="muted">{group}</p>
              <div className="btn-row">
                {names.map((name) => (
                  <div key={name} style={{ width: 136 }}>
                    <div
                      style={{
                        height: 52,
                        background: `var(--${name})`,
                        border: "1px solid var(--line)",
                      }}
                    />
                    <span className="mono">{name}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Type">
        <div className="stack">
          {TYPE.map(([size, font, sample]) => (
            <div key={size}>
              <div
                style={{
                  fontSize: `var(--${size})`,
                  fontFamily: `var(--${font})`,
                  fontWeight: font === "font-display" ? 600 : 400,
                }}
              >
                {sample}
              </div>
              <span className="mono muted">
                {size}, {font}
              </span>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Buttons">
        <div className="stack">
          <div className="btn-row">
            <Button variant="primary" icon="plus">
              Primary
            </Button>
            <Button icon="restart">Secondary</Button>
            <Button variant="quiet">Quiet</Button>
            <Button variant="danger">Danger</Button>
            <Button variant="danger-quiet" icon="trash">
              Danger, quiet
            </Button>
          </div>
          <div className="btn-row">
            <Button size="sm">Small</Button>
            <Button loading>Loading</Button>
            <Button disabled>Disabled</Button>
            <IconButton icon="stop" label="Stop" />
            <IconButton icon="logs" label="Logs" />
            <IconButton icon="trash" label="Remove" variant="danger-quiet" />
          </div>
        </div>
      </Panel>

      <Panel title="Status">
        <div className="btn-row">
          {["running", "exited", "paused", "errored", "created"].map((s) => (
            <StatusBadge key={s} status={s} />
          ))}
          <Tag>Tag</Tag>
        </div>
      </Panel>

      <Panel title="Yard">
        <Yard containers={SAMPLE} />
      </Panel>

      <StatStrip
        items={[
          { label: "CPU", value: "34.2%", meter: 34.2 },
          {
            label: "Memory",
            value: "1.8 GB",
            detail: "23% of 7.8 GB",
            meter: 23,
          },
          { label: "Online", value: 6, tone: "running" },
          { label: "Errored", value: 1, tone: "danger" },
        ]}
      />

      <Panel title="Table" flush>
        <DataTable
          caption="Sample containers"
          rows={SAMPLE}
          rowKey={(c) => c.Id}
          columns={TABLE_COLUMNS}
        />
      </Panel>

      <Panel flush>
        <Tabs
          label="Sample tabs"
          active={tab}
          onChange={setTab}
          tabs={[
            { key: "details", label: "Details" },
            { key: "form", label: "Form" },
            { key: "console", label: "Console" },
            { key: "empty", label: "Empty" },
          ]}
        >
          {tab === "details" && (
            <div className="panel__body">
              <DetailList
                items={[
                  ["Image", "nginx:1.27"],
                  ["Container ID", "a1b2c3d4e5f6", { mono: true }],
                ]}
              />
            </div>
          )}
          {tab === "form" && (
            <div className="panel__body">
              <Notice title="Couldn't create the volume">
                A volume with that name already exists.
              </Notice>
              <Field
                label="Volume name"
                placeholder="my-volume"
                value={text}
                onChange={setText}
              />
            </div>
          )}
          {tab === "console" && (
            <div className="panel__body">
              <div className="console">
                <div>GET /health 200 2ms</div>
                <div className="console__line--stderr">
                  connect ECONNREFUSED
                </div>
              </div>
            </div>
          )}
          {tab === "empty" && (
            <EmptyState icon="volume" title="No volumes yet">
              Create a volume to keep data between container rebuilds.
            </EmptyState>
          )}
        </Tabs>
      </Panel>

      <Panel title="Filters and overlays">
        <div className="btn-row">
          <SegmentedControl
            label="Sample filter"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "All", count: 5 },
              { value: "running", label: "Running", count: 1 },
            ]}
          />
          <Button onClick={() => setOpen("modal")}>Open dialog</Button>
          <Button onClick={() => setOpen("confirm")}>Open confirmation</Button>
          <Button
            onClick={() =>
              showToast({ type: "success", title: "Volume created" })
            }
          >
            Show toast
          </Button>
          <Button
            onClick={() =>
              showError("Couldn't remove db-data", new Error("Volume is in use"))
            }
          >
            Show error toast
          </Button>
        </div>
      </Panel>

      {open === "modal" && (
        <Modal
          title="Create volume"
          onClose={close}
          footer={<Button onClick={close}>Cancel</Button>}
        >
          <Field
            label="Volume name"
            value={text}
            onChange={setText}
            data-autofocus
          />
        </Modal>
      )}
      {open === "confirm" && (
        <ConfirmDialog
          title="Remove volume?"
          confirmLabel="Remove volume"
          onConfirm={close}
          onClose={close}
        >
          <p>
            All data in <strong>db-data</strong> will be lost.
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}
