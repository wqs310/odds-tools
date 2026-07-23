import { test } from "node:test";
import assert from "node:assert/strict";
import {
  formatFairOdds,
  formatPercent,
  formatSignedPercentagePoints,
  roundTo,
} from "../../public/no-vig-calculator/lib/formatting.js";

test("roundTo rounds numbers to the requested decimals", () => {
  assert.equal(roundTo(1.23456, 2), 1.23);
  assert.equal(roundTo(1.23556, 2), 1.24);
});

test("formatPercent rounds probabilities to 2 decimals", () => {
  assert.equal(formatPercent(0.533816), "53.38%");
  assert.equal(formatPercent(1), "100.00%");
  assert.equal(formatPercent(0), "0.00%");
});

test("formatFairOdds rounds decimal fair odds to 3 decimals", () => {
  assert.equal(formatFairOdds(1.873304), "1.873");
  assert.equal(formatFairOdds(2), "2.000");
});

test("formatSignedPercentagePoints includes sign and pp suffix", () => {
  assert.equal(formatSignedPercentagePoints(0.7803), "+0.78 pp");
  assert.equal(formatSignedPercentagePoints(0), "+0.00 pp");
  assert.equal(formatSignedPercentagePoints(-11.2197), "-11.22 pp");
});
