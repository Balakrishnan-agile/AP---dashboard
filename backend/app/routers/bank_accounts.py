from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.auth import get_current_user, require_role
from app.db import get_db
from app.models import BankAccount, User
from app.schemas import BankAccountIn, BankAccountOut, BankAccountUpdate
from app.services import bank_accounts as service

router = APIRouter(prefix="/bank-accounts", tags=["bank accounts"])

@router.get("", response_model=list[BankAccountOut])
def list_accounts(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return service.list_accounts(db)

@router.post("", response_model=BankAccountOut, status_code=201)
def create_account(data: BankAccountIn, db: Session = Depends(get_db),
                   user: User = Depends(require_role("AP Executive"))):
    return service.create_account(db, data, user.email)

@router.put("/{account_id}", response_model=BankAccountOut)
def update_account(account_id: int, data: BankAccountUpdate, db: Session = Depends(get_db),
                   user: User = Depends(require_role("AP Executive"))):
    account = db.get(BankAccount, account_id)
    if account is None:
        raise HTTPException(status_code=404, detail="Bank account not found")
    return service.update_account(db, account, data, user.email)

@router.delete("/{account_id}", status_code=204)
def delete_account(account_id: int, db: Session = Depends(get_db),
                   user: User = Depends(require_role("AP Executive"))):
    account = db.get(BankAccount, account_id)
    if account is None:
        raise HTTPException(status_code=404, detail="Bank account not found")
    service.delete_account(db, account, user.email)