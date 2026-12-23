import json
import os
import urllib.error
import urllib.request

BASE = os.environ.get("API_URL", "http://localhost:8000")
FH = {"X-User-Email": "ravi.real@yourcompany.com", "Content-Type": "application/json"}

WRITE_ROUTES = [
    ("POST", "/bills", {"invoice_number": "CHK-1", "vendor_name": "Check", "invoice_date": "2026-12-01", "due_date": "2026-12-31", "amount": 1}),
    ("PUT", "/bills/999999", {"amount": 2}),
    ("DELETE", "/bills/999999", None),
    ("POST", "/bank-accounts", {"bank_name": "Check", "account_masked": "XXXX", "available_balance": 1, "balance_date": "2026-12-01", "remarks": ""}),
    ("PUT", "/bank-accounts/999999", {"remarks": "x"}),
    ("DELETE", "/bank-accounts/999999", None),
]

def call(method, path, body):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + path, data=data, headers=FH, method=method)
    try:
        with urllib.request.urlopen(req) as resp:
            return resp.status
    except urllib.error.HTTPError as err:
        return err.code

def run():
    failures = 0
    for method, path, body in WRITE_ROUTES:
        status = call(method, path, body)
        ok = status == 403
        failures += 0 if ok else 1
        print(f"{'PASS' if ok else 'FAIL'}  FH {method:6} {path:22} -> {status}")
    print("all write routes refuse Financial Head" if failures == 0 else f"{failures} route(s) not protected")

if __name__ == "__main__":
    run()