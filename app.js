const WORKER_API_URL = "https://mgt3745-final.kdotll.workers.dev/entries";

const APPROVED_DISCIPLINES = [
  "Mechanical Engineering",
  "Industrial Engineering",
  "Electrical Engineering",
  "Computer Science",
];

let allCandidates = [];
let selectedIndex = -1;
let inspectedId = null;

function evaluateEligibility(degree, gradYear, workAuth, relocation) {
  const normalizedDegree = (degree || "").trim();
  const isDegreeValid = APPROVED_DISCIPLINES.includes(normalizedDegree);
  const parsedYear = Number(gradYear);
  const isGradValid = Number.isInteger(parsedYear) && parsedYear >= 2025 && parsedYear <= 2028;
  const normalizedAuth = (workAuth || "").trim();
  const isAuthValid =
  normalizedAuth === "US Citizen / Permanent Resident" ||
  normalizedAuth === "Yes";
  const isReloValid = (relocation || "").trim() === "Yes";

  const failures = [];
  if (!isDegreeValid) failures.push("Degree not in approved engineering disciplines");
  if (!isGradValid) failures.push("Graduation year outside 2025–2028 window");
  if (!isAuthValid) failures.push("Requires U.S. work authorization without sponsorship");
  if (!isReloValid) failures.push("Relocation required");

  return {
    status: failures.length === 0 ? "Eligible" : "Ineligible",
    reason: failures.length === 0 ? "Meets all 4 operational criteria" : failures.join("; "),
    checks: {
      degree: isDegreeValid,
      gradYear: isGradValid,
      workAuth: isAuthValid,
      relocation: isReloValid,
    },
  };
}

function filterCandidates(candidates, query, statusFilter) {
  const normalizedQuery = (query || "").trim().toLowerCase();
  const normalizedStatus = statusFilter || "All";

  return (candidates || []).filter((candidate) => {
    const matchesName = (candidate.name || "").toLowerCase().includes(normalizedQuery);
    const matchesStatus = normalizedStatus === "All" || candidate.status === normalizedStatus;
    return matchesName && matchesStatus;
  });
}

function setStatusBanner(message, isError = false) {
  const banner = document.getElementById("save-status");
  if (!banner) return;
  banner.textContent = message;
  banner.className = isError ? "status-banner error" : "status-banner success";
}

