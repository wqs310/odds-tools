import {
  toDecimalOdds,
  impliedProbability,
  computeSyntheticResults,
  TARGET_LABELS,
} from "./lib/calculations.js";
import { validateAll } from "./lib/validation.js";
import {
  formatPercent,
  formatDecimalOdds,
  formatAmericanOdds,
  formatLine,
  formatCurrency,
} from "./lib/formatting.js";
import { DEFAULT_STATE, parseStateFromSearchParams, buildSearchParams } from "./lib/url-state.js";

// Non-sensitive analytics only: no odds/lines/stake values are ever sent.
// This site has no analytics wired up yet (only a commented-out Firebase
// snippet on the homepage), so this stays a no-op unless a future
// analytics integration defines window.dataLayer.
function trackEvent(name, payload = {}) {
  if (typeof window !== "undefined" && Array.isArray(window.dataLayer)) {
    window.dataLayer.push({ event: name, ...payload });
  }
}

const els = {
  easierLine: document.getElementById("easierLine"),
  easierOdds: document.getElementById("easierOdds"),
  harderLine: document.getElementById("harderLine"),
  harderOdds: document.getElementById("harderOdds"),
  oddsFormat: document.getElementById("oddsFormat"),
  totalStake: document.getElementById("totalStake"),
  selectedTarget: document.getElementById("selectedTarget"),
  resetExampleBtn: document.getElementById("resetExampleBtn"),
  copyResultsBtn: document.getElementById("copyResultsBtn"),
  copyConfirmation: document.getElementById("copyConfirmation"),
  statusLegSpacing: document.getElementById("statusLegSpacing"),
  statusOddsValidity: document.getElementById("statusOddsValidity"),
  statusReady: document.getElementById("statusReady"),
  oddsConversionBody: document.getElementById("oddsConversionBody"),
  syntheticLinesBody: document.getElementById("syntheticLinesBody"),
  orderTicket: document.getElementById("orderTicket"),
  ticketWeightWarning: document.getElementById("ticketWeightWarning"),
  stakeError: document.getElementById("stakeError"),
};

function applyStateToForm(state) {
  els.easierLine.value = state.easierLine;
  els.easierOdds.value = state.easierOdds;
  els.harderLine.value = state.harderLine;
  els.harderOdds.value = state.harderOdds;
  els.oddsFormat.value = state.oddsFormat;
  els.totalStake.value = state.totalStake;
  els.selectedTarget.value = state.selectedTarget;
}

function readStateFromForm() {
  return {
    easierLine: parseFloat(els.easierLine.value),
    easierOdds: parseFloat(els.easierOdds.value),
    harderLine: parseFloat(els.harderLine.value),
    harderOdds: parseFloat(els.harderOdds.value),
    oddsFormat: els.oddsFormat.value === "decimal" ? "decimal" : "american",
    totalStake: parseFloat(els.totalStake.value),
    selectedTarget: els.selectedTarget.value,
  };
}

function setStatusBadge(el, ok, text) {
  el.textContent = (ok ? "✓ " : "✗ ") + text;
  el.classList.remove("status-value--ok", "status-value--error");
  el.classList.add(ok ? "status-value--ok" : "status-value--error");
}

