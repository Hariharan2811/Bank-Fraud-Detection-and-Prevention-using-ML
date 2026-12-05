from sqlalchemy import Column, String, Float, Boolean, DateTime, Text
from datetime import datetime
from database import Base

class TransactionLog(Base):
    __tablename__ = "transaction_log"

    txn_id          = Column(String, primary_key=True)
    user_id         = Column(String, nullable=True)
    account_number  = Column(String, nullable=True)

    # Transaction Info
    txn_amount      = Column(Float, nullable=True)
    payment_type    = Column(String, nullable=True)

    # Full 42-feature input stored as JSON string
    input_json      = Column(Text)

    # Model Output
    fraud_score     = Column(Float)
    threshold_used  = Column(Float)
    prediction      = Column(String)       # 'FRAUD' or 'LEGIT'
    threshold_mode  = Column(String)       # 'conservative' etc.

    # Verification
    otp_triggered   = Column(Boolean, default=False)
    otp_verified    = Column(Boolean, default=False)
    final_status    = Column(String, default="PENDING")

    # Metadata
    ip_address      = Column(String, nullable=True)
    device_os       = Column(String, nullable=True)
    created_at      = Column(DateTime, default=datetime.utcnow)