// Live validation rules for the Asian odds synthesizer inputs.
// Pure functions — no DOM access.

const EPSILON = 1e-9;

/**
 * True if x is a finite number ending in exactly .5 (e.g. 1.5, -2.5, 0.5).
 * @param {number} x
 * @returns {boolean}
 */
export function isHalfLine(x) {
  if (!Number.isFinite(x)) return false;
  const doubled = x * 2;
  const rounded = Math.round(doubled);
  if (Math.abs(doubled - rounded) > EPSILON) return false;
  return Math.abs(rounded % 2) === 1;
}

/**
 * @typedef {Object} ValidationResult
 * @property {boolean} valid
 * @property {string} message
 */

/**
 * Validates that the two .5 legs are adjacent half-lines exactly 1.0 apart.
 * @param {number} easierLine
 * @param {number} harderLine
 * @returns {ValidationResult}
 */
export function validateLegs(easierLine, harderLine) {
  if (!Number.isFinite(easierLine) || !Number.isFinite(harderLine)) {
    return { valid: false, message: "Enter valid numbers for both leg lines." };
  }
  if (!isHalfLine(easierLine) || !isHalfLine(harderLine)) {
    return { valid: false, message: "Both leg lines must end in .5 (e.g. 1.5, 2.5)." };
  }
  if (Math.abs(easierLine - harderLine) < EPSILON) {
    return { valid: false, message: "The two leg lines cannot be identical." };
  }
  if (Math.abs(Math.abs(harderLine - easierLine) - 1) > EPSILON) {
    return {
      valid: false,
      message: "The two leg lines must be adjacent half-lines exactly 1.0 apart.",
    };
  }
  return { valid: true, message: "OK" };
}

/**
 * Validates a single odds value for the given format.
 *
 * Decision: American odds strictly between -100 and +100 (exclusive) are
 * rejected. Standard sportsbook convention has no such thing as, say, "+50"
 * American odds — valid American prices are always <= -100 or >= +100.
 *
 * @param {number} value
 * @param {import('./calculations.js').OddsFormat} format
 * @returns {ValidationResult}
 */
export function validateOdds(value, format) {
  if (!Number.isFinite(value)) {
    return { valid: false, message: "Enter a valid number for odds." };
  }
  if (format === "american") {
    if (value === 0) {
      return { valid: false, message: "American odds cannot be 0." };
    }
    if (value > -100 && value < 100) {
      return {
        valid: false,
        message: "American odds must be ≤ -100 or ≥ +100.",
      };
    }
    return { valid: true, message: "OK" };
  }
  // decimal
  if (value <= 1) {
    return { valid: false, message: "Decimal odds must be greater than 1.0." };
  }
  return { valid: true, message: "OK" };
}

/**
 * Validates the total stake.
 * @param {number} value
 * @returns {ValidationResult}
 */
export function validateStake(value) {
  if (!Number.isFinite(value)) {
    return { valid: false, message: "Enter a valid stake amount." };
  }
  if (value < 0) {
    return { valid: false, message: "Stake must be greater than or equal to 0." };
  }
  return { valid: true, message: "OK" };
}

/**
 * @typedef {Object} OverallValidation
 * @property {ValidationResult} legs
 * @property {ValidationResult} easierOdds
 * @property {ValidationResult} harderOdds
 * @property {ValidationResult} stake
 * @property {boolean} ready — true when legs + both odds are valid (matches workbook's READY/FIX INPUTS cell; stake is reported separately since 0 is a valid stake)
 */

/**
 * Aggregates all validation checks for the current input state.
 * @param {Object} input
 * @param {number} input.easierLine
 * @param {number} input.harderLine
 * @param {number} input.easierOdds
 * @param {number} input.harderOdds
 * @param {import('./calculations.js').OddsFormat} input.oddsFormat
 * @param {number} input.totalStake
 * @returns {OverallValidation}
 */
export function validateAll({ easierLine, harderLine, easierOdds, harderOdds, oddsFormat, totalStake }) {
  const legs = validateLegs(easierLine, harderLine);
  const easierOddsResult = validateOdds(easierOdds, oddsFormat);
  const harderOddsResult = validateOdds(harderOdds, oddsFormat);
  const stake = validateStake(totalStake);
  return {
    legs,
    easierOdds: easierOddsResult,
    harderOdds: harderOddsResult,
    stake,
    ready: legs.valid && easierOddsResult.valid && harderOddsResult.valid,
  };
}
