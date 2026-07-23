import { test } from "node:test";
import assert from "node:assert/strict";
import {
  allOddsValid,
  validateAllOdds,
  validateDecimalOdds,
  validateProbabilityRange,
} from "../../public/no-vig-calculator/lib/validation.js";

test("validateDecimalOdds accepts finite decimal odds greater than 1", () => {
  assert.deepEqual(validateDecimalOdds(1.01), { valid: true, message: "OK" });
  assert.deepEqual(validateDecimalOdds(2.5), { valid: true, message: "OK" });
});

test("validateDecimalOdds rejects blank, NaN, Infinity, <= 1, and negative values without throwing", () => {
  const invalidValues = [undefined, null, NaN, Infinity, -Infinity, 1, 0.99, 0, -2];

  for (const value of invalidValues) {
    assert.doesNotThrow(() => validateDecimalOdds(value));
    const result = validateDecimalOdds(value);
    assert.equal(result.valid, false);
    assert.equal(typeof result.message, "string");
    assert.notEqual(result.message.length, 0);
  }
});

test("validateAllOdds validates every odds value", () => {
  assert.deepEqual(validateAllOdds([1.76, 3.5]).map((r) => r.valid), [true, true]);
  assert.deepEqual(validateAllOdds([1.76, 1]).map((r) => r.valid), [true, false]);
});

test("allOddsValid requires at least two valid odds results", () => {
  assert.equal(allOddsValid(validateAllOdds([1.76, 3.5])), true);
  assert.equal(allOddsValid(validateAllOdds([1.76, 1])), false);
  assert.equal(allOddsValid([{ valid: true, message: "OK" }]), false);
  assert.equal(allOddsValid([]), false);
});

test("validateProbabilityRange rejects a missing or stale outcome", () => {
  assert.equal(validateProbabilityRange({
    outcomeKey: "",
    outcomeExists: false,
    minimumPercent: 19,
    maximumPercent: 31,
  }).valid, false);

  const stale = validateProbabilityRange({
    outcomeKey: "away",
    outcomeExists: false,
    minimumPercent: 19,
    maximumPercent: 31,
  });
  assert.equal(stale.valid, false);
  assert.match(stale.message, /Select an outcome/);
});

test("validateProbabilityRange rejects non-finite and out-of-bounds percentages", () => {
  assert.equal(validateProbabilityRange({
    outcomeKey: "away",
    outcomeExists: true,
    minimumPercent: NaN,
    maximumPercent: 31,
  }).valid, false);

  assert.equal(validateProbabilityRange({
    outcomeKey: "away",
    outcomeExists: true,
    minimumPercent: -1,
    maximumPercent: 31,
  }).valid, false);

  assert.equal(validateProbabilityRange({
    outcomeKey: "away",
    outcomeExists: true,
    minimumPercent: 19,
    maximumPercent: 101,
  }).valid, false);
});

test("validateProbabilityRange rejects minimum greater than maximum", () => {
  const result = validateProbabilityRange({
    outcomeKey: "away",
    outcomeExists: true,
    minimumPercent: 31,
    maximumPercent: 19,
  });
  assert.equal(result.valid, false);
  assert.match(result.message, /Minimum/);
});

test("validateProbabilityRange accepts inclusive valid boundaries", () => {
  assert.deepEqual(validateProbabilityRange({
    outcomeKey: "away",
    outcomeExists: true,
    minimumPercent: 0,
    maximumPercent: 100,
  }), { valid: true, message: "OK" });

  assert.deepEqual(validateProbabilityRange({
    outcomeKey: "home",
    outcomeExists: true,
    minimumPercent: 19,
    maximumPercent: 19,
  }), { valid: true, message: "OK" });
});
