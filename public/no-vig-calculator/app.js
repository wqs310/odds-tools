import {
  calculateNoVig,
  classifyProbabilityRange,
  NO_VIG_METHOD,
} from "./lib/calculations.js";
import {
  allOddsValid,
  validateAllOdds,
  validateDecimalOdds,
  validateProbabilityRange,
} from "./lib/validation.js";
import {
  formatFairOdds,
  formatPercent,
  formatSignedPercentagePoints,
} from "./lib/formatting.js";
import {
  MARKET_DEFINITIONS,
  MARKET_TYPES,
  getExampleOddsForMarket,
  getOutcomesForMarket,
  resolveOutcomeForMarket,
} from "./lib/markets.js";

const els = {
  marketType: document.getElementById("marketType"),
  oddsFields: document.getElementById("oddsFields"),
  resultsBody: document.getElementById("resultsBody"),
  totalImpliedProbability: document.getElementById("totalImpliedProbability"),
  overround: document.getElementById("overround"),
  noVigProbabilitySum: document.getElementById("noVigProbabilitySum"),
  mainResultsMessage: document.getElementById("mainResultsMessage"),
  targetOutcome: document.getElementById("targetOutcome"),
  minimumPercent: document.getElementById("minimumPercent"),
  maximumPercent: document.getElementById("maximumPercent"),
  rangeError: document.getElementById("rangeError"),
  rangeResults: document.getElementById("rangeResults"),
  rangeProbability: document.getElementById("rangeProbability"),
  rangeStatus: document.getElementById("rangeStatus"),
  distanceFromMinimum: document.getElementById("distanceFromMinimum"),
  distanceFromMaximum: document.getElementById("distanceFromMaximum"),
};

let currentMarketType = "1x2";
let currentTargetOutcomeKey = "home";
let lastNoVigResult = null;

