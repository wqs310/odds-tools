import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_STATE,
  parseStateFromSearchParams,
  buildSearchParams,
} from "../../public/asian-odds-calculator/lib/url-state.js";

test("parseStateFromSearchParams — full valid query string", () => {
  const params = new URLSearchParams(
    "easyLine=1.5&easyOdds=-280&hardLine=2.5&hardOdds=105&format=american&stake=100&target=integer",
  );
  const state = parseStateFromSearchParams(params);
  assert.deepEqual(state, {
    easierLine: 1.5,
    easierOdds: -280,
    harderLine: 2.5,
    harderOdds: 105,
    oddsFormat: "american",
    totalStake: 100,
    selectedTarget: "integer",
  });
});

test("parseStateFromSearchParams — empty params falls back to defaults", () => {
  const state = parseStateFromSearchParams(new URLSearchParams(""));
  assert.deepEqual(state, DEFAULT_STATE);
});

test("parseStateFromSearchParams — malformed params fall back to defaults", () => {
  const params = new URLSearchParams(
    "easyLine=notanumber&format=bogus&stake=-5&target=nope",
  );
  const state = parseStateFromSearchParams(params);
  assert.equal(state.easierLine, DEFAULT_STATE.easierLine);
  assert.equal(state.oddsFormat, DEFAULT_STATE.oddsFormat);
  assert.equal(state.totalStake, DEFAULT_STATE.totalStake);
  assert.equal(state.selectedTarget, DEFAULT_STATE.selectedTarget);
});

test("buildSearchParams — round-trips through parseStateFromSearchParams", () => {
  const original = {
    easierLine: -1.5,
    easierOdds: 1.8,
    harderLine: -0.5,
    harderOdds: 2.2,
    oddsFormat: "decimal",
    totalStake: 250,
    selectedTarget: "harder-quarter",
  };
  const params = buildSearchParams(original);
  const roundTripped = parseStateFromSearchParams(params);
  assert.deepEqual(roundTripped, original);
});
