from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.auth import get_current_user, require_role
from app.db import get_db
from app.models import Bill, Payment, User
from app.schemas import PaymentIn, PaymentOut
from app.services import payments as service

router = APIRouter(tags=["payments"])

@router.post("/bills/{bill_id}/payment", response_model=PaymentOut, status_code=201)
def record_payment(
    bill_id: int,
    data: PaymentIn,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("AP Executive")),
):
    bill = db.get(Bill, bill_id)
    payment = service.record_payment(db, bill, data, user.email)
    payment.payment_status = "On time" if payment.payment_date <= payment.due_date else "Late"
    return payment

@router.get("/payments")
def list_payments(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    rows = db.execute(select(Payment).order_by(Payment.payment_date.desc(), Payment.id)).scalars().all()
    return [
        {
            "id": p.id,
            "bill_id": p.bill_id,
            "invoice_number": p.invoice_number,
            "vendor_name": p.vendor_name,
            "invoice_date": p.invoice_date,
            "due_date": p.due_date,
            "amount": p.amount,
            "payment_date": p.payment_date,
            "reference_type": p.reference_type,
            "transaction_reference": p.transaction_reference,
            "bank_account_id": p.bank_account_id,
            "payment_status": "On time" if p.payment_date <= p.due_date else "Late",
        }
        for p in rows
    ]