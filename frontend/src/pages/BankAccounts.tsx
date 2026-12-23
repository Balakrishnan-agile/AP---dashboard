import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import Table, { type Column } from "../components/Table";
import Modal from "../components/Modal";

export interface BankAccount {
  id: number;
  bank_name: string;
  account_masked: string;
  available_balance: string;
  balance_date: string;
  remarks: string;
}

interface FormState {
  bank_name: string;
  account_masked: string;
  available_balance: string;
  balance_date: string;
  remarks: string;
}

const EMPTY_FORM: FormState = {
  bank_name: "",
  account_masked: "",
  available_balance: "",
  balance_date: "",
  remarks: "",
};

function formatDate(iso: string): string {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
  });
}

function formatAmount(value: string): string {
  return Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2 });
}

export default function BankAccounts() {
  const { user, canWrite } = useAuth();
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state: null = closed, "new" = adding, or the account being edited
  const [editing, setEditing] = useState<BankAccount | "new" | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  const [toDelete, setToDelete] = useState<BankAccount | null>(null);

  function load() {
    api<BankAccount[]>("/bank-accounts", user.email)
      .then((data) => {
        setAccounts(data);
        setLoaded(true);
        setError(null);
      })
      .catch((e: Error) => {
        setError(e.message);
        setLoaded(true);
      });
  }

  useEffect(load, [user.email]);

  const total = accounts.reduce((sum, a) => sum + Number(a.available_balance), 0);

  function openAdd() {
    setForm(EMPTY_FORM);
    setFormError(null);
    setEditing("new");
  }

  function openEdit(account: BankAccount) {
    setForm({
      bank_name: account.bank_name,
      account_masked: account.account_masked,
      available_balance: account.available_balance,
      balance_date: account.balance_date,
      remarks: account.remarks,
    });
    setFormError(null);
    setEditing(account);
  }

  async function save() {
    const body = {
      ...form,
      available_balance: Number(form.available_balance),
      remarks: form.remarks,
    };
    try {
      if (editing === "new") {
        await api("/bank-accounts", user.email, { method: "POST", body });
      } else if (editing) {
        await api(`/bank-accounts/${editing.id}`, user.email, { method: "PUT", body });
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
      await api(`/bank-accounts/${toDelete.id}`, user.email, { method: "DELETE" });
      setToDelete(null);
      load();
    } catch (e) {
      setError((e as Error).message);
      setToDelete(null);
    }
  }

  const columns: Column<BankAccount>[] = [
    { header: "Bank", render: (a) => a.bank_name },
    { header: "Account", render: (a) => a.account_masked },
    { header: "Balance date", render: (a) => formatDate(a.balance_date) },
    {
      header: "Available balance",
      align: "right",
      render: (a) => formatAmount(a.available_balance),
    },
    { header: "Remarks", render: (a) => a.remarks },
    ...(canWrite
      ? [
          {
            header: "Actions",
            align: "right" as const,
            render: (a: BankAccount) => (
              <span className="actions">
                <button className="link" onClick={() => openEdit(a)}>Edit</button>
                <button className="link danger" onClick={() => setToDelete(a)}>Delete</button>
              </span>
            ),
          },
        ]
      : []),
  ];

  return (
    <>
      <div className="toolbar">
        <span className="total">
          Total balance: ₹{total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
        </span>
        {canWrite && (
          <button className="primary" onClick={openAdd}>+ Add bank account</button>
        )}
      </div>

      {error && <p className="error">{error}</p>}

      <Table
        columns={columns}
        rows={accounts}
        rowKey={(a) => a.id}
        emptyText="No bank accounts yet."
        loading={!loaded}
      />

      {editing !== null && (
        <Modal
          title={editing === "new" ? "Add bank account" : "Edit bank account"}
          onClose={() => setEditing(null)}
        >
          <div className="field">
            <label>Bank name</label>
            <input value={form.bank_name} onChange={(e) => setForm({ ...form, bank_name: e.target.value })} />
          </div>
          <div className="field">
            <label>Account (masked)</label>
            <input value={form.account_masked} onChange={(e) => setForm({ ...form, account_masked: e.target.value })} />
          </div>
          <div className="field">
            <label>Available balance (INR)</label>
            <input type="number" min="0" step="0.01" value={form.available_balance}
              onChange={(e) => setForm({ ...form, available_balance: e.target.value })} />
          </div>
          <div className="field">
            <label>Balance date</label>
            <input type="date" value={form.balance_date} onChange={(e) => setForm({ ...form, balance_date: e.target.value })} />
          </div>
          <div className="field">
            <label>Remarks</label>
            <input value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
          </div>
          {formError && <p className="form-error">{formError}</p>}
          <div className="form-actions">
            <button className="secondary" onClick={() => setEditing(null)}>Cancel</button>
            <button className="primary" onClick={save}>Save</button>
          </div>
        </Modal>
      )}

      {toDelete && (
        <Modal title="Delete bank account?" onClose={() => setToDelete(null)}>
          <p>
            Delete {toDelete.bank_name} ({toDelete.account_masked})? The change is recorded in the audit log.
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