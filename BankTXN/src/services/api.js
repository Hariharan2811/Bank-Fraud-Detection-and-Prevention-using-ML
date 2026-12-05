const BASE_URL = "http://localhost:8000";

// common response handler
const handleResponse = async (response) => {
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || "API Error");
  }
  return response.json();
};

// timeout wrapper (prevents hanging)
const fetchWithTimeout = (url, options, timeout = 8000) => {
  return Promise.race([
    fetch(url, options),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Request timeout")), timeout)
    ),
  ]);
};

export const fraudAPI = {
  // 🔍 Predict Fraud
  predict: async (transactionData) => {  // ← removed separate customerEmail arg
    console.log("Sending transaction payload:", transactionData);
    const response = await fetchWithTimeout(`${BASE_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(transactionData),  // ← send as-is, customer_email already inside
    });

    const res = await handleResponse(response);
    console.log("Predict response:", res);
    return res;
  },

  // 🔐 Verify OTP
  verifyOTP: async (email, otp) => {
    console.log("Verifying OTP for email:", email, "OTP:", otp);
    const response = await fetchWithTimeout(`${BASE_URL}/verify-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp }),
    });

    const res = await handleResponse(response);
    console.log("OTP verify response:", res);
    return res;
  },

  // ❤️ Health Check
  health: async () => {
    try {
      const response = await fetchWithTimeout(`${BASE_URL}/health`, {
        method: "GET",
      });
      return handleResponse(response);
    } catch {
      return { status: "offline" };
    }
  },
};