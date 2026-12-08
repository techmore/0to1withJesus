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
  const yearOverviewProgress = course
    ? (() => {
        const label = document.querySelector("[data-year-progress]");
        if (!label) return null;
        const meter = document.createElement("progress");
        meter.className = "year-progress";
        label.insertAdjacentElement("afterend", meter);
        return meter;
      })()
    : null;
  const resetCourseButton = course && resume
    ? (() => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "button button-secondary year-reset-button";
        btn.textContent = "Reset course progress";
        btn.hidden = true;
        resume.append(" ", btn);
        return btn;
      })()
    : null;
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

  function progress(track, lessons = lists[track]) {
    const remaining = lessons.filter(id => read("done:" + track + ":" + id) !== "1");
    const count = lessons.length - remaining.length;
    return { next: remaining[0], count, total: lessons.length,
      summary: count + " of " + lessons.length + " lessons complete (" + Math.round(100 * count / lessons.length) + "%)" };
  }

  // Read the assignments from the published course pages so edits to a lesson
  // also update its roadmap card. Existing completion keys work for every track.
  const trackViews = [];
  async function loadTrack(card) {
    const track = card.dataset.studyTrack;
    const link = card.querySelector("[data-track-lesson]");
    const path = link.href;
    const status = card.querySelector("[data-track-status]");
    const meter = card.querySelector("progress");
    const preview = card.querySelector("[data-track-reading]");
    try {
      const response = await fetch(path);
      if (!response.ok) throw new Error("Course unavailable");
      const page = new DOMParser().parseFromString(await response.text(), "text/html");
      const lessons = new Map();
      for (const row of page.querySelectorAll("#lessons li[id]")) {
        const title = row.querySelector(":scope > strong > a").textContent.trim();
        const reading = document.createElement("p");
        reading.className = "lesson-reading";
        if (track === "latin") {
          const courseReading = row.querySelector(":scope > p > a");
          const passage = row.querySelector(":scope > p > b > a");
          reading.append("Read ", courseReading.cloneNode(true), " · Translate ", passage.cloneNode(true));
        } else {
          const assignment = row.querySelector(".lesson-reading");
          reading.append(...Array.from(assignment.childNodes, node => node.cloneNode(true)));
        }
        for (const anchor of reading.querySelectorAll("a[href]")) {
          anchor.href = new URL(anchor.getAttribute("href"), path).href;
        }
        lessons.set(row.id, { title, reading });
      }
      if (!lessons.size) throw new Error("Course has no lessons");
      const ids = Array.from(lessons.keys());
      function refresh() {
        const state = progress(track, ids);
        const next = lessons.get(state.next);
        status.textContent = temporary ? "Saved progress is unavailable in this browser." : state.summary;
        meter.max = state.total;
        meter.value = state.count;
        meter.hidden = temporary;
        preview.replaceChildren();
        if (next) preview.append(next.reading);
        link.href = path + "#" + (state.next || "lessons");
        link.textContent = next ? "Open lesson · " + next.title : "Review completed lessons";
      }
      trackViews.push(refresh);
      refresh();
    } catch {
      status.textContent = "Open the course to see your next assignment.";
    }
  }

  function showProgress() {
    for (const refresh of trackViews) refresh();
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
      for (const [id, { input, item }] of controls) {
        const done = read("done:" + course + ":" + id) === "1";
        input.checked = done;
        item.classList.toggle("is-complete", done);
      }
      if (yearOverviewProgress) {
        const courseState = progress(course);
        yearOverviewProgress.max = courseState.total;
        yearOverviewProgress.value = courseState.count;
        yearOverviewProgress.hidden = temporary;
        if (resetCourseButton) {
          resetCourseButton.hidden = courseState.count === 0;
        }
      }
      const note = document.querySelector("[data-progress-note]");
      if (note) {
        note.textContent = temporary ? "This browser cannot save progress. Checks last only on this page."
          : "Check off each lesson as you finish. Your progress is saved in this browser.";
      }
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
    controls.set(item.id, { input, item, title, reading: item.querySelector(".lesson-reading") });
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

  if (resetCourseButton) {
    resetCourseButton.addEventListener("click", () => {
      for (const id of controls.keys()) {
        write("done:" + course + ":" + id, null);
      }
      if (read(resumeKey) === course) write(resumeKey, null);
      if (nextLink) nextLink.remove();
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
  for (const card of document.querySelectorAll("[data-study-track]")) loadTrack(card);
  window.addEventListener("hashchange", openPlace);
  window.addEventListener("pageshow", openPlace);
  window.addEventListener("storage", showProgress);
}

if (typeof document !== "undefined") setupStudyPlace();
