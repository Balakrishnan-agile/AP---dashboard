from fastapi import HTTPException
from sqlalchemy import select, or_
from sqlalchemy.orm import Session
from app.models import Bill, Vendor
from app.services.audit import record

def get_or_create_vendor(db: Session, name: str) -> Vendor:
    vendor = db.execute(select(Vendor).where(Vendor.name == name)).scalar_one_or_none()
    if vendor is None:
        vendor = Vendor(name=name)
        db.add(vendor)
        db.flush()
    return vendor

def list_bills(db: Session, q: str | None = None, vendor: str | None = None,
               limit: int = 50, offset: int = 0):
    stmt = select(Bill).join(Vendor).where(Bill.status == "Pending")
    if q:
        term = f"%{q.replace(chr(0), '')}%"
        stmt = stmt.where(or_(Bill.invoice_number.ilike(term), Vendor.name.ilike(term)))
    if vendor:
        stmt = stmt.where(Vendor.name == vendor)
    stmt = stmt.order_by(Bill.due_date, Bill.id).limit(limit).offset(offset)
    return db.execute(stmt).scalars().all()

def create_bill(db: Session, data, user_email: str) -> Bill:
    if db.execute(select(Bill).where(Bill.invoice_number == data.invoice_number)).first():
        raise HTTPException(status_code=409, detail="Invoice number already exists")
    vendor = get_or_create_vendor(db, data.vendor_name)
    bill = Bill(invoice_number=data.invoice_number, vendor_id=vendor.id,
                invoice_date=data.invoice_date, due_date=data.due_date, amount=data.amount)
    db.add(bill)
    db.flush()
    record(db, user_email, "Create", "Bill", bill.id, "invoice_number", None, bill.invoice_number)
    db.commit()
    db.refresh(bill)
    return bill

def update_bill(db: Session, bill: Bill, data, user_email: str) -> Bill:
    changes = data.model_dump(exclude_unset=True)
    if "invoice_number" in changes and changes["invoice_number"] != bill.invoice_number:
        if db.execute(select(Bill).where(Bill.invoice_number == changes["invoice_number"])).first():
            raise HTTPException(status_code=409, detail="Invoice number already exists")
        record(db, user_email, "Update", "Bill", bill.id, "invoice_number",
               bill.invoice_number, changes["invoice_number"])
        bill.invoice_number = changes["invoice_number"]
    if "vendor_name" in changes and changes["vendor_name"] != bill.vendor.name:
        record(db, user_email, "Update", "Bill", bill.id, "vendor_name",
               bill.vendor.name, changes["vendor_name"])
        bill.vendor_id = get_or_create_vendor(db, changes["vendor_name"]).id
    for field in ("invoice_date", "due_date", "amount"):
        if field in changes and changes[field] != getattr(bill, field):
            record(db, user_email, "Update", "Bill", bill.id, field,
                   getattr(bill, field), changes[field])
            setattr(bill, field, changes[field])
    if bill.due_date < bill.invoice_date:
        raise HTTPException(status_code=422, detail="Due date cannot be before invoice date")
    db.commit()
    db.refresh(bill)
    return bill

def delete_bill(db: Session, bill: Bill, user_email: str) -> None:
    record(db, user_email, "Delete", "Bill", bill.id, "invoice_number", bill.invoice_number, "removed")
    db.delete(bill)
    db.commit()