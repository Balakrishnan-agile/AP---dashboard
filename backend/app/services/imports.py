from datetime import date, datetime
from decimal import Decimal, InvalidOperation
from io import BytesIO
from openpyxl import load_workbook
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models import Bill, BankAccount, Payment
from app.services.audit import record
from app.services.bills import get_or_create_vendor

HEADER_MAP = {
    "invoicenumber": "invoice_number",
    "invoiceid": "invoice_number",
    "vendorname": "vendor_name",
    "invoicedate": "invoice_date",
    "duedate": "due_date",
    "billamount": "amount",
    "amount": "amount",
    "paidamount": "amount",
    "paymentdate": "payment_date",
    "transactionreference": "transaction_reference",
    "payingbankaccount": "bank_name",
    "bankaccountname": "bank_name",
}

BILL_REQUIRED = ["invoice_number", "vendor_name", "invoice_date", "due_date", "amount"]
PAYMENT_REQUIRED = BILL_REQUIRED + ["payment_date", "transaction_reference", "bank_name"]

def _key(text) -> str:
    return "".join(ch for ch in str(text).lower() if ch.isalnum())

def _date(value) -> date | None:
    if value is None or value == "":
        return None
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    text = str(value).strip()
    for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%d/%m/%Y", "%d %b %Y"):
        try:
            return datetime.strptime(text, fmt).date()
        except ValueError:
            continue
    return None

def _amount(value) -> Decimal | None:
    if value is None or value == "":
        return None
    try:
        return Decimal(str(value).replace(",", "").replace("₹", "").strip())
    except InvalidOperation:
        return None

def _reference_type(ref: str) -> str:
    if ref.upper().startswith("UPI"):
        return "UPI"
    if ref.isdigit():
        return "Cheque"
    return "UTR"

def read_rows(content: bytes, import_type: str):
    wb = load_workbook(BytesIO(content), data_only=True)
    ws = wb.active
    headers = [HEADER_MAP.get(_key(c.value), None) for c in ws[1]]
    rows = []
    for index, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=2):
        if all(v in (None, "") for v in row):
            continue
        data = {headers[i]: row[i] for i in range(len(headers)) if headers[i]}
        rows.append((index, data))
    return rows

def check_rows(db: Session, content: bytes, import_type: str) -> list[dict]:
    required = PAYMENT_REQUIRED if import_type == "payments" else BILL_REQUIRED
    banks = {b.bank_name.lower(): b for b in db.execute(select(BankAccount)).scalars().all()}
    seen: set[str] = set()
    results = []

    for row_no, data in read_rows(content, import_type):
        item = {
            "row": row_no,
            "invoice_number": str(data.get("invoice_number") or "").strip(),
            "vendor_name": str(data.get("vendor_name") or "").strip(),
            "amount": None,
            "status": "rejected",
            "message": "",
        }

        missing = [f for f in required if data.get(f) in (None, "")]
        if missing:
            item["message"] = "Missing: " + ", ".join(missing)
            results.append(item)
            continue

        invoice_date = _date(data["invoice_date"])
        due_date = _date(data["due_date"])
        amount = _amount(data["amount"])
        item["amount"] = str(amount) if amount is not None else None
        item["invoice_date"] = invoice_date
        item["due_date"] = due_date
        item["payment_date"] = _date(data.get("payment_date"))
        item["transaction_reference"] = str(data.get("transaction_reference") or "").strip()
        item["reference_type"] = _reference_type(item["transaction_reference"])
        item["bank_name"] = str(data.get("bank_name") or "").strip()

        if invoice_date is None or due_date is None:
            item["message"] = "Invalid date"
        elif amount is None or amount <= 0:
            item["message"] = "Amount must be greater than zero"
        elif due_date < invoice_date:
            item["message"] = "Due date is before invoice date"
        elif item["invoice_number"] in seen:
            item["message"] = "Duplicate invoice number in file"
        elif db.execute(select(Payment).where(Payment.invoice_number == item["invoice_number"])).first():
            item["message"] = "Already paid, cannot be changed by import"
        else:
            existing = db.execute(select(Bill).where(Bill.invoice_number == item["invoice_number"])).scalar_one_or_none()
            if import_type == "payments":
                payment_date = item["payment_date"]
                bank = banks.get(item["bank_name"].lower())
                if payment_date is None or payment_date > date.today():
                    item["message"] = "Payment date is invalid or in the future"
                elif bank is None:
                    item["message"] = "Bank account is not registered"
                else:
                    item["status"] = "update" if existing else "new"
                    item["message"] = "Will be marked as paid"
            elif existing is None:
                item["status"] = "new"
                item["message"] = "Will be added"
            elif existing.amount != amount or existing.due_date != due_date or existing.invoice_date != invoice_date:
                item["status"] = "update"
                item["message"] = "Details changed"
            else:
                item["status"] = "unchanged"
                item["message"] = "Already in the register"

        seen.add(item["invoice_number"])
        results.append(item)

    return results

def apply_import(db: Session, rows: list[dict], import_type: str, user_email: str) -> dict:
    added = updated = skipped = rejected = 0
    try:
        for item in rows:
            if item["status"] == "rejected":
                rejected += 1
                continue
            if item["status"] == "unchanged":
                skipped += 1
                continue

            amount = Decimal(item["amount"])
            vendor = get_or_create_vendor(db, item["vendor_name"])
            existing = db.execute(
                select(Bill).where(Bill.invoice_number == item["invoice_number"])
            ).scalar_one_or_none()

            if import_type == "payments":
                if existing is None:
                    raise ValueError(f"Row {item['row']}: bill not found for payment")
                bank = db.execute(
                    select(BankAccount).where(BankAccount.bank_name == item["bank_name"])
                ).scalars().first()
                db.add(Payment(
                    bill_id=existing.id, invoice_number=existing.invoice_number,
                    vendor_name=vendor.name, invoice_date=existing.invoice_date,
                    due_date=existing.due_date, amount=existing.amount,
                    payment_date=item["payment_date"], reference_type=item["reference_type"],
                    transaction_reference=item["transaction_reference"],
                    bank_account_id=bank.id,
                ))
                existing.status = "Paid"
                record(db, user_email, "Import", "Bill", existing.id, "status", "Pending", "Paid")
                updated += 1
                continue

            if item["status"] == "new":
                bill = Bill(
                    invoice_number=item["invoice_number"], vendor_id=vendor.id,
                    invoice_date=item["invoice_date"], due_date=item["due_date"],
                    amount=amount,
                )
                db.add(bill)
                db.flush()
                record(db, user_email, "Import", "Bill", bill.id, "invoice_number", None, bill.invoice_number)
                added += 1
            else:
                for field, new in (("amount", amount), ("due_date", item["due_date"]),
                                   ("invoice_date", item["invoice_date"])):
                    old = getattr(existing, field)
                    if old != new:
                        record(db, user_email, "Import", "Bill", existing.id, field, old, new)
                        setattr(existing, field, new)
                existing.vendor_id = vendor.id
                updated += 1

        db.commit()
    except Exception:
        db.rollback()
        raise

    return {"added": added, "updated": updated, "skipped": skipped, "rejected": rejected}