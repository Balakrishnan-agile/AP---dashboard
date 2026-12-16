from datetime import date
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.auth import get_current_user
from app.db import get_db
from app.models import User
from app.services import dashboard as service

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

@router.get("/fund-position")
def fund_position(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return service.fund_position(db, date.today())