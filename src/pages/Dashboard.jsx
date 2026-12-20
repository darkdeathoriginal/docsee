import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import {
  DetailList,
  EmptyState,
  PageHeader,
  Panel,
  Spinner,
  StatStrip,
} from "../components/ui";
import Yard from "../components/Yard";
import { formatBytes } from "../lib/format";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [systemInfo, setSystemInfo] = useState(null);
  const [resourceStats, setResourceStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const eventSourceRef = useRef(null);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 10000);

    // Connect to system stats SSE
    const es = api.streamSystemStats();
    eventSourceRef.current = es;
    es.onmessage = (e) => {
      try {
        setResourceStats(JSON.parse(e.data));
      } catch {}
    };
    es.onerror = () => {
      // will auto-reconnect
    };

    return () => {
      clearInterval(interval);
      es.close();
    };
  }, []);

  async function loadData() {
    try {
      const [containers, images, volumes, networks, info] = await Promise.all([
        api.getContainers(),
        api.getImages(),
        api.getVolumes(),
        api.getNetworks(),
        api.getSystemInfo(),
      ]);

      const running = containers.filter((c) => c.State === "running").length;
      const stopped = containers.filter((c) => c.State === "exited").length;

      setStats({
        containers,
        running,
        stopped,
        images: images.length,
        volumes: volumes.length,
        networks: networks.length,
      });

      setSystemInfo(info);
    } catch (err) {
      console.error("Failed to load dashboard:", err);
    }
    setLoading(false);
  }

  if (loading) return <Spinner />;

  const containers = stats?.containers || [];

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={
          systemInfo
            ? `${systemInfo.Name}, Docker ${systemInfo.ServerVersion}`
            : "Overview of your Docker environment"
        }
      />

      <Panel
        title={`${stats?.running || 0} running, ${stats?.stopped || 0} stopped`}
        aside={<Link to="/containers">Manage containers</Link>}
      >
        {containers.length > 0 ? (
          <Yard containers={containers} />
        ) : (
          <EmptyState icon="container" title="No containers yet">
            Containers appear here as soon as Docker creates them.
          </EmptyState>
        )}
      </Panel>

      <StatStrip
        minWidth="240px"
        items={[
          {
            label: "CPU",
            value: resourceStats ? `${resourceStats.cpu}%` : "—",
            detail: resourceStats
              ? `Across ${resourceStats.containerCount || 0} running container${
                  resourceStats.containerCount !== 1 ? "s" : ""
                }`
              : "Waiting for stats",
            meter: resourceStats?.cpu ?? 0,
          },
          {
            label: "Memory",
            value: resourceStats ? formatBytes(resourceStats.memory) : "—",
            detail: resourceStats
              ? `${resourceStats.memoryPercent}% of ${formatBytes(resourceStats.memoryLimit)}`
              : "Waiting for stats",
            meter: resourceStats?.memoryPercent ?? 0,
          },
          {
            label: "Network received",
            value: resourceStats ? formatBytes(resourceStats.netIn) : "—",
            detail: resourceStats
              ? `${formatBytes(resourceStats.netOut)} sent`
              : "Waiting for stats",
          },
        ]}
      />

      <div className="columns section">
        <StatStrip
          minWidth="100%"
          items={[
            { label: "Images", value: stats?.images || 0, to: "/images" },
            { label: "Volumes", value: stats?.volumes || 0, to: "/volumes" },
            { label: "Networks", value: stats?.networks || 0, to: "/networks" },
          ]}
        />
        {systemInfo && (
          <Panel title="Host">
            <DetailList
              items={[
                ["Name", systemInfo.Name],
                ["Docker version", systemInfo.ServerVersion],
                ["Operating system", systemInfo.OperatingSystem],
                ["Architecture", systemInfo.Architecture],
                ["Kernel", systemInfo.KernelVersion],
                ["CPUs", systemInfo.NCPU],
                ["Memory", formatBytes(systemInfo.MemTotal)],
                ["Storage driver", systemInfo.Driver],
              ]}
            />
          </Panel>
        )}
      </div>
    </>
  );
}
