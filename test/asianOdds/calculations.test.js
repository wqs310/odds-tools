import { test } from "node:test";
import assert from "node:assert/strict";
import {
  americanToDecimal,
  decimalToAmerican,
  impliedProbability,
  computeTargetLines,
  computeWeights,
  computeSyntheticResults,
} from "../../public/asian-odds-calculator/lib/calculations.js";

function approx(actual, expected, epsilon = 1e-6) {
  assert.ok(
    Math.abs(actual - expected) < epsilon,
    `expected ${actual} to be within ${epsilon} of ${expected}`,
  );
}

test("americanToDecimal — negative odds", () => {
  approx(americanToDecimal(-280), 1.357142857, 1e-9);
});

test("americanToDecimal — positive odds", () => {
  assert.equal(americanToDecimal(105), 2.05);
});

test("decimalToAmerican — below 2.0", () => {
  approx(decimalToAmerican(1.357142857), -280, 1e-3);
});

test("decimalToAmerican — at/above 2.0", () => {
  // Full internal precision may carry float noise (e.g. 104.99999999999999);
  // rounding to the nearest whole number is a display-layer concern (formatting.js).
  approx(decimalToAmerican(2.05), 105, 1e-9);
  assert.equal(Math.round(decimalToAmerican(2.05)), 105);
});

test("impliedProbability", () => {
  approx(impliedProbability(2), 0.5, 1e-9);
});

test("computeTargetLines — worked example (E=1.5, H=2.5)", () => {
  const lines = computeTargetLines(1.5, 2.5);
  assert.deepEqual(lines, {
    "easier-half": 1.5,
    "easier-quarter": 1.75,
    integer: 2,
    "harder-quarter": 2.25,
    "harder-half": 2.5,
  });
});

test("computeTargetLines — harder line numerically smaller (Under-style market)", () => {
  const lines = computeTargetLines(2.5, 1.5);
  assert.deepEqual(lines, {
    "easier-half": 2.5,
    "easier-quarter": 2.25,
    integer: 2,
    "harder-quarter": 1.75,
    "harder-half": 1.5,
  });
});

// Full worked example from the task spec:
// easier line 1.5 @ -280, harder line 2.5 @ +105, stake 100
const dE = americanToDecimal(-280);
const dH = americanToDecimal(105);

test("computeWeights — easier-half", () => {
  const { easierWeight, harderWeight } = computeWeights("easier-half", dE, dH);
  assert.equal(easierWeight, 1);
  assert.equal(harderWeight, 0);
});

test("computeWeights — easier-quarter", () => {
  const { easierWeight, harderWeight } = computeWeights("easier-quarter", dE, dH);
  approx(easierWeight, 0.8951781971, 1e-9);
  approx(harderWeight, 0.1048218029, 1e-9);
});

test("computeWeights — integer", () => {
  const { easierWeight, harderWeight } = computeWeights("integer", dE, dH);
  approx(easierWeight, 0.7368421053, 1e-9);
  approx(harderWeight, 0.2631578947, 1e-9);
});

test("computeWeights — harder-quarter", () => {
  const { easierWeight, harderWeight } = computeWeights("harder-quarter", dE, dH);
  approx(easierWeight, 0.3684210526, 1e-9);
  approx(harderWeight, 0.6315789474, 1e-9);
});

test("computeWeights — harder-half", () => {
  const { easierWeight, harderWeight } = computeWeights("harder-half", dE, dH);
  assert.equal(easierWeight, 0);
  assert.equal(harderWeight, 1);
});

test("computeSyntheticResults — full worked example matches spec", () => {
  const results = computeSyntheticResults({
    easierLine: 1.5,
    harderLine: 2.5,
    easierDecimalOdds: dE,
    harderDecimalOdds: dH,
    totalStake: 100,
  });

  const [easierHalf, easierQuarter, integer, harderQuarter, harderHalf] = results;

  approx(easierHalf.syntheticDecimalOdds, 1.357142857, 1e-9);
  assert.equal(Math.round(easierHalf.syntheticAmericanOdds), -280);

  approx(easierQuarter.syntheticDecimalOdds, 1.4297693920, 1e-9);
  assert.equal(Math.round(easierQuarter.syntheticAmericanOdds), -233);

  approx(integer.syntheticDecimalOdds, 1.5394736842, 1e-9);
  assert.equal(Math.round(integer.syntheticAmericanOdds), -185);

  approx(harderQuarter.syntheticDecimalOdds, 1.7947368421, 1e-9);
  assert.equal(Math.round(harderQuarter.syntheticAmericanOdds), -126);

  approx(harderHalf.syntheticDecimalOdds, 2.05, 1e-9);
  assert.equal(Math.round(harderHalf.syntheticAmericanOdds), 105);

  // Stake split sanity: every row's easier+harder stake should sum to total stake.
  for (const r of results) {
    approx(r.easierStake + r.harderStake, 100, 1e-9);
    assert.ok(r.weightsValid);
  }
});

test("computeSyntheticResults — zero stake yields zero-dollar legs but valid weights", () => {
  const results = computeSyntheticResults({
    easierLine: 1.5,
    harderLine: 2.5,
    easierDecimalOdds: dE,
    harderDecimalOdds: dH,
    totalStake: 0,
  });
  for (const r of results) {
    assert.equal(r.easierStake, 0);
    assert.equal(r.harderStake, 0);
    assert.ok(r.weightsValid);
  }
});

test("computeSyntheticResults — very large stake scales linearly", () => {
  const results = computeSyntheticResults({
    easierLine: 1.5,
    harderLine: 2.5,
    easierDecimalOdds: dE,
    harderDecimalOdds: dH,
    totalStake: 1_000_000,
  });
  const integer = results.find((r) => r.targetType === "integer");
  approx(integer.easierStake, 736842.1053, 1e-2);
  approx(integer.harderStake, 263157.8947, 1e-2);
});

test("computeSyntheticResults — negative-numbered lines (handicap market)", () => {
  const results = computeSyntheticResults({
    easierLine: -1.5,
    harderLine: -0.5,
    easierDecimalOdds: dE,
    harderDecimalOdds: dH,
    totalStake: 100,
  });
  const lines = results.map((r) => r.targetLine);
  assert.deepEqual(lines, [-1.5, -1.25, -1, -0.75, -0.5]);
});

test('published Over 1.75 example replicates half-win/half-push settlement', () => {
  const result = computeSyntheticResults({easierLine:1.5, harderLine:2.5, easierDecimalOdds:1.8, harderDecimalOdds:5, totalStake:100})
    .find(row => row.targetType === 'easier-quarter');
  approx(result.targetLine, 1.75);
  approx(result.easierWeight, 15/17);
  approx(result.harderWeight, 2/17);
  approx(result.easierStake, 88.2352941176);
  approx(result.harderStake, 11.7647058824);
  approx(result.syntheticDecimalOdds, 37/17);
  approx(result.easierStake * 1.8, 50 * result.syntheticDecimalOdds + 50);
});
