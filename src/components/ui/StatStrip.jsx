import { Link } from "react-router-dom";
import Meter from "./Meter";

/* items: { label, value, detail?, meter?, tone?, to? } */
export default function StatStrip({ items, minWidth }) {
  return (
    <div
      className="strip section"
      style={minWidth ? { "--strip-min": minWidth } : undefined}
    >
      {items.map(({ label, value, detail, meter, tone, to }) => {
        const body = (
          <>
            <div className="strip__label">{label}</div>
            <div className={`strip__value ${tone ? `strip__value--${tone}` : ""}`}>
              {value}
            </div>
            {detail && <div className="strip__detail">{detail}</div>}
            {meter !== undefined && <Meter value={meter} label={label} />}
          </>
        );
        return to ? (
          <Link key={label} to={to} className="strip__item">
            {body}
          </Link>
        ) : (
          <div key={label} className="strip__item">
            {body}
          </div>
        );
      })}
    </div>
  );
}
