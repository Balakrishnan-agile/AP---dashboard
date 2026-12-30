import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import Table, { type Column } from "../components/Table";
import TiltCard from "../components/TiltCard";
import { useCountUp } from "../components/useCountUp";
import Donut from "../components/Donut";
import SidePanel from "../components/SidePanel";

interface PanelBill {
  invoice_number: string;
  vendor_name: string;
  days: number;
  amount: string;
}

interface Bucket {
  name: string;
  count: number;
  amount: string;
  bills: PanelBill[];
}

interface OutflowDay {
  date: string;
  amount: string;
  bills: { vendor_name: string; amount: string }[];
}

interface OldestBill {
  invoice_number: string;
  vendor_name: string;
  invoice_date: string;
  due_date: string;
  age_days: number;
  amount: string;
}

interface FundPosition {
  bank_total: string;
  outstanding: string;
  net_position: string;
  overdue: string;
  due_buckets: Bucket[];
  ageing: Bucket[];
  outflow_14_days: OutflowDay[];
  oldest_bills: OldestBill[];
}

const BUCKET_COLORS = ["#e11d48", "#f59e0b", "#4f46e5", "#06b6d4", "#8b5cf6", "#10b981"];

function formatDate(iso: string): string {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
  });
}

function formatAmount(value: string): string {
  return Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2 });
}

function lakh(value: number): string {
  return `${value < 0 ? "-" : ""}₹${(Math.abs(value) / 100000).toFixed(2)} L`;
}

function CountUpValue({ value, format }: { value: number; format: (n: number) => string }) {
  const shown = useCountUp(value);
  return <>{format(shown)}</>;
}