function renderDetailPanel(candidate) {
  const panel = document.getElementById("candidate-detail-panel");
  if (!panel) return;

  if (!candidate) {
    panel.classList.add("hidden");
    panel.innerHTML = "";
    return;
  }

  const evalResult = evaluateEligibility(
    candidate.degree,
    candidate.grad_year,
    candidate.work_auth,
    candidate.relocation
  );

  panel.classList.remove("hidden");
  panel.innerHTML = `
    <div class="detail-header">
      <h3>Quick Inspect: ${escapeHtml(candidate.name)}</h3>
      <span class="badge ${candidate.status === "Eligible" ? "badge-eligible" : "badge-ineligible"}">
        ${escapeHtml(candidate.status)}
      </span>
    </div>
    <p class="detail-reason"><strong>Audit Verdict:</strong> ${escapeHtml(candidate.reason || evalResult.reason)}</p>
    <ul class="criteria-grid">
      <li>${evalResult.checks.degree ? "PASS" : "FAIL"} — Degree: ${escapeHtml(candidate.degree)}</li>
      <li>${evalResult.checks.gradYear ? "PASS" : "FAIL"} — Grad Year: ${escapeHtml(String(candidate.grad_year))}</li>
      <li>${evalResult.checks.workAuth ? "PASS" : "FAIL"} — Work Auth: ${escapeHtml(candidate.work_auth)}</li>
      <li>${evalResult.checks.relocation ? "PASS" : "FAIL"} — Relocation: ${escapeHtml(candidate.relocation)}</li>
    </ul>
  `;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getFilteredList() {
  const searchInput = document.getElementById("search-input");
  const statusFilter = document.getElementById("status-filter");
  return filterCandidates(
    allCandidates,
    searchInput ? searchInput.value : "",
    statusFilter ? statusFilter.value : "All"
  );
}

function renderCandidateList() {
  const list = document.getElementById("candidate-list");
  const emptyState = document.getElementById("empty-state");
  if (!list || !emptyState) return;

  const visible = getFilteredList();
  list.innerHTML = "";

  if (visible.length === 0) {
    emptyState.style.display = "block";
    selectedIndex = -1;
    renderDetailPanel(null);
    return;
  }

  emptyState.style.display = "none";
  if (selectedIndex >= visible.length) selectedIndex = visible.length - 1;

  visible.forEach((candidate, idx) => {
    const li = document.createElement("li");
    const isSelected = idx === selectedIndex;
    li.className = `candidate-item${isSelected ? " selected" : ""}`;
    li.dataset.index = String(idx);
    li.innerHTML = `
      <div class="candidate-main">
        <strong>${escapeHtml(candidate.name)}</strong>
        <span class="meta">${escapeHtml(candidate.degree)} &bull; Class of ${escapeHtml(String(candidate.grad_year))}</span>
      </div>
      <div class="candidate-actions">
        <span class="badge ${candidate.status === "Eligible" ? "badge-eligible" : "badge-ineligible"}">
          ${escapeHtml(candidate.status)}
        </span>
      </div>
    `;
    li.addEventListener("click", () => {
      selectedIndex = idx;
      inspectedId = inspectedId === candidate.id ? null : candidate.id;
      renderCandidateList();
      renderDetailPanel(inspectedId === candidate.id ? candidate : null);
    });
    list.appendChild(li);
  });

  if (inspectedId !== null) {
    const inspectedCandidate = visible.find((c) => c.id === inspectedId) || null;
    renderDetailPanel(inspectedCandidate);
  }
}

async function fetchCandidates() {
  try {
    const response = await fetch(WORKER_API_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    allCandidates = Array.isArray(data) ? data : [];
    renderCandidateList();
  } catch (err) {
    setStatusBanner(`Connection error loading candidates: ${err.message}`, true);
  }
}

async function handleFormSubmit(event) {
  event.preventDefault();
  const name = document.getElementById("candidate-name").value.trim();
  const degree = document.getElementById("degree-select").value;
  const gradYear = Number(document.getElementById("grad-year").value);
  const workAuth = document.getElementById("work-auth").value;
  const relocation = document.getElementById("relocation-select").value;

  if (!name || !degree || !gradYear || !workAuth || !relocation) {
    setStatusBanner("Please complete all candidate evaluation fields.", true);
    return;
  }

  const verdict = evaluateEligibility(degree, gradYear, workAuth, relocation);
  const payload = {
    name,
    degree,
    grad_year: gradYear,
    work_auth: workAuth,
    relocation,
    status: verdict.status,
    reason: verdict.reason,
  };

  try {
    const response = await fetch(WORKER_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || `HTTP ${response.status}`);
    }
    await fetchCandidates();
    selectedIndex = allCandidates.length - 1;
    inspectedId = allCandidates[selectedIndex]?.id ?? null;
    event.target.reset();
    setStatusBanner(`Candidate evaluated and saved as ${verdict.status}.`);
    renderCandidateList();
  } catch (err) {
    setStatusBanner(`Save failed: ${err.message}`, true);
  }
}

function handleKeyboardNavigation(event) {
  const tag = (event.target && event.target.tagName) || "";
  if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;

  const visible = getFilteredList();
  if (visible.length === 0) return;

  if (event.key === "ArrowDown") {
    event.preventDefault();
    selectedIndex = selectedIndex < visible.length - 1 ? selectedIndex + 1 : 0;
    renderCandidateList();
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    selectedIndex = selectedIndex > 0 ? selectedIndex - 1 : visible.length - 1;
    renderCandidateList();
  } else if (event.key === "Enter" && selectedIndex >= 0 && selectedIndex < visible.length) {
    event.preventDefault();
    const current = visible[selectedIndex];
    inspectedId = inspectedId === current.id ? null : current.id;
    renderDetailPanel(inspectedId ? current : null);
  }
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("candidate-form");
    const searchInput = document.getElementById("search-input");
    const statusFilter = document.getElementById("status-filter");

    if (form) form.addEventListener("submit", handleFormSubmit);
    if (searchInput) searchInput.addEventListener("input", renderCandidateList);
    if (statusFilter) statusFilter.addEventListener("change", renderCandidateList);
    document.addEventListener("keydown", handleKeyboardNavigation);

    fetchCandidates();
  });
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    APPROVED_DISCIPLINES,
    evaluateEligibility,
    filterCandidates,
  };
}