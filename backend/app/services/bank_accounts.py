from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models import BankAccount

def list_accounts(db: Session):
    return db.execute(select(BankAccount).order_by(BankAccount.id)).scalars().all()

def create_account(db: Session, data) -> BankAccount:
    account = BankAccount(**data.model_dump())
    db.add(account)
    db.commit()
    db.refresh(account)
    return account

def update_account(db: Session, account: BankAccount, data) -> BankAccount:
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(account, field, value)
    db.commit()
    db.refresh(account)
    return account

def delete_account(db: Session, account: BankAccount) -> None:
    db.delete(account)
    db.commit()