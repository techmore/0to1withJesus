import { firstSevenDays } from './first-path-data.js';
import { firstDayCard } from './app-view.js';

export function setupFirstPath() {
  const grid = document.getElementById("first-days-grid");
  const progress = document.getElementById("path-progress-count");
  const meter = document.getElementById("path-progress-meter");
  const nextStep = document.getElementById("path-next-step");
  const reset = document.getElementById("path-reset");
  const storageKey = "the-way-first-seven-days";

  if (!grid) return;

  const validDayIds = new Set(firstSevenDays.map((item) => String(item.day)));

  const load = () => {
    try {
      const parsed = JSON.parse(window.localStorage.getItem(storageKey) || "[]");
      return new Set(Array.isArray(parsed) ? parsed.filter((day) => validDayIds.has(String(day))).map(String) : []);
    } catch {
      return new Set();
    }
  };

  const save = (completedDays) => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify([...completedDays]));
    } catch {
      return;
    }
  };

  const render = () => {
    // Re-rendering replaces every checkbox, so remember which one had focus
    // and restore it afterwards to keep keyboard users in place.
    const focusedDay = document.activeElement?.dataset?.pathCheck || null;
    const completedDays = load();
    const nextItem = firstSevenDays.find((item) => !completedDays.has(String(item.day))) || null;
    grid.innerHTML = firstSevenDays
      .map((item) => firstDayCard(item, completedDays, nextItem ? nextItem.day : null))
      .join("");
    if (progress) progress.textContent = `${completedDays.size} of ${firstSevenDays.length} days`;
    if (meter) {
      meter.max = firstSevenDays.length;
      meter.value = completedDays.size;
    }
    if (reset) reset.hidden = completedDays.size === 0;
    if (nextStep) {
      if (!nextItem) {
        nextStep.innerHTML = `All 7 days finished. Continue to <a class="link" href="#after-week-one">After Week One</a>, <a class="link" href="./prayer.html">Prayer</a>, or <a class="link" href="./roadmap.html">Study roadmap</a>.`;
      } else if (completedDays.size > 0) {
        nextStep.innerHTML = `Next up: <a class="link" href="#path-day-${nextItem.day}">Day ${nextItem.day} (${nextItem.reading})</a>`;
      } else {
        nextStep.textContent = "Start with Day 1: John 1, then check off each day as you finish.";
      }
    }

    grid.querySelectorAll("[data-path-check]").forEach((input) => {
      input.addEventListener("change", () => {
        const next = load();
        input.checked ? next.add(input.dataset.pathCheck) : next.delete(input.dataset.pathCheck);
        save(next);
        render();
      });
    });

    if (focusedDay) {
      grid.querySelector(`[data-path-check="${focusedDay}"]`)?.focus({ preventScroll: true });
    }
  };

  reset?.addEventListener("click", () => {
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      return;
    }
    render();
  });

  render();
  const summary = progress?.closest(".path-summary");
  if (summary) summary.hidden = false;
}
