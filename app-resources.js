import { resources } from './resource-data.js';
import { renderGroupedResources, renderResourceFilters, renderStarterResources } from './app-view.js';

function setupResourceFilters() {
  const search = document.getElementById("resource-search");
  const chips = [...document.querySelectorAll("[data-filter]")];
  const sections = document.querySelectorAll("[data-resource-section]");
  const status = document.getElementById("resource-result");
  const clear = document.getElementById("resource-clear");

  let activeFilter = "all";

  const apply = () => {
    const query = (search?.value || "").trim().toLowerCase();

    const filtering = Boolean(query || activeFilter !== "all");
    let matches = 0;
    sections.forEach((section) => {
      const featured = section.dataset.resourceSection === "featured";
      let visible = 0;
      section.querySelectorAll(".resource-card").forEach((card) => {
        const show = (!filtering || !featured)
          && (activeFilter === "all" || card.dataset.category === activeFilter)
          && card.dataset.search.includes(query);
        card.hidden = !show;
        if (show) visible++;
      });
      section.hidden = visible === 0;
      if (!featured) matches += visible;
    });
    status.textContent = filtering
      ? (matches ? matches + (matches === 1 ? " resource found." : " resources found.") : "No matching resources. Try another word or clear the filters.")
      : "";
    clear.hidden = !filtering;
  };

  search?.addEventListener("input", apply);

  search?.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && search.value) {
      event.preventDefault();
      search.value = "";
      apply();
    }
  });

  clear.addEventListener("click", () => {
    search.value = "";
    chips.find(chip => chip.dataset.filter === "all").click();
    search.focus();
  });

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      activeFilter = chip.dataset.filter || "all";
      chips.forEach((button) => {
        const isActive = button === chip;
        button.classList.toggle("is-active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
      });
      apply();
    });
  });

  const params = new URLSearchParams(window.location.search);
  const initialQuery = params.get("q");
  const initialFilter = params.get("filter");
  if (initialQuery && search) {
    search.value = initialQuery;
  }
  if (initialFilter) {
    const match = chips.find((chip) => chip.dataset.filter === initialFilter);
    if (match) {
      activeFilter = initialFilter;
      chips.forEach((button) => {
        const isActive = button === match;
        button.classList.toggle("is-active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
      });
    }
  }
  if (initialQuery || initialFilter) {
    apply();
  }
}

export function setupResources() {
  const resourceGrid = document.getElementById("resource-grid");
  if (resourceGrid) {
    resourceGrid.innerHTML = `${renderStarterResources(resources)}${renderGroupedResources(resources)}`;
  }

  const resourceChips = document.querySelector(".resource-toolbar .chips");
  if (resourceChips) {
    resourceChips.innerHTML = renderResourceFilters(resources);
  }

  setupResourceFilters();
}
