export interface FraudRiskInput {
  amount: number;
  itemCount: number;
  paymentMethod: string;
  recentOrdersCount24h: number;
  failedOrdersCount: number;
  accountAgeDays: number;
}

export interface FraudRiskResult {
  riskScore: number;
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  reasons: string[];
}

/**
 * Explainable demonstration risk indicator based on simple order heuristics.
 * Clearly for demo purposes only — not a production fraud detection system.
 */
export function evaluateDemoFraudRisk(input: FraudRiskInput): FraudRiskResult {
  let score = 10;
  const reasons: string[] = [];

  if (input.amount >= 25000) {
    score += 30;
    reasons.push("High order value (>= Rs 25,000)");
  } else if (input.amount >= 10000) {
    score += 15;
    reasons.push("Elevated order value (>= Rs 10,000)");
  }

  if (input.itemCount >= 10) {
    score += 15;
    reasons.push("Unusually large basket quantity (>= 10 units)");
  }

  if (input.recentOrdersCount24h >= 3) {
    score += 25;
    reasons.push("Multiple orders placed within 24 hours");
  }

  if (input.failedOrdersCount >= 2) {
    score += 20;
    reasons.push("Prior failed payment attempts on account");
  }

  if (input.accountAgeDays < 1 && input.amount >= 5000) {
    score += 15;
    reasons.push("New account placing high-value order");
  }

  if (input.paymentMethod === "COD" && input.amount >= 15000) {
    score += 10;
    reasons.push("High-value Cash on Delivery order");
  }

  if (reasons.length === 0) {
    reasons.push("Normal order velocity, amount, and account profile");
  }

  const boundedScore = Math.min(100, Math.max(0, score));
  const riskLevel: "LOW" | "MEDIUM" | "HIGH" =
    boundedScore >= 65 ? "HIGH" : boundedScore >= 35 ? "MEDIUM" : "LOW";

  return {
    riskScore: boundedScore,
    riskLevel,
    reasons,
  };
}
