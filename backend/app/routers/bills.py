from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.auth import get_current_user, require_role
from app.db import get_db
from app.models import Bill, User
from app.schemas import BillIn, BillOut, BillUpdate
from app.services import bills as service

router = APIRouter(prefix="/bills", tags=["bills"])

@router.get("", response_model=list[BillOut])
def list_bills(
    q: str | None = Query(default=None, max_length=100),
    vendor: str | None = Query(default=None, max_length=200),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return service.list_bills(db, q=q, vendor=vendor, limit=limit, offset=offset)

@router.post("", response_model=BillOut, status_code=201)
def create_bill(
    data: BillIn,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("AP Executive")),
):
    return service.create_bill(db, data, user.email)

@router.put("/{bill_id}", response_model=BillOut)
def update_bill(
    bill_id: int,
    data: BillUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("AP Executive")),
):
    bill = db.get(Bill, bill_id)
    if bill is None:
        raise HTTPException(status_code=404, detail="Bill not found")
    return service.update_bill(db, bill, data, user.email)

@router.delete("/{bill_id}", status_code=204)
def delete_bill(
    bill_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("AP Executive")),
):
    bill = db.get(Bill, bill_id)
    if bill is None:
        raise HTTPException(status_code=404, detail="Bill not found")
    service.delete_bill(db, bill, user.email)