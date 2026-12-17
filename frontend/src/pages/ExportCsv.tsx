import { useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import { downloadCsv } from "../utils/csv";

interface BillRow {
  invoice_number: string;
  vendor_name: string;
  invoice_date: string;
  due_date: string;
  amount: string;
}

interface PaymentRow {
  invoice_number: string;
  vendor_name: string;
  due_date: string;
  payment_date: string;
  amount: string;
  reference_type: string;
  transaction_reference: string;
  payment_status: string;
}

interface VendorRow {
  vendor_name: string;
  bill_count: number;
  overdue_amount: string;
  outstanding_amount: string;
  total_paid: string;
}

interface AuditRow {
  occurred_at: string;
  user_email: string;
  action: string;
  entity: string;
  record_id: string;
  field: string;
  old_value: string | null;
  new_value: string | null;
}

const today = () => new Date().toISOString().slice(0, 10);

export default function ExportCsv() {
  const { user } = useAuth();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(key: string, action: () => Promise<void>) {
    setBusy(key);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const exports = [
    {
      key: "bills",
      title: "Pending Bills",
      description: "Every pending bill with its vendor, dates and amount.",
      download: async () => {
        const rows = await api<BillRow[]>("/bills?limit=200", user.email);
        downloadCsv(`pending-bills-${today()}.csv`, [
          { header: "Invoice Number", value: (r: BillRow) => r.invoice_number },
          { header: "Vendor Name", value: (r: BillRow) => r.vendor_name },
          { header: "Invoice Date", value: (r: BillRow) => r.invoice_date },
          { header: "Due Date", value: (r: BillRow) => r.due_date },
          { header: "Amount", value: (r: BillRow) => r.amount },
        ], rows);
      },
    },
    {
      key: "payments",
      title: "Paid Register",
      description: "Every payment with its reference, bank and On time or Late status.",
      download: async () => {
        const rows = await api<PaymentRow[]>("/payments", user.email);
        downloadCsv(`paid-register-${today()}.csv`, [
          { header: "Invoice Number", value: (r: PaymentRow) => r.invoice_number },
          { header: "Vendor Name", value: (r: PaymentRow) => r.vendor_name },
          { header: "Due Date", value: (r: PaymentRow) => r.due_date },
          { header: "Payment Date", value: (r: PaymentRow) => r.payment_date },
          { header: "Amount", value: (r: PaymentRow) => r.amount },
          { header: "Reference Type", value: (r: PaymentRow) => r.reference_type },
          { header: "Transaction Reference", value: (r: PaymentRow) => r.transaction_reference },
          { header: "Status", value: (r: PaymentRow) => r.payment_status },
        ], rows);
      },
    },
    {
      key: "vendors",
      title: "Vendor Summary",
      description: "Totals per vendor: bill count, overdue, outstanding and total paid.",
      download: async () => {
        const rows = await api<VendorRow[]>("/vendors/summary", user.email);
        downloadCsv(`vendor-summary-${today()}.csv`, [
          { header: "Vendor Name", value: (r: VendorRow) => r.vendor_name },
          { header: "Bill Count", value: (r: VendorRow) => r.bill_count },
          { header: "Overdue Amount", value: (r: VendorRow) => r.overdue_amount },
          { header: "Outstanding Amount", value: (r: VendorRow) => r.outstanding_amount },
          { header: "Total Paid", value: (r: VendorRow) => r.total_paid },
        ], rows);
      },
    },
    {
      key: "audit",
      title: "Audit Log",
      description: "Every recorded change, with the user, old value and new value.",
      download: async () => {
        const rows = await api<AuditRow[]>("/audit-log?limit=500", user.email);
        downloadCsv(`audit-log-${today()}.csv`, [
          { header: "When", value: (r: AuditRow) => r.occurred_at },
          { header: "User", value: (r: AuditRow) => r.user_email },
          { header: "Action", value: (r: AuditRow) => r.action },
          { header: "Entity", value: (r: AuditRow) => r.entity },
          { header: "Record", value: (r: AuditRow) => r.record_id },
          { header: "Field", value: (r: AuditRow) => r.field },
          { header: "Old value", value: (r: AuditRow) => r.old_value },
          { header: "New value", value: (r: AuditRow) => r.new_value },
        ], rows);
      },
    },
  ];

  return (
    <>
      <p className="hint">Each file contains all records in that view. Choose one to download.</p>

      {error && <p className="error">{error}</p>}

      <div className="grid2">
        {exports.map((e) => (
          <div className="card" key={e.key}>
            <h2>{e.title}</h2>
            <p className="hint">{e.description}</p>
            <button
              className="primary"
              disabled={busy !== null}
              onClick={() => run(e.key, e.download)}
            >
              {busy === e.key ? "Preparing…" : "Download CSV"}
            </button>
          </div>
        ))}
      </div>
    </>
  );
}