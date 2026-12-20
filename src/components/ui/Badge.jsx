import { statusTone } from "../../lib/status";

export function StatusBadge({ status, children }) {
  return (
    <span className={`badge badge--${statusTone(status)}`}>
      {children || status}
    </span>
  );
}

/* A neutral tag for anything that is not a status. */
export function Tag({ children }) {
  return <span className="badge badge--plain">{children}</span>;
}