function clearChildren(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

function td(text, { header = false } = {}) {
  const cell = document.createElement(header ? "th" : "td");
  cell.textContent = text;
  return cell;
}

function renderOddsConversionTable(state, validation) {
  clearChildren(els.oddsConversionBody);

  const rows = [
    { label: "Easier", line: state.easierLine, odds: state.easierOdds, valid: validation.easierOdds.valid },
    { label: "Harder", line: state.harderLine, odds: state.harderOdds, valid: validation.harderOdds.valid },
  ];

  for (const row of rows) {
    const tr = document.createElement("tr");
    tr.appendChild(td(row.label, { header: true }));
    tr.appendChild(td(Number.isFinite(row.line) ? formatLine(row.line) : "—"));
    tr.appendChild(td(Number.isFinite(row.odds) ? String(row.odds) : "—"));

    if (row.valid && Number.isFinite(row.odds)) {
      const decimal = toDecimalOdds(row.odds, state.oddsFormat);
      tr.appendChild(td(formatDecimalOdds(decimal)));
      tr.appendChild(td(formatPercent(impliedProbability(decimal))));
    } else {
      tr.appendChild(td("—"));
      tr.appendChild(td("—"));
    }
    els.oddsConversionBody.appendChild(tr);
  }
}

function renderSyntheticLinesTable(results, selectedTarget) {
  clearChildren(els.syntheticLinesBody);

  if (!results) {
    const tr = document.createElement("tr");
    const cell = td("Fix the inputs above (including a valid stake) to see synthetic lines.");
    cell.colSpan = 8;
    tr.appendChild(cell);
    els.syntheticLinesBody.appendChild(tr);
    return;
  }

  for (const r of results) {
    const tr = document.createElement("tr");
    tr.className = "output-row";
    if (r.targetType === selectedTarget) tr.classList.add("output-row--selected");
    if (!r.weightsValid) tr.classList.add("output-row--invalid");

    tr.appendChild(td(TARGET_LABELS[r.targetType], { header: true }));
    tr.appendChild(td(formatLine(r.targetLine)));
    tr.appendChild(td(formatPercent(r.easierWeight)));
    tr.appendChild(td(formatPercent(r.harderWeight)));
    tr.appendChild(td(formatDecimalOdds(r.syntheticDecimalOdds)));
    tr.appendChild(td(formatAmericanOdds(r.syntheticAmericanOdds)));
    tr.appendChild(td(formatCurrency(r.easierStake)));
    tr.appendChild(td(formatCurrency(r.harderStake)));
    els.syntheticLinesBody.appendChild(tr);
  }
}

function renderOrderTicket(state, results) {
  if (!results) {
    els.orderTicket.hidden = true;
    return;
  }
  els.orderTicket.hidden = false;

  const result = results.find((r) => r.targetType === state.selectedTarget);
  if (!result) return;

  document.getElementById("ticketTargetLine").textContent =
    `${TARGET_LABELS[result.targetType]} (${formatLine(result.targetLine)})`;
  document.getElementById("ticketEasierLine").textContent = formatLine(state.easierLine);
  document.getElementById("ticketHarderLine").textContent = formatLine(state.harderLine);
  document.getElementById("ticketEasierOdds").textContent =
    state.oddsFormat === "american" ? formatAmericanOdds(state.easierOdds) : formatDecimalOdds(state.easierOdds);
  document.getElementById("ticketHarderOdds").textContent =
    state.oddsFormat === "american" ? formatAmericanOdds(state.harderOdds) : formatDecimalOdds(state.harderOdds);
  document.getElementById("ticketEasierWeight").textContent = formatPercent(result.easierWeight);
  document.getElementById("ticketHarderWeight").textContent = formatPercent(result.harderWeight);
  document.getElementById("ticketEasierStake").textContent = formatCurrency(result.easierStake);
  document.getElementById("ticketHarderStake").textContent = formatCurrency(result.harderStake);
  document.getElementById("ticketSyntheticDecimal").textContent = formatDecimalOdds(result.syntheticDecimalOdds);
  document.getElementById("ticketSyntheticAmerican").textContent = formatAmericanOdds(result.syntheticAmericanOdds);
  document.getElementById("ticketTotalReturn").textContent = formatCurrency(
    state.totalStake * result.syntheticDecimalOdds,
  );

  if (!result.weightsValid) {
    els.ticketWeightWarning.textContent =
      "Warning: the quoted odds produced a stake weight outside the valid 0–1 range for this target. Double-check which leg is really easier vs. harder.";
    els.ticketWeightWarning.hidden = false;
  } else {
    els.ticketWeightWarning.hidden = true;
  }
}

function updateUrl(state) {
  const params = buildSearchParams(state);
  const newUrl = `${window.location.pathname}?${params.toString()}`;
  window.history.replaceState(null, "", newUrl);
}

let lastResults = null;

function render(state) {
  const validation = validateAll(state);

  setStatusBadge(els.statusLegSpacing, validation.legs.valid, validation.legs.valid ? "OK" : validation.legs.message);

  const oddsOk = validation.easierOdds.valid && validation.harderOdds.valid;
  const oddsMessage = oddsOk
    ? "OK"
    : [
        !validation.easierOdds.valid ? `Easier: ${validation.easierOdds.message}` : null,
        !validation.harderOdds.valid ? `Harder: ${validation.harderOdds.message}` : null,
      ]
        .filter(Boolean)
        .join(" ");
  setStatusBadge(els.statusOddsValidity, oddsOk, oddsMessage);
  setStatusBadge(els.statusReady, validation.ready, validation.ready ? "READY" : "FIX INPUTS");

  if (!validation.stake.valid) {
    els.stakeError.textContent = validation.stake.message;
    els.stakeError.hidden = false;
  } else {
    els.stakeError.hidden = true;
  }

  renderOddsConversionTable(state, validation);

  if (validation.ready && validation.stake.valid) {
    const easierDecimalOdds = toDecimalOdds(state.easierOdds, state.oddsFormat);
    const harderDecimalOdds = toDecimalOdds(state.harderOdds, state.oddsFormat);
    lastResults = computeSyntheticResults({
      easierLine: state.easierLine,
      harderLine: state.harderLine,
      easierDecimalOdds,
      harderDecimalOdds,
      totalStake: state.totalStake,
    });
  } else {
    lastResults = null;
  }

  renderSyntheticLinesTable(lastResults, state.selectedTarget);
  renderOrderTicket(state, lastResults);
  updateUrl(state);
}

function handleInputChange() {
  const state = readStateFromForm();
  render(state);
}

els.easierLine.addEventListener("input", handleInputChange);
els.easierOdds.addEventListener("input", handleInputChange);
els.harderLine.addEventListener("input", handleInputChange);
els.harderOdds.addEventListener("input", handleInputChange);
els.totalStake.addEventListener("input", handleInputChange);

els.oddsFormat.addEventListener("change", () => {
  trackEvent("odds_format_changed", { format: els.oddsFormat.value });
  handleInputChange();
});

els.selectedTarget.addEventListener("change", () => {
  trackEvent("synthetic_target_selected", { target: els.selectedTarget.value });
  handleInputChange();
});

els.resetExampleBtn.addEventListener("click", () => {
  applyStateToForm(DEFAULT_STATE);
  trackEvent("calculator_reset");
  render(DEFAULT_STATE);
});

els.copyResultsBtn.addEventListener("click", async () => {
  if (!lastResults) return;
  const state = readStateFromForm();
  const result = lastResults.find((r) => r.targetType === state.selectedTarget);
  if (!result) return;

  const summary = [
    `Asian Odds Calculator — ${TARGET_LABELS[result.targetType]} (${formatLine(result.targetLine)})`,
    `Easier leg: ${formatLine(state.easierLine)} @ ${
      state.oddsFormat === "american" ? formatAmericanOdds(state.easierOdds) : formatDecimalOdds(state.easierOdds)
    }`,
    `Harder leg: ${formatLine(state.harderLine)} @ ${
      state.oddsFormat === "american" ? formatAmericanOdds(state.harderOdds) : formatDecimalOdds(state.harderOdds)
    }`,
    `Easier weight: ${formatPercent(result.easierWeight)} (${formatCurrency(result.easierStake)})`,
    `Harder weight: ${formatPercent(result.harderWeight)} (${formatCurrency(result.harderStake)})`,
    `Synthetic odds: ${formatDecimalOdds(result.syntheticDecimalOdds)} decimal / ${formatAmericanOdds(result.syntheticAmericanOdds)} American`,
    `Total synthetic return if both legs win: ${formatCurrency(state.totalStake * result.syntheticDecimalOdds)}`,
  ].join("\n");

  try {
    await navigator.clipboard.writeText(summary);
    els.copyConfirmation.textContent = "Copied!";
    trackEvent("results_copied");
  } catch {
    els.copyConfirmation.textContent = "Copy failed — please copy manually.";
  }
  setTimeout(() => {
    els.copyConfirmation.textContent = "";
  }, 3000);
});

// Initial load: hydrate from URL query params (falls back to defaults if
// absent/invalid), then run the first calculation.
const initialState = parseStateFromSearchParams(new URLSearchParams(window.location.search));
applyStateToForm(initialState);
render(initialState);
trackEvent("calculator_page_viewed");
