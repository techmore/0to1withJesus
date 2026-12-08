import { escapeHtml } from './render-utils.js';
import {
  hashForTab as sharedHashForTab,
  itemsForTab as sharedItemsForTab,
  referenceCard,
  asText,
  renderQuizView,
  quizTrackForItem as sharedQuizTrackForItem,
  quizQuestionBank,
  shuffleItems,
  quizTrackLabel,
} from './reference-view.js';

let referenceData = {};

async function loadReferenceData() {
  const fixedTrack = document.body.dataset.quizTrack || "";
  if (fixedTrack === "starter") {
    const { starterQuizzes } = await import("./quizzes-starter-data.js");
    return { quizzes: starterQuizzes };
  }
  if (fixedTrack === "intermediate") {
    const { intermediateQuizzes } = await import("./quizzes-intermediate-data.js");
    return { quizzes: intermediateQuizzes };
  }
  if (fixedTrack === "expert") {
    const { expertQuizzes } = await import("./quizzes-expert-data.js");
    return { quizzes: expertQuizzes };
  }
  if (document.body.dataset.page === "quizzes") {
    const mod = await import("./reference-data.js");
    return mod.referenceData;
  }
  const { referenceCoreData } = await import("./reference-core-data.js");
  return referenceCoreData;
}


const tabLabels = {
  books: "Books",
  reference: "Vocabulary",
  prayer: "Prayer",
  people: "People",
  locations: "Locations",
  timeline: "Timeline",
  versions: "Versions",
  traditions: "Traditions",
  quizzes: "Quizzes",
};

const tabAliases = {
  book: "books",
  books: "books",
  vocabulary: "reference",
  reference: "reference",
  prayer: "prayer",
  places: "locations",
};

const tabHashes = {
  books: "books",
  reference: "vocabulary",
  prayer: "prayer",
  people: "people",
  locations: "locations",
  timeline: "timeline",
  versions: "versions",
  traditions: "traditions",
  quizzes: "quizzes",
};

const state = {
  tab: "reference",
  query: "",
  quizSize: "25",
  quizTrackFilter: "all",
  randomQuiz: [],
  quizPageLimit: 24,
  showAllQuizzes: false,
  practiceAllOpen: false,
};

let lastRenderedQuizTrackFilter = null;

const quizStateKey = "jesus-guide-quiz-state-v1";
const quizTrackFilters = ["all", "starter", "intermediate", "expert"];

function normalizeQuizTrackFilter(track) {
  return quizTrackFilters.includes(track) ? track : "all";
}

function quizTrackForQuery(query) {
  const text = asText(query).trim().toLowerCase();
  if (!text) return null;

  if (
    /bible books order|book order|old testament order|new testament order|books of the bible|bible map|structure|overview|starter|beginner|where do i start|path/.test(text)
  ) {
    return "starter";
  }
  if (
    /old testament|new testament|pentateuch|torah|historical books|wisdom books|prophets|gospels|acts|letters|catholic letters|pauline|general epistles|revelation|section|book/.test(text)
  ) {
    return "intermediate";
  }
  if (
    /\bchapter\b|\bch\.?\s*\d+\b|\b(?:john|matthew|mark|luke|acts|romans|genesis|exodus|leviticus|numbers|deuteronomy|joshua|judges|ruth|samuel|kings|chronicles|ezra|nehemiah|esther|job|psalms?|proverbs|ecclesiastes|isaiah|jeremiah|lamentations|ezekiel|daniel|hosea|joel|amos|obadiah|jonah|micah|nahum|habakkuk|zephaniah|haggai|zechariah|malachi|ephesians|galatians|philippians|colossians|thessalonians|timothy|titus|philemon|hebrews|james|peter|jude|revelation)\s*\d+\b/.test(text)
  ) {
    return "expert";
  }
  return null;
}

function itemsForTab(tabName, query = state.query) {
  return sharedItemsForTab(referenceData, tabAliases, tabName, query);
}

function filteredItems() {
  return itemsForTab(state.tab);
}

