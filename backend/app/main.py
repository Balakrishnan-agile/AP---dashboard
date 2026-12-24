import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, text
from app.routers import me, bills, bank_accounts, payments, vendors, dashboard, audit, imports, users

engine = create_engine(os.environ["DATABASE_URL"], pool_pre_ping=True)
app = FastAPI(title="AP Dashboard API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(me.router)
app.include_router(bills.router)
app.include_router(bank_accounts.router)
app.include_router(payments.router)
app.include_router(vendors.router)
app.include_router(dashboard.router)
app.include_router(audit.router)
app.include_router(imports.router)
app.include_router(users.router)

@app.get("/health")
def health():
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception:
        raise HTTPException(status_code=503, detail="database unavailable")
    return {"status": "ok", "database": "ok"}