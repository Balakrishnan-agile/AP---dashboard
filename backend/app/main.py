import os
from fastapi import FastAPI, HTTPException
from sqlalchemy import create_engine, text
from app.routers import me

engine = create_engine(os.environ["DATABASE_URL"], pool_pre_ping=True)
app = FastAPI(title="AP Dashboard API")
app.include_routers(me.router)

@app.get("/health")
def health():
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception:
        raise HTTPException(status_code=503, detail="database unavailable")
    return {"status": "ok", "database": "ok"}
