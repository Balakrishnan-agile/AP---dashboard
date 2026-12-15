from datetime import date
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field, model_validator
from typing import Literal

class BillIn(BaseModel):
    invoice_number: str = Field(min_length=1, max_length=60)
    vendor_name: str = Field(min_length=1, max_length=200)
    invoice_date: date
    due_date: date
    amount: Decimal = Field(gt=0, max_digits=18, decimal_places=2)

    @model_validator(mode="after")
    def due_after_invoice(self):
        if self.due_date < self.invoice_date:
            raise ValueError("Due date cannot be before invoice date")
        self.invoice_number = self.invoice_number.strip()
        self.vendor_name = self.vendor_name.strip()
        return self

class BillUpdate(BaseModel):
    invoice_number: str | None = Field(default=None, min_length=1, max_length=60)
    vendor_name: str | None = Field(default=None, min_length=1, max_length=200)
    invoice_date: date | None = None
    due_date: date | None = None
    amount: Decimal | None = Field(default=None, gt=0, max_digits=18, decimal_places=2)

class BillOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    invoice_number: str
    vendor_name: str
    invoice_date: date
    due_date: date
    amount: Decimal

class BankAccountIn(BaseModel):
    bank_name: str = Field(min_length=1, max_length=120)
    account_masked: str = Field(min_length=1, max_length=30)
    available_balance: Decimal = Field(ge=0, max_digits=18, decimal_places=2)
    balance_date: date
    remarks: str = Field(default="", max_length=255)

    @model_validator(mode="after")
    def clean_text(self):
        self.bank_name = self.bank_name.strip()
        self.account_masked = self.account_masked.strip()
        self.remarks = self.remarks.strip()
        return self

class BankAccountUpdate(BaseModel):
    bank_name: str | None = Field(default=None, min_length=1, max_length=120)
    account_masked: str | None = Field(default=None, min_length=1, max_length=30)
    available_balance: Decimal | None = Field(default=None, ge=0, max_digits=18, decimal_places=2)
    balance_date: date | None = None
    remarks: str | None = Field(default=None, max_length=255)

class BankAccountOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    bank_name: str
    account_masked: str
    available_balance: Decimal
    balance_date: date
    remarks: str

class PaymentIn(BaseModel):
    payment_date: date
    reference_type: Literal["UTR", "UPI", "Cheque"]
    transaction_reference: str = Field(min_length=1, max_length=60)
    bank_account_id: int = Field(gt=0)

class PaymentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    bill_id: int
    invoice_number: str
    vendor_name: str
    invoice_date: date
    due_date: date
    amount: Decimal
    payment_date: date
    reference_type: str
    transaction_reference: str
    bank_account_id: int
    payment_status: str | None = None