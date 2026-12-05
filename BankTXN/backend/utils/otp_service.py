import random
import smtplib
from email.mime.text import MIMEText
from datetime import datetime

# TEMP STORAGE (in-memory)
otp_store = {}
blocked_transactions = {}  # ✅ FIX 1: was missing entirely — is_transaction_blocked() crashed without it

EMAIL = "hariharanvasu2811@gmail.com"
APP_PASSWORD = "itnkglgthjkakpje"

def create_and_send_otp(email):
    otp = str(random.randint(100000, 999999))
    otp_store[email] = otp
    print("OTP:", otp)

    msg = MIMEText(f"Your OTP is: {otp}")
    msg["Subject"] = "Transaction OTP"
    msg["From"] = EMAIL
    msg["To"] = email

    try:
        server = smtplib.SMTP_SSL("smtp.gmail.com", 465)
        server.login(EMAIL, APP_PASSWORD)
        server.send_message(msg)
        server.quit()
    except Exception as e:
        print("Email error:", e)


def block_transaction(email, txn_id, reason="Suspicious activity"):  
    if txn_id in blocked_transactions:
        return {"success": False, "message": f"Transaction {txn_id} already blocked."}

    blocked_transactions[txn_id] = {
        "reason": reason,
        "blocked_at": datetime.now().isoformat(),
        "email": email
    }

    try:
        msg = MIMEText(
            f"Your transaction ({txn_id}) has been BLOCKED.\n\n"
            f"Reason : {reason}\n"
            f"Time   : {blocked_transactions[txn_id]['blocked_at']}\n\n"
            f"If this was not you, please contact support immediately."
        )
        msg["Subject"] = "Transaction Blocked Alert"
        msg["From"] = EMAIL
        msg["To"] = email

        server = smtplib.SMTP_SSL("smtp.gmail.com", 465)
        server.login(EMAIL, APP_PASSWORD)
        server.send_message(msg)
        server.quit()
    except Exception as e:
        print("Email error:", e)

    return {"success": True, "message": f"Transaction {txn_id} blocked. User notified."}



def send_legit_email(email, txn_id, amount=None):
    details = f"Amount : {amount}\n" if amount else ""
    msg = MIMEText(
        f"Your transaction ({txn_id}) was successful.\n\n"
        f"{details}"
        f"If this was not you, please contact support immediately."
    )
    msg["Subject"] = "Transaction Successful"
    msg["From"] = EMAIL
    msg["To"] = email

    try:
        server = smtplib.SMTP_SSL("smtp.gmail.com", 465)
        server.login(EMAIL, APP_PASSWORD)
        server.send_message(msg)
        server.quit()
    except Exception as e:
        print("Email error:", e)

        
def is_transaction_blocked(txn_id):
    if txn_id in blocked_transactions:
        return True, blocked_transactions[txn_id]
    return False, None


def verify_otp(email, otp):
    if email in otp_store and otp_store[email] == otp:
        del otp_store[email]
        return True
    return False