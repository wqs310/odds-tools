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
 * @param {number} x fractional weight/probability, e.g. 0.7368421053
 * @returns {string} e.g. "73.68%"
 */
export function formatPercent(x) {
  return `${roundTo(x * 100, 2).toFixed(2)}%`;
}

/**
 * @param {number} x decimal odds, e.g. 1.5394736842
 * @returns {string} e.g. "1.539"
 */
export function formatDecimalOdds(x) {
  return roundTo(x, 3).toFixed(3);
}

/**
 * @param {number} x American odds, e.g. -185.4 or 105
 * @returns {string} e.g. "-185" or "+105"
 */
export function formatAmericanOdds(x) {
  const rounded = Math.round(x);
  return rounded > 0 ? `+${rounded}` : `${rounded}`;
}

/**
 * @param {number} x a .5/.25/.0 line value
 * @returns {string} e.g. "1.50"
 */
export function formatLine(x) {
  return roundTo(x, 2).toFixed(2);
}

/**
 * @param {number} x dollar amount
 * @returns {string} e.g. "$36.17"
 */
export function formatCurrency(x) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(x);
}
