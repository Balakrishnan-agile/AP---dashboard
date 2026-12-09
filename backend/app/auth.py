from fastapi import Depends, Header, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.db import get_db
from app.models import User

def get_current_user(
    x_user_email: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> User:
    # DEVELOPMENT ONLY: the caller names the user in a header.
    # Replaced by Microsoft sign-in in a later step.
    if not x_user_email:
        raise HTTPException(status_code=401, detail="Not signed in")
    email = x_user_email.strip().lower()
    user = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
    if user is None or not user.active:
        raise HTTPException(status_code=401, detail="Unknown or inactive user")
    return user

def require_role(*roles: str):
    def checker(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            raise HTTPException(status_code=403, detail="Not allowed for your role")
        return user
    return checker
