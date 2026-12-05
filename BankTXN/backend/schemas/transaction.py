from pydantic import BaseModel
from typing import Union

class Transaction(BaseModel):
    velocity_6h:                           float = 0.0
    velocity_24h:                          float = 0.0
    velocity_4w:                           float = 0.0
    credit_risk_score:                     float = 0.0
    email_is_free:                         int   = 0
    foreign_request:                       int   = 0
    phone_home_valid:                      int   = 1
    phone_mobile_valid:                    int   = 1
    device_distinct_emails_8w:             int   = 0
    prev_address_months_count_was_missing: int   = 0
    customer_email:                        str        # required, no default
    income:                                float = 0.0
    customer_age:                          Union[int, float] = 0
    name_email_similarity:                 float = 0.0
    amount:                                Union[int, float] = 0

    feature_15: float = 0.0
    feature_16: float = 0.0
    feature_17: float = 0.0
    feature_18: float = 0.0
    feature_19: float = 0.0
    feature_20: float = 0.0
    feature_21: float = 0.0
    feature_22: float = 0.0
    feature_23: float = 0.0
    feature_24: float = 0.0
    feature_25: float = 0.0
    feature_26: float = 0.0
    feature_27: float = 0.0
    feature_28: float = 0.0
    feature_29: float = 0.0
    feature_30: float = 0.0
    feature_31: float = 0.0
    feature_32: float = 0.0
    feature_33: float = 0.0
    feature_34: float = 0.0
    feature_35: float = 0.0
    feature_36: float = 0.0
    feature_37: float = 0.0
    feature_38: float = 0.0
    feature_39: float = 0.0
    feature_40: float = 0.0
    feature_41: float = 0.0
    feature_42: float = 0.0
    feature_43: float = 0.0
    feature_44: float = 0.0
    feature_45: float = 0.0
    feature_46: float = 0.0
    feature_47: float = 0.0
    feature_48: float = 0.0
    feature_49: float = 0.0
    feature_50: float = 0.0

    class Config:
        extra = "allow"