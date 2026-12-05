import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { fraudAPI } from "../services/api";

export default function OTP() {
  const [otp, setOtp] = useState("");
  const navigate = useNavigate();

  const handleVerify = async () => {
    try {
      const res = await fraudAPI.verifyOTP({ email: localStorage.getItem("userEmail"), otp });
      if (res.status === "SUCCESS") {
        alert("✅ OTP Verified!");
        navigate("/success");
      } else {
        alert("❌ OTP Invalid!");
      }
    } catch (err) {
      console.error(err);
      alert("Verification failed.");
    }
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>Enter OTP</h2>
      <input type="text" value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="Enter OTP" />
      <button onClick={handleVerify}>Verify</button>
    </div>
  );
}