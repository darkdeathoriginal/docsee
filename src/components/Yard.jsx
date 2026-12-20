import { Link } from "react-router-dom";
import { containerName } from "../lib/format";
import { statusTone } from "../lib/status";

const ORDER = ["danger", "warning", "running", "info", "stopped"];

/* Every container on the host as a painted box; stopped ones are empty slots. */
export default function Yard({ containers }) {
  const sorted = [...containers].sort(
    (a, b) =>
      ORDER.indexOf(statusTone(a.State)) - ORDER.indexOf(statusTone(b.State)) ||
      containerName(a).localeCompare(containerName(b)),
  );

  return (
    <ul className="yard">
      {sorted.map((c) => (
        <li key={c.Id}>
          <Link
            to={`/containers/${c.Id}`}
            className={`crate crate--${statusTone(c.State)}`}
            title={containerName(c)}
          >
            <span className="crate__name">{containerName(c)}</span>
            <span className="crate__status">{c.Status || c.State}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