function clearChildren(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

function td(text, { header = false } = {}) {
  const cell = document.createElement(header ? "th" : "td");
  cell.textContent = text;
  if (header) cell.scope = "row";
  return cell;
}

function parseNumber(value) {
  return value === "" ? NaN : Number(value);
}

function getOutcomeLabel(outcomeKey) {
  return getOutcomesForMarket(currentMarketType).find((outcome) => outcome.key === outcomeKey)?.label || "Outcome";
}

function populateMarketSelect() {
  clearChildren(els.marketType);
  for (const marketType of MARKET_TYPES) {
    const option = document.createElement("option");
    option.value = marketType;
    option.textContent = MARKET_DEFINITIONS[marketType].label;
    els.marketType.appendChild(option);
  }
  els.marketType.value = currentMarketType;
}

function renderOddsInputs() {
  clearChildren(els.oddsFields);
  const outcomes = getOutcomesForMarket(currentMarketType);
  const exampleOdds = getExampleOddsForMarket(currentMarketType);

  outcomes.forEach((outcome, index) => {
    const field = document.createElement("div");
    field.className = "field";

    const inputId = `odds-${outcome.key}`;
    const errorId = `${inputId}-error`;

    const label = document.createElement("label");
    label.htmlFor = inputId;
    label.textContent = `${outcome.label} odds`;

    const input = document.createElement("input");
    input.type = "number";
    input.step = "any";
    input.inputMode = "decimal";
    input.id = inputId;
    input.name = inputId;
    input.className = "input input--yellow odds-input";
    input.value = String(exampleOdds[index]);
    input.dataset.outcomeKey = outcome.key;
    input.setAttribute("aria-describedby", errorId);

    const error = document.createElement("p");
    error.id = errorId;
    error.className = "field-error";
    error.setAttribute("role", "alert");
    error.hidden = true;

    field.appendChild(label);
    field.appendChild(input);
    field.appendChild(error);
    els.oddsFields.appendChild(field);
  });
}

function renderTargetOutcomeOptions() {
  clearChildren(els.targetOutcome);
  for (const outcome of getOutcomesForMarket(currentMarketType)) {
    const option = document.createElement("option");
    option.value = outcome.key;
    option.textContent = outcome.label;
    els.targetOutcome.appendChild(option);
  }
  currentTargetOutcomeKey = resolveOutcomeForMarket(currentMarketType, currentTargetOutcomeKey);
  els.targetOutcome.value = currentTargetOutcomeKey;
}

function readOddsValues() {
  return Array.from(document.querySelectorAll(".odds-input")).map((input) => parseNumber(input.value));
}

function renderFieldErrors(validationResults) {
  const inputs = Array.from(document.querySelectorAll(".odds-input"));
  inputs.forEach((input, index) => {
    const error = document.getElementById(`${input.id}-error`);
    const result = validationResults[index] || validateDecimalOdds(NaN);
    input.setAttribute("aria-invalid", result.valid ? "false" : "true");
    if (result.valid) {
      error.hidden = true;
      error.textContent = "";
    } else {
      error.textContent = result.message;
      error.hidden = false;
    }
  });
}

function renderEmptyResults(message) {
  clearChildren(els.resultsBody);
  const tr = document.createElement("tr");
  const cell = td("Fix the odds inputs above to see no-vig probabilities.");
  cell.colSpan = 5;
  tr.appendChild(cell);
  els.resultsBody.appendChild(tr);

  els.totalImpliedProbability.textContent = "-";
  els.overround.textContent = "-";
  els.noVigProbabilitySum.textContent = "-";
  els.mainResultsMessage.textContent = message;
  els.mainResultsMessage.hidden = false;
  lastNoVigResult = null;
}

function renderResults(decimalOdds, result) {
  clearChildren(els.resultsBody);
  const outcomes = getOutcomesForMarket(currentMarketType);

  outcomes.forEach((outcome, index) => {
    const tr = document.createElement("tr");
    tr.className = "output-row";
    tr.appendChild(td(outcome.label, { header: true }));
    tr.appendChild(td(String(decimalOdds[index])));
    tr.appendChild(td(formatPercent(result.impliedProbabilities[index])));
    tr.appendChild(td(formatPercent(result.noVigProbabilities[index])));
    tr.appendChild(td(formatFairOdds(result.fairOdds[index])));
    els.resultsBody.appendChild(tr);
  });

  const noVigSum = result.noVigProbabilities.reduce((sum, probability) => sum + probability, 0);
  els.totalImpliedProbability.textContent = formatPercent(result.totalImpliedProbability);
  els.overround.textContent = formatPercent(result.overround);
  els.noVigProbabilitySum.textContent = formatPercent(noVigSum);
  els.mainResultsMessage.hidden = true;
  els.mainResultsMessage.textContent = "";
  lastNoVigResult = result;
}

function renderRange(decimalOddsValid) {
  const outcomes = getOutcomesForMarket(currentMarketType);
  const selectedOutcomeKey = els.targetOutcome.value;
  const outcomeExists = outcomes.some((outcome) => outcome.key === selectedOutcomeKey);
  const minimumPercent = parseNumber(els.minimumPercent.value);
  const maximumPercent = parseNumber(els.maximumPercent.value);

  const validation = validateProbabilityRange({
    outcomeKey: selectedOutcomeKey,
    outcomeExists,
    minimumPercent,
    maximumPercent,
  });

  if (!validation.valid) {
    els.rangeError.textContent = validation.message;
    els.rangeError.hidden = false;
    els.rangeResults.hidden = true;
    return;
  }

  if (!decimalOddsValid || !lastNoVigResult) {
    els.rangeError.textContent = "Enter valid odds above to evaluate the target range.";
    els.rangeError.hidden = false;
    els.rangeResults.hidden = true;
    return;
  }

  const outcomeIndex = outcomes.findIndex((outcome) => outcome.key === selectedOutcomeKey);
  const classification = classifyProbabilityRange(
    lastNoVigResult.noVigProbabilities[outcomeIndex],
    minimumPercent,
    maximumPercent,
  );
  const outcomeLabel = getOutcomeLabel(selectedOutcomeKey);

  els.rangeProbability.textContent = `${outcomeLabel} no-vig probability: ${formatPercent(lastNoVigResult.noVigProbabilities[outcomeIndex])}`;
  els.rangeStatus.textContent = classification.withinRange ? "Within target range" : "Outside target range";
  els.rangeStatus.classList.remove("status-value--ok", "status-value--error");
  els.rangeStatus.classList.add(classification.withinRange ? "status-value--ok" : "status-value--error");
  els.distanceFromMinimum.textContent = formatSignedPercentagePoints(classification.distanceFromMinPercent);
  els.distanceFromMaximum.textContent = formatSignedPercentagePoints(classification.distanceFromMaxPercent);
  els.rangeError.hidden = true;
  els.rangeError.textContent = "";
  els.rangeResults.hidden = false;
}

function render() {
  const decimalOdds = readOddsValues();
  const validationResults = validateAllOdds(decimalOdds);
  const decimalOddsValid = allOddsValid(validationResults);

  renderFieldErrors(validationResults);

  if (decimalOddsValid) {
    renderResults(decimalOdds, calculateNoVig(decimalOdds));
  } else {
    renderEmptyResults("All decimal odds must be valid before results are calculated.");
  }

  renderRange(decimalOddsValid);
}

function handleMarketChange() {
  currentMarketType = els.marketType.value;
  currentTargetOutcomeKey = resolveOutcomeForMarket(currentMarketType, currentTargetOutcomeKey);
  renderOddsInputs();
  renderTargetOutcomeOptions();
  bindOddsInputs();
  render();
}

function bindOddsInputs() {
  for (const input of document.querySelectorAll(".odds-input")) {
    input.addEventListener("input", render);
  }
}

function init() {
  currentTargetOutcomeKey = resolveOutcomeForMarket(currentMarketType, currentTargetOutcomeKey);
  populateMarketSelect();
  renderOddsInputs();
  renderTargetOutcomeOptions();
  bindOddsInputs();

  els.minimumPercent.value = "0";
  els.maximumPercent.value = "100";

  els.marketType.addEventListener("change", handleMarketChange);
  els.targetOutcome.addEventListener("change", () => {
    currentTargetOutcomeKey = els.targetOutcome.value;
    render();
  });
  els.minimumPercent.addEventListener("input", render);
  els.maximumPercent.addEventListener("input", render);

  document.body.dataset.noVigMethod = NO_VIG_METHOD;
  render();
}

init();
