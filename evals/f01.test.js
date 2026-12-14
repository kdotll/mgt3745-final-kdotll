import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const appCode = fs.readFileSync(new URL("../app.js", import.meta.url), "utf8");
const sandbox = { console, setTimeout, clearTimeout };
vm.createContext(sandbox);
vm.runInContext(appCode, sandbox);

const {
  APPROVED_DISCIPLINES,
  evaluateEligibility,
  filterCandidates,
} = sandbox;

test("F-01a: event-driven evaluation checks all 4 knockout criteria and returns structured verdict", () => {
  const result = evaluateEligibility(
    "Mechanical Engineering",
    2027,
    "US Citizen / Permanent Resident",
    "Yes"
  );
  assert.equal(typeof result.status, "string");
  assert.equal(typeof result.reason, "string");
  assert.deepEqual(Object.keys(result.checks), [
    "degree",
    "gradYear",
    "workAuth",
    "relocation",
  ]);
});

test("F-01b: state-driven full qualification marks all 4 DECISION-001 engineering disciplines Eligible", () => {
  const disciplines = [
    "Mechanical Engineering",
    "Industrial Engineering",
    "Electrical Engineering",
    "Computer Science",
  ];

  for (const discipline of disciplines) {
    const res = evaluateEligibility(
      discipline,
      2027,
      "US Citizen / Permanent Resident",
      "Yes"
    );
    assert.equal(res.status, "Eligible");
    assert.equal(res.reason, "Meets all 4 operational criteria");
  }
});

test("F-01c: unwanted-behavior knockout rejection marks candidate Ineligible with explicit failure reasons", () => {
  const nonEng = evaluateEligibility(
    "Other",
    2027,
    "US Citizen / Permanent Resident",
    "Yes"
  );
  assert.equal(nonEng.status, "Ineligible");
  assert.match(nonEng.reason, /Degree not in approved engineering disciplines/);

  const boundaryGradLow = evaluateEligibility(
    "Mechanical Engineering",
    2024,
    "US Citizen / Permanent Resident",
    "Yes"
  );
  assert.equal(boundaryGradLow.status, "Ineligible");
  assert.match(boundaryGradLow.reason, /Graduation year outside 2025–2028 window/);

  const boundaryGradHigh = evaluateEligibility(
    "Electrical Engineering",
    2029,
    "US Citizen / Permanent Resident",
    "Yes"
  );
  assert.equal(boundaryGradHigh.status, "Ineligible");

  const visaSponsor = evaluateEligibility(
    "Computer Science",
    2026,
    "Requires Visa Sponsorship",
    "Yes"
  );
  assert.equal(visaSponsor.status, "Ineligible");
  assert.match(visaSponsor.reason, /Requires U\.S\. work authorization/);

  const noRelocation = evaluateEligibility(
    "Industrial Engineering",
    2026,
    "US Citizen / Permanent Resident",
    "No"
  );
  assert.equal(noRelocation.status, "Ineligible");
  assert.match(noRelocation.reason, /Relocation required/);
});

test("F-01e: unwanted-behavior validation guard flags missing or empty qualification fields", () => {
  const emptyFields = evaluateEligibility("", "", "", "");
  assert.equal(emptyFields.status, "Ineligible");
  assert.equal(emptyFields.checks.degree, false);
  assert.equal(emptyFields.checks.gradYear, false);
  assert.equal(emptyFields.checks.workAuth, false);
  assert.equal(emptyFields.checks.relocation, false);
});

const SAMPLE_CANDIDATES = [
  { id: 1, name: "Jordan Vance", degree: "Mechanical Engineering", grad_year: 2027, status: "Eligible" },
  { id: 2, name: "Priya Nair", degree: "Computer Science", grad_year: 2026, status: "Eligible" },
  { id: 3, name: "Marcus Bell", degree: "Other", grad_year: 2027, status: "Ineligible" },
];

test("F-03a: event-driven search input filters candidate list case-insensitively by partial name", () => {
  const matches = filterCandidates(SAMPLE_CANDIDATES, "priya", "All");
  assert.equal(matches.length, 1);
  assert.equal(matches[0].name, "Priya Nair");
});

test("F-03b: state-driven Eligible status filter displays only Eligible records", () => {
  const eligibleOnly = filterCandidates(SAMPLE_CANDIDATES, "", "Eligible");
  assert.equal(eligibleOnly.length, 2);
  assert.ok(eligibleOnly.every((c) => c.status === "Eligible"));
});

test("F-03c: state-driven Ineligible status filter displays only Ineligible records", () => {
  const ineligibleOnly = filterCandidates(SAMPLE_CANDIDATES, "", "Ineligible");
  assert.equal(ineligibleOnly.length, 1);
  assert.equal(ineligibleOnly[0].name, "Marcus Bell");
});

test("F-03d: unwanted-behavior empty filter match returns zero records cleanly", () => {
  const none = filterCandidates(SAMPLE_CANDIDATES, "ZzzNonexistent", "Eligible");
  assert.equal(none.length, 0);
});