function visibleQuizItems(items = filteredItems()) {
  return state.tab === "quizzes"
    ? items.filter((item) => quizTrackForItem(item) === (state.quizTrackFilter || "all"))
    : items;
}

function quizTrackForItem(item) {
  return sharedQuizTrackForItem(item);
}

function parseHash(hash) {
  const raw = asText(hash).replace(/^#/, "");
  const [tabPart, queryPart] = raw.split("?");
  const params = new URLSearchParams(queryPart || "");
  return {
    tab: tabAliases[tabPart] || tabPart,
    quizTrackFilter: normalizeQuizTrackFilter(params.get("track") || "all"),
  };
}

function loadQuizState() {
  try {
    const raw = window.localStorage.getItem(quizStateKey);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (typeof parsed.quizSize === "string") state.quizSize = parsed.quizSize;
    if (typeof parsed.quizTrackFilter === "string") state.quizTrackFilter = normalizeQuizTrackFilter(parsed.quizTrackFilter);
  } catch {
    return;
  }
}

function saveQuizState() {
  try {
    window.localStorage.setItem(
      quizStateKey,
      JSON.stringify({
        quizSize: state.quizSize,
        quizTrackFilter: state.quizTrackFilter,
      }),
    );
  } catch {
    return;
  }
}

function hashForTab(tabName) {
  return sharedHashForTab(tabAliases, tabHashes, tabName);
}

function updateReferenceHash(tabName) {
  const normalizedTab = tabAliases[tabName] || tabName;
  const nextTabHash = hashForTab(normalizedTab);
  const params = new URLSearchParams();
  const normalizedTrack = normalizeQuizTrackFilter(state.quizTrackFilter);
  if (normalizedTab === "quizzes" && normalizedTrack !== "all") {
    params.set("track", normalizedTrack);
  }
  const nextHash = params.toString() ? `#${nextTabHash}?${params.toString()}` : `#${nextTabHash}`;
  if (window.location.hash !== nextHash) {
    history.replaceState(null, "", nextHash);
  }
}

function syncReferenceNavCurrent() {
  if (document.body.dataset.page === "quizzes") return;
  const activeHash = `#${hashForTab(state.tab)}`;
  document.querySelectorAll(".topnav-reference a[href]").forEach((link) => {
    const href = link.getAttribute("href") || "";
    if (!href.includes("#")) return;
    const linkHash = `#${href.split("#")[1]}`;
    if (linkHash === activeHash) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

function renderReferenceTabs() {
  const buttons = [...document.querySelectorAll("[data-reference-tab]")];
  const queryActive = Boolean(state.query.trim());

  buttons.forEach((item) => {
    const normalizedTab = tabAliases[item.dataset.referenceTab] || item.dataset.referenceTab;
    const active = normalizedTab === state.tab;
    const label = tabLabels[normalizedTab] || "Reference";
    const total = referenceData[normalizedTab]?.length || 0;
    const count = normalizedTab === "quizzes"
      ? itemsForTab(normalizedTab).filter((item) => quizTrackForItem(item) === (state.quizTrackFilter || "all")).length
      : itemsForTab(normalizedTab).length;

    item.classList.toggle("is-active", active);
    item.setAttribute("aria-selected", String(active));
    item.setAttribute("tabindex", active ? "0" : "-1");
    item.innerHTML = `
      <span>${escapeHtml(label)}</span>
      <small>${queryActive ? `${count}/${total}` : count}</small>
    `;
  });
}

function otherTabMatchesMarkup() {
  const query = state.query.trim();
  if (!query || state.tab === "quizzes") return "";
  const tabs = ["reference", "books", "people", "locations", "timeline", "versions", "traditions"];
  const suggestions = tabs
    .filter((tab) => tab !== state.tab && referenceData[tab])
    .map((tab) => ({ tab, label: tabLabels[tab] || tab, count: itemsForTab(tab).length }))
    .filter((entry) => entry.count > 0);
  if (!suggestions.length) return "";
  return `
    <div class="quiz-empty-actions">
      <span class="reference-other-label">Matches in other sections:</span>
      ${suggestions
        .map(
          (entry) =>
            `<button class="chip" type="button" data-switch-tab="${escapeHtml(entry.tab)}">${escapeHtml(entry.label)} (${entry.count})</button>`,
        )
        .join("")}
    </div>
  `;
}

function renderReference() {
  const grid = document.getElementById("reference-grid");
  const summary = document.getElementById("reference-summary");
  if (!grid || !summary) return;

  const items = filteredItems();
  const visibleItems = visibleQuizItems(items);
  const label = tabLabels[state.tab] || "Reference";
  const isPrayerPage = document.body.dataset.page === "prayer";
  const clearButton = document.querySelector("[data-clear-reference-search]");
  const trackChanged = state.tab === "quizzes"
    && lastRenderedQuizTrackFilter !== null
    && lastRenderedQuizTrackFilter !== state.quizTrackFilter;
  if (state.tab === "quizzes" && trackChanged && state.randomQuiz.length) {
    state.randomQuiz = [];
  }
  grid.dataset.referenceView = state.tab;
  if (clearButton) {
    clearButton.hidden = !state.query.trim();
  }
  renderReferenceTabs();
  syncReferenceNavCurrent();
  summary.innerHTML = isPrayerPage && state.tab === "prayer"
    ? `
      <span>Prayer guide</span>
      <strong>Start with the sections below</strong>
    `
    : `
      <span>${escapeHtml(label)}</span>
      <strong>${visibleItems.length} ${visibleItems.length === 1 ? "entry" : "entries"}</strong>
    `;

  const jumpTopMarkup = state.tab !== "quizzes" && items.length > 12
    ? `
      <div class="reference-jump-top">
        <a class="button button-secondary" href="#reference-browser">Back to search</a>
      </div>
    `
    : "";

  grid.innerHTML = items.length
    ? isPrayerPage && state.tab === "prayer"
      ? `
        <article class="card reference-empty">
          <h3>Prayer guide</h3>
          <p>This page opens straight into the Prayer guide. Use the sections below for the practical patterns, examples, and book guidance.</p>
        </article>
      `
      : state.tab === "quizzes"
      ? renderQuizView(items, { ...state, fixedQuizTrack: document.body.dataset.quizTrack || "", quizGuidePathPrefix: document.body.dataset.page === "quizzes" ? "../" : "./" })
      : `${items.map(referenceCard).join("")}${jumpTopMarkup}`
    : `
      <article class="card reference-empty">
        <h3>No matches in ${escapeHtml(label)}</h3>
        <p>Try a broader word, switch sections, or clear the search to browse the full list.</p>
        ${otherTabMatchesMarkup()}
      </article>
    `;

  lastRenderedQuizTrackFilter = state.quizTrackFilter;

  if (state.tab === "quizzes") {
    const trackButtons = [...document.querySelectorAll("[data-quiz-track-filter]")];
    trackButtons.forEach((button) => {
      const active = normalizeQuizTrackFilter(button.dataset.quizTrackFilter || "all") === state.quizTrackFilter;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    const status = document.querySelector(".quiz-track-status");
    if (status) {
      if (state.query.trim()) {
        const query = state.query.trim();
        status.textContent = `Showing ${quizTrackLabel(state.quizTrackFilter).toLowerCase()} cards for "${query}".`;
      } else {
        status.textContent = "Showing the full curriculum breakdown.";
      }
    }

    if (trackChanged) {
      const selector =
        state.quizTrackFilter ? `[data-quiz-track="${state.quizTrackFilter}"]` : "[data-quiz-track-view]";
      window.requestAnimationFrame(() => {
        document.querySelector(selector)?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }
}

function setupReferenceTabs() {
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-reference-tab]");
    if (!button) return;
    if ((button.dataset.referenceTab || "") === "quizzes" && document.body.dataset.page !== "quizzes") {
      window.location.href = "./quizzes.html#quizzes";
      return;
    }
    setReferenceTab(button.dataset.referenceTab || "reference", { updateHash: true });
  });

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-switch-tab]");
    if (!button) return;
    setReferenceTab(button.dataset.switchTab || "reference", { updateHash: true });
    document.getElementById("reference-browser")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  // Arrow keys move focus and activation between tab buttons, per the
  // WAI-ARIA tabs pattern. Buttons carry a roving tabindex.
  document.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;

    const activeButton = event.target.closest("[data-reference-tab]");
    const buttons = [...document.querySelectorAll("[data-reference-tab]")];
    if (!activeButton || !buttons.includes(activeButton)) return;

    event.preventDefault();
    const currentIndex = buttons.indexOf(activeButton);
    const nextIndex = event.key === "ArrowLeft"
      ? (currentIndex - 1 + buttons.length) % buttons.length
      : event.key === "ArrowRight"
        ? (currentIndex + 1) % buttons.length
        : event.key === "Home" ? 0 : buttons.length - 1;

    const nextButton = buttons[nextIndex];
    nextButton.focus();
    nextButton.click();
  });
}

function setReferenceTab(tabName, options = {}) {
  const normalizedTab = tabAliases[tabName] || tabName;
  const nextTab = referenceData[normalizedTab] ? normalizedTab : "reference";

  state.tab = nextTab;
  if (options.updateHash || state.quizTrackFilter !== "all") {
    updateReferenceHash(nextTab);
  }
  renderReference();
}

function setupReferenceSearch() {
  const search = document.getElementById("reference-search");
  if (!search) return;

  // Support deep links like reference.html?q=Messiah#vocabulary so other
  // pages (for example, drawer glossary terms) can land on a pre-filtered view.
  const initialQuery = new URLSearchParams(window.location.search).get("q");
  if (initialQuery) {
    search.value = initialQuery;
    state.query = initialQuery;
    history.replaceState(null, "", window.location.pathname + window.location.hash);
  }

  search.addEventListener("input", () => {
    state.query = search.value;
    state.randomQuiz = [];
    renderReference();
  });

  search.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && search.value) {
      event.preventDefault();
      search.value = "";
      state.query = "";
      state.randomQuiz = [];
      renderReference();
    }
  });

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-clear-reference-search]");
    if (!button) return;
    search.value = "";
    state.query = "";
    state.randomQuiz = [];
    renderReference();
    search.focus();
  });
}

