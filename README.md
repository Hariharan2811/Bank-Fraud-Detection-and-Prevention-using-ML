# 🏦 Bank Transaction Fraud Detection and Prevention System Using Machine Learning Techniques

## 📌 Project Overview

This project detects and prevents fraudulent bank transactions using Machine Learning integrated with a modern web architecture. Each transaction is analyzed in real time, and a **Risk Score** is generated to classify it as legitimate, suspicious, or fraudulent.

The system is built using:

- **MERN Stack** for frontend and backend services
- **FastAPI** for serving the Machine Learning model
- **XGBoost** as the primary fraud detection model, with LightGBM as the comparison baseline

## ❗ Problem Statement

Rule-based fraud detection is reactive, struggles with evolving fraud patterns, and often produces many false positives. Fraud data is also highly imbalanced (about 1.1% fraud in this dataset), which biases standard models toward legitimate transactions.

## 🎯 Objectives

- Detect fraudulent transactions accurately
- Prevent unauthorized financial activities
- Reduce manual fraud investigation efforts
- Improve customer trust and transaction security

## ✨ Features

- 🔐 User authentication with session management
- 🧑‍💼 Admin panel for customer management (add, edit, delete, search)
- 🏠 Customer dashboard with balance and security status
- 💸 Transaction submission with input validation
- 🤖 Real-time fraud scoring
- 📧 Email-based OTP verification with expiry
- 🗄️ Storage of transactions, predictions and verification outcomes

## 🧠 Risk Score Classification

Each transaction is assigned a Risk Score (0–100) by the ML model:

| Risk Score Range | Transaction Status | System Action |
|---|---|---|
| 0 – 49 | Legitimate | Transaction Approved |
| 50 – 79 | Suspicious | OTP Verification Required |
| 80 – 100 | Fraudulent | Transaction Blocked |

## 🏗️ System Architecture

```
Customer
   ↓
React.js Frontend
   ↓
Node.js + Express.js Backend  ⇄  MongoDB
   ↓
FastAPI ML Service (XGBoost)
   ↓
Risk Score → Approve / OTP Verification / Block
```

## 🔄 Workflow

1. The user logs in.
2. The user submits transaction details.
3. The input is validated and preprocessed.
4. The model returns a fraud probability, expressed as the Risk Score.
5. The system approves, requests OTP verification, or blocks the transaction.
6. For OTP checks, a correct code within the time limit approves the transaction. A wrong or expired code blocks it.
7. The transaction details and result are stored.

## 📊 Dataset

**NeurIPS 2022 Bank Account Fraud (BAF) – Base.csv**

- Fully synthetic dataset with 1 million records
- About 1.1% fraud cases
- Target column: `fraud_bool`
- Source: [Kaggle](https://www.kaggle.com/datasets/sgpjesus/bank-account-fraud-dataset-neurips-2022)

## ⚙️ Machine Learning Pipeline

1. **Leakage removal:** dropped `device_fraud_count` and `month`
2. **Missing values:** added `_was_missing` flags and replaced `-1` with the median
3. **Cleaning:** clipped negative `intended_balcon_amount` values to zero
4. **Encoding:** label encoded `payment_type`, `employment_status`, `housing_status`, `source` and `device_os`
5. **Feature engineering:** velocity, identity, risk, housing and device interaction features, such as `velocity_spike_ratio`, `identity_trust_score` and `high_limit_low_trust`
6. **Split:** 80/20 stratified (`random_state=42`)
7. **Class imbalance:** `scale_pos_weight` ≈ 89.67 (SMOTE was tested but performed worse)
8. **Training:** XGBoost with 700 estimators, max depth 5 and learning rate 0.02
9. **Threshold tuning:** based on the Precision-Recall curve

## 📈 Results

| Metric | XGBoost | LightGBM |
|---|---|---|
| ROC-AUC | **0.9312** | 0.9198 |
| PR-AUC | **0.6847** | 0.6531 |
| Precision (Fraud) | **0.6423** | 0.6211 |
| Recall (Fraud) | **0.5103** | 0.4876 |
| F1-Score (Fraud) | **0.5689** | 0.5472 |
| Train-Test AUC Gap | **0.0300** | 0.0380 |

### Threshold Modes

| Mode | Threshold | Fraud Recall | False Positives |
|---|---|---|---|
| Max Recall | 0.30 | 91% | Very High |
| Aggressive | 0.50 | 79% | High |
| Balanced (Best F1) | 0.72 | 63% | Moderate |
| Conservative (saved default) | 0.80 | 51% | Low |

### Testing

- **Sample inputs:** the known fraud case scored 0.8099 and the legitimate case scored 0.0822
- **Response time:** fraud detection within 200 ms
- **OTP:** 15 flagged transactions tested, with each OTP sent within 3 seconds
- **Browsers:** Chrome, Firefox and Edge, on desktop and mobile

## 📦 Model Artifacts

| File | Description |
|---|---|
| `xgb_final.pkl` | Primary XGBoost model |
| `lgbm_final.pkl` | LightGBM backup model |
| `final_threshold.pkl` | Default threshold (0.80) |
| `threshold_options.pkl` | All four threshold modes |

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, HTML5, CSS3, JavaScript |
| Backend | Node.js, Express.js |
| Machine Learning API | FastAPI, Python |
| ML Libraries | XGBoost, LightGBM, Scikit-learn, Joblib |
| Database | MongoDB |

## 🚀 Future Enhancements

- Retrain on real transaction data using privacy-preserving techniques
- Add anomaly detection (Isolation Forest, Autoencoders)
- Add graph-based features to detect fraud rings
- Adjust thresholds dynamically as fraud rates change
- Combine XGBoost and LightGBM in an ensemble
- Add a model monitoring dashboard
- Support biometric and authenticator-app verification

## 👨‍💻 Author

**Hariharan V**
Master of Computer Applications, College of Engineering, Guindy, Anna University, Chennai

**Project Guide:** Dr. P. Yogesh, Professor and Head, Department of Information Science and Technology
