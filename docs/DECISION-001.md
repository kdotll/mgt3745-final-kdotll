# DECISION-001: Expand F-01 Discipline Eligibility Gate vs. Keep Mechanical-Only Filter

**Status:** Resolved (Option A verified)
**Owner:** Kenneth Riley II
**Deadline:** 2026-12-14 21:00 ET
**Related Artifacts:** `context/FEATURES.md` (`F-01`), `context/USERS.md`, `evals/f01.test.js`, `docs/FEEDBACK.md`

## Context
During initial prototyping, `evaluateEligibility()` in `app.js` restricted degree eligibility strictly to `"Mechanical Engineering"` to validate the deterministic 4-criterion knockout gate. However, `context/USERS.md` and `README.md` define the target user workflow around high-volume campus recruiters screening entry-level engineering requisitions across Mechanical, Industrial, Electrical, and Computer Science roles. Keeping a Mechanical-only filter rejects valid engineering applicants in adjacent disciplines during live recruiter observation sessions.

## Options Considered
* **Option A — Expand `F-01` to Four Core Engineering Disciplines:** Update `evaluateEligibility()` in `app.js` to accept `"Mechanical Engineering"`, `"Industrial Engineering"`, `"Electrical Engineering"`, and `"Computer Science"` while keeping graduation window, U.S. work authorization, and relocation rules unchanged.
* **Option B — Keep Single-Discipline Mechanical Gate:** Leave `evaluateEligibility()` restricted to `"Mechanical Engineering"` only and require recruiters to manually override other engineering majors.

## Choice
Proceed with **Option A**—expand the `F-01` deterministic degree eligibility rule in `app.js` to accept `"Mechanical Engineering"`, `"Industrial Engineering"`, `"Electrical Engineering"`, and `"Computer Science"`, rather than keeping the single-discipline Mechanical Engineering gate.

## Criteria (committed before evidence)
* **Outcome:** Automated assertion query in `evals/f01.test.js` (`F-01b`) verifying that `evaluateEligibility()` returns `"Eligible"` for all four approved engineering disciplines (`Mechanical Engineering`, `Industrial Engineering`, `Electrical Engineering`, and `Computer Science`) when graduation window, U.S. work authorization, and relocation rules pass, while still returning `"Ineligible"` for non-engineering degrees or any failed knockout criterion.
* **Threshold:** 100% of `node:test` EARS assertions in `evals/f01.test.js` pass (`npm test`), and at least 2 of 3 observed real users in `docs/FEEDBACK.md` complete multi-discipline candidate triage in under 15 seconds per applicant without misclassifying eligible engineering majors.
* **Guardrail:** 0 unvalidated `POST /entries` writes (`HTTP 400` enforced on missing required fields), 0 leaked API secrets (`worker/test/key.test.js` passing), and 0 false-positive `"Eligible"` verdicts on candidates lacking U.S. work authorization or a valid graduation window.

## Consequences & Risks
* **Positive:** Aligns `app.js` behavior directly with `context/USERS.md` and `context/FEATURES.md` (`F-01`) without adding runtime dependencies or LLM latency.
* **Risk & Mitigation:** Expanding allowed strings could accidentally pass partial/malformed degree text if matched loosely; mitigated by matching against an explicit normalized allowlist of exact discipline names and verifying edge cases in `evals/f01.test.js`.

## Resolved beneath

**Resolution Date:** 2026-12-14  
**Decision:** **Option A — Expand `F-01` to Four Core Engineering Disciplines (`Mechanical Engineering`, `Industrial Engineering`, `Electrical Engineering`, `Computer Science`)**

* **Outcome:** Verified. `evals/f01.test.js` (`F-01b`) confirms `evaluateEligibility()` returns `"Eligible"` across all four approved engineering disciplines when graduation window (`2025–2028`), U.S. work authorization, and relocation criteria pass, while returning `"Ineligible"` with explicit failure reasons for `"Other"` degrees or any failed criterion.
* **Threshold:** Met. `8/8` `node:test` EARS assertions in `evals/f01.test.js` pass (`npm test`), and all `3 of 3` observed real users outside the project team (`docs/FEEDBACK.md`) completed candidate triage/filtering in `12–26 seconds` (`~12s` for Eligible entry, `12–15s` for Ineligible knockout entry, `~26s` for status filter + reset + inspect) and accurately identified pass/fail reasons without coaching (`1 of 3` Very disappointed, `2 of 3` Somewhat disappointed, `0 of 3` Not disappointed).
* **Guardrail:** Met. `0` unvalidated `POST /entries` writes (`HTTP 400` returned when required fields are missing), `1/1` live `worker/test/key.test.js` check passes against `https://mgt3745-final.kdotll.workers.dev` with `0` leaked API keys, and `0` false-positive `"Eligible"` verdicts on candidates lacking U.S. work authorization, relocation readiness, or an approved engineering degree.