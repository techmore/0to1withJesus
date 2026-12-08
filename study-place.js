function setupStudyPlace() {
  // Store only a section address and its display name on this device.
  const year = document.querySelector("main[data-year]")?.dataset.year;
  const resume = document.querySelector("[data-resume]");
  const prefix = "jesus-guide:study-place:";

  function showSavedPlace() {
    if (!resume) return;
    resume.hidden = true;
    try {
      const savedYear = year || localStorage.getItem(prefix + "latest");
      if (!/^[1-4]$/.test(savedYear)) return;
      const place = JSON.parse(localStorage.getItem(prefix + savedYear));
      if (!place || typeof place.label !== "string" || !/^[a-z]+(?:-[a-z]+)*-\d+$/.test(place.id)) return;
      if (year && !document.getElementById(place.id)) return;
      const link = resume.querySelector("a");
      link.href = "./year-" + savedYear + ".html#" + place.id;
      link.textContent = "Continue Year " + savedYear + " · " + place.label;
      resume.hidden = false;
    } catch {
      // Lessons and their bookmark links work without browser storage.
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

    const title = target?.querySelector(":scope > strong > a");
    if (year && title && title.hash === location.hash) {
      try {
        localStorage.setItem(prefix + year, JSON.stringify({ id: target.id, label: title.textContent.trim() }));
        localStorage.setItem(prefix + "latest", year);
      } catch {
        // The current URL still preserves the selected unit.
      }
    }
    showSavedPlace();
  }

  openPlace();
  window.addEventListener("hashchange", openPlace);
  window.addEventListener("pageshow", openPlace);
  window.addEventListener("storage", showSavedPlace);
}

if (typeof document !== "undefined") setupStudyPlace();
