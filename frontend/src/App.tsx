import { useState, type ReactNode } from "react";
import { AuthProvider, USERS, useAuth } from "./auth";
import Dashboard from "./pages/Dashboard";
import PendingBills from "./pages/PendingBills";
import BankAccounts from "./pages/BankAccounts";
import PaidRegister from "./pages/PaidRegister";
import VendorSummary from "./pages/VendorSummary";
import AuditLog from "./pages/AuditLog";
import ExportCsv from "./pages/ExportCsv";
import ImportExcel from "./pages/ImportExcel";
import AdminConsole from "./pages/AdminConsole";
import { ToastProvider } from "./components/Toast";
import Tour from "./components/Tour";
import { TOUR_STEPS } from "./tourSteps";
import "./App.css";

const ICON = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const MENU: { label: string; icon: ReactNode }[] = [
  {
    label: "Dashboard",
    icon: (
      <svg {...ICON}>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    label: "Bank Accounts",
    icon: (
      <svg {...ICON}>
        <path d="M3 10l9-6 9 6" />
        <path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8" />
        <path d="M3 20h18" />
      </svg>
    ),
  },
  {
    label: "Pending Bills",
    icon: (
      <svg {...ICON}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    ),
  },
  {
    label: "Paid Register",
    icon: (
      <svg {...ICON}>
        <circle cx="12" cy="12" r="9" />
        <path d="M8 12.5l2.5 2.5L16 9.5" />
      </svg>
    ),
  },
  {
    label: "Vendor Summary",
    icon: (
      <svg {...ICON}>
        <circle cx="9" cy="8" r="3.5" />
        <path d="M2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5" />
        <path d="M16 4.6a3.5 3.5 0 010 6.8M18.5 14.7c1.5.9 2.4 2.7 2.7 5.3" />
      </svg>
    ),
  },
  {
    label: "Import Excel",
    icon: (
      <svg {...ICON}>
        <path d="M12 3v12M8 11l4 4 4-4" />
        <path d="M4 17v3h16v-3" />
      </svg>
    ),
  },
  {
    label: "Audit Log",
    icon: (
      <svg {...ICON}>
        <rect x="5" y="4" width="14" height="17" rx="2" />
        <path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h4" />
      </svg>
    ),
  },
  {
    label: "Export CSV",
    icon: (
      <svg {...ICON}>
        <path d="M12 15V3M8 7l4-4 4 4" />
        <path d="M4 17v3h16v-3" />
      </svg>
    ),
  },
  {
    label: "Admin Console",
    icon: (
      <svg {...ICON}>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c.8-4 4-6 8-6s7.2 2 8 6" />
      </svg>
    ),
  },
];

// Pages only AP Executives may open
const AP_ONLY = ["Import Excel", "Admin Console"];

function todayLabel(): string {
  return new Date().toLocaleDateString("en-GB", {
    weekday: "long", day: "2-digit", month: "long", year: "numeric",
  });
}

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function Layout() {
  const { user, setUserEmail } = useAuth();
  const [page, setPage] = useState("Dashboard");
  const [openVendor, setOpenVendor] = useState<string | null>(null);
  const [tourOpen, setTourOpen] = useState(false);

  const [seenTours, setSeenTours] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("seen-tours") ?? "[]");
    } catch {
      return [];
    }
  });
  const steps = TOUR_STEPS[page];
  const showTour = !!steps && !seenTours.includes(page);

  // If the signed-in user is not an AP Executive while on an AP-only page, go back to the Dashboard
  const isRestricted = AP_ONLY.includes(page) && user.role !== "AP Executive";
  if (isRestricted) setPage("Dashboard");

  function finishTour() {
    if (!seenTours.includes(page)) {
      const next = [...seenTours, page];
      setSeenTours(next);
      localStorage.setItem("seen-tours", JSON.stringify(next));
    }
  }

  function goToVendor(name: string) {
    setOpenVendor(name);
    setPage("Vendor Summary");
  }

  function renderPage(current: string) {
    if (AP_ONLY.includes(current) && user.role !== "AP Executive") {
      return <p className="error">Only AP Executives can open this page.</p>;
    }
    if (current === "Dashboard") return <Dashboard />;
    if (current === "Bank Accounts") return <BankAccounts />;
    if (current === "Pending Bills") return <PendingBills onVendorClick={goToVendor} />;
    if (current === "Paid Register") return <PaidRegister />;
    if (current === "Vendor Summary") return <VendorSummary initialVendorName={openVendor} />;
    if (current === "Audit Log") return <AuditLog />;
    if (current === "Export CSV") return <ExportCsv />;
    if (current === "Import Excel") return <ImportExcel />;
    if (current === "Admin Console") return <AdminConsole />;
    return <p className="placeholder">This screen is built in a later step.</p>;
  }

  // Only AP Executives see Import Excel and Admin Console
  const visibleMenu = MENU.filter(
    (item) => !AP_ONLY.includes(item.label) || user.role === "AP Executive"
  );

  return (
    <div className={page === "Dashboard" ? "app app-scroll" : "app"}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">AP</div>
          <div>
            <div className="brand-name">AP Dashboard</div>
            <div className="brand-sub">Accounts Payable</div>
          </div>
        </div>

        <div className="nav-label">Menu</div>
        <nav>
          {visibleMenu.map((item) => (
            <button
              key={item.label}
              className={item.label === page ? "menu-item active" : "menu-item"}
              onClick={() => setPage(item.label)}
            >
              <span className="menu-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="topbar-left">
            <div className="greeting">
              {greeting()}, {user.name.split(" ")[0]}
            </div>
            {todayLabel()}
          </div>
          <div className="topbar-right">
            <button
              className="help-btn"
              title="Show the tour for this page"
              onClick={() => setTourOpen(true)}
            >
              ?
            </button>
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
          </div>
        </header>

        <main className="content">
          <h1>{page}</h1>
          <div key={page} className="page-enter">
            {renderPage(page)}
          </div>
        </main>
      </div>

      {steps && (tourOpen || showTour) && (
        <Tour
          key={`${page}-${tourOpen}`}
          steps={steps}
          onDone={() => {
            setTourOpen(false);
            finishTour();
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Layout />
      </ToastProvider>
    </AuthProvider>
  );
}