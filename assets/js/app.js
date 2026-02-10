/* Basecamp v1 — static, local-first */
(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const STORAGE_KEY = "basecamp_v1_progress";
  const THEME_KEY = "basecamp_v1_theme";

  const routes = ["home", "checklist", "playbook", "pages", "office-hours"];

  const checklistModel = [
    {
      id: "env_git",
      title: "Install Git + configure username/email",
      level: "Foundations",
      why: "You need Git for cloning, branching, and collaborating.",
      steps: [
        "Install Git (company standard).",
        "Set your identity: git config --global user.name / user.email",
        "Verify: git --version"
      ],
      links: []
    },
    {
      id: "env_ssh",
      title: "Set up SSH for GitHub access",
      level: "Foundations",
      why: "SSH avoids repeated credential prompts and works well in enterprise setups.",
      steps: [
        "Generate a key (ed25519 recommended).",
        "Add public key to GitHub.",
        "Test: ssh -T git@github.com"
      ],
      links: []
    },
    {
      id: "env_editor",
      title: "Choose an editor (VS Code recommended)",
      level: "Foundations",
      why: "A good editor accelerates learning via extensions and debugging.",
      steps: [
        "Install VS Code.",
        "Enable format-on-save.",
        "Install extensions: ESLint (optional), Prettier (optional), GitLens (optional)."
      ],
      links: []
    },
    {
      id: "env_browser",
      title: "Learn Browser DevTools basics",
      level: "Foundations",
      why: "Debugging is the difference between stuck and shipping.",
      steps: [
        "Open DevTools (F12).",
        "Use Console, Elements, Network tabs.",
        "Set a breakpoint in Sources."
      ],
      links: []
    },
    {
      id: "repo_clone",
      title: "Clone Basecamp and open index.html",
      level: "Workflow",
      why: "Your local copy is your playground.",
      steps: [
        "git clone <repo>",
        "Open index.html in your browser (double-click or drag into browser).",
        "Bookmark it."
      ],
      links: []
    },
    {
      id: "repo_branch",
      title: "Create a branch for your work",
      level: "Workflow",
      why: "Branches isolate changes and reduce conflicts.",
      steps: [
        "git switch -c pages/<your-username>",
        "Make changes on your branch only."
      ],
      links: []
    },
    {
      id: "repo_commit",
      title: "Commit with a clear message",
      level: "Workflow",
      why: "A good commit message is a gift to your future self.",
      steps: [
        "git status to see changes.",
        "git add <files>",
        "git commit -m \"Add my Basecamp page\""
      ],
      links: []
    },
    {
      id: "repo_push_pr",
      title: "Push branch and open a PR",
      level: "Workflow",
      why: "PRs let others review, learn, and keep main stable.",
      steps: [
        "git push -u origin <your-branch>",
        "Open a PR in GitHub.",
        "Ask for a review during Office Hours."
      ],
      links: []
    },
    {
      id: "pages_create",
      title: "Create your personal page under /pages/<username>",
      level: "Build",
      why: "Practice HTML/CSS/JS by shipping something visible.",
      steps: [
        "Copy pages/sample-user to pages/<username>.",
        "Edit pages/<username>/index.html with your intro and goals.",
        "Optionally add extra files (about.html, notes.html)."
      ],
      links: []
    },
    {
      id: "pages_register",
      title: "Add yourself to pages/manifest.json",
      level: "Build",
      why: "The Pages directory is generated from this manifest.",
      steps: [
        "Open pages/manifest.json.",
        "Add an entry with username, name, title, tags, and path.",
        "Commit the change."
      ],
      links: []
    },
    {
      id: "genai_prompting",
      title: "Practice GenAI prompting (goal + constraints + example)",
      level: "GenAI",
      why: "Good prompts produce usable output faster.",
      steps: [
        "Write a prompt to improve your page.",
        "Include constraints (static-only, no secrets, enterprise-safe).",
        "Ask for an explanation of the changes."
      ],
      links: []
    },
    {
      id: "genai_review",
      title: "Review GenAI output critically",
      level: "GenAI",
      why: "You are responsible for what you ship.",
      steps: [
        "Read the code line-by-line.",
        "Run it locally and test on mobile width.",
        "Explain what changed in your PR description."
      ],
      links: []
    }
  ];

  const defaultState = () => ({
    completed: {}, // id -> true
    updatedAt: Date.now()
  });

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return defaultState();
      if (!parsed.completed) parsed.completed = {};
      return parsed;
    } catch {
      return defaultState();
    }
  }

  function saveState(state) {
    state.updatedAt = Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function showToast(msg) {
    const toastEl = $("#appToast");
    if (!toastEl) return;
    $("#toastBody").textContent = msg;
    $("#toastTime").textContent = "now";
    const t = bootstrap.Toast.getOrCreateInstance(toastEl, { delay: 1800 });
    t.show();
  }

  // Theme
  function loadTheme() {
    const t = localStorage.getItem(THEME_KEY);
    return (t === "dark" || t === "light") ? t : "light";
  }
  function setTheme(theme) {
    document.documentElement.setAttribute("data-bs-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
    const icon = $("#btnTheme i");
    if (icon) icon.className = theme === "dark" ? "bi bi-sun" : "bi bi-moon-stars";
  }

  // Routing
  function setActiveNav(route) {
    $$("[data-route]").forEach(a => {
      const r = a.getAttribute("data-route");
      a.classList.toggle("active", r === route);
    });
  }

  function showRoute(route) {
    if (!routes.includes(route)) route = "home";
    routes.forEach(r => {
      const el = $(`#view-${r}`);
      if (el) el.classList.toggle("d-none", r !== route);
    });
    setActiveNav(route);
    // for accessibility: move focus to main section heading if possible
    const heading = $(`#view-${route} h2, #view-${route} h1`);
    if (heading) heading.setAttribute("tabindex", "-1"), heading.focus({ preventScroll: true });
  }

  function currentRoute() {
    const h = (location.hash || "#home").replace("#", "");
    return h || "home";
  }

  // Checklist rendering
  function computeProgress(state) {
    const total = checklistModel.length;
    const done = checklistModel.filter(i => !!state.completed[i.id]).length;
    const pct = total === 0 ? 0 : Math.round((done / total) * 100);
    return { total, done, pct };
  }

  function badgeForPct(pct) {
    if (pct >= 95) return { text: "Crushing it", cls: "text-bg-success" };
    if (pct >= 60) return { text: "On track", cls: "text-bg-primary" };
    if (pct >= 25) return { text: "Making progress", cls: "text-bg-info" };
    return { text: "Getting started", cls: "text-bg-success" };
  }

  function renderChecklist(state) {
    const container = $("#checklistContainer");
    if (!container) return;

    const q = ($("#chkSearch")?.value || "").trim().toLowerCase();
    const filter = $("#chkFilter")?.value || "all";

    container.innerHTML = "";

    const items = checklistModel.filter(item => {
      const isDone = !!state.completed[item.id];
      if (filter === "done" && !isDone) return false;
      if (filter === "todo" && isDone) return false;
      if (!q) return true;
      const blob = [item.title, item.level, item.why, ...(item.steps || [])].join(" ").toLowerCase();
      return blob.includes(q);
    });

    items.forEach(item => {
      const isDone = !!state.completed[item.id];
      const card = document.createElement("div");
      card.className = "card border-0 shadow-sm";
      card.innerHTML = `
        <div class="card-body">
          <div class="d-flex align-items-start justify-content-between gap-3">
            <div class="flex-grow-1">
              <div class="d-flex flex-wrap align-items-center gap-2">
                <h3 class="h6 mb-0">${escapeHtml(item.title)}</h3>
                <span class="tag"><i class="bi bi-tag"></i> ${escapeHtml(item.level)}</span>
              </div>
              <div class="small text-secondary mt-1">${escapeHtml(item.why)}</div>
            </div>

            <div class="form-check form-switch">
              <input class="form-check-input" type="checkbox" role="switch" id="sw-${item.id}" ${isDone ? "checked" : ""}>
              <label class="form-check-label small text-secondary" for="sw-${item.id}">${isDone ? "Done" : "To do"}</label>
            </div>
          </div>

          <hr class="my-3" />

          <div class="small fw-semibold mb-2">Steps</div>
          <ul class="small mb-0">
            ${(item.steps || []).map(s => `<li>${escapeHtml(s)}</li>`).join("")}
          </ul>
        </div>
      `;

      const sw = card.querySelector(`#sw-${CSS.escape(item.id)}`);
      sw?.addEventListener("change", (e) => {
        state.completed[item.id] = !!e.target.checked;
        saveState(state);
        updateProgressUI(state);
        renderChecklist(state);
        showToast(e.target.checked ? "Marked complete." : "Marked as to do.");
      });

      container.appendChild(card);
    });

    if (items.length === 0) {
      container.innerHTML = `
        <div class="alert alert-secondary">
          <div class="d-flex gap-2 align-items-start">
            <i class="bi bi-search"></i>
            <div>
              <div class="fw-semibold">No matches</div>
              <div class="small text-secondary">Try clearing your search or switching the filter.</div>
            </div>
          </div>
        </div>
      `;
    }
  }

  function updateProgressUI(state) {
    const { total, done, pct } = computeProgress(state);
    const b = badgeForPct(pct);

    // Header card
    const pctEl = $("#progressPct");
    const barEl = $("#progressBar");
    const doneEl = $("#progressDone");
    const totalEl = $("#progressTotal");
    const badgeEl = $("#progressBadge");

    if (pctEl) pctEl.textContent = `${pct}%`;
    if (barEl) barEl.style.width = `${pct}%`;
    if (doneEl) doneEl.textContent = `${done} done`;
    if (totalEl) totalEl.textContent = `${total} total`;
    if (badgeEl) {
      badgeEl.className = `badge ${b.cls} align-self-start`;
      badgeEl.textContent = b.text;
    }

    // Checklist sidebar
    const pctEl2 = $("#chkPct");
    const barEl2 = $("#chkBar");
    const doneEl2 = $("#chkDone");
    const totalEl2 = $("#chkTotal");
    const badgeEl2 = $("#chkBadge");

    if (pctEl2) pctEl2.textContent = `${pct}%`;
    if (barEl2) barEl2.style.width = `${pct}%`;
    if (doneEl2) doneEl2.textContent = `${done} done`;
    if (totalEl2) totalEl2.textContent = `${total} total`;
    if (badgeEl2) {
      badgeEl2.className = `badge ${b.cls}`;
      badgeEl2.textContent = b.text;
    }
  }

  // Pages (manifest-driven because static sites can't list directories automatically)
  async function loadPagesManifest() {
    try {
      const res = await fetch("./pages/manifest.json", { cache: "no-store" });
      if (!res.ok) throw new Error("manifest fetch failed");
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error("manifest invalid");
      return data;
    } catch (e) {
      return null;
    }
  }

  function renderPages(pages) {
    const grid = $("#pagesGrid");
    if (!grid) return;

    const q = ($("#pagesSearch")?.value || "").trim().toLowerCase();

    grid.innerHTML = "";

    const filtered = (pages || []).filter(p => {
      if (!q) return true;
      const blob = [
        p.username, p.name, p.title, ...(p.tags || []), p.description
      ].filter(Boolean).join(" ").toLowerCase();
      return blob.includes(q);
    });

    filtered.forEach(p => {
      const col = document.createElement("div");
      col.className = "col-md-6 col-lg-4";
      const tags = (p.tags || []).slice(0, 6);

      col.innerHTML = `
        <div class="card border-0 shadow-sm page-card h-100">
          <div class="card-body d-flex flex-column">
            <div class="d-flex align-items-start justify-content-between gap-2">
              <div>
                <div class="fw-semibold">${escapeHtml(p.name || p.username)}</div>
                <div class="small text-secondary">@${escapeHtml(p.username || "")}</div>
              </div>
              <a class="btn btn-sm btn-outline-primary" href="${escapeAttr(p.path)}" target="_blank" rel="noopener">
                Open <i class="bi bi-box-arrow-up-right"></i>
              </a>
            </div>

            <div class="small mt-2">${escapeHtml(p.title || "")}</div>
            ${p.description ? `<div class="small text-secondary mt-1">${escapeHtml(p.description)}</div>` : ""}

            <div class="mt-3 d-flex flex-wrap gap-1">
              ${tags.map(t => `<span class="tag"><i class="bi bi-hash"></i> ${escapeHtml(t)}</span>`).join("")}
            </div>

            <div class="mt-auto pt-3 small text-secondary">
              Path: <code>${escapeHtml(p.path)}</code>
            </div>
          </div>
        </div>
      `;
      grid.appendChild(col);
    });

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="col-12">
          <div class="alert alert-secondary">
            <div class="d-flex gap-2 align-items-start">
              <i class="bi bi-search"></i>
              <div>
                <div class="fw-semibold">No pages found</div>
                <div class="small text-secondary">Try a different search term or add an entry to pages/manifest.json.</div>
              </div>
            </div>
          </div>
        </div>
      `;
    }
  }

  // Safe text helpers
  function escapeHtml(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }
  function escapeAttr(str) {
    // for href attributes. keep it conservative.
    return escapeHtml(str).replaceAll("`", "&#096;");
  }

  // Init
  document.addEventListener("DOMContentLoaded", async () => {
    // stamp
    const stamp = $("#buildStamp");
    if (stamp) {
      const now = new Date();
      stamp.textContent = `Built ${now.toLocaleDateString()} • Local-first`;
    }

    // Theme
    setTheme(loadTheme());
    $("#btnTheme")?.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-bs-theme") || "light";
      setTheme(current === "dark" ? "light" : "dark");
    });

    // Reset progress
    $("#btnReset")?.addEventListener("click", () => {
      const ok = confirm("Reset your local checklist progress? This only affects your browser.");
      if (!ok) return;
      const state = defaultState();
      saveState(state);
      updateProgressUI(state);
      renderChecklist(state);
      showToast("Progress reset.");
    });

    // Routing
    window.addEventListener("hashchange", () => showRoute(currentRoute()));
    $$("[data-route]").forEach(a => {
      a.addEventListener("click", (e) => {
        const r = a.getAttribute("data-route");
        if (!r) return;
        // allow default hash nav, but also set route immediately
        showRoute(r);
      });
    });
    showRoute(currentRoute());

    // Checklist
    const state = loadState();
    updateProgressUI(state);
    renderChecklist(state);

    $("#chkSearch")?.addEventListener("input", () => renderChecklist(loadState()));
    $("#chkFilter")?.addEventListener("change", () => renderChecklist(loadState()));

    // Pages
    const manifest = await loadPagesManifest();
    if (!manifest) {
      const grid = $("#pagesGrid");
      if (grid) {
        grid.innerHTML = `
          <div class="col-12">
            <div class="alert alert-warning">
              <div class="d-flex gap-2 align-items-start">
                <i class="bi bi-exclamation-triangle"></i>
                <div>
                  <div class="fw-semibold">Couldn't load pages/manifest.json</div>
                  <div class="small">
                    If you're opening this file directly (file://), some browsers block fetch().
                    Use the included <code>README.html</code> for options. Easiest: open in Chrome/Edge and allow local file access,
                    or use a simple static server during workshops.
                  </div>
                </div>
              </div>
            </div>
          </div>
        `;
      }
    } else {
      renderPages(manifest);
      $("#pagesSearch")?.addEventListener("input", () => renderPages(manifest));
    }
  });
})();