import { test } from "node:test";
import assert from "node:assert/strict";
import {
  roundTo,
  formatPercent,
  formatDecimalOdds,
  formatAmericanOdds,
  formatLine,
  formatCurrency,
} from "../../public/asian-odds-calculator/lib/formatting.js";

test("roundTo avoids floating-point artifacts", () => {
  assert.equal(roundTo(73.68421052631578, 2), 73.68);
  assert.equal(roundTo(0.1 + 0.2, 2), 0.3);
});

test("formatPercent", () => {
  assert.equal(formatPercent(0.7368421053), "73.68%");
  assert.equal(formatPercent(0), "0.00%");
  assert.equal(formatPercent(1), "100.00%");
});

test("formatDecimalOdds", () => {
  assert.equal(formatDecimalOdds(1.5394736842), "1.539");
  assert.equal(formatDecimalOdds(2), "2.000");
});

test("formatAmericanOdds — leading plus for positive, no double sign for negative", () => {
  assert.equal(formatAmericanOdds(105), "+105");
  assert.equal(formatAmericanOdds(-185.4), "-185");
  assert.equal(formatAmericanOdds(-280), "-280");
});

test("formatLine", () => {
  assert.equal(formatLine(1.5), "1.50");
  assert.equal(formatLine(-2.25), "-2.25");
});

test("formatCurrency", () => {
  assert.equal(formatCurrency(36.17224880382775), "$36.17");
  assert.equal(formatCurrency(0), "$0.00");
});
