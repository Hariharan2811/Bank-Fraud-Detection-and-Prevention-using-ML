from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional
from schemas.transaction import Transaction
from schemas.otp import OTPVerify
from utils.model_loader import xgb_model, threshold
from utils.otp_service import create_and_send_otp, verify_otp, block_transaction, is_transaction_blocked, send_legit_email
from utils.db import (
    init_db, log_transaction, update_otp_status,
    get_all_transactions, get_user_transactions,
    get_all_customers, get_customer_by_id,
    create_customer, update_customer_db,
    delete_customer_db, login_customer
)
import numpy as np

app = FastAPI()
init_db()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    print("❌ Validation error:", exc.errors())
    return JSONResponse(
        status_code=422,
        content={"detail": exc.errors()}
    )

class CustomerSchema(BaseModel):
    name:              str
    email:             str
    password:          str
    balance:           float         = 10000
    phone:             Optional[str] = None
    address:           Optional[str] = None
    role:              str           = 'customer'
    credit_risk_score: int           = 0

class LoginSchema(BaseModel):
    email:    str
    password: str

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/predict")
def predict(txn: Transaction):
    txn_dict = txn.dict()
    print("✅ Received payload:", txn_dict)

    features = [
        txn.velocity_6h,
        txn.velocity_24h,
        txn.velocity_4w,
        txn.credit_risk_score,
        txn.email_is_free,
        txn.foreign_request,
        txn.phone_home_valid,
        txn.phone_mobile_valid,
        txn.device_distinct_emails_8w,
        txn.prev_address_months_count_was_missing,
        txn.income,
        txn.customer_age,
        txn.name_email_similarity,
        txn.amount,
    ]

    for i in range(15, 51):
        features.append(getattr(txn, f"feature_{i}", 0))

    data = np.array([features])
    prob = xgb_model.predict_proba(data)[0][1]
    print("🔍 Predicted probability:", prob)

    if prob >= threshold:
        txn_id = log_transaction(txn_dict, prob, threshold, "FRAUD", "BLOCKED")
        block_transaction(txn.customer_email, str(txn_id), reason="High fraud probability")
        return {"status": "BLOCKED", "action": "BLOCKED", "probability": float(prob), "txn_id": txn_id}

    elif prob >= 0.2:
        create_and_send_otp(txn.customer_email)
        txn_id = log_transaction(txn_dict, prob, threshold, "SUSPECTED", "OTP_REQUIRED")
        return {"status": "VERIFY", "action": "OTP_REQUIRED", "probability": float(prob), "txn_id": txn_id}

    else:
        txn_id = log_transaction(txn_dict, prob, threshold, "LEGIT", "TXN_DONE")
        send_legit_email(txn.customer_email, str(txn_id), amount=txn.amount)
        return {"status": "SUCCESS", "action": "TXN_DONE", "probability": float(prob), "txn_id": txn_id}

@app.post("/verify-otp")
def verify(data: OTPVerify):
    if verify_otp(data.email, data.otp):
        update_otp_status(data.email, verified=True)
        return {"status": "SUCCESS"}
    else:
        update_otp_status(data.email, verified=False)
        return {"status": "FAILED"}

@app.get("/transactions")
def get_transactions():
    return {"transactions": get_all_transactions()}

@app.get("/transactions/{email}")
def get_user_transactions_route(email: str):
    return {"email": email, "transactions": get_user_transactions(email)}

@app.get("/customers")
def list_customers():
    return {"customers": get_all_customers()}

@app.get("/customers/{customer_id}")
def get_customer(customer_id: str):
    customer = get_customer_by_id(customer_id)
    if customer:
        return {"customer": customer}
    return {"error": "Customer not found"}

@app.post("/customers")
def add_customer(data: CustomerSchema):
    customer = create_customer(data.dict())
    return {"customer": customer}

@app.put("/customers/{customer_id}")
def edit_customer(customer_id: str, data: CustomerSchema):
    customer = update_customer_db(customer_id, data.dict())
    return {"customer": customer}

@app.delete("/customers/{customer_id}")
def remove_customer(customer_id: str):
    delete_customer_db(customer_id)
    return {"success": True}

@app.post("/customers/login")
def customer_login(data: LoginSchema):
    customer = login_customer(data.email, data.password)
    if customer:
        return {"success": True, "customer": customer}
    return {"success": False}