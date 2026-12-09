from fastapi import APIRouter, Depends
from app.auth import get_current_user
from app.models import User

router = APIRouter(tags=["auth"])

@router.get("/me")
def me(User: User = Depends(get_current_user)):
    return {"email": User.email, "name": User.name, "role": User.role}