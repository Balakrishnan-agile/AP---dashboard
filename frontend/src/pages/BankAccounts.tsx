import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import Table, { type Column } from "../components/Table";

export interface BankAccount {
  id: number;
  bank_name: string;
  account_masked: string;
  available_balance: string;
  balance_date: string;
  remarks: string;
}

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
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<BankAccount[]>("/bank-accounts", user.email)
      .then(setAccounts)
      .catch((e: Error) => setError(e.message));
  }, [user.email]);

  const total = accounts.reduce((sum, a) => sum + Number(a.available_balance), 0);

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
        <span className="total">Total balance: ₹{total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
        {canWrite && <button className="primary">+ Add bank account</button>}
      </div>

      {error && <p className="error">{error}</p>}

      <Table columns={columns} rows={accounts} rowKey={(a) => a.id} emptyText="No bank accounts yet." />
    </>
  );
}