import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import Table, { type Column } from "../components/Table";
import Modal from "../components/Modal";

interface AppUser {
  id: number;
  email: string;
  name: string;
  role: "AP Executive" | "Financial Head";
  active: boolean;
}

const EMPTY = { email: "", name: "", role: "Financial Head" as AppUser["role"] };

export default function AdminConsole() {
  const { user } = useAuth();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [formError, setFormError] = useState<string | null>(null);

  function load() {
    api<AppUser[]>("/users", user.email)
      .then((data) => {
        setUsers(data);
        setError(null);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoaded(true));
  }

  useEffect(load, [user.email]);

  async function save() {
    try {
      await api("/users", user.email, { method: "POST", body: form });
      setAdding(false);
      setForm(EMPTY);
      load();
    } catch (e) {
      setFormError((e as Error).message);
    }
  }

  async function toggle(u: AppUser) {
    try {
      await api(`/users/${u.id}/active`, user.email, {
        method: "PUT",
        body: { active: !u.active },
      });
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const columns: Column<AppUser>[] = [
    { header: "Name", render: (u) => u.name },
    { header: "Email", render: (u) => u.email },
    { header: "Role", render: (u) => u.role },
    {
      header: "Status",
      render: (u) => (
        <span className={u.active ? "pill later" : "pill overdue"}>
          {u.active ? "Active" : "Disabled"}
        </span>
      ),
    },
    {
      header: "Actions",
      align: "right",
      render: (u) => (
        <button
          className={u.active ? "link danger" : "link"}
          onClick={() => toggle(u)}
          disabled={u.email === user.email && u.active}
        >
          {u.active ? "Disable" : "Enable"}
        </button>
      ),
    },
  ];

  return (
    <>
      <div className="toolbar">
        <span className="total">{users.length} users</span>
        <button className="primary" onClick={() => { setForm(EMPTY); setFormError(null); setAdding(true); }}>
          + Add user
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      <Table columns={columns} rows={users} rowKey={(u) => u.id}
        emptyText="No users yet." loading={!loaded} />

      {adding && (
        <Modal title="Add user" onClose={() => setAdding(false)}>
          <div className="field">
            <label>Full name</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="field">
            <label>Work email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="field">
            <label>Role</label>
            <select value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as AppUser["role"] })}>
              <option value="AP Executive">AP Executive</option>
              <option value="Financial Head">Financial Head</option>
            </select>
          </div>
          {formError && <p className="form-error">{formError}</p>}
          <div className="form-actions">
            <button className="secondary" onClick={() => setAdding(false)}>Cancel</button>
            <button className="primary" onClick={save}>Add user</button>
          </div>
        </Modal>
      )}
    </>
  );
}
