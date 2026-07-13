// Parsing/serializing calculator state to and from URL query parameters.
// Pure functions operating on URLSearchParams — no window/location access,
// so the same code is testable in Node and usable in the browser.

import { TARGET_TYPES } from "./calculations.js";

export const DEFAULT_STATE = Object.freeze({
  easierLine: 1.5,
  easierOdds: -280,
  harderLine: 2.5,
  harderOdds: 105,
  oddsFormat: "american",
  totalStake: 100,
  selectedTarget: "integer",
});

const TARGET_PARAM_TO_TYPE = {
  "easier-half": "easier-half",
  "easier-quarter": "easier-quarter",
  integer: "integer",
  "harder-quarter": "harder-quarter",
  "harder-half": "harder-half",
};

/**
 * Reads a numeric query param, returning undefined if absent, empty, or
 * not a finite number. Note: Number(null) and Number("") both evaluate to
 * 0, which is a valid finite number — so absent params must be checked
 * explicitly before the Number() conversion, not after.
 * @param {URLSearchParams} searchParams
 * @param {string} key
 * @returns {number | undefined}
 */
function readNumberParam(searchParams, key) {
  const raw = searchParams.get(key);
  if (raw === null || raw === "") return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
}

/**
 * Parses calculator state from URLSearchParams. Any missing or invalid
 * parameter falls back to its default — the calculator must work with
 * absent or malformed query strings.
 * @param {URLSearchParams} searchParams
 * @returns {typeof DEFAULT_STATE}
 */
export function parseStateFromSearchParams(searchParams) {
  const state = { ...DEFAULT_STATE };

  const easierLine = readNumberParam(searchParams, "easyLine");
  if (easierLine !== undefined) state.easierLine = easierLine;

  const easierOdds = readNumberParam(searchParams, "easyOdds");
  if (easierOdds !== undefined) state.easierOdds = easierOdds;

  const harderLine = readNumberParam(searchParams, "hardLine");
  if (harderLine !== undefined) state.harderLine = harderLine;

  const harderOdds = readNumberParam(searchParams, "hardOdds");
  if (harderOdds !== undefined) state.harderOdds = harderOdds;

  const format = searchParams.get("format");
  if (format === "american" || format === "decimal") state.oddsFormat = format;

  const stake = readNumberParam(searchParams, "stake");
  if (stake !== undefined && stake >= 0) state.totalStake = stake;

  const target = searchParams.get("target");
  if (target && TARGET_PARAM_TO_TYPE[target]) state.selectedTarget = TARGET_PARAM_TO_TYPE[target];

  return state;
}

/**
 * Serializes calculator state into URLSearchParams for bookmarking/sharing.
 * @param {typeof DEFAULT_STATE} state
 * @returns {URLSearchParams}
 */
export function buildSearchParams(state) {
  const params = new URLSearchParams();
  params.set("easyLine", String(state.easierLine));
  params.set("easyOdds", String(state.easierOdds));
  params.set("hardLine", String(state.harderLine));
  params.set("hardOdds", String(state.harderOdds));
  params.set("format", state.oddsFormat);
  params.set("stake", String(state.totalStake));
  params.set("target", state.selectedTarget);
  return params;
}

export { TARGET_TYPES };
