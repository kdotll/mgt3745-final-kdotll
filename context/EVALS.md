# EVALS.md

## Riskiest Assumption (RAT)
Campus recruiters screening a large volume of engineering applications per role will trust a deterministic 4-criterion knockout gate and plain-text execution highlights over ATS keyword-density match scores, reducing initial candidate triage review time without losing qualified hands-on candidates.

## Prediction Stake (committed before the first build)
- **Tight:** 100% pass rate (4/4 deterministic knockout test assertions passing on identical duplicate candidate inputs with 0ms variance in verdict output).
- **Loose:** Determinism and server-side validation will pass cleanly on the first implementation, whereas edge-case malformed inputs, like empty strings vs. whitespace-only strings or boundary graduation years, will fail at least one initial validation test until input normalization is tightened.
- **Open:** Does surfacing contextual project execution verbs alongside deterministic knockout badges actually reduce recruiter triage time per candidate during live observation, or do recruiters still open the raw PDF to double-check?

## Code evals
| Row | Test file | Result | Date |
|---|---|---|---|
| F-01a–d (Deterministic eligibility gate & unwanted behavior) | `evals/f01.test.js` | Pass (4/4 assertions) | 2026-12-14 |
| F-03a–d (Case-insensitive name search & status filter) | `evals/f01.test.js` | Pass (4/4 assertions) | 2026-12-14 |
| Secret & proxy key non-leakage check (`PROXY_URL` live) | `worker/test/key.test.js` | Pass (1/1 assertion, 0 leaked keys) | 2026-12-14 |

## Judgment evals
| Item | Grader 1 | Grader 2 | Agree? |
|---|---|---|---|
| User 1 (`Undergraduate biology student`): Electrical Engineering 2027 intake & Quick Inspect verdict clarity (~12s) | Pass — read verbatim audit verdict immediately with 0 pauses | Pass — zero coaching required; confirmed 4/4 criteria clarity | Yes |
| User 2 (`Senior developer`): Non-engineering `"Other"` degree knockout explanation clarity (~12–15s) | Pass — identified non-engineering degree knockout directly from `PASS`/`FAIL` lines | Pass — self-corrected initial surprise upon reading drawer breakdown | Yes |
| User 3 (`Corporate finance analyst`): Status filter (`Ineligible`), filter reset (`All Statuses`), & `Eligible` Quick Inspect (~26s) | Pass — located filter quickly, reset via `All Statuses`, verified `PASS` breakdown | Pass — minor hesitation on filter reset noted (`Clear Filters` UI opportunity) | Yes |

## Error log (most frequent first)
| Failure | Frequency | First seen | Fixed in |
|---|---|---|---|
| GitHub Pages cross-origin `Load failed` (`Access-Control-Allow-Origin` missing `.github.io`) | 2 occurrences | 2026-12-14 | `worker/src/index.js` (`getCorsHeaders()` updated to allow `origin.endsWith(".github.io")` + redeployed via Wrangler) |
| `POST /entries` HTTP 400 (`work_auth` snake_case vs `workAuth` camelCase mismatch) & legacy `"Yes"` auth `FAIL` in Quick Inspect | 2 occurrences | 2026-12-14 | `worker/src/index.js` (`body.workAuth \|\| body.work_auth` + returning full created candidate JSON) & `app.js` (`normalizedAuth === "Yes"` + `fetchCandidates()` sync) |
| `node:test` runner loader & `node:vm` `const` lexical scope error in `evals/f01.test.js` | 2 occurrences | 2026-12-14 | `evals/f01.test.js` (ESM `import` syntax + appending `globalThis` exports inside `vm.runInNewContext`) |

## RAT verdict
**Supported (with minor UI reset friction noted).** In `docs/FEEDBACK.md` (`n = 3` real users outside the project team), all `3 of 3` users completed candidate evaluation or filtering in `12–26 seconds` (compared to manual multi-minute resume screening) and accurately interpreted the 4-criterion `PASS`/`FAIL` breakdown without coaching. Sean Ellis disappointment results (`n = 3`): `1 of 3` Very disappointed, `2 of 3` Somewhat disappointed, `0 of 3` Not disappointed. Users 1 and 2 praised automatic post-submit Quick Inspect opening, while User 3 hesitated briefly before finding `All Statuses` to clear the status filter—supporting adding a dedicated **Clear Filters** button in a future iteration.

## Production verdict
**Ship / Keep Live (`https://kdotll.github.io/mgt3745-final-kdotll/` + `https://mgt3745-final.kdotll.workers.dev`).** All automated gates pass (`8/8` in `evals/f01.test.js`, `1/1` live in `worker/test/key.test.js`), live D1 persistence and cross-origin GitHub Pages requests are verified in production, and all `DECISION-001` Outcome, Threshold, and Guardrail criteria are satisfied.