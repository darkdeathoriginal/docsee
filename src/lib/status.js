/* Maps every Docker and PM2 state to one of the five status tones. */
const TONES = {
  running: "running",
  online: "running",
  created: "info",
  paused: "warning",
  restarting: "warning",
  launching: "warning",
  stopping: "warning",
  "waiting restart": "warning",
  removing: "danger",
  dead: "danger",
  errored: "danger",
};

export function statusTone(status) {
  return TONES[status] || "stopped";
}
