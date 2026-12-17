import { useState } from "react";
import { useAuth } from "../auth";

type ImportType = "bills" | "payments";

interface PreviewRow {
  row: number;
  invoice_number: string;
  vendor_name: string;
  amount: string | null;
  status: "new" | "update" | "unchanged" | "rejected";
  message: string;
}

interface PreviewResult {
  import_type: ImportType;
  counts: { new: number; update: number; unchanged: number; rejected: number };
  rows: PreviewRow[];
}

interface ConfirmResult {
  summary: { added: number; updated: number; skipped: number; rejected: number };
}

const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

const STATUS_LABEL: Record<PreviewRow["status"], string> = {
  new: "New",
  update: "Update",
  unchanged: "Unchanged",
  rejected: "Rejected",
};

const STATUS_CLASS: Record<PreviewRow["status"], string> = {
  new: "pill later",
  update: "pill soon",
  unchanged: "pill later",
  rejected: "pill overdue",
};

export default function ImportExcel() {
  const { user } = useAuth();
  const [type, setType] = useState<ImportType>("bills");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [result, setResult] = useState<ConfirmResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setPreview(null);
    setResult(null);
    setError(null);
  }

  async function send(path: string): Promise<Response> {
    if (!file) throw new Error("Choose an Excel file first.");
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`${API}${path}?import_type=${type}`, {
      method: "POST",
      headers: { "X-User-Email": user.email },
      body: form,
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      throw new Error(typeof data?.detail === "string" ? data.detail : "Import failed.");
    }
    return res;
  }

  async function runPreview() {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await send("/imports/preview");
      setPreview((await res.json()) as PreviewResult);
    } catch (e) {
      setError((e as Error).message);
      setPreview(null);
    } finally {
      setBusy(false);
    }
  }

  async function runConfirm() {
    setBusy(true);
    setError(null);
    try {
      const res = await send("/imports/confirm");
      setResult((await res.json()) as ConfirmResult);
      setPreview(null);
      setFile(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const canConfirm = !!preview && (preview.counts.new + preview.counts.update) > 0 && !busy;

  return (
    <>
      <div className="card" style={{ marginBottom: 14 }}>
        <h2>Step 1: choose the upload type</h2>
        <div className="toolbar">
          <label className="opt">
            <input type="radio" name="type" checked={type === "bills"}
              onChange={() => { setType("bills"); reset(); }} /> Bill Register
          </label>
          <label className="opt">
            <input type="radio" name="type" checked={type === "payments"}
              onChange={() => { setType("payments"); reset(); }} /> Bills with Payment Details
          </label>
        </div>

        <h2 style={{ marginTop: 14 }}>Step 2: choose the Excel file and preview</h2>
        <div className="toolbar">
          <input type="file" accept=".xlsx"
            onChange={(e) => { setFile(e.target.files?.[0] ?? null); reset(); }} />
          <button className="secondary" onClick={runPreview} disabled={!file || busy}>
            {busy ? "Checking…" : "Preview"}
          </button>
        </div>
        <p className="hint">
          {type === "bills"
            ? "Columns: Invoice Number, Vendor Name, Invoice Date, Due Date, Bill Amount."
            : "Columns: the bill columns, plus Payment Date, Transaction Reference and Paying Bank Account."}
        </p>
      </div>

      {error && <p className="error">{error}</p>}

      {result && (
        <div className="card" style={{ marginBottom: 14 }}>
          <h2>Import complete</h2>
          <div className="grid4">
            <div className="card kpi"><div className="label">Added</div><div className="value">{result.summary.added}</div></div>
            <div className="card kpi"><div className="label">Updated</div><div className="value">{result.summary.updated}</div></div>
            <div className="card kpi"><div className="label">Skipped</div><div className="value">{result.summary.skipped}</div></div>
            <div className="card kpi"><div className="label">Rejected</div><div className="value neg">{result.summary.rejected}</div></div>
          </div>
        </div>
      )}

      {preview && (
        <div className="card">
          <div className="toolbar">
            <span className="total">
              New {preview.counts.new} · Update {preview.counts.update} · Unchanged {preview.counts.unchanged} · Rejected {preview.counts.rejected}
            </span>
            <span style={{ flex: 1 }} />
            <button className="primary" onClick={runConfirm} disabled={!canConfirm}>
              Confirm import
            </button>
          </div>

          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>Row</th>
                  <th>Invoice</th>
                  <th>Vendor</th>
                  <th className="right">Amount</th>
                  <th>Result</th>
                  <th>Message</th>
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((r) => (
                  <tr key={`${r.row}-${r.invoice_number}`}>
                    <td>{r.row}</td>
                    <td>{r.invoice_number}</td>
                    <td>{r.vendor_name}</td>
                    <td className="right">{r.amount ?? "-"}</td>
                    <td><span className={STATUS_CLASS[r.status]}>{STATUS_LABEL[r.status]}</span></td>
                    <td>{r.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}