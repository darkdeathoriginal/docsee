/* flush: let the content (a table, tabs) run to the panel's edges */
export default function Panel({ title, aside, flush = false, children }) {
  return (
    <section className="panel section">
      {title && (
        <div className="panel__head">
          <h2>{title}</h2>
          {aside}
        </div>
      )}
      {flush ? children : <div className="panel__body">{children}</div>}
    </section>
  );
}
