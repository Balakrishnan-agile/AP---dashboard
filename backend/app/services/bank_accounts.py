from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models import BankAccount
from app.services.audit import record

def list_accounts(db: Session):
    return db.execute(select(BankAccount).order_by(BankAccount.id)).scalars().all()

def create_account(db: Session, data, user_email: str) -> BankAccount:
    account = BankAccount(**data.model_dump())
    db.add(account)
    db.flush()
    record(db, user_email, "Create", "Bank account", account.id, "bank_name", None, account.bank_name)
    record(db, user_email, "Create", "Bank account", account.id, "available_balance", None, account.available_balance)
    db.commit()
    db.refresh(account)
    return account

def update_account(db: Session, account: BankAccount, data, user_email: str) -> BankAccount:
    for field, value in data.model_dump(exclude_unset=True).items():
        old = getattr(account, field)
        if old != value:
            record(db, user_email, "Update", "Bank account", account.id, field, old, value)
            setattr(account, field, value)
    db.commit()
    db.refresh(account)
    return account

def delete_account(db: Session, account: BankAccount, user_email: str) -> None:
    record(db, user_email, "Delete", "Bank account", account.id, "bank_name", account.bank_name, "removed")
    db.delete(account)
    db.commit()