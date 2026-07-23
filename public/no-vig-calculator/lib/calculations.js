// Pure calculation functions for the No-Vig Probability Calculator.
// No DOM access here — this module is imported directly by both the
// browser page (app.js) and the Node test suite (test/noVig/*).
//
// V1 supports a single method (proportional normalization) and a single
// odds format (decimal). Both are represented explicitly as string tags
// so additional methods/formats can be added later without changing the
// shape callers rely on.

/** @typedef {"proportional"} NoVigMethod */

export const NO_VIG_METHOD = "proportional";

/**
 * @typedef {Object} NoVigResult
 * @property {number[]} impliedProbabilities raw 1/decimalOdds per outcome, full precision
 * @property {number[]} noVigProbabilities proportional no-vig probabilities per outcome, full precision
 * @property {number[]} fairOdds 1/noVigProbability per outcome, full precision
 * @property {number} totalImpliedProbability sum of raw implied probabilities (> 1 means overround)
 * @property {number} overround totalImpliedProbability - 1
 * @property {NoVigMethod} method
 */

/**
 * Converts a list of decimal odds (one per outcome of a single market) into
 * raw implied probabilities, proportional no-vig probabilities, fair odds,
 * total implied probability, and overround.
 *
 * Proportional no-vig method: each outcome's raw implied probability is
 * divided by the sum of all raw implied probabilities, so the results sum
 * to exactly 1.0. This is a market-derived normalization, not an
 * independently modeled true probability.
 *
 * @param {number[]} decimalOdds one entry per outcome, length >= 2
 * @returns {NoVigResult}
 */
export function calculateNoVig(decimalOdds) {
  if (!Array.isArray(decimalOdds) || decimalOdds.length < 2) {
    throw new Error("At least two odds are required.");
  }

  if (decimalOdds.some((odds) => !Number.isFinite(odds) || odds <= 1)) {
    throw new Error("All decimal odds must be finite and greater than 1.00.");
  }

  const impliedProbabilities = decimalOdds.map((odds) => 1 / odds);

  const totalImpliedProbability = impliedProbabilities.reduce(
    (sum, probability) => sum + probability,
    0,
  );

  const noVigProbabilities = impliedProbabilities.map(
    (probability) => probability / totalImpliedProbability,
  );

  const fairOdds = noVigProbabilities.map((probability) => 1 / probability);

  return {
    impliedProbabilities,
    noVigProbabilities,
    fairOdds,
    totalImpliedProbability,
    overround: totalImpliedProbability - 1,
    method: NO_VIG_METHOD,
  };
}

/**
 * @typedef {Object} RangeClassification
 * @property {number} probabilityPercent the input probability expressed as a 0-100 percentage, full precision
 * @property {boolean} withinRange true when probabilityPercent is within [minimum, maximum], inclusive
 * @property {number} distanceFromMinPercent probabilityPercent - minimum, in percentage points
 * @property {number} distanceFromMaxPercent probabilityPercent - maximum, in percentage points
 */

/**
 * Classifies a no-vig probability (0-1 fraction) against a target
 * percentage range (0-100, inclusive boundaries).
 *
 * @param {number} probability no-vig probability as a 0-1 fraction
 * @param {number} minimumPercent lower bound, 0-100
 * @param {number} maximumPercent upper bound, 0-100
 * @returns {RangeClassification}
 */
export function classifyProbabilityRange(probability, minimumPercent, maximumPercent) {
  if (!Number.isFinite(probability)) {
    throw new Error("Probability must be a finite number.");
  }
  if (!Number.isFinite(minimumPercent) || !Number.isFinite(maximumPercent)) {
    throw new Error("Minimum and maximum must be valid numbers.");
  }
  if (minimumPercent < 0 || minimumPercent > 100 || maximumPercent < 0 || maximumPercent > 100) {
    throw new Error("Minimum and maximum must be between 0 and 100.");
  }
  if (minimumPercent > maximumPercent) {
    throw new Error("Minimum must not be greater than maximum.");
  }

  const probabilityPercent = probability * 100;
  const withinRange = probabilityPercent >= minimumPercent && probabilityPercent <= maximumPercent;

  return {
    probabilityPercent,
    withinRange,
    distanceFromMinPercent: probabilityPercent - minimumPercent,
    distanceFromMaxPercent: probabilityPercent - maximumPercent,
  };
}
