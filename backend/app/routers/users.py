from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session
from app.auth import require_role
from app.db import get_db
from app.models import User
from app.services import users as service

router = APIRouter(prefix="/users", tags=["users"])

class UserIn(BaseModel):
    email: EmailStr
    name: str = Field(min_length=1, max_length=120)
    role: str = Field(pattern="^(AP Executive|Financial Head)$")

class ActiveIn(BaseModel):
    active: bool

def _out(u: User) -> dict:
    return {"id": u.id, "email": u.email, "name": u.name, "role": u.role, "active": u.active}

@router.get("")
def list_users(db: Session = Depends(get_db), user: User = Depends(require_role("AP Executive"))):
    return [_out(u) for u in service.list_users(db)]

@router.post("", status_code=201)
def add_user(data: UserIn, db: Session = Depends(get_db), user: User = Depends(require_role("AP Executive"))):
    return _out(service.create_user(db, data.email, data.name, data.role, user.email))

@router.put("/{user_id}/active")
def set_active(user_id: int, data: ActiveIn, db: Session = Depends(get_db),
               user: User = Depends(require_role("AP Executive"))):
    target = db.get(User, user_id)
    if target is None:
        raise HTTPException(status_code=404, detail="User not found")
    if target.email == user.email and not data.active:
        raise HTTPException(status_code=422, detail="You cannot disable your own account")
    return _out(service.set_active(db, target, data.active, user.email))