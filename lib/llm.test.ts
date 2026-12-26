import { describe, expect, it } from "vitest";
import { applyConfidenceGuardrails, isCitationVerified } from "./llm";

// Shortened from a real ClinicalTrials.gov eligibility block, keeping its formatting quirks
// (bullets, mixed case, line breaks) because those are what normalizeForMatch has to handle.
const ELIGIBILITY = `Inclusion Criteria:

* Age 18 years or older
* Histologically confirmed Stage IV non-small cell lung cancer
* ECOG performance status of 0 or 1

Exclusion Criteria:

* Prior treatment with an anti-PD-1 or anti-PD-L1 antibody
* Active brain metastases`;

describe("isCitationVerified", () => {
  it("accepts an exact quote from the criteria", () => {
    expect(isCitationVerified("Active brain metastases", ELIGIBILITY)).toBe(true);
  });
  
  it("ignores case differences", () => {
    expect(isCitationVerified("age 18 YEARS or older", ELIGIBILITY)).toBe(true);
  });

  it("ignores bullet markers and extra whitespace", () => {
    expect(isCitationVerified("*   ECOG performance status   of 0 or 1", ELIGIBILITY)).toBe(true);
  });

  it("accepts a quote that spans a line break in the source", () => {
    expect(isCitationVerified("or older Histologically confirmed", ELIGIBILITY)).toBe(true);
  });

  it("rejects a criterion that is not in the trial text (hallucinated citation)", () => {
    expect(isCitationVerified("Must have no history of diabetes", ELIGIBILITY)).toBe(false);
  });

  it("rejects a paraphrase, even when it means the same thing", () => {
    // By design: a false negative is acceptable here, a false positive is not.
    expect(isCitationVerified("Patients must be at least 18", ELIGIBILITY)).toBe(false);
  });

  it("rejects an empty or whitespace-only citation", () => {
    expect(isCitationVerified("", ELIGIBILITY)).toBe(false);
    expect(isCitationVerified("   \n  ", ELIGIBILITY)).toBe(false);
  });

  it("rejects a citation made only of bullet characters", () => {
    expect(isCitationVerified("* - •", ELIGIBILITY)).toBe(false);
  });

  it("rejects any citation when the trial has no eligibility text", () => {
    expect(isCitationVerified("Age 18 years or older", "")).toBe(false);
  });
});

describe("applyConfidenceGuardrails", () => {
  // Arguments: (verdict, rawConfidence, citationVerified, checkable, total)

  it("leaves a well-supported PASS alone", () => {
    expect(applyConfidenceGuardrails("PASS", 90, true, 8, 10)).toBe(90);
  });

  it("clamps confidence into the 0-100 range and rounds it", () => {
    expect(applyConfidenceGuardrails("PASS", 140, true, 10, 10)).toBe(100);
    expect(applyConfidenceGuardrails("FAIL", -20, true, 10, 10)).toBe(0);
    expect(applyConfidenceGuardrails("PASS", 72.6, true, 10, 10)).toBe(73);
  });

  it("caps UNKNOWN verdicts at 40", () => {
    expect(applyConfidenceGuardrails("UNKNOWN", 95, true, 10, 10)).toBe(40);
    expect(applyConfidenceGuardrails("UNKNOWN", 30, true, 10, 10)).toBe(30);
  });

  it("caps any verdict at 50 when the primary citation can't be verified", () => {
    expect(applyConfidenceGuardrails("PASS", 95, false, 10, 10)).toBe(50);
    expect(applyConfidenceGuardrails("FAIL", 95, false, 10, 10)).toBe(50);
  });

  it("applies the stricter cap when UNKNOWN and unverified overlap", () => {
    expect(applyConfidenceGuardrails("UNKNOWN", 95, false, 10, 10)).toBe(40);
  });

  it("caps a PASS at 50 when fewer than half the criteria could be checked", () => {
    expect(applyConfidenceGuardrails("PASS", 95, true, 4, 10)).toBe(50);
  });

  it("does not apply the coverage cap at exactly half coverage", () => {
    expect(applyConfidenceGuardrails("PASS", 95, true, 5, 10)).toBe(95);
  });

  it("does not apply the coverage cap to a FAIL", () => {
    // One verified disqualifier is enough for a FAIL, so unchecked criteria don't matter.
    expect(applyConfidenceGuardrails("FAIL", 95, true, 1, 10)).toBe(95);
  });

  it("does not divide by zero when there are no criteria", () => {
    expect(applyConfidenceGuardrails("PASS", 80, true, 0, 0)).toBe(80);
  });
});
