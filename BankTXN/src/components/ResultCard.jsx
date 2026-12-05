import "./ResultCard.css";

const ResultCard = ({ result }) => {
  if (!result) return null;

  if (result.status === "BLOCKED") {
    return (
      <div className="blocked">
        🚫 Transaction Blocked <br />
        Risk: {result.probability?.toFixed(4)}
      </div>
    );
  }

  if (result.status === "VERIFY") {
    return (
      <div className="verify">
        ⚠️ Verification Required
      </div>
    );
  }

  if (result.status === "SUCCESS") {
    return (
      <div className="success">
        ✅ Transaction Successful
      </div>
    );
  }

  return null;
};

export default ResultCard;