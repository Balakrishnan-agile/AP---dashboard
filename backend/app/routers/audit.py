from zoneinfo import ZoneInfo
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.auth import get_current_user
from app.db import get_db
from app.models import User
from app.services import audit_log as service

IST = ZoneInfo("Asia/Kolkata")

router = APIRouter(tags=["audit"])

@router.get("/audit-log")
def list_audit(
    q: str | None = Query(default=None, max_length=100),
    action: str | None = Query(default=None, max_length=20),
    limit: int = Query(default=200, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    rows = service.list_audit(db, q=q, action=action, limit=limit, offset=offset)
    return [
        {
            "id": r.id,
            "occurred_at": r.occurred_at.astimezone(IST).strftime("%d %b %Y, %H:%M"),
            "user_email": r.user_email,
            "action": r.action,
            "entity": r.entity,
            "record_id": r.record_id,
            "field": r.field,
            "old_value": r.old_value,
            "new_value": r.new_value,
        }
        for r in rows
    ]