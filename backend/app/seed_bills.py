from datetime import date
from decimal import Decimal
from sqlalchemy import select
from app.db import SessionLocal
from app.models import Bill
from app.services.bills import get_or_create_vendor

SAMPLE_BILLS = [
    ("INV-2101", "Apex Logistics Pvt Ltd", "2026-09-05", "2026-10-05", "185000"),
    ("INV-2102", "Bluewave Packaging Co", "2026-09-18", "2026-10-18", "240500"),
    ("INV-2103", "Crestline Power Ltd", "2026-10-01", "2026-10-31", "98200"),
    ("INV-2104", "Delta Steel Works", "2026-10-06", "2026-11-05", "412000"),
    ("INV-2105", "Everest Office Supplies", "2026-10-12", "2026-11-11", "36750"),
    ("INV-2106", "Fairway IT Services", "2026-10-20", "2026-11-19", "158900"),
    ("INV-2107", "Greenfield Transport", "2026-10-25", "2026-11-24", "127300"),
    ("INV-2108", "Horizon Insurance Co", "2026-10-28", "2026-11-27", "310000"),
    ("INV-2109", "Apex Logistics Pvt Ltd", "2026-11-03", "2026-11-18", "64800"),
    ("INV-2110", "Bluewave Packaging Co", "2026-11-08", "2026-11-25", "42300"),
    ("INV-2111", "Crestline Power Ltd", "2026-11-10", "2026-11-30", "28900"),
    ("INV-2112", "Delta Steel Works", "2026-11-14", "2026-12-02", "500000"),
    ("INV-2113", "Everest Office Supplies", "2026-11-16", "2026-12-04", "19600"),
    ("INV-2114", "Fairway IT Services", "2026-11-20", "2026-12-05", "87450"),
    ("INV-2115", "Greenfield Transport", "2026-11-22", "2026-12-07", "164000"),
    ("INV-2116", "Horizon Insurance Co", "2026-11-24", "2026-12-09", "275600"),
    ("INV-2117", "Apex Logistics Pvt Ltd", "2026-11-25", "2026-12-12", "53200"),
    ("INV-2118", "Bluewave Packaging Co", "2026-11-26", "2026-12-15", "118750"),
    ("INV-2119", "Crestline Power Ltd", "2026-11-27", "2026-12-18", "96400"),
    ("INV-2120", "Delta Steel Works", "2026-11-27", "2026-12-20", "380000"),
    ("INV-2121", "Everest Office Supplies", "2026-11-28", "2026-12-22", "22300"),
    ("INV-2122", "Fairway IT Services", "2026-11-28", "2026-12-26", "145000"),
    ("INV-2123", "Greenfield Transport", "2026-11-29", "2026-12-28", "71500"),
    ("INV-2124", "Horizon Insurance Co", "2026-11-29", "2026-12-29", "201000"),
    ("INV-2125", "Apex Logistics Pvt Ltd", "2026-11-30", "2026-12-30", "33900"),
]

def run():
    db = SessionLocal()
    added = skipped = 0
    try:
        for inv, vendor_name, inv_date, due, amount in SAMPLE_BILLS:
            if db.execute(select(Bill).where(Bill.invoice_number == inv)).first():
                skipped += 1
                continue
            vendor = get_or_create_vendor(db, vendor_name)
            db.add(Bill(invoice_number=inv, vendor_id=vendor.id,
                        invoice_date=date.fromisoformat(inv_date),
                        due_date=date.fromisoformat(due),
                        amount=Decimal(amount)))
            added += 1
        db.commit()
        print(f"added {added}, skipped {skipped}")
    finally:
        db.close()

if __name__ == "__main__":
    run()