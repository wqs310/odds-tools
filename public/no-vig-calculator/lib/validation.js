// Live validation rules for the No-Vig Probability Calculator inputs.
// Pure functions — no DOM access.

/**
 * @typedef {Object} ValidationResult
 * @property {boolean} valid
 * @property {string} message
 */

/**
 * Validates a single decimal-odds input. Accepts the raw parsed value
 * (e.g. from parseFloat on a text input), so NaN/Infinity from blank or
 * non-numeric text is handled explicitly rather than producing a
 * misleading downstream result.
 *
 * @param {number} value
 * @returns {ValidationResult}
 */
export function validateDecimalOdds(value) {
  if (value === undefined || value === null || Number.isNaN(value)) {
    return { valid: false, message: "Enter a valid number for odds." };
  }
  if (!Number.isFinite(value)) {
    return { valid: false, message: "Odds must be a finite number." };
  }
  if (value <= 1) {
    return { valid: false, message: "Decimal odds must be greater than 1.00." };
  }
  return { valid: true, message: "OK" };
}

/**
 * Validates every odds input for a market at once.
 * @param {number[]} values
 * @returns {ValidationResult[]}
 */
export function validateAllOdds(values) {
  return values.map(validateDecimalOdds);
}

/**
 * @param {ValidationResult[]} oddsResults
 * @returns {boolean}
 */
export function allOddsValid(oddsResults) {
  return oddsResults.length >= 2 && oddsResults.every((r) => r.valid);
}

/**
 * Validates the optional target probability range inputs. Any of these
 * being invalid must not prevent the main odds calculator from working —
 * callers should only consult this when the range section is in use.
 *
 * @param {Object} input
 * @param {string | undefined | null} input.outcomeKey
 * @param {boolean} input.outcomeExists whether outcomeKey is a valid outcome for the current market
 * @param {number} input.minimumPercent
 * @param {number} input.maximumPercent
 * @returns {ValidationResult}
 */
export function validateProbabilityRange({ outcomeKey, outcomeExists, minimumPercent, maximumPercent }) {
  if (!outcomeKey || !outcomeExists) {
    return { valid: false, message: "Select an outcome to evaluate." };
  }
  if (!Number.isFinite(minimumPercent) || !Number.isFinite(maximumPercent)) {
    return { valid: false, message: "Enter valid numbers for minimum and maximum." };
  }
  if (minimumPercent < 0 || minimumPercent > 100 || maximumPercent < 0 || maximumPercent > 100) {
    return { valid: false, message: "Minimum and maximum must be between 0 and 100." };
  }
  if (minimumPercent > maximumPercent) {
    return { valid: false, message: "Minimum must not be greater than maximum." };
  }
  return { valid: true, message: "OK" };
}
