import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import Table, { type Column } from "../components/Table";

export interface Bill {
  id: number;
  invoice_number: string;
  vendor_name: string;
  invoice_date: string;
  due_date: string;
  amount: string;
}

// Today's date at midnight, read from the computer's clock
function todayAtMidnight(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

// Whole days from today to the due date.
// Positive = days left, 0 = due today, negative = overdue.
function daysToDue(dueDate: string, today: Date): number {
  const due = new Date(dueDate + "T00:00:00");
  return Math.round((due.getTime() - today.getTime()) / 86400000);
}

function statusFor(days: number): { label: string; className: string } {
  if (days < 0) return { label: "Overdue", className: "pill overdue" };
  if (days === 0) return { label: "Due today", className: "pill soon" };
  if (days <= 7) return { label: "Due in 7 days", className: "pill soon" };
  if (days <= 30) return { label: "Due in 30 days", className: "pill later" };
  return { label: "Later", className: "pill later" };
}

function formatDate(iso: string): string {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
  });
}

function formatAmount(value: string): string {
  return Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2 });
}

export default function PendingBills() {
  const { user, canWrite } = useAuth();
  const [bills, setBills] = useState<Bill[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [today, setToday] = useState<Date>(todayAtMidnight);

  // Check the date every minute, so Days and Status update at midnight
  useEffect(() => {
    const timer = setInterval(() => {
      const now = todayAtMidnight();
      setToday((prev) => (prev.getTime() === now.getTime() ? prev : now));
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    api<Bill[]>("/bills?limit=200", user.email)
      .then(setBills)
      .catch((e: Error) => setError(e.message));
  }, [user.email]);

  const filtered = bills.filter((b) => {
    const q = search.toLowerCase();
    return (
      b.invoice_number.toLowerCase().includes(q) ||
      b.vendor_name.toLowerCase().includes(q)
    );
  });

  const columns: Column<Bill>[] = [
    { header: "Invoice", render: (b) => b.invoice_number },
    { header: "Vendor", render: (b) => b.vendor_name },
    { header: "Invoice date", render: (b) => formatDate(b.invoice_date) },
    { header: "Due date", render: (b) => formatDate(b.due_date) },
    {
      header: "Amount",
      align: "right",
      render: (b) => formatAmount(b.amount),
    },
    {
      header: "Days",
      align: "right",
      render: (b) => daysToDue(b.due_date, today),
    },
    {
      header: "Status",
      render: (b) => {
        const s = statusFor(daysToDue(b.due_date, today));
        return <span className={s.className}>{s.label}</span>;
      },
    },
    ...(canWrite
      ? [
          {
            header: "Actions",
            align: "right" as const,
            render: () => (
              <span className="actions">
                <button className="link">Edit</button>
                <button className="link danger">Delete</button>
              </span>
            ),
          },
        ]
      : []),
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
        {canWrite && <button className="primary">+ Add bill</button>}
      </div>

      {error && <p className="error">{error}</p>}

      <Table columns={columns} rows={filtered} rowKey={(b) => b.id} />
    </>
  );
}