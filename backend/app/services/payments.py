from datetime import date
from decimal import Decimal
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models import Bill, BankAccount, Payment
from app.services.audit import record

REFERENCE_RULES = {
    "UTR": (12, 22),
    "UPI": (12, 22),
    "Cheque": (6, 8),
}

def record_payment(db: Session, bill: Bill, data, user_email: str) -> Payment:
    if bill is None:
        raise HTTPException(status_code=404, detail="Bill not found")

    if db.execute(select(Payment).where(Payment.bill_id == bill.id)).first():
        raise HTTPException(status_code=409, detail="This bill has already been paid")

    if data.payment_date > date.today():
        raise HTTPException(status_code=422, detail="Payment date cannot be in the future")
    if data.payment_date < bill.invoice_date:
        raise HTTPException(status_code=422, detail="Payment date cannot be before invoice date")

    low, high = REFERENCE_RULES[data.reference_type]
    ref = data.transaction_reference.strip()
    if not (low <= len(ref) <= high):
        raise HTTPException(status_code=422, detail=f"{data.reference_type} reference must be {low} to {high} characters")
    if data.reference_type == "Cheque" and not ref.isdigit():
        raise HTTPException(status_code=422, detail="Cheque number must contain digits only")
    if db.execute(select(Payment).where(Payment.transaction_reference == ref)).first():
        raise HTTPException(status_code=409, detail="This transaction reference is already used")

    account = db.execute(select(BankAccount).where(BankAccount.id == data.bank_account_id)).scalar_one_or_none()
    if account is None:
        raise HTTPException(status_code=422, detail="Paying bank account is not registered")

    payment = Payment(
        bill_id=bill.id,
        invoice_number=bill.invoice_number,
        vendor_name=bill.vendor.name,
        invoice_date=bill.invoice_date,
        due_date=bill.due_date,
        amount=bill.amount,
        payment_date=data.payment_date,
        reference_type=data.reference_type,
        transaction_reference=ref,
        bank_account_id=account.id,
    )
    db.add(payment)
    db.flush()
    record(db, user_email, "Payment", "Bill", bill.id, "status", "Pending", "Paid")
    bill.status = "Paid"
    db.commit()
    db.refresh(payment)
    return payment