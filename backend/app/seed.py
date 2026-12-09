from sqlalchemy import select
from app.db import SessionLocal
from app.models import User

USERS = [
    {"email": "asha.menon@example.com", "name": "Asha Menon", "role": "AP Executive"},
    {"email": "ravi.kumar@example.com", "name": "Ravi Kumar", "role": "Financial Head"},
]

def run():
    db = SessionLocal()
    try:
        for data in USERS:
            exists = db.execute(select(User).where(User.email == data["email"])).scalar_one_or_none()
            if exists is None:
                db.add(User(**data))
                print("added", data["email"])
            else:
                print("exists", data["email"])
        db.commit()
    finally:
        db.close()

if __name__ == "__main__":
    run() 