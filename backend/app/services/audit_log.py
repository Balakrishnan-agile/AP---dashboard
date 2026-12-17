from sqlalchemy import select, or_
from sqlalchemy.orm import Session
from app.models import AuditLog

def list_audit(db: Session, q: str | None = None, action: str | None = None,
               limit: int = 200, offset: int = 0):
    stmt = select(AuditLog)
    if q:
        term = f"%{q.replace(chr(0), '')}%"
        stmt = stmt.where(or_(
            AuditLog.record_id.ilike(term),
            AuditLog.user_email.ilike(term),
            AuditLog.field.ilike(term),
        ))
    if action:
        stmt = stmt.where(AuditLog.action == action)
    stmt = stmt.order_by(AuditLog.occurred_at.desc(), AuditLog.id.desc()).limit(limit).offset(offset)
    return db.execute(stmt).scalars().all()  