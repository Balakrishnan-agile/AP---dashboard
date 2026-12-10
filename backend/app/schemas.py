from datetime import date
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field, model_validator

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