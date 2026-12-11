from sqlalchemy.orm import Session
from app.models import AuditLog

def record(db: Session, user_email: str, action: str, entity: str,
           record_id: int | str, field: str, old_value=None, new_value=None) -> None:
    db.add(AuditLog(
        user_email=user_email,
        action=action,
        entity=entity,
        record_id=str(record_id),
        field=field,
        old_value=None if old_value is None else str(old_value),
        new_value=None if new_value is None else str(new_value),
    ))  