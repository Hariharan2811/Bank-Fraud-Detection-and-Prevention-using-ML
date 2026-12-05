# utils/model_loader.py

import joblib
import os

BASE_DIR = os.path.dirname(os.path.dirname(__file__))

# Load models
xgb_model = joblib.load(os.path.join(BASE_DIR, "model/xgb_final.pkl"))
lgbm_model = joblib.load(os.path.join(BASE_DIR, "model/lgbm_final.pkl"))

# Load threshold
threshold = joblib.load(os.path.join(BASE_DIR, "model/final_threshold.pkl"))

# (optional) all thresholds
threshold_options = joblib.load(os.path.join(BASE_DIR, "model/threshold_options.pkl"))

print("✅ Models loaded successfully")