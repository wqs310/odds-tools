// Display formatting helpers. Keep full float precision in calculations.js —
// only round/stringify here, at the last step before rendering.

/**
 * Rounds to a fixed number of decimals, avoiding artifacts like 73.68421052631578.
 * @param {number} x
 * @param {number} decimals
 * @returns {number}
 */
export function roundTo(x, decimals) {
  const factor = 10 ** decimals;
  return Math.round((x + Number.EPSILON) * factor) / factor;
}

/**
 * @param {number} probability fraction, e.g. 0.5338
 * @returns {string} e.g. "53.38%"
 */
export function formatPercent(probability) {
  return `${roundTo(probability * 100, 2).toFixed(2)}%`;
}

/**
 * @param {number} decimalOdds e.g. 1.8734...
 * @returns {string} e.g. "1.873"
 */
export function formatFairOdds(decimalOdds) {
  return roundTo(decimalOdds, 3).toFixed(3);
}

/**
 * Formats a percentage-point distance with an explicit sign, e.g. for
 * "Distance from minimum: +0.78 pp" / "Distance from maximum: -11.22 pp".
 * @param {number} percentagePoints
 * @returns {string}
 */
export function formatSignedPercentagePoints(percentagePoints) {
  const rounded = roundTo(percentagePoints, 2);
  const sign = rounded >= 0 ? "+" : "";
  return `${sign}${rounded.toFixed(2)} pp`;
}
