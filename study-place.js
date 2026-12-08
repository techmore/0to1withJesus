function setupStudyPlace() {
  const latin = Boolean(document.querySelector('main[data-course="latin"]'));
  const course = latin ? "latin" : document.querySelector("main[data-year]")?.dataset.year;
  const resume = document.querySelector("[data-resume]");
  const prefix = "jesus-guide:study-place:";
  const groups = [
    [["first-session", 5], ["foundation", 8], ["interpretation", 8], ["greek", 28]],
    [["hebrew", 28]],
    [["history", 12], ["doctrine", 12]],
    [["preaching", 12], ["care", 12]]
  ];
  const lists = Object.fromEntries(groups.map((sections, index) => [String(index + 1),
    sections.flatMap(([name, count]) => Array.from({ length: count }, (_, i) => name + "-" + (i + 1)))
  ]));
  const controls = new Map();
  const readingPreview = document.querySelector("[data-next-reading]");
  const nextLink = readingPreview ? document.createElement("a") : null;
  if (nextLink) nextLink.className = "next-lesson-link";
  const resumeKey = latin ? "latest:latin" : "latest";
  const memory = new Map();
  let temporary = false;

  function read(key) {
    if (memory.has(key)) return memory.get(key);
    try {
      return localStorage.getItem(prefix + key);
    } catch {
      temporary = true;
      return null;
    }
  }

  function write(key, value) {
    try {
      if (value === null) localStorage.removeItem(prefix + key);
      else localStorage.setItem(prefix + key, value);
      memory.delete(key);
    } catch {
      temporary = true;
      memory.set(key, value);
    }
  }

  function progress(track) {
    const lessons = lists[track];
    const remaining = lessons.filter(id => read("done:" + track + ":" + id) !== "1");
    const count = lessons.length - remaining.length;
    return { next: remaining[0], count, total: lessons.length,
      summary: count + " of " + lessons.length + " lessons complete (" + Math.round(100 * count / lessons.length) + "%)" };
  }

  function showProgress() {
    const latest = read(resumeKey);
    for (const group of document.querySelectorAll("[data-year-progress]")) {
      group.textContent = progress(group.dataset.yearProgress).summary;
    }
    const saved = course || (Object.hasOwn(lists, latest) && latest);
    if (!resume) return;
    resume.hidden = !saved;
    if (!saved) return;
    let track = saved;
    if (!course && !progress(saved).next) track = Object.keys(lists).find(n => progress(n).next) || saved;
    const state = progress(track);
    const link = resume.querySelector("a");
    const path = latin ? "./latin.html" : "./year-" + track + ".html";
    const name = latin ? "Latin" : "Year " + track;
    link.href = path + "#" + (state.next || "lessons");
    const title = controls.get(state.next)?.title;
    link.textContent = state.next
      ? "Continue " + name + " · " + (title || "Next unfinished lesson")
      : "Review " + name + " · All lessons complete";
    if (readingPreview) {
      const reading = controls.get(state.next)?.reading;
      readingPreview.replaceChildren();
      if (reading) readingPreview.append(reading.cloneNode(true));
      link.textContent = state.next ? "Open lesson · " + title : "Review completed lessons";
      document.querySelector("[data-session-heading]").textContent = state.next
        ? (state.count ? "Your next lesson" : "Your first lesson")
        : "Year " + track + " complete";
      nextLink.href = link.href;
      nextLink.textContent = state.next ? "Next unfinished lesson · " + title : "Back to year overview";
      if (!state.next) nextLink.href = "#year-overview";
    }
    resume.hidden = false;
    if (course) {
      for (const [id, { input }] of controls) input.checked = read("done:" + course + ":" + id) === "1";
      const note = document.querySelector("[data-progress-note]");
      note.textContent = temporary ? "This browser cannot save progress. Checks last only on this page."
        : "Check off each lesson as you finish. Your progress is saved in this browser.";
    }
  }

  function openPlace() {
    const target = document.getElementById(location.hash.slice(1));
    const legacy = target?.closest("[data-legacy-year]");
    if (legacy) {
      location.replace("./year-" + legacy.dataset.legacyYear + ".html#" + target.id);
      return;
    }
    const group = target?.closest("details");
    if (group && !group.open) {
      group.open = true;
      target.scrollIntoView({ behavior: "instant" });
    }
    if (course && controls.has(target?.id)) write(resumeKey, course);
    showProgress();
  }

  for (const item of document.querySelectorAll("#lessons li[id]")) {
    const title = item.querySelector(":scope > strong > a")?.textContent.trim();
    if (!title) continue;
    const input = document.createElement("input");
    input.type = "checkbox";
    input.setAttribute("aria-label", "Mark complete · " + title);
    const label = document.createElement("label");
    label.className = "lesson-completion";
    label.append(input, " Mark complete");
    item.append(label);
    controls.set(item.id, { input, title, reading: item.querySelector(".lesson-reading") });
    input.addEventListener("change", () => {
      write("done:" + course + ":" + item.id, input.checked ? "1" : null);
      write(resumeKey, course);
      if (nextLink) {
        nextLink.remove();
        if (input.checked) item.append(nextLink);
      }
      showProgress();
    });
  }

  if (latin) lists.latin = Array.from(controls.keys());

  // Explicit book and lesson links take priority over automatic resume.
  if (course && !location.hash && read(resumeKey) === course) {
    const next = progress(course).next;
    if (next) location.replace("#" + next);
  }
  openPlace();
  window.addEventListener("hashchange", openPlace);
  window.addEventListener("pageshow", openPlace);
  window.addEventListener("storage", showProgress);
}

if (typeof document !== "undefined") setupStudyPlace();
