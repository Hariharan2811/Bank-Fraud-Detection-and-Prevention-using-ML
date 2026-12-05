import { useState } from "react";
import "./OTPBox.css";

const OTPBox = ({ email, onVerify }) => {
  const [otp, setOtp] = useState("");

  return (
    <div className="otp-container">
      <h3>🔐 OTP Verification</h3>

      <input
        type="text"
        placeholder="Enter OTP"
        value={otp}
        onChange={(e) => setOtp(e.target.value)}
      />

      <button onClick={() => onVerify(email, otp)}>
        Verify OTP
      </button>
    </div>
  );
};

export default OTPBox;