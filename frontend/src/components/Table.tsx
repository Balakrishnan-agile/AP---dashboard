import type { ReactNode } from "react";

export interface Column<T> {
  header: string;
  align?: "left" | "right";
  render: (row: T) => ReactNode;
}

interface TableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  emptyText?: string;
  onRowClick?: (row: T) => void;
}

export default function Table<T>({
  columns,
  rows,
  rowKey,
  emptyText = "No records found.",
  onRowClick,
}: TableProps<T>) {
  return (
    <div className="card table-card">
      <table>
        <thead>
          <tr>
            {columns.map((col, i) => (
              <th key={col.header} data-col={i} className={col.align === "right" ? "right" : ""}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="empty">
                {emptyText}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr
                key={rowKey(row)}
                className={onRowClick ? "clickable" : ""}
                onClick={() => onRowClick?.(row)}
              >
                {columns.map((col, i) => (
                  <td key={col.header} data-col={i} className={col.align === "right" ? "right" : ""}>
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}