from datetime import date
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.auth import get_current_user
from app.db import get_db
from app.models import User
from app.services import vendors as service

router = APIRouter(prefix="/vendors", tags=["vendors"])

@router.get("/summary")
def vendor_summary(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return service.vendor_summary(db, date.today())

@router.get("/{vendor_id}/bills")
def vendor_bills(
    vendor_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    result = service.vendor_bills(db, vendor_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Vendor not found")
    return result