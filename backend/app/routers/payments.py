from fastapi import APIRouter, Depends, HTTPException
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
    return service.record_payment(db, bill, data, user.email)

@router.get("/payments", response_model=list[PaymentOut])
def list_payments(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return db.execute(select(Payment).order_by(Payment.payment_date.desc(), Payment.id)).scalars().all()