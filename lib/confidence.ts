// Pure confidence rules, kept separate from llm.ts (which imports the OpenAI SDK) so the
// browser can run the exact same function, e.g. the playground on the Help page.

export type Verdict = "PASS" | "FAIL" | "UNKNOWN";

// Code-enforced backstop for the calibration rules in JUDGE_SYSTEM_PROMPT — those are instructions
// the model can still ignore on any given call. This runs regardless of what the model actually did.
export function applyConfidenceGuardrails(
  verdict: Verdict,
  rawConfidence: number,
  citationVerified: boolean,
  checkable: number,
  total: number
): number {
  let confidence = Math.round(Math.max(0, Math.min(100, rawConfidence)));
  if (verdict === "UNKNOWN") confidence = Math.min(confidence, 40);
  if (!citationVerified) confidence = Math.min(confidence, 50);
  // Low overall coverage only suppresses confidence for PASS, which needs most applicable criteria
  // confirmed met. A FAIL needs only one verified, stated conflict — the other criteria become
  // irrelevant once disqualified, so their being unchecked shouldn't cap confidence in the FAIL.
  if (verdict === "PASS" && total > 0 && checkable / total < 0.5) confidence = Math.min(confidence, 50);
  return confidence;
}
