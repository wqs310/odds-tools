# Odds Tools

**Live demos:** [Asian Odds Calculator](https://russellsun.com/asian-odds-calculator/)
· [No-Vig Calculator](https://russellsun.com/no-vig-calculator/)

Both demos are publicly accessible without an account or access code.

Two independent browser calculators with pure JavaScript modules and no runtime
third-party dependencies. MIT licensed.

- **Asian Odds Calculator:** synthesize quarter/integer lines from adjacent half
  lines using odds-dependent settlement-replication weights; American/decimal odds,
  validation, formatting and shareable URL state.
- **No-Vig Probability Calculator:** proportional normalization for two-way and
  1X2 markets, fair odds, overround and optional inclusive probability ranges.

## Run

Node 22+ and Python 3 for the static preview:

```sh
npm ci --ignore-scripts --no-audit
npm test
npm run preview
```

Open http://127.0.0.1:8100/asian-odds-calculator/ and
http://127.0.0.1:8100/no-vig-calculator/. Any static host can serve `public/` at its
root with directory indexes; no Firebase project, database or environment file is
needed. These paths assume root hosting rather than a repository-prefixed URL.

## Calculations

Asian line weights for the easier leg are 1, `(dH+1)/(dE+dH)`, `1/dE`,
`0.5/dE`, and 0. Harder-leg weight is the remainder; synthetic decimal odds are
`wE*dE+wH*dH`. See the in-page formula guide and tests for settlement assumptions.

No-vig probabilities are `(1/odds)/sum(1/odds)`; fair odds are the reciprocal.
These are normalized market estimates, not an independent model of true probability.
JavaScript number arithmetic is used, with rounding for display. The tools do not
place bets or promise outcomes. Example presets are neutral demonstration inputs.

Calculation logic lives in each tool's `lib/`; app files only connect the UI.
Tests use Node's built-in runner. See CONTRIBUTING.md and SECURITY.md.
