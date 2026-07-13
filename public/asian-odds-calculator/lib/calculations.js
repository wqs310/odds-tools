// Pure calculation functions for the Asian odds synthesizer.
// No DOM access here — this module is imported directly by both the
// browser page (app.js) and the Node test suite (test/asianOdds/*).

/** @typedef {"american"|"decimal"} OddsFormat */
/** @typedef {"easier-half"|"easier-quarter"|"integer"|"harder-quarter"|"harder-half"} SyntheticTargetType */

export const TARGET_TYPES = [
  "easier-half",
  "easier-quarter",
  "integer",
  "harder-quarter",
  "harder-half",
];

export const TARGET_LABELS = {
  "easier-half": "Easier .5",
  "easier-quarter": "Easier .25",
  integer: "Integer .0",
  "harder-quarter": "Harder .25",
  "harder-half": "Harder .5",
};

/**
 * American odds -> decimal odds.
 * @param {number} american
 * @returns {number}
 */
export function americanToDecimal(american) {
  if (american > 0) return 1 + american / 100;
  return 1 + 100 / Math.abs(american);
}

/**
 * Decimal odds -> American odds. Returns full-precision float;
 * round only for display (see formatting.js).
 * @param {number} decimal
 * @returns {number}
 */
export function decimalToAmerican(decimal) {
  if (decimal >= 2) return (decimal - 1) * 100;
  return -100 / (decimal - 1);
}

/**
 * Converts an entered odds value (in the given format) to decimal odds.
 * @param {number} value
 * @param {OddsFormat} format
 * @returns {number}
 */
export function toDecimalOdds(value, format) {
  return format === "american" ? americanToDecimal(value) : value;
}

/**
 * Raw implied probability. Does not remove bookmaker vig.
 * @param {number} decimalOdds
 * @returns {number}
 */
export function impliedProbability(decimalOdds) {
  return 1 / decimalOdds;
}

/**
 * Given the easier/harder .5 lines, returns the five synthetic target lines.
 * @param {number} easierLine
 * @param {number} harderLine
 * @returns {Record<SyntheticTargetType, number>}
 */
export function computeTargetLines(easierLine, harderLine) {
  const E = easierLine;
  const H = harderLine;
  return {
    "easier-half": E,
    "easier-quarter": E + 0.25 * (H - E),
    integer: (E + H) / 2,
    "harder-quarter": E + 0.75 * (H - E),
    "harder-half": H,
  };
}

/**
 * Exact settlement-replication stake weights for a given target type.
 * @param {SyntheticTargetType} targetType
 * @param {number} dE easier leg decimal odds
 * @param {number} dH harder leg decimal odds
 * @returns {{easierWeight: number, harderWeight: number}}
 */
export function computeWeights(targetType, dE, dH) {
  let wE;
  switch (targetType) {
    case "easier-half":
      wE = 1;
      break;
    case "easier-quarter":
      wE = (dH + 1) / (dE + dH);
      break;
    case "integer":
      wE = 1 / dE;
      break;
    case "harder-quarter":
      wE = 0.5 / dE;
      break;
    case "harder-half":
      wE = 0;
      break;
    default:
      throw new Error(`Unknown target type: ${targetType}`);
  }
  return { easierWeight: wE, harderWeight: 1 - wE };
}

/**
 * @typedef {Object} SyntheticResult
 * @property {SyntheticTargetType} targetType
 * @property {number} targetLine
 * @property {number} easierWeight
 * @property {number} harderWeight
 * @property {boolean} weightsValid — false if either weight falls outside [0, 1]
 * @property {number} syntheticDecimalOdds
 * @property {number} syntheticAmericanOdds
 * @property {number} easierStake
 * @property {number} harderStake
 */

/**
 * Computes all five synthetic targets for the given legs.
 * @param {Object} input
 * @param {number} input.easierLine
 * @param {number} input.harderLine
 * @param {number} input.easierDecimalOdds
 * @param {number} input.harderDecimalOdds
 * @param {number} input.totalStake
 * @returns {SyntheticResult[]}
 */
export function computeSyntheticResults({
  easierLine,
  harderLine,
  easierDecimalOdds,
  harderDecimalOdds,
  totalStake,
}) {
  const targetLines = computeTargetLines(easierLine, harderLine);
  return TARGET_TYPES.map((targetType) => {
    const { easierWeight, harderWeight } = computeWeights(
      targetType,
      easierDecimalOdds,
      harderDecimalOdds,
    );
    const weightsValid =
      easierWeight >= 0 && easierWeight <= 1 && harderWeight >= 0 && harderWeight <= 1;
    const syntheticDecimalOdds =
      easierWeight * easierDecimalOdds + harderWeight * harderDecimalOdds;
    return {
      targetType,
      targetLine: targetLines[targetType],
      easierWeight,
      harderWeight,
      weightsValid,
      syntheticDecimalOdds,
      syntheticAmericanOdds: decimalToAmerican(syntheticDecimalOdds),
      easierStake: totalStake * easierWeight,
      harderStake: totalStake * harderWeight,
    };
  });
}
