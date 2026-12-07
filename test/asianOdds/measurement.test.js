import { test } from 'node:test';
import assert from 'node:assert/strict';
import { captureAttribution, createMeasurement } from '../../public/asian-odds-calculator/lib/measurement.js';
import { buildSearchParams, parseStateFromSearchParams } from '../../public/asian-odds-calculator/lib/url-state.js';

test('capture precedes URL cleanup; campaign attribution never enters share state', () => {
  const search = '?utm_source=github&utm_medium=referral&utm_campaign=odds_tools_readme&stake=123&target=integer';
  const measurement = createMeasurement(search, 'https://github.com/wqs310/odds-tools?private=secret');
  const state = parseStateFromSearchParams(new URLSearchParams(search));
  const shared = buildSearchParams(state);
  assert.equal(shared.get('stake'), '123');
  assert.equal(shared.has('utm_source'), false);
  assert.deepEqual(parseStateFromSearchParams(shared), state);
  assert.deepEqual(measurement.pageView(), {
    event: 'page_view', page: '/asian-odds-calculator/',
    source: 'github', medium: 'referral', campaign: 'odds_tools_readme', referral: 'github',
  });
  assert.equal(measurement.pageView(), null);
});

test('unknown query values and referrers become categories, never free text', () => {
  for (const privateText of ['private contact details', '123.45', 'https://example.com/private?q=secret', '', 'github.com']) {
    const encoded = encodeURIComponent(privateText);
    const attribution = captureAttribution(`?utm_source=${encoded}&utm_medium=${encoded}&utm_campaign=${encoded}&utm_term=secret`, privateText);
    assert.deepEqual(attribution, { source:'other', medium:'other', campaign:'other', referral:privateText ? 'other' : 'direct_unknown' });
    assert.ok(Object.isFrozen(attribution));
  }
  assert.equal(captureAttribution('', 'https://github.com.evil.example/path').referral, 'other');
  assert.equal(captureAttribution('', 'http://github.com/path').referral, 'other');
  assert.deepEqual(captureAttribution(''), {source:'none',medium:'none',campaign:'none',referral:'direct_unknown'});
});

test('only one pageview and valid deliberate-use event per page instance; copy has fixed payload', () => {
  const measurement = createMeasurement('?stake=999&easyOdds=-280&private=secret', '');
  assert.equal(measurement.calculatorUsed(false), null);
  assert.equal(measurement.calculatorUsed('secret'), null);
  const page = measurement.pageView({href:'secret', stake:999});
  for (let n=0;n<20;n++) assert.equal(measurement.pageView(), null);
  assert.deepEqual(measurement.calculatorUsed(true), {event:'calculator_used',page:'/asian-odds-calculator/'});
  assert.equal(measurement.calculatorUsed(true), null);
  assert.deepEqual(measurement.resultsCopied({odds:3}), {event:'results_copied',page:'/asian-odds-calculator/'});
  assert.equal(JSON.stringify(page).includes('secret'), false);
  assert.ok(Object.isFrozen(page));
  assert.ok(createMeasurement('', '').pageView(), 'real reload creates a fresh page instance');
});
