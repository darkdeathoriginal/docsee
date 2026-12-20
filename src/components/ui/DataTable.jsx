/*
 * columns: { key, header, render(row), kind?, mono? }
 * kind: "primary" names the row, "actions" holds its buttons, "nowrap" stays
 * on one line. On narrow screens each row becomes a labelled block.
 */
export default function DataTable({
  caption,
  columns,
  rows,
  rowKey,
  onRowClick,
}) {
  return (
    <div className="table-wrap">
      <table className="table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} scope="col">
                {col.kind === "actions" ? (
                  <span className="sr-only">{col.header}</span>
                ) : (
                  col.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={rowKey ? rowKey(row) : index}
              className={onRowClick ? "is-clickable" : undefined}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  data-label={col.header}
                  className={
                    [col.kind && `cell-${col.kind}`, col.mono && "mono"]
                      .filter(Boolean)
                      .join(" ") || undefined
                  }
                  onClick={
                    col.kind === "actions"
                      ? (e) => e.stopPropagation()
                      : undefined
                  }
                >
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
