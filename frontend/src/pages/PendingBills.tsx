import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import Table, { type Column } from "../components/Table";
import Modal from "../components/Modal";

export interface Bill {
  id: number;
  invoice_number: string;
  vendor_name: string;
  invoice_date: string;
  due_date: string;
  amount: string;
}

interface FormState {
  invoice_number: string;
  vendor_name: string;
  invoice_date: string;
  due_date: string;
  amount: string;
}

const EMPTY_FORM: FormState = {
  invoice_number: "",
  vendor_name: "",
  invoice_date: "",
  due_date: "",
  amount: "",
};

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

  // Form state: null = closed, "new" = adding, or the bill being edited
  const [editing, setEditing] = useState<Bill | "new" | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  const [toDelete, setToDelete] = useState<Bill | null>(null);

  // Check the date every minute, so Days and Status update at midnight
  useEffect(() => {
    const timer = setInterval(() => {
      const now = todayAtMidnight();
      setToday((prev) => (prev.getTime() === now.getTime() ? prev : now));
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  function load() {
    api<Bill[]>("/bills?limit=200", user.email)
      .then((data) => {
        setBills(data);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }

  useEffect(load, [user.email]);

  const filtered = bills.filter((b) => {
    const q = search.toLowerCase();
    return (
      b.invoice_number.toLowerCase().includes(q) ||
      b.vendor_name.toLowerCase().includes(q)
    );
  });

  function openAdd() {
    setForm(EMPTY_FORM);
    setFormError(null);
    setEditing("new");
  }

  function openEdit(bill: Bill) {
    setForm({
      invoice_number: bill.invoice_number,
      vendor_name: bill.vendor_name,
      invoice_date: bill.invoice_date,
      due_date: bill.due_date,
      amount: bill.amount,
    });
    setFormError(null);
    setEditing(bill);
  }

  async function save() {
    if (form.due_date < form.invoice_date) {
      setFormError("Due date cannot be before invoice date.");
      return;
    }
    const body = { ...form, amount: Number(form.amount) };
    try {
      if (editing === "new") {
        await api("/bills", user.email, { method: "POST", body });
      } else if (editing) {
        await api(`/bills/${editing.id}`, user.email, { method: "PUT", body });
      }
      setEditing(null);
      load();
    } catch (e) {
      setFormError((e as Error).message);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await api(`/bills/${toDelete.id}`, user.email, { method: "DELETE" });
      setToDelete(null);
      load();
    } catch (e) {
      setError((e as Error).message);
      setToDelete(null);
    }
  }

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
            render: (b: Bill) => (
              <span className="actions">
                <button className="link" onClick={() => openEdit(b)}>Edit</button>
                <button className="link danger" onClick={() => setToDelete(b)}>Delete</button>
              </span>
            ),
          },
        ]
      : []),
  ];

  const outstanding = filtered.reduce((sum, b) => sum + Number(b.amount), 0);

  return (
    <>
      <div className="toolbar">
        <input
          className="search"
          placeholder="Search invoice or vendor"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {canWrite && (
          <button className="primary" onClick={openAdd}>+ Add bill</button>
        )}
      </div>

      {error && <p className="error">{error}</p>}

      <p className="count">
        {filtered.length} bills · outstanding{" "}
        {outstanding.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
      </p>

      <Table columns={columns} rows={filtered} rowKey={(b) => b.id} />

      {editing !== null && (
        <Modal
          title={editing === "new" ? "Add bill" : "Edit bill"}
          onClose={() => setEditing(null)}
        >
          <div className="field">
            <label>Invoice number</label>
            <input value={form.invoice_number} onChange={(e) => setForm({ ...form, invoice_number: e.target.value })} />
          </div>
          <div className="field">
            <label>Vendor name</label>
            <input value={form.vendor_name} onChange={(e) => setForm({ ...form, vendor_name: e.target.value })} />
          </div>
          <div className="field">
            <label>Invoice date</label>
            <input type="date" value={form.invoice_date} onChange={(e) => setForm({ ...form, invoice_date: e.target.value })} />
          </div>
          <div className="field">
            <label>Due date</label>
            <input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
          </div>
          <div className="field">
            <label>Bill amount (INR)</label>
            <input type="number" min="0" step="0.01" value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </div>
          {formError && <p className="form-error">{formError}</p>}
          <div className="form-actions">
            <button className="secondary" onClick={() => setEditing(null)}>Cancel</button>
            <button className="primary" onClick={save}>Save</button>
          </div>
        </Modal>
      )}

      {toDelete && (
        <Modal title="Delete bill?" onClose={() => setToDelete(null)}>
          <p>
            Delete invoice {toDelete.invoice_number} from {toDelete.vendor_name}? The change is recorded in the audit log.
          </p>
          <div className="form-actions">
            <button className="secondary" onClick={() => setToDelete(null)}>Cancel</button>
            <button className="danger-btn" onClick={confirmDelete}>Delete</button>
          </div>
        </Modal>
      )}
    </>
  );
}