from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session
from app.auth import require_role
from app.db import get_db
from app.models import User
from app.services import imports as service

router = APIRouter(prefix="/imports", tags=["imports"])

MAX_BYTES = 5 * 1024 * 1024

async def _read_upload(file: UploadFile) -> bytes:
    if not file.filename or not file.filename.lower().endswith(".xlsx"):
        raise HTTPException(status_code=422, detail="Upload an .xlsx file")
    content = await file.read()
    if len(content) > MAX_BYTES:
        raise HTTPException(status_code=422, detail="File is larger than 5 MB")
    return content

def _to_json(item: dict) -> dict:
    out = dict(item)
    for key in ("invoice_date", "due_date", "payment_date"):
        if out.get(key) is not None:
            out[key] = out[key].isoformat()
    return out

@router.post("/preview")
async def preview_import(
    import_type: str = Query(..., pattern="^(bills|payments)$"),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_role("AP Executive")),
):
    content = await _read_upload(file)
    try:
        rows = service.check_rows(db, content, import_type)
    except Exception:
        raise HTTPException(status_code=422, detail="This file could not be read")
    counts = {s: sum(1 for r in rows if r["status"] == s) for s in ("new", "update", "unchanged", "rejected")}
    return {"import_type": import_type, "counts": counts, "rows": [_to_json(r) for r in rows]}

@router.post("/confirm")
async def confirm_import(
    import_type: str = Query(..., pattern="^(bills|payments)$"),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_role("AP Executive")),
):
    content = await _read_upload(file)
    try:
        rows = service.check_rows(db, content, import_type)
    except Exception:
        raise HTTPException(status_code=422, detail="This file could not be read")
    try:
        summary = service.apply_import(db, rows, import_type, user.email)
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Import failed and nothing was saved: {e}")
    return {"summary": summary}