function setupStudyPlace() {
  const year = document.querySelector("main[data-year]")?.dataset.year;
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

  function progress(number) {
    const lessons = lists[number];
    const remaining = lessons.filter(id => read("done:" + number + ":" + id) !== "1");
    const count = lessons.length - remaining.length;
    return { next: remaining[0], count, total: lessons.length,
      summary: count + " of " + lessons.length + " lessons complete (" + Math.round(100 * count / lessons.length) + "%)" };
  }

  function showProgress() {
    const latest = read("latest");
    for (const group of document.querySelectorAll("[data-year-progress]")) {
      group.textContent = progress(group.dataset.yearProgress).summary;
    }
    const saved = year || (Object.hasOwn(lists, latest) && latest);
    if (!resume) return;
    resume.hidden = !saved;
    if (!saved) return;
    let number = saved;
    if (!year && !progress(saved).next) number = Object.keys(lists).find(n => progress(n).next) || saved;
    const state = progress(number);
    const link = resume.querySelector("a");
    link.href = "./year-" + number + ".html#" + (state.next || "lessons");
    const title = controls.get(state.next)?.title;
    link.textContent = state.next
      ? "Continue Year " + number + " · " + (title || "Next unfinished lesson")
      : "Review Year " + number + " · All lessons complete";
    resume.hidden = false;
    if (year) {
      for (const [id, { input }] of controls) input.checked = read("done:" + year + ":" + id) === "1";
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
    if (year && controls.has(target?.id)) write("latest", year);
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
    controls.set(item.id, { input, title });
    input.addEventListener("change", () => {
      write("done:" + year + ":" + item.id, input.checked ? "1" : null);
      write("latest", year);
      showProgress();
    });
  }

  // A return through the year address resumes study; explicit book and lesson links take priority.
  if (year && !location.hash && read("latest") === year) {
    const next = progress(year).next;
    if (next) location.replace("#" + next);
  }
  openPlace();
  window.addEventListener("hashchange", openPlace);
  window.addEventListener("pageshow", openPlace);
  window.addEventListener("storage", showProgress);
}

if (typeof document !== "undefined") setupStudyPlace();
