import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { fraudAPI } from "../services/api";
import "./Transaction.css";

const API = "http://localhost:8000";

// ── Velocity helpers ──────────────────────────────────────────────
function countTxnsInWindow(transactions, hours) {
  const now    = Date.now();
  const cutoff = now - hours * 60 * 60 * 1000;
  return transactions.filter((t) => {
    const ts = new Date(t.txn_timestamp).getTime();
    return ts >= cutoff;
  }).length;
}

export default function Transaction() {
  const { user, updateCustomer } = useAuth();
  const navigate = useNavigate();

  const [loading,       setLoading]       = useState(false);
  const [result,        setResult]        = useState(null);
  const [otp,           setOtp]           = useState("");
  const [showOtpInput,  setShowOtpInput]  = useState(false);
  const [otpError,      setOtpError]      = useState("");
  const [txnDone,       setTxnDone]       = useState(false);
  const [newBalance,    setNewBalance]    = useState(null);
  const [pastTxns,      setPastTxns]      = useState([]);
  const [velocityReady, setVelocityReady] = useState(false);

  // ── DB-derived flags (read-only) ──────────────────────────────
  const freeProviders = ["yahoo.com","hotmail.com","outlook.com","protonmail.com","icloud.com"];
  const userDomain    = (user?.email || "").split("@")[1] || "";

  const dbFlags = {
    email_is_free:                         freeProviders.includes(userDomain) ? 1 : 0,
    phone_mobile_valid:                    user?.phone   && user.phone.trim()   !== "" ? 1 : 0,
    phone_home_valid:                      user?.phone   && user.phone.trim()   !== "" ? 1 : 0,
    prev_address_months_count_was_missing: user?.address && user.address.trim() !== "" ? 0 : 1,
    credit_risk_score:                     user?.credit_risk_score ?? 0,
    name_email_similarity: (() => {
      const name   = (user?.name  || "").toLowerCase();
      const email  = (user?.email || "").split("@")[0].toLowerCase(); // local part only
      const parts  = name.split(" ").filter(Boolean);                 // first + last
      if (!parts.length) return 0;
      return parts.some(part => email.includes(part)) ? 1 : 0;       // any part matches
    })(),
  };

  const [form, setForm] = useState({
    amount:          "",
    recipient:       "",
    income:          0.5,
    customer_age:    25,
    foreign_request: 0,
  });

  // ── Load past transactions to compute velocity ────────────────
  useEffect(() => {
    if (!user?.email) return;
    fetch(`${API}/transactions/${encodeURIComponent(user.email)}`)
      .then((r) => r.json())
      .then((data) => {
        setPastTxns(data.transactions || []);
        setVelocityReady(true);
      })
      .catch((err) => {
        console.error("Failed to load transactions:", err);
        setVelocityReady(true);
      });
  }, [user?.email]);

  // ── Computed velocities ───────────────────────────────────────
  const velocity_6h  = velocityReady ? countTxnsInWindow(pastTxns, 6)     : 0;
  const velocity_24h = velocityReady ? countTxnsInWindow(pastTxns, 24)    : 0;
  const velocity_4w  = velocityReady ? countTxnsInWindow(pastTxns, 24*28) : 0;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: isNaN(value) || value === "" ? value : Number(value),
    }));
  };

  const deductBalance = (amount) => {
    const current = user?.balance || 0;
    const txnAmt  = parseFloat(amount);
    if (txnAmt > current) return { success: false, message: "Insufficient balance" };
    const updated = current - txnAmt;
    updateCustomer(user.id, {
      name:     user.name,
      email:    user.email,
      password: user.password,
      balance:  updated,
      phone:    user.phone   || "",
      address:  user.address || "",
    });
    setNewBalance(updated);
    return { success: true, newBalance: updated };
  };

  // ── Build full ML payload ─────────────────────────────────────
  const buildPayload = () => {
    if (!user?.email) { alert("Please login first."); return null; }
    return {
      amount:                                parseFloat(form.amount),
      recipient:                             form.recipient,
      income:                                form.income,
      customer_age:                          form.customer_age,
      foreign_request:                       form.foreign_request,
      credit_risk_score:                     dbFlags.credit_risk_score,
      email_is_free:                         dbFlags.email_is_free,
      phone_home_valid:                      dbFlags.phone_home_valid,
      phone_mobile_valid:                    dbFlags.phone_mobile_valid,
      prev_address_months_count_was_missing: dbFlags.prev_address_months_count_was_missing,
      name_email_similarity:                 dbFlags.name_email_similarity,
      velocity_6h,
      velocity_24h,
      velocity_4w,
      device_distinct_emails_8w:             1,
      customer_email:                        user.email,
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setResult(null);
    setOtpError("");

    const txnAmt = parseFloat(form.amount);
    if (!txnAmt || txnAmt <= 0) { alert("Enter a valid amount."); return; }
    if (txnAmt > (user?.balance || 0)) {
      alert(`❌ Insufficient balance!\nAvailable: ₹${(user?.balance || 0).toLocaleString()}`);
      return;
    }

    setLoading(true);
    const payload = buildPayload();
    if (!payload) { setLoading(false); return; }

    try {
      const res = await fraudAPI.predict(payload);
      setResult(res);
      const pct = (res.probability * 100).toFixed(2);

      if (res.status === "SUCCESS") {
        const d = deductBalance(form.amount);
        if (!d.success) { alert(d.message); setLoading(false); return; }
        setTxnDone(true);
      } else if (res.status === "VERIFY") {
        setShowOtpInput(true);
        alert(`⚠️ OTP sent to ${user.email}\nFraud probability: ${pct}%`);
      } else if (res.status === "BLOCKED") {
        alert(`🚫 Transaction Blocked!\nFraud probability: ${pct}%\nA notification has been sent to your email.`);
      }
    } catch (err) {
      console.error(err);
      alert("Backend request failed. Please try again.");
    }
    setLoading(false);
  };

  const handleVerifyOtp = async () => {
    if (!otp) { alert("Please enter the OTP!"); return; }
    setLoading(true);
    setOtpError("");
    try {
      const res = await fraudAPI.verifyOTP(user.email, otp);
      if (res.status === "SUCCESS") {
        const d = deductBalance(form.amount);
        if (!d.success) { alert(d.message); setLoading(false); return; }
        setShowOtpInput(false);
        setTxnDone(true);
      } else {
        setOtpError("❌ Invalid OTP. Please try again.");
      }
    } catch (err) {
      console.error(err);
      alert("OTP verification failed.");
    }
    setLoading(false);
  };

  const reset = () => {
    setResult(null);
    setOtp("");
    setOtpError("");
    setShowOtpInput(false);
    setTxnDone(false);
    setNewBalance(null);
    setForm((prev) => ({ ...prev, amount: "", recipient: "" }));
    if (user?.email) {
      fetch(`${API}/transactions/${encodeURIComponent(user.email)}`)
        .then((r) => r.json())
        .then((data) => setPastTxns(data.transactions || []));
    }
  };

  // ── Risk flag label helper ────────────────────────────────────
  const Flag = ({ active, label, warn }) => (
    <div className={`risk-flag ${active ? (warn ? "flag-warn" : "flag-ok") : "flag-ok"}`}>
      <span className="flag-icon">{active ? (warn ? "⚠️" : "✅") : "✅"}</span>
      <span className="flag-label">{label}</span>
      <span className="flag-badge db-badge">DB</span>
    </div>
  );

  // ── Success Screen ────────────────────────────────────────────
  if (txnDone) {
    return (
      <div className="txn-page">
        <div className="txn-success-card">
          <div className="success-icon">✅</div>
          <h2>Transaction Successful!</h2>
          <p>
            ₹{parseFloat(form.amount).toLocaleString()} sent to{" "}
            <strong>{form.recipient}</strong>
          </p>
          <div className="balance-update">
            <div className="balance-row">
              <span>Previous Balance</span>
              <span>₹{((user?.balance || 0) + parseFloat(form.amount)).toLocaleString()}</span>
            </div>
            <div className="balance-row deducted">
              <span>Amount Deducted</span>
              <span>− ₹{parseFloat(form.amount).toLocaleString()}</span>
            </div>
            <div className="balance-row new-bal">
              <span>New Balance</span>
              <span>₹{(newBalance || 0).toLocaleString()}</span>
            </div>
          </div>
          {result && (
            <div className="fraud-info">
              <span>🛡️ Fraud Score: {(result.probability * 100).toFixed(2)}%</span>
              <span className="safe-badge">✅ Safe</span>
            </div>
          )}
          <div className="success-actions">
            <button onClick={reset}                   className="btn-secondary">New Transaction</button>
            <button onClick={() => navigate("/home")} className="btn-primary">Go Home</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="txn-page">
      <div className="txn-header">
        <button onClick={() => navigate("/home")} className="back-btn">← Back</button>
        <h2>💸 Smart Transaction</h2>
        <div className="current-balance">
          Balance: <strong>₹{(user?.balance || 0).toLocaleString()}</strong>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="txn-form">

        {/* ── Basic Details ── */}
        <div className="form-section">
          <h3>Basic Details</h3>
          <div className="form-group">
            <label>Amount (₹)</label>
            <input
              type="number" name="amount" placeholder="Enter amount"
              value={form.amount} onChange={handleChange} required min="1"
              max={user?.balance || 999999}
            />
            {form.amount && parseFloat(form.amount) > (user?.balance || 0) && (
              <span className="field-error">⚠️ Exceeds available balance</span>
            )}
          </div>
          <div className="form-group">
            <label>Recipient</label>
            <input
              type="text" name="recipient" placeholder="Account number or UPI ID"
              value={form.recipient} onChange={handleChange} required
            />
          </div>
        </div>

        {/* ── User Info ── */}
        <div className="form-section">
          <h3>User Info</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Income</label>
              <input type="number" name="income" value={form.income} onChange={handleChange} step="0.1" />
            </div>
            <div className="form-group">
              <label>Age</label>
              <input type="number" name="customer_age" value={form.customer_age} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>
                Credit Risk Score
                <span className="readonly-badge">🔒 From Profile</span>
              </label>
              <input
                type="number"
                value={dbFlags.credit_risk_score}
                readOnly
                className="input-readonly"
              />
            </div>
          </div>
        </div>

        {/* ── Velocity (auto-computed) ── */}
        <div className="form-section">
          <h3>
            Transaction Velocity
            <span className="readonly-badge">🔒 Auto-computed</span>
          </h3>
          {!velocityReady ? (
            <p className="loading-text">⏳ Loading transaction history...</p>
          ) : (
            <div className="form-row">
              <div className="form-group">
                <label>Last 6 Hours</label>
                <input type="number" value={velocity_6h}  readOnly className="input-readonly" />
              </div>
              <div className="form-group">
                <label>Last 24 Hours</label>
                <input type="number" value={velocity_24h} readOnly className="input-readonly" />
              </div>
              <div className="form-group">
                <label>Last 4 Weeks</label>
                <input type="number" value={velocity_4w}  readOnly className="input-readonly" />
              </div>
            </div>
          )}
        </div>

        {/* ── Risk Flags ── */}
        <div className="form-section">
          <h3>Risk Flags</h3>

          <div className="flags-grid">
            <Flag
              active={dbFlags.email_is_free === 1}
              warn={true}
              label={dbFlags.email_is_free === 1 ? "Free Email Provider" : "Corporate Email"}
            />
            <Flag
              active={dbFlags.phone_mobile_valid === 0}
              warn={true}
              label={dbFlags.phone_mobile_valid === 1 ? "Phone Verified" : "No Phone Registered"}
            />
            <Flag
              active={dbFlags.prev_address_months_count_was_missing === 1}
              warn={true}
              label={dbFlags.prev_address_months_count_was_missing === 0 ? "Address on File" : "No Address on File"}
            />
            {/* ← FIXED: active on MISMATCH (similarity === 0), warn on mismatch */}
            <Flag
              active={dbFlags.name_email_similarity === 0}
              warn={true}
              label={dbFlags.name_email_similarity === 1 ? "Name Matches Email" : "Name/Email Mismatch"}
            />
          </div>

          <div className="user-flag-row">
            <label className="checkbox-label user-flag">
              <input
                type="checkbox"
                checked={form.foreign_request === 1}
                onChange={(e) =>
                  setForm((p) => ({ ...p, foreign_request: e.target.checked ? 1 : 0 }))
                }
              />
              <span>🌍 Foreign Transaction</span>
              <span className="user-badge">You decide</span>
            </label>
          </div>
        </div>

        <button type="submit" className="submit-btn" disabled={loading || !velocityReady}>
          {loading ? "🔍 Checking fraud..." : "🔒 Submit Transaction"}
        </button>
      </form>

      {/* ── OTP Box ── */}
      {showOtpInput && (
        <div className="otp-box">
          <h3>📧 Enter OTP</h3>
          <p>Sent to <strong>{user?.email}</strong></p>
          <div className="otp-row">
            <input
              type="text" placeholder="6-digit OTP" maxLength={6}
              value={otp}
              onChange={(e) => { setOtp(e.target.value); setOtpError(""); }}
              className="otp-input"
            />
            <button
              onClick={handleVerifyOtp}
              disabled={loading || otp.length !== 6}
              className="verify-btn"
            >
              {loading ? "Verifying..." : "Verify"}
            </button>
          </div>
          {otpError && <p className="otp-error">{otpError}</p>}
          <button onClick={reset} className="cancel-link">Cancel</button>
        </div>
      )}

      {/* ── Result Box ── */}
      {result && !txnDone && !showOtpInput && (
        <div className={`result-box ${result.status.toLowerCase()}`}>
          <p className="result-status">
            {result.status === "SUCCESS" ? "✅ Transaction Safe" :
             result.status === "VERIFY"  ? "⚠️ Verification Required" :
                                           "🚫 Transaction Blocked"}
          </p>
          <p>Fraud Probability: <strong>{(result.probability * 100).toFixed(2)}%</strong></p>
          {result.flags?.length > 0 && (
            <ul className="flag-list">
              {result.flags.map((f, i) => <li key={i}>⚠️ {f}</li>)}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}