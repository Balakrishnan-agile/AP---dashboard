import { useState } from "react";
import { AuthProvider, USERS, useAuth } from "./auth";
import PendingBills from "./pages/PendingBills";
import BankAccounts from "./pages/BankAccounts";
import PaidRegister from "./pages/PaidRegister";
import VendorSummary from "./pages/VendorSummary";
import "./App.css";

const MENU = [
  "Dashboard",
  "Bank Accounts",
  "Pending Bills",
  "Paid Register",
  "Vendor Summary",
  "Import Excel",
  "Audit Log",
  "Export CSV",
];

function renderPage(page: string) {
  if (page === "Pending Bills") return <PendingBills />;
  if (page === "Bank Accounts") return <BankAccounts />;
  if (page === "Paid Register") return <PaidRegister />;
  if (page === "Vendor Summary") return <VendorSummary />;
  return <p className="placeholder">This screen is built in a later step.</p>;
}

function Layout() {
  const { user, setUserEmail } = useAuth();
  const [page, setPage] = useState("Pending Bills");

  const visibleMenu = MENU.filter(
    (item) => item !== "Import Excel" || user.role === "AP Executive"
  );

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="logo">AP</div>
        <nav>
          {visibleMenu.map((item) => (
            <button
              key={item}
              className={item === page ? "menu-item active" : "menu-item"}
              onClick={() => setPage(item)}
            >
              {item}
            </button>
          ))}
        </nav>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="profile">
            <div className="avatar">
              {user.name.split(" ").map((p) => p[0]).join("")}
            </div>
            <div>
              <select
                className="user-select"
                value={user.email}
                onChange={(e) => setUserEmail(e.target.value)}
              >
                {USERS.map((u) => (
                  <option key={u.email} value={u.email}>
                    {u.name}
                  </option>
                ))}
              </select>
              <div className="role">{user.role}</div>
            </div>
          </div>
        </header>

        <main className="content">
          <h1>{page}</h1>
          {renderPage(page)}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Layout />
    </AuthProvider>
  );
}