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

export interface BankAccount {
  id: number;
  bank_name: string;
  account_masked: string;
}

type Chip = "all" | "overdue" | "week" | "month";

interface FormState {
  invoice_number: string;
  vendor_name: string;
  invoice_date: string;
  due_date: string;
  amount: string;
}

interface PayState {
  payment_date: string;
  reference_type: "UTR" | "UPI" | "Cheque";
  transaction_reference: string;
  bank_account_id: string;
}

const EMPTY_FORM: FormState = {
  invoice_number: "",
  vendor_name: "",
  invoice_date: "",
  due_date: "",
  amount: "",
};

const EMPTY_PAY: PayState = {
  payment_date: "",
  reference_type: "UTR",
  transaction_reference: "",
  bank_account_id: "",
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

export default function PendingBills({ onVendorClick }: { onVendorClick?: (name: string) => void }) {
  const { user, canWrite } = useAuth();
  const [bills, setBills] = useState<Bill[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [chip, setChip] = useState<Chip>("all");
  const [today, setToday] = useState<Date>(todayAtMidnight);

  // Form state: null = closed, "new" = adding, or the bill being edited
  const [editing, setEditing] = useState<Bill | "new" | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  const [toDelete, setToDelete] = useState<Bill | null>(null);

  // Payment form state: the bill being paid, or null when closed
  const [paying, setPaying] = useState<Bill | null>(null);
  const [pay, setPay] = useState<PayState>(EMPTY_PAY);
  const [payError, setPayError] = useState<string | null>(null);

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
        setLoaded(true);
        setError(null);
      })
      .catch((e: Error) => {
        setError(e.message);
        setLoaded(true);
      });
  }

  useEffect(load, [user.email]);

  // Load the bank accounts for the payment form's dropdown
  useEffect(() => {
    api<BankAccount[]>("/bank-accounts", user.email)
      .then(setBanks)
      .catch(() => setBanks([]));
  }, [user.email]);

  const filtered = bills.filter((b) => {
    const days = daysToDue(b.due_date, today);
    if (chip === "overdue" && days >= 0) return false;
    if (chip === "week" && (days < 0 || days > 7)) return false;
    if (chip === "month" && (days < 0 || days > 30)) return false;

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

  function openPay(bill: Bill) {
    setPay({ ...EMPTY_PAY, bank_account_id: banks[0] ? String(banks[0].id) : "" });
    setPayError(null);
    setPaying(bill);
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

  async function savePayment() {
    if (!paying) return;
    if (!pay.payment_date || !pay.transaction_reference || !pay.bank_account_id) {
      setPayError("Please fill in the payment date, reference and paying bank.");
      return;
    }
    const body = {
      payment_date: pay.payment_date,
      reference_type: pay.reference_type,
      transaction_reference: pay.transaction_reference.trim(),
      bank_account_id: Number(pay.bank_account_id),
    };
    try {
      await api(`/bills/${paying.id}/payment`, user.email, { method: "POST", body });
      setPaying(null);
      load();
    } catch (e) {
      setPayError((e as Error).message);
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
    {
      header: "Invoice",
      render: (b) => b.invoice_number,
      sortValue: (b) => b.invoice_number,
    },
    {
      header: "Vendor",
      render: (b) => (
        <button
          className="link"
          onClick={(e) => {
            e.stopPropagation();
            onVendorClick?.(b.vendor_name);
          }}
        >
          {b.vendor_name}
        </button>
      ),
      sortValue: (b) => b.vendor_name,
    },
    {
      header: "Invoice date",
      render: (b) => formatDate(b.invoice_date),
      sortValue: (b) => b.invoice_date,
    },
    {
      header: "Due date",
      render: (b) => formatDate(b.due_date),
      sortValue: (b) => b.due_date,
    },
    {
      header: "Amount",
      align: "right",
      render: (b) => formatAmount(b.amount),
      sortValue: (b) => Number(b.amount),
    },
    {
      header: "Days",
      align: "right",
      render: (b) => daysToDue(b.due_date, today),
      sortValue: (b) => daysToDue(b.due_date, today),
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
                <button className="link" onClick={() => openPay(b)}>Pay</button>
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

      <div className="chips">
        {([
          ["all", "All"],
          ["overdue", "Overdue"],
          ["week", "Due this week"],
          ["month", "Due this month"],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            className={chip === key ? "chip active" : "chip"}
            onClick={() => setChip(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <p className="error">{error}</p>}

      <p className="count">
        {filtered.length} bills · outstanding{" "}
        {outstanding.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
      </p>

      <Table
        columns={columns}
        rows={filtered}
        rowKey={(b) => b.id}
        loading={!loaded}
      />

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

      {paying && (
        <Modal title={`Record payment: ${paying.invoice_number}`} onClose={() => setPaying(null)}>
          <p className="count">
            {paying.vendor_name} · {formatAmount(paying.amount)}
          </p>
          <div className="field">
            <label>Payment date</label>
            <input type="date" value={pay.payment_date} onChange={(e) => setPay({ ...pay, payment_date: e.target.value })} />
          </div>
          <div className="field">
            <label>Reference type</label>
            <select value={pay.reference_type}
              onChange={(e) => setPay({ ...pay, reference_type: e.target.value as PayState["reference_type"] })}>
              <option value="UTR">UTR (NEFT / RTGS)</option>
              <option value="UPI">UPI</option>
              <option value="Cheque">Cheque</option>
            </select>
          </div>
          <div className="field">
            <label>Transaction reference</label>
            <input value={pay.transaction_reference} onChange={(e) => setPay({ ...pay, transaction_reference: e.target.value })} />
          </div>
          <div className="field">
            <label>Paying bank account</label>
            <select value={pay.bank_account_id}
              onChange={(e) => setPay({ ...pay, bank_account_id: e.target.value })}>
              {banks.map((b) => (
                <option key={b.id} value={b.id}>{b.bank_name} ({b.account_masked})</option>
              ))}
            </select>
          </div>
          {payError && <p className="form-error">{payError}</p>}
          <div className="form-actions">
            <button className="secondary" onClick={() => setPaying(null)}>Cancel</button>
            <button className="primary" onClick={savePayment}>Save payment</button>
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