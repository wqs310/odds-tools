// Market type definitions for the No-Vig Probability Calculator.
// V1 supports two market shapes; additional shapes (e.g. correct score,
// three-way handicap) can be added here later without touching app.js.

/** @typedef {"1x2"|"two-way"} MarketType */

export const MARKET_TYPES = ["1x2", "two-way"];

/** @type {Record<MarketType, {label: string, outcomes: {key: string, label: string}[], example: number[]}>} */
export const MARKET_DEFINITIONS = {
  "1x2": {
    label: "1X2 (three outcomes)",
    outcomes: [
      { key: "home", label: "Home" },
      { key: "draw", label: "Draw" },
      { key: "away", label: "Away" },
    ],
    example: [1.76, 3.5, 4.75],
  },
  "two-way": {
    label: "Two-way (two outcomes)",
    outcomes: [
      { key: "sideA", label: "Side A" },
      { key: "sideB", label: "Side B" },
    ],
    example: [1.91, 1.91],
  },
};

/**
 * @param {MarketType} marketType
 * @returns {{key: string, label: string}[]}
 */
export function getOutcomesForMarket(marketType) {
  const definition = MARKET_DEFINITIONS[marketType];
  if (!definition) {
    throw new Error(`Unknown market type: ${marketType}`);
  }
  return definition.outcomes;
}

/**
 * @param {MarketType} marketType
 * @returns {number[]}
 */
export function getExampleOddsForMarket(marketType) {
  const definition = MARKET_DEFINITIONS[marketType];
  if (!definition) {
    throw new Error(`Unknown market type: ${marketType}`);
  }
  return [...definition.example];
}

/**
 * Given a market type change, returns a target-outcome key that is valid
 * for the new market — either the previous key if it still exists, or the
 * new market's first outcome otherwise. This is what keeps the "select
 * outcome to evaluate" dropdown (and any results derived from it) from
 * referencing a stale outcome after switching market type.
 *
 * @param {MarketType} newMarketType
 * @param {string | undefined | null} currentOutcomeKey
 * @returns {string}
 */
export function resolveOutcomeForMarket(newMarketType, currentOutcomeKey) {
  const outcomes = getOutcomesForMarket(newMarketType);
  if (currentOutcomeKey && outcomes.some((o) => o.key === currentOutcomeKey)) {
    return currentOutcomeKey;
  }
  return outcomes[0].key;
}
