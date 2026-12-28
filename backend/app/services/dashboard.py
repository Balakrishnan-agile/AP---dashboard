from datetime import date, timedelta
from decimal import Decimal
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models import Bill, BankAccount

def _money(value) -> str:
    return str(Decimal(value or 0).quantize(Decimal("0.01")))

def _sum(bills) -> Decimal:
    return sum((b.amount for b in bills), Decimal(0))

def fund_position(db: Session, today: date) -> dict:
    banks = db.execute(select(BankAccount)).scalars().all()
    pending = db.execute(select(Bill).where(Bill.status == "Pending")).scalars().all()

    bank_total = sum((a.available_balance for a in banks), Decimal(0))
    outstanding = _sum(pending)
    net = bank_total - outstanding

    def days(b):
        return (b.due_date - today).days

    overdue = [b for b in pending if days(b) < 0]
    due_0_7 = [b for b in pending if 0 <= days(b) <= 7]
    due_8_30 = [b for b in pending if 8 <= days(b) <= 30]
    due_31_45 = [b for b in pending if 31 <= days(b) <= 45]
    due_46_90 = [b for b in pending if 46 <= days(b) <= 90]
    due_over_90 = [b for b in pending if days(b) > 90]

    def bucket(name, items):
        return {
            "name": name,
            "count": len(items),
            "amount": _money(_sum(items)),
            "bills": [
                {"invoice_number": b.invoice_number, "vendor_name": b.vendor.name,
                 "days": days(b), "amount": _money(b.amount)}
                for b in items
            ],
        }

    ageing_bands = [("0 to 30 days", 0, 30), ("31 to 60 days", 31, 60),
                    ("61 to 90 days", 61, 90), ("Over 90 days", 91, 10**6)]
    ageing = []
    for name, lo, hi in ageing_bands:
        items = [b for b in pending if lo <= (today - b.invoice_date).days <= hi]
        ageing.append({
            "name": name,
            "count": len(items),
            "amount": _money(_sum(items)),
            "bills": [
                {"invoice_number": b.invoice_number, "vendor_name": b.vendor.name,
                 "days": (today - b.invoice_date).days, "amount": _money(b.amount)}
                for b in items
            ],
        })

    outflow = []
    for i in range(14):
        day = today + timedelta(days=i)
        items = [b for b in pending if b.due_date == day]
        outflow.append({
            "date": day.isoformat(),
            "amount": _money(_sum(items)),
            "bills": [{"vendor_name": b.vendor.name, "amount": _money(b.amount)} for b in items],
        })
    oldest = sorted(pending, key=lambda b: b.invoice_date)[:8]

    return {
        "bank_total": _money(bank_total),
        "outstanding": _money(outstanding),
        "net_position": _money(net),
        "overdue": _money(_sum(overdue)),
        "due_buckets": [
            bucket("Overdue", overdue),
            bucket("0 to 7 days", due_0_7),
            bucket("8 to 30 days", due_8_30),
            bucket("31 to 45 days", due_31_45),
            bucket("46 to 90 days", due_46_90),
            bucket("Over 90 days", due_over_90),
        ],
        "ageing": ageing,
        "outflow_14_days": outflow,
        "oldest_bills": [
            {"invoice_number": b.invoice_number, "vendor_name": b.vendor.name,
             "invoice_date": b.invoice_date.isoformat(), "due_date": b.due_date.isoformat(),
             "age_days": (today - b.invoice_date).days, "amount": _money(b.amount)}
            for b in oldest
        ],
    }