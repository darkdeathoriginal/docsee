import { Fragment } from "react";

/* items: [label, value, { mono }?]; falsy items are skipped */
export default function DetailList({ items }) {
  return (
    <dl className="details">
      {items.filter(Boolean).map(([label, value, options]) => (
        <Fragment key={label}>
          <dt>{label}</dt>
          <dd className={options?.mono ? "mono" : undefined}>{value ?? "—"}</dd>
        </Fragment>
      ))}
    </dl>
  );
}
