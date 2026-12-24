from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models import User
from app.services.audit import record

ROLES = ("AP Executive", "Financial Head")

def list_users(db: Session):
    return db.execute(select(User).order_by(User.name)).scalars().all()

def create_user(db: Session, email: str, name: str, role: str, actor_email: str) -> User:
    email = email.strip().lower()
    if db.execute(select(User).where(User.email == email)).first():
        raise HTTPException(status_code=409, detail="A user with this email already exists")
    user = User(email=email, name=name.strip(), role=role, active=True)
    db.add(user)
    db.flush()
    record(db, actor_email, "Create", "User", user.id, "email", None, email)
    record(db, actor_email, "Create", "User", user.id, "role", None, role)
    db.commit()
    db.refresh(user)
    return user

def set_active(db: Session, user: User, active: bool, actor_email: str) -> User:
    if user.active != active:
        record(db, actor_email, "Update", "User", user.id, "active", user.active, active)
        user.active = active
    db.commit()
    db.refresh(user)
    return user