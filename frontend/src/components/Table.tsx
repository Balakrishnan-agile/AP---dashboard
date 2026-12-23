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
  loading?: boolean;
  skeletonRows?: number;
}

export default function Table<T>({
  columns,
  rows,
  rowKey,
  emptyText = "No records found.",
  onRowClick,
  loading = false,
  skeletonRows = 5,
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
          {loading ? (
            Array.from({ length: skeletonRows }).map((_, r) => (
              <tr key={`sk-${r}`} className="skeleton-row">
                {columns.map((col, i) => (
                    <td key={col.header} data-col={i}>
                    <span className="skeleton-bar" style={{ width: `${55 + ((r * 13 + i * 7) % 35)}%` }} />
                  </td>
                ))}
              </tr>
            ))
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="empty">
                <div className="empty-art">
                  <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="16" rx="2" />
                    <path d="M3 9h18M8 14h8" />
                  </svg>
                  <div>{emptyText}</div>
                </div>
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