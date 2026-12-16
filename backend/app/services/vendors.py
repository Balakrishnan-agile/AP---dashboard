from decimal import Decimal
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models import Bill, Payment, Vendor

def _money(value) -> str:
    return str(Decimal(value or 0).quantize(Decimal("0.01")))

def vendor_summary(db: Session, today):
    vendors = db.execute(select(Vendor).order_by(Vendor.name)).scalars().all()
    rows = []
    for v in vendors:
        if db.execute(select(Bill.id).where(Bill.vendor_id == v.id).limit(1)).first() is None:
            continue
        pending = db.execute(select(Bill).where(Bill.vendor_id == v.id, Bill.status == "Pending")).scalars().all()
        paid = db.execute(select(Payment).where(Payment.vendor_name == v.name)).scalars().all()
        bill_count = len(pending) + len(paid)
        overdue = sum((b.amount for b in pending if b.due_date < today), Decimal(0))
        outstanding = sum((b.amount for b in pending), Decimal(0))
        total_paid = sum((p.amount for p in paid), Decimal(0))
        rows.append({
            "vendor_id": v.id,
            "vendor_name": v.name,
            "bill_count": bill_count,
            "overdue_amount": _money(overdue),
            "outstanding_amount": _money(outstanding),
            "total_paid": _money(total_paid),
        })
    return rows

def vendor_bills(db: Session, vendor_id: int):
    vendor = db.get(Vendor, vendor_id)
    if vendor is None:
        return None
    pending = db.execute(select(Bill).where(Bill.vendor_id == vendor_id, Bill.status == "Pending")
                         .order_by(Bill.due_date)).scalars().all()
    paid = db.execute(select(Payment).where(Payment.vendor_name == vendor.name)
                      .order_by(Payment.payment_date.desc())).scalars().all()
    return {
        "vendor_name": vendor.name,
        "pending": [
            {"invoice_number": b.invoice_number, "invoice_date": b.invoice_date,
             "due_date": b.due_date, "amount": _money(b.amount)}
            for b in pending
        ],
        "paid": [
            {"invoice_number": p.invoice_number, "payment_date": p.payment_date,
             "due_date": p.due_date, "amount": _money(p.amount),
             "payment_status": "On time" if p.payment_date <= p.due_date else "Late"}
            for p in paid
        ],
    }