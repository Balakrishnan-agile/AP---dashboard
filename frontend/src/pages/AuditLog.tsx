import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import Table, { type Column } from "../components/Table";
import { downloadCsv } from "../utils/csv";

export interface AuditRow {
  id: number;
  occurred_at: string;
  user_email: string;
  action: string;
  entity: string;
  record_id: string;
  field: string;
  old_value: string | null;
  new_value: string | null;
}

const ACTIONS = ["All", "Create", "Update", "Delete", "Payment", "Import"];

function actionClass(action: string): string {
  if (action === "Delete") return "pill overdue";
  if (action === "Create" || action === "Payment") return "pill later";
  if (action === "Import") return "pill soon";
  return "pill soon";
}

export default function AuditLog() {
  const { user } = useAuth();
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("All");

  useEffect(() => {
    const params = new URLSearchParams({ limit: "500" });
    if (action !== "All") params.set("action", action);
    if (search.trim()) params.set("q", search.trim());

    const handle = setTimeout(() => {
      api<AuditRow[]>(`/audit-log?${params.toString()}`, user.email)
        .then((data) => {
          setRows(data);
          setError(null);
        })
        .catch((e: Error) => setError(e.message));
    }, 250);

    return () => clearTimeout(handle);
  }, [user.email, search, action]);

  const columns: Column<AuditRow>[] = [
    { header: "When", render: (r) => r.occurred_at },
    { header: "User", render: (r) => r.user_email },
    {
      header: "Action",
      render: (r) => <span className={actionClass(r.action)}>{r.action}</span>,
    },
    { header: "Entity", render: (r) => r.entity },
    { header: "Record", render: (r) => r.record_id },
    { header: "Field", render: (r) => r.field },
    { header: "Old value", render: (r) => r.old_value ?? "-" },
    { header: "New value", render: (r) => r.new_value ?? "-" },
  ];

  function exportCsv() {
    downloadCsv(
      `audit-log-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        { header: "When", value: (r: AuditRow) => r.occurred_at },
        { header: "User", value: (r: AuditRow) => r.user_email },
        { header: "Action", value: (r: AuditRow) => r.action },
        { header: "Entity", value: (r: AuditRow) => r.entity },
        { header: "Record", value: (r: AuditRow) => r.record_id },
        { header: "Field", value: (r: AuditRow) => r.field },
        { header: "Old value", value: (r: AuditRow) => r.old_value },
        { header: "New value", value: (r: AuditRow) => r.new_value },
      ],
      rows
    );
  }

  return (
    <>
      <div className="toolbar">
        <input
          className="search"
          placeholder="Search record, user or field"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="filter"
          value={action}
          onChange={(e) => setAction(e.target.value)}
        >
          {ACTIONS.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        <span className="total">{rows.length} entries</span>
        <button className="secondary" onClick={exportCsv} disabled={rows.length === 0}>
          Export CSV
        </button>
      </div>

      <p className="hint">Read only. Audit entries cannot be edited or deleted.</p>

      {error && <p className="error">{error}</p>}

      <Table columns={columns} rows={rows} rowKey={(r) => r.id} emptyText="No audit entries match." />
    </>
  );
}