import sqlite3
import json
import uuid
from datetime import datetime
from contextlib import contextmanager

DB_PATH = "fraud_transactions.db"


@contextmanager
def get_connection():
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db():
    with get_connection() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS transaction_log (
                txn_id          TEXT PRIMARY KEY,
                customer_email  TEXT,
                txn_timestamp   TEXT,
                amount          REAL,
                payment_type    TEXT,
                input_json      TEXT,
                fraud_score     REAL,
                threshold_used  REAL,
                prediction      TEXT,
                action          TEXT,
                otp_triggered   INTEGER,
                otp_verified    INTEGER DEFAULT 0,
                final_status    TEXT DEFAULT 'PENDING',
                created_at      TEXT
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS customers (
                id                 TEXT PRIMARY KEY,
                name               TEXT NOT NULL,
                email              TEXT NOT NULL,
                password           TEXT NOT NULL,
                balance            REAL DEFAULT 10000,
                phone              TEXT,
                address            TEXT,
                role               TEXT DEFAULT 'customer',
                credit_risk_score  INTEGER DEFAULT 0
            )
        """)


def log_transaction(txn_dict, fraud_score, threshold_used, prediction, action):
    txn_id = str(uuid.uuid4())
    now = datetime.now().isoformat()

    with get_connection() as conn:
        conn.execute("""
            INSERT INTO transaction_log (
                txn_id, customer_email, txn_timestamp,
                amount, payment_type, input_json,
                fraud_score, threshold_used, prediction,
                action, otp_triggered, final_status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            txn_id,
            txn_dict.get("customer_email"),
            now,
            txn_dict.get("amount"),
            txn_dict.get("payment_type"),
            json.dumps(txn_dict),
            round(float(fraud_score), 4),
            float(threshold_used),
            prediction,
            action,
            1 if action == "OTP_REQUIRED" else 0,
            "PENDING" if action in ["BLOCKED", "OTP_REQUIRED"] else "APPROVED",
            now
        ))

    return txn_id


def update_otp_status(email, verified: bool):
    status = "APPROVED" if verified else "BLOCKED"

    with get_connection() as conn:
        cursor = conn.execute("""
            SELECT txn_id FROM transaction_log
            WHERE customer_email = ? AND final_status = 'PENDING'
            ORDER BY created_at DESC
            LIMIT 1
        """, (email,))
        row = cursor.fetchone()
        if row:
            conn.execute("""
                UPDATE transaction_log
                SET otp_verified = ?, final_status = ?
                WHERE txn_id = ?
            """, (1 if verified else 0, status, row[0]))


def _safe_float(value):
    if value is None:
        return None
    if isinstance(value, bytes):
        try:
            import struct
            return round(struct.unpack('>d', value)[0], 4)
        except Exception:
            return None
    try:
        return round(float(value), 4)
    except Exception:
        return None


def get_all_transactions():
    with get_connection() as conn:
        cursor = conn.execute("""
            SELECT txn_id, customer_email, txn_timestamp, amount,
                   payment_type, input_json, fraud_score, threshold_used,
                   prediction, action, otp_triggered, otp_verified,
                   final_status, created_at
            FROM transaction_log
            ORDER BY created_at DESC
            LIMIT 100
        """)
        rows = cursor.fetchall()

    return [
        {
            "txn_id":         row["txn_id"],
            "customer_email": row["customer_email"],
            "txn_timestamp":  row["txn_timestamp"],
            "amount":         _safe_float(row["amount"]),
            "payment_type":   row["payment_type"],
            "input_json":     row["input_json"] if isinstance(row["input_json"], str) else None,
            "fraud_score":    _safe_float(row["fraud_score"]),
            "threshold_used": _safe_float(row["threshold_used"]),
            "prediction":     row["prediction"],
            "action":         row["action"],
            "otp_triggered":  row["otp_triggered"],
            "otp_verified":   row["otp_verified"],
            "final_status":   row["final_status"],
            "created_at":     row["created_at"],
        }
        for row in rows
    ]


def get_user_transactions(email: str):
    with get_connection() as conn:
        cursor = conn.execute("""
            SELECT txn_id, txn_timestamp, amount, fraud_score,
                   prediction, final_status
            FROM transaction_log
            WHERE customer_email = ?
            ORDER BY created_at DESC
        """, (email,))
        rows = cursor.fetchall()

    return [
        {
            "txn_id":        row["txn_id"],
            "txn_timestamp": row["txn_timestamp"],
            "amount":        _safe_float(row["amount"]),
            "fraud_score":   _safe_float(row["fraud_score"]),
            "prediction":    row["prediction"],
            "final_status":  row["final_status"],
        }
        for row in rows
    ]


def get_all_customers():
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM customers").fetchall()
    return [dict(r) for r in rows]


def get_customer_by_id(customer_id: str):
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM customers WHERE id=?", (customer_id,)
        ).fetchone()
    return dict(row) if row else None


def create_customer(data):
    with get_connection() as conn:
        row_max = conn.execute(
            "SELECT MAX(CAST(SUBSTR(id, 2) AS INTEGER)) FROM customers"
        ).fetchone()[0]
        next_num = (row_max or 0) + 1
        cid = 'C' + str(next_num).zfill(3)

        conn.execute("""
            INSERT INTO customers (id, name, email, password, balance, phone, address, role, credit_risk_score)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            cid,
            data['name'],
            data['email'],
            data['password'],
            data['balance'],
            data.get('phone'),
            data.get('address'),
            data['role'],
            data['credit_risk_score']
        ))
        row = conn.execute("SELECT * FROM customers WHERE id=?", (cid,)).fetchone()
    return dict(row)


def update_customer_db(customer_id: str, data: dict):
    with get_connection() as conn:
        conn.execute("""
            UPDATE customers
            SET name=?, email=?, password=?, balance=?, phone=?, address=?, credit_risk_score=?
            WHERE id=?
        """, (
            data['name'],
            data['email'],
            data['password'],
            data['balance'],
            data.get('phone'),
            data.get('address'),
            data['credit_risk_score'],
            customer_id
        ))
        row = conn.execute("SELECT * FROM customers WHERE id=?", (customer_id,)).fetchone()
    return dict(row)


def delete_customer_db(customer_id: str):
    with get_connection() as conn:
        conn.execute("DELETE FROM customers WHERE id=?", (customer_id,))


def login_customer(email: str, password: str):
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM customers WHERE email=? AND password=?",
            (email, password)
        ).fetchone()
    return dict(row) if row else None