function DashboardSkeleton() {
  return (
    <div className="skeleton-dash">
      <div className="skeleton-grid">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton-card skeleton-bar" />
        ))}
      </div>
      <div className="skeleton-grid two">
        <div className="skeleton-card tall skeleton-bar" />
        <div className="skeleton-card tall skeleton-bar" />
      </div>
      <div className="skeleton-card wide skeleton-bar" />
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<FundPosition | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [panel, setPanel] = useState<{ title: string; bills: PanelBill[] } | null>(null);

  useEffect(() => {
    api<FundPosition>("/dashboard/fund-position", user.email)
      .then(setData)
      .catch((e: Error) => setError(e.message));

  }, [user.email]);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <DashboardSkeleton />;

  const net = Number(data.net_position);
  const maxOutflow = Math.max(...data.outflow_14_days.map((d) => Number(d.amount)), 1);
  const maxAgeing = Math.max(...data.ageing.map((b) => Number(b.amount)), 1);

  // Vendors due on the selected day, shown in place of the oldest-bills table
  const dayVendors = selectedDay
    ? data.outflow_14_days.find((d) => d.date === selectedDay)?.bills ?? []
    : null;

  function openOverdue() {
    const overdue = data!.due_buckets.find((b) => b.name === "Overdue");
    if (overdue) setPanel({ title: `Overdue (${overdue.count})`, bills: overdue.bills });
  }

  function openBucket(label: string) {
    const b = data!.due_buckets.find((x) => x.name === label);
    if (b && b.count > 0) setPanel({ title: `${b.name} (${b.count})`, bills: b.bills });
  }

  const oldestColumns: Column<OldestBill>[] = [
    { header: "Invoice", render: (b) => b.invoice_number },
    { header: "Vendor", render: (b) => b.vendor_name },
    { header: "Invoice date", render: (b) => formatDate(b.invoice_date) },
    { header: "Due date", render: (b) => formatDate(b.due_date) },
    { header: "Age (days)", align: "right", render: (b) => b.age_days },
    { header: "Amount", align: "right", render: (b) => formatAmount(b.amount) },
  ];

  const dayColumns: Column<{ vendor_name: string; amount: string }>[] = [
    { header: "Vendor", render: (b) => b.vendor_name },
    { header: "Amount", align: "right", render: (b) => formatAmount(b.amount) },
  ];

  return (
    <>
      <div className="grid4">
        <TiltCard className="kpi">
          <div className="label">Total bank balance</div>
          <div className="value">
            <CountUpValue value={Number(data.bank_total)} format={lakh} />
          </div>
        </TiltCard>
        <TiltCard className="kpi">
          <div className="label">Total outstanding</div>
          <div className="value">
            <CountUpValue value={Number(data.outstanding)} format={lakh} />
          </div>
        </TiltCard>
        <TiltCard className="kpi">
          <div className="label">Net fund position</div>
          <div className={net < 0 ? "value neg" : "value"}>
            <CountUpValue value={net} format={lakh} />
          </div>
        </TiltCard>
        <div onClick={openOverdue} style={{ cursor: "pointer" }}>
          <TiltCard className="kpi">
            <div className="label">Overdue</div>
            <div className="value neg">
              <CountUpValue value={Number(data.overdue)} format={lakh} />
            </div>
          </TiltCard>
        </div>
      </div>

      <div className="grid2 dash-row">
        <div data-tour="due-buckets">
          <TiltCard maxDegrees={3}>
            <h2>Due date buckets</h2>
            <Donut
              size={140}
              centerLabel="Outstanding"
              centerValue={lakh(Number(data.outstanding))}
              segments={data.due_buckets.map((b, i) => ({
                label: b.name,
                value: Number(b.amount),
                color: BUCKET_COLORS[i % BUCKET_COLORS.length],
              }))}
              onSegmentClick={openBucket}
            />
            {data.due_buckets.map((b) => (
              <div
                className="row clickable-row"
                key={b.name}
                onClick={() => openBucket(b.name)}
              >
                <span>{b.name} <span className="ro">({b.count})</span></span>
                <strong>{formatAmount(b.amount)}</strong>
              </div>
            ))}
          </TiltCard>
        </div>

        <div className="dash-stack">
          <div data-tour="ageing">
            <TiltCard maxDegrees={3}>
              <h2>Ageing summary (invoice date)</h2>
              {data.ageing.map((b) => (
                <div
                  className="bar-row clickable-row"
                  key={b.name}
                  onClick={() => setPanel({ title: `${b.name} (${b.count})`, bills: b.bills })}
                >
                  <span className="bar-label">{b.name} <span className="ro">({b.count})</span></span>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${(Number(b.amount) / maxAgeing) * 100}%` }} />
                  </div>
                  <strong>{formatAmount(b.amount)}</strong>
                </div>
              ))}
            </TiltCard>
          </div>

          <div data-tour="outflow">
            <TiltCard maxDegrees={3}>
              <h2>Payment outflow, next 14 days</h2>
              <div className="outflow">
                {data.outflow_14_days.map((d) => (
                  <div
                    className={`outflow-col ${selectedDay === d.date ? "selected" : ""}`}
                    key={d.date}
                    onClick={() => setSelectedDay(selectedDay === d.date ? null : d.date)}
                    style={{ cursor: d.bills.length > 0 ? "pointer" : "default" }}
                  >
                    {d.bills.length > 0 && (
                      <div className="outflow-tip">
                        <div className="outflow-tip-date">
                          {formatDate(d.date)} · {formatAmount(d.amount)}
                        </div>
                        {d.bills.map((b, n) => (
                          <div className="outflow-tip-row" key={n}>
                            <span>{b.vendor_name}</span>
                            <strong>{formatAmount(b.amount)}</strong>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="outflow-bar-wrap">
                      <div
                        className="outflow-bar"
                        style={{ height: `${(Number(d.amount) / maxOutflow) * 100}%` }}
                      />
                    </div>
                    <span className="outflow-day">
                      {new Date(d.date + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}
                    </span>
                  </div>
                ))}
              </div>
            </TiltCard>
          </div> 
        </div>
      </div>

      {dayVendors ? (
        <>
          <h2 className="section-title">
            Due on {formatDate(selectedDay!)}{" "}
            <button className="link" onClick={() => setSelectedDay(null)}>Show oldest bills</button>
          </h2>
          <Table columns={dayColumns} rows={dayVendors} rowKey={(b) => b.vendor_name}
            emptyText="No bills due this day." />
        </>
      ) : (
        <>
          <h2 className="section-title" data-tour="oldest">Eight oldest outstanding bills</h2>
          <Table columns={oldestColumns} rows={data.oldest_bills} rowKey={(b) => b.invoice_number}
            emptyText="No outstanding bills." />
        </>
      )}

      {panel && (
        <SidePanel title={panel.title} onClose={() => setPanel(null)}>
          <table className="panel-table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Vendor</th>
                <th>Days</th>
                <th className="right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {panel.bills.map((b) => (
                <tr key={b.invoice_number}>
                  <td>{b.invoice_number}</td>
                  <td>{b.vendor_name}</td>
                  <td>{b.days}</td>
                  <td className="right">{formatAmount(b.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </SidePanel>
      )}
    </>
  );
}