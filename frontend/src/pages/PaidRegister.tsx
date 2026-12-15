import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import Table, { type Column } from "../components/Table";

export interface Payment {
  id: number;
  bill_id: number;
  invoice_number: string;
  vendor_name: string;
  invoice_date: string;
  due_date: string;
  amount: string;
  payment_date: string;
  reference_type: string;
  transaction_reference: string;
  bank_account_id: number;
  payment_status: "On time" | "Late";
}

function formatDate(iso: string): string {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
  });
}

function formatAmount(value: string): string {
  return Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2 });
}

function daysToSettle(invoiceDate: string, paymentDate: string): number {
  const start = new Date(invoiceDate + "T00:00:00");
  const end = new Date(paymentDate + "T00:00:00");
  return Math.round((end.getTime() - start.getTime()) / 86400000);
}

export default function PaidRegister() {
  const { user } = useAuth();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    api<Payment[]>("/payments", user.email)
      .then(setPayments)
      .catch((e: Error) => setError(e.message));
  }, [user.email]);

  const filtered = payments.filter((p) => {
    const q = search.toLowerCase();
    return (
      p.invoice_number.toLowerCase().includes(q) ||
      p.vendor_name.toLowerCase().includes(q)
    );
  });

  const onTime = payments.filter((p) => p.payment_status === "On time").length;
  const late = payments.length - onTime;

  const columns: Column<Payment>[] = [
    { header: "Invoice", render: (p) => p.invoice_number },
    { header: "Vendor", render: (p) => p.vendor_name },
    { header: "Due date", render: (p) => formatDate(p.due_date) },
    { header: "Paid on", render: (p) => formatDate(p.payment_date) },
    { header: "Reference", render: (p) => `${p.reference_type} ${p.transaction_reference}` },
    {
      header: "Amount",
      align: "right",
      render: (p) => formatAmount(p.amount),
    },
    {
      header: "Status",
      render: (p) => (
        <span className={p.payment_status === "On time" ? "pill later" : "pill overdue"}>
          {p.payment_status}
        </span>
      ),
    },
    {
      header: "Days to settle",
      align: "right",
      render: (p) => daysToSettle(p.invoice_date, p.payment_date),
    },
  ];

  return (
    <>
      <div className="toolbar">
        <input
          className="search"
          placeholder="Search invoice or vendor"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <span className="total">
          {payments.length} payments · {onTime} on time · {late} late
        </span>
      </div>

      {error && <p className="error">{error}</p>}

      <Table columns={columns} rows={filtered} rowKey={(p) => p.id} emptyText="No paid bills yet." />
    </>
  );
}
