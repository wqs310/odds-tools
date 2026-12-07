// Inert measurement contract: no collector, global queue, network or storage.
// A future approved adapter may send ONLY returned objects. Never enrich them
// from location, history, forms, clipboard, DOM text or automatic SDK capture.
const category = (value, allowed) => value === null ? 'none' : allowed.includes(value) ? value : 'other';

export function captureAttribution(search, referrer = '') {
  const params = new URLSearchParams(search);
  let referral = 'direct_unknown';
  if (referrer) {
    try { referral = new URL(referrer).origin === 'https://github.com' ? 'github' : 'other'; }
    catch { referral = 'other'; }
  }
  return Object.freeze({
    source: category(params.get('utm_source'), ['github']),
    medium: category(params.get('utm_medium'), ['referral']),
    campaign: category(params.get('utm_campaign'), ['odds_tools_readme']),
    referral,
  });
}

export function createMeasurement(search, referrer) {
  // Capture before calculator URL initialization strips tracking parameters.
  const attribution = captureAttribution(search, referrer);
  let viewed = false;
  let used = false;
  const event = name => Object.freeze({ event: name, page: '/asian-odds-calculator/' });
  return Object.freeze({
    attribution,
    pageView() {
      if (viewed) return null;
      viewed = true;
      return Object.freeze({ ...event('page_view'), ...attribution });
    },
    calculatorUsed(valid) {
      if (used || valid !== true) return null;
      used = true;
      return event('calculator_used');
    },
    resultsCopied() { return event('results_copied'); },
  });
}
