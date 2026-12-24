import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import Table, { type Column } from "../components/Table";

export interface VendorRow {
  vendor_id: number;
  vendor_name: string;
  bill_count: number;
  overdue_amount: string;
  outstanding_amount: string;
  total_paid: string;
}

interface PendingBill {
  invoice_number: string;
  invoice_date: string;
  due_date: string;
  amount: string;
}

interface PaidBill {
  invoice_number: string;
  payment_date: string;
  due_date: string;
  amount: string;
  payment_status: "On time" | "Late";
}

interface VendorDetail {
  vendor_name: string;
  pending: PendingBill[];
  paid: PaidBill[];
}

function formatDate(iso: string): string {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
  });
}

function formatAmount(value: string): string {
  return Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2 });
}

export default function VendorSummary({ initialVendorName }: { initialVendorName?: string | null }) {
  const { user } = useAuth();
  const [rows, setRows] = useState<VendorRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<VendorRow | null>(null);
  const [detail, setDetail] = useState<VendorDetail | null>(null);

  useEffect(() => {
    api<VendorRow[]>("/vendors/summary", user.email)
      .then(setRows)
      .catch((e: Error) => setError(e.message));
  }, [user.email]);

  // Open the vendor chosen on Pending Bills, once the list has loaded
  useEffect(() => {
    if (!initialVendorName || rows.length === 0) return;
    const match = rows.find((r) => r.vendor_name === initialVendorName);
    if (match) setSelected(match);
  }, [initialVendorName, rows]);

  useEffect(() => {
    if (!selected) {
      setDetail(null);
      return;
    }
    api<VendorDetail>(`/vendors/${selected.vendor_id}/bills`, user.email)
      .then(setDetail)
      .catch((e: Error) => setError(e.message));
  }, [selected, user.email]);

  const totals = rows.reduce(
    (t, r) => ({
      bills: t.bills + r.bill_count,
      overdue: t.overdue + Number(r.overdue_amount),
      outstanding: t.outstanding + Number(r.outstanding_amount),
      paid: t.paid + Number(r.total_paid),
    }),
    { bills: 0, overdue: 0, outstanding: 0, paid: 0 }
  );

  const columns: Column<VendorRow>[] = [
    { header: "Vendor", render: (r) => r.vendor_name },
    { header: "Bills", align: "right", render: (r) => r.bill_count },
    {
      header: "Overdue amount",
      align: "right",
      render: (r) => (
        <span className={Number(r.overdue_amount) > 0 ? "neg" : ""}>
          {formatAmount(r.overdue_amount)}
        </span>
      ),
    },
    { header: "Outstanding", align: "right", render: (r) => formatAmount(r.outstanding_amount) },
    { header: "Total paid", align: "right", render: (r) => formatAmount(r.total_paid) },
  ];

  const pendingColumns: Column<PendingBill>[] = [
    { header: "Invoice", render: (b) => b.invoice_number },
    { header: "Invoice date", render: (b) => formatDate(b.invoice_date) },
    { header: "Due date", render: (b) => formatDate(b.due_date) },
    { header: "Amount", align: "right", render: (b) => formatAmount(b.amount) },
  ];

  const paidColumns: Column<PaidBill>[] = [
    { header: "Invoice", render: (b) => b.invoice_number },
    { header: "Due date", render: (b) => formatDate(b.due_date) },
    { header: "Paid on", render: (b) => formatDate(b.payment_date) },
    { header: "Amount", align: "right", render: (b) => formatAmount(b.amount) },
    {
      header: "Status",
      render: (b) => (
        <span className={b.payment_status === "On time" ? "pill later" : "pill overdue"}>
          {b.payment_status}
        </span>
      ),
    },
  ];

  if (selected) {
    return (
      <>
        <div className="toolbar">
          <button className="secondary" onClick={() => setSelected(null)}>Back to vendors</button>
          <span className="total">{selected.vendor_name}</span>
        </div>

        {error && <p className="error">{error}</p>}

        <p className="count">Pending bills</p>
        <Table
          columns={pendingColumns}
          rows={detail?.pending ?? []}
          rowKey={(b) => b.invoice_number}
          emptyText="No pending bills."
        />

        <p className="count">Paid</p>
        <Table
          columns={paidColumns}
          rows={detail?.paid ?? []}
          rowKey={(b) => b.invoice_number}
          emptyText="No payments yet."
        />
      </>
    );
  }

  return (
    <>
      <p className="count">
        {rows.length} vendors · {totals.bills} bills · outstanding{" "}
        {totals.outstanding.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
      </p>
      <p className="hint">Click a vendor to see its bills.</p>

      {error && <p className="error">{error}</p>}

      <Table
        columns={columns}
        rows={rows}
        rowKey={(r) => r.vendor_id}
        emptyText="No vendors yet."
        onRowClick={(r) => setSelected(r)}
      />
    </>
  );
}