import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MARKET_DEFINITIONS,
  MARKET_TYPES,
  getExampleOddsForMarket,
  getOutcomesForMarket,
  resolveOutcomeForMarket,
} from "../../public/no-vig-calculator/lib/markets.js";

test("market definitions expose supported market types", () => {
  assert.deepEqual(MARKET_TYPES, ["1x2", "two-way"]);
  assert.equal(MARKET_DEFINITIONS["1x2"].label, "1X2 (three outcomes)");
  assert.equal(MARKET_DEFINITIONS["two-way"].label, "Two-way (two outcomes)");
});

test("getOutcomesForMarket returns outcomes for each supported market", () => {
  assert.deepEqual(getOutcomesForMarket("1x2"), [
    { key: "home", label: "Home" },
    { key: "draw", label: "Draw" },
    { key: "away", label: "Away" },
  ]);

  assert.deepEqual(getOutcomesForMarket("two-way"), [
    { key: "sideA", label: "Side A" },
    { key: "sideB", label: "Side B" },
  ]);
});

test("getExampleOddsForMarket returns example odds copies for each supported market", () => {
  const threeWay = getExampleOddsForMarket("1x2");
  assert.deepEqual(threeWay, [1.76, 3.5, 4.75]);

  threeWay[0] = 99;
  assert.deepEqual(getExampleOddsForMarket("1x2"), [1.76, 3.5, 4.75]);

  assert.deepEqual(getExampleOddsForMarket("two-way"), [1.91, 1.91]);
});

test("market helpers throw on unknown market type", () => {
  assert.throws(() => getOutcomesForMarket("unknown"), /Unknown market type/);
  assert.throws(() => getExampleOddsForMarket("unknown"), /Unknown market type/);
  assert.throws(() => resolveOutcomeForMarket("unknown", "home"), /Unknown market type/);
});

test("resolveOutcomeForMarket keeps a still-valid outcome", () => {
  assert.equal(resolveOutcomeForMarket("1x2", "away"), "away");
  assert.equal(resolveOutcomeForMarket("two-way", "sideB"), "sideB");
});

test("resolveOutcomeForMarket falls back to the new market's first outcome", () => {
  assert.equal(resolveOutcomeForMarket("two-way", "away"), "sideA");
  assert.equal(resolveOutcomeForMarket("1x2", "sideA"), "home");
  assert.equal(resolveOutcomeForMarket("1x2", null), "home");
  assert.equal(resolveOutcomeForMarket("two-way", undefined), "sideA");
});
