import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calculateNoVig,
  classifyProbabilityRange,
} from "../../public/no-vig-calculator/lib/calculations.js";

function approx(actual, expected, epsilon = 1e-6) {
  assert.ok(
    Math.abs(actual - expected) < epsilon,
    `expected ${actual} to be within ${epsilon} of ${expected}`,
  );
}

// 1. Three-way calculation using the spec's worked example: 1.76 / 3.50 / 4.75
test("calculateNoVig — three-way worked example (1.76 / 3.50 / 4.75)", () => {
  const result = calculateNoVig([1.76, 3.5, 4.75]);

  approx(result.impliedProbabilities[0], 0.568181818, 1e-8);
  approx(result.impliedProbabilities[1], 0.285714286, 1e-8);
  approx(result.impliedProbabilities[2], 0.210526316, 1e-8);

  approx(result.totalImpliedProbability, 1.064422419, 1e-6);
  approx(result.overround, 0.064422419, 1e-6);

  approx(result.noVigProbabilities[0], 0.533816, 1e-4);
  approx(result.noVigProbabilities[1], 0.268381, 1e-4);
  approx(result.noVigProbabilities[2], 0.197803, 1e-4);
});

// 2. Two-way calculation using 1.91 / 1.91
test("calculateNoVig — two-way equal odds (1.91 / 1.91)", () => {
  const result = calculateNoVig([1.91, 1.91]);

  approx(result.impliedProbabilities[0], 1 / 1.91, 1e-9);
  approx(result.impliedProbabilities[1], 1 / 1.91, 1e-9);
  // Equal odds on both sides must no-vig to an exact 50/50 split.
  approx(result.noVigProbabilities[0], 0.5, 1e-9);
  approx(result.noVigProbabilities[1], 0.5, 1e-9);
  approx(result.fairOdds[0], 2, 1e-9);
  approx(result.fairOdds[1], 2, 1e-9);
});

// 3. No-vig probabilities sum to approximately 1.0
test("calculateNoVig — no-vig probabilities always sum to ~1.0", () => {
  for (const odds of [[1.76, 3.5, 4.75], [1.91, 1.91], [1.01, 50], [2.5, 2.5, 2.5]]) {
    const result = calculateNoVig(odds);
    const sum = result.noVigProbabilities.reduce((a, b) => a + b, 0);
    approx(sum, 1.0, 1e-9);
  }
});

// 4. Fair odds are the inverse of no-vig probabilities
test("calculateNoVig — fair odds are the inverse of no-vig probabilities", () => {
  const result = calculateNoVig([1.76, 3.5, 4.75]);
  result.noVigProbabilities.forEach((probability, i) => {
    approx(result.fairOdds[i], 1 / probability, 1e-9);
  });
});

// 5. Overround is calculated correctly
test("calculateNoVig — overround equals totalImpliedProbability - 1", () => {
  const result = calculateNoVig([1.76, 3.5, 4.75]);
  approx(result.overround, result.totalImpliedProbability - 1, 1e-12);

  // A market priced at exactly fair odds (no vig) has zero overround.
  const fair = calculateNoVig([2, 2]);
  approx(fair.overround, 0, 1e-9);
});

// 6. Invalid odds are rejected
test("calculateNoVig — rejects invalid odds", () => {
  assert.throws(() => calculateNoVig([1.5])); // fewer than two outcomes
  assert.throws(() => calculateNoVig("not-an-array"));
  assert.throws(() => calculateNoVig([1.5, 1])); // exactly 1.00
  assert.throws(() => calculateNoVig([1.5, 0.9])); // <= 1.00
  assert.throws(() => calculateNoVig([1.5, -2])); // negative
  assert.throws(() => calculateNoVig([1.5, NaN]));
  assert.throws(() => calculateNoVig([1.5, Infinity]));
  assert.throws(() => calculateNoVig([1.5, undefined]));
});

// 7. Range classification is inclusive
test("classifyProbabilityRange — inclusive boundaries", () => {
  // Exactly at the minimum boundary.
  const atMin = classifyProbabilityRange(0.19, 19, 31);
  assert.equal(atMin.withinRange, true);

  // Exactly at the maximum boundary.
  const atMax = classifyProbabilityRange(0.31, 19, 31);
  assert.equal(atMax.withinRange, true);

  // Just outside on either side.
  assert.equal(classifyProbabilityRange(0.1899, 19, 31).withinRange, false);
  assert.equal(classifyProbabilityRange(0.3101, 19, 31).withinRange, false);
});

test("classifyProbabilityRange — worked example from spec (Away @ 19.78%)", () => {
  const result = classifyProbabilityRange(0.197803, 19, 31);
  approx(result.probabilityPercent, 19.7803, 1e-3);
  assert.equal(result.withinRange, true);
  approx(result.distanceFromMinPercent, 0.7803, 1e-3);
  approx(result.distanceFromMaxPercent, -11.2197, 1e-3);
});

// 8. Minimum greater than maximum is rejected
test("classifyProbabilityRange — rejects minimum > maximum", () => {
  assert.throws(() => classifyProbabilityRange(0.5, 60, 40));
});

test("classifyProbabilityRange — rejects out-of-bounds percentages", () => {
  assert.throws(() => classifyProbabilityRange(0.5, -5, 50));
  assert.throws(() => classifyProbabilityRange(0.5, 10, 150));
  assert.throws(() => classifyProbabilityRange(0.5, NaN, 50));
});