function setupQuizControls() {
  document.addEventListener("change", (event) => {
    if (event.target.id !== "quiz-size") return;
    state.quizSize = event.target.value;
    state.randomQuiz = [];
    saveQuizState();
    renderReference();
  });

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-quiz-track-filter]");
    if (!button) return;

    state.quizTrackFilter = normalizeQuizTrackFilter(button.dataset.quizTrackFilter || "all");
    saveQuizState();
    if (document.body.dataset.page === "quizzes") {
      updateReferenceHash("quizzes");
    }
    renderReference();
  });

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-generate-quiz]");
    if (!button) return;

    const bank = quizQuestionBank(visibleQuizItems());
    const requested = state.quizSize === "all" ? bank.length : Number(state.quizSize);
    state.practiceAllOpen = false;
    state.randomQuiz = shuffleItems(bank).slice(0, Math.min(requested, bank.length));
    renderReference();

    window.requestAnimationFrame(() => {
      document.querySelector(".quiz-generator")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  document.addEventListener("click", (event) => {
    const toggle = event.target.closest("[data-toggle-practice-answers]");
    if (toggle) {
      state.practiceAllOpen = !state.practiceAllOpen;
      document.querySelectorAll(".quiz-random-list details.quiz-question").forEach((detail) => {
        detail.open = state.practiceAllOpen;
      });
      toggle.textContent = state.practiceAllOpen ? "Hide all answers" : "Reveal all answers";
      return;
    }

    const markBtn = event.target.closest("[data-mark-question]");
    if (markBtn) {
      const idx = Number(markBtn.dataset.markQuestion);
      const nextStatus = markBtn.dataset.markStatus;
      const item = state.randomQuiz[idx];
      if (!item) return;
      item.status = item.status === nextStatus ? undefined : nextStatus;
      const openStates = [...document.querySelectorAll(".quiz-random-list details.quiz-question")].map((el) => el.open);
      renderReference();
      const restored = [...document.querySelectorAll(".quiz-random-list details.quiz-question")];
      restored.forEach((el, i) => {
        if (openStates[i] !== undefined) el.open = openStates[i];
      });
      restored[idx]?.querySelector(`[data-mark-status="${nextStatus}"]`)?.focus({ preventScroll: true });
      return;
    }

    if (event.target.closest("[data-retry-missed]")) {
      const missed = state.randomQuiz.filter((q) => q.status === "review").map((q) => ({ ...q, status: undefined }));
      if (!missed.length) return;
      state.practiceAllOpen = false;
      state.randomQuiz = shuffleItems(missed);
      renderReference();
      return;
    }

    if (event.target.closest("[data-show-more-quizzes]")) {
      state.quizPageLimit = (state.quizPageLimit || 24) + 24;
      renderReference();
      return;
    }

    if (event.target.closest("[data-show-all-quizzes]")) {
      state.showAllQuizzes = true;
      renderReference();
    }
  });
}

function scrollToTargetFragment(hash) {
  const id = asText(hash).replace(/^#/, "").split("?")[0];
  if (!id) return false;
  let target = document.getElementById(id);
  if (!target && state.tab === "quizzes" && !state.showAllQuizzes) {
    state.showAllQuizzes = true;
    renderReference();
    target = document.getElementById(id);
  }
  if (!target) return false;
  if (target.tagName === "DETAILS" && !target.open) {
    target.open = true;
  }
  const parentDetails = target.closest("details");
  if (parentDetails && !parentDetails.open) {
    parentDetails.open = true;
  }
  target.scrollIntoView({ behavior: "auto", block: "start" });
  return true;
}

function setupReferenceHash(hadInitialHash) {
  const applyHash = (fromInitialLoad = false) => {
    const rawHash = window.location.hash;
    if (!rawHash) return;
    const { tab: tabName, quizTrackFilter } = parseHash(rawHash);
    if (!referenceData[tabName]) {
      scrollToTargetFragment(rawHash);
      return;
    }
    if (document.body.dataset.page === "quizzes" && tabName !== "quizzes") {
      window.location.replace("./quizzes.html#quizzes");
      return;
    }
    if (tabName === "quizzes" && document.body.dataset.page !== "quizzes") {
      window.location.replace("./quizzes.html#quizzes");
      return;
    }
    if (tabName === "quizzes") {
      state.quizTrackFilter = normalizeQuizTrackFilter(quizTrackFilter);
    }
    setReferenceTab(tabName);
    if (tabName === "quizzes") {
      updateReferenceHash(tabName);
    }
    if (!fromInitialLoad || hadInitialHash) {
      document.getElementById("reference-browser")?.scrollIntoView({ behavior: "auto", block: "start" });
    }
  };

  window.addEventListener("hashchange", () => applyHash(false));
  applyHash(true);
}

async function bootstrapReference() {
  const pageTab = document.body.dataset.referenceTab || "";
  const fixedTrack = document.body.dataset.quizTrack || "";
  const hadInitialHash = Boolean(window.location.hash);
  const summary = document.getElementById("reference-summary");
  if (summary && !summary.textContent.trim()) {
    summary.innerHTML = "<span>Loading</span><strong>Preparing entries…</strong>";
  }
  referenceData = await loadReferenceData();
  if (pageTab) {
    state.tab = pageTab;
  } else if (fixedTrack) {
    state.tab = "quizzes";
  }
  if (document.body.dataset.page === "quizzes" && !hadInitialHash) {
    history.replaceState(null, "", `#quizzes?track=${fixedTrack || "starter"}`);
  }
  loadQuizState();
  if (pageTab) {
    state.tab = pageTab;
  }
  if (fixedTrack) {
    state.quizTrackFilter = fixedTrack;
    state.tab = "quizzes";
  }
  setupReferenceTabs();
  setupReferenceSearch();
  setupQuizControls();
  renderReference();
  setupReferenceHash(hadInitialHash);
}

if (typeof document !== "undefined" && typeof window !== "undefined") {
  bootstrapReference();
}
