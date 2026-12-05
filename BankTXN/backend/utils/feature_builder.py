import numpy as np

def build_features(data):
    d = data.copy()

    # --- FIX -1 values ---
    if d["prev_address_months_count"] == -1:
        d["prev_address_months_count_was_missing"] = 1
        d["prev_address_months_count"] = 0
    else:
        d["prev_address_months_count_was_missing"] = 0

    if d["bank_months_count"] == -1:
        d["bank_months_count_was_missing"] = 1
        d["bank_months_count"] = 0
    else:
        d["bank_months_count_was_missing"] = 0

    if d["date_of_birth_distinct_emails_4w"] == -1:
        d["date_of_birth_distinct_emails_4w_was_missing"] = 1
        d["date_of_birth_distinct_emails_4w"] = 0
    else:
        d["date_of_birth_distinct_emails_4w_was_missing"] = 0

    # --- CLIP ---
    d["intended_balcon_amount"] = max(0, d["intended_balcon_amount"])

    # --- FEATURE ENGINEERING (EXACT SAME) ---
    d["velocity_spike_ratio"] = d["velocity_6h"] / (d["velocity_4w"] + 1)

    d["identity_trust_score"] = (
        d["phone_home_valid"] +
        d["phone_mobile_valid"] +
        (0 if d["email_is_free"] else 1)
    )

    d["high_limit_low_trust"] = int(
        d["proposed_credit_limit"] > 200 and
        d["credit_risk_score"] < 50
    )

    d["credit_risk_x_velocity"] = d["credit_risk_score"] * d["velocity_6h"]
    d["income_x_limit"] = d["income"] * d["proposed_credit_limit"]
    d["email_x_velocity"] = d["name_email_similarity"] * d["velocity_6h"]
    d["device_emails_x_velocity"] = d["device_distinct_emails_8w"] * d["velocity_24h"]
    d["trust_x_risk"] = d["identity_trust_score"] * d["credit_risk_score"]
    d["foreign_x_velocity"] = d["foreign_request"] * d["velocity_6h"]
    d["session_x_velocity"] = d["session_length_in_minutes"] * d["velocity_6h"]

    d["housing_x_income"] = d["housing_status"] * d["income"]
    d["housing_x_credit_risk"] = d["housing_status"] * d["credit_risk_score"]
    d["housing_x_trust"] = d["housing_status"] * d["identity_trust_score"]
    d["housing_x_limit"] = d["housing_status"] * d["proposed_credit_limit"]
    d["housing_x_velocity"] = d["housing_status"] * d["velocity_6h"]

    d["device_x_keep_alive"] = d["device_os"] * d["keep_alive_session"]
    d["device_x_emails"] = d["device_os"] * d["device_distinct_emails_8w"]
    d["cards_x_trust"] = d["has_other_cards"] * d["identity_trust_score"]

    return d