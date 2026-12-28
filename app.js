(function () {
  const DATA = window.BOBS_DATA;
  const STORAGE_KEY_V1 = "bobs_list_state_v1";
  const STORAGE_KEY_V2 = "bobs_list_state_v2";
  const PRODUCE_BY_ID = new Map(DATA.produce.map((item) => [item.id, item]));
  const ID_MIGRATION = { "bramley-apples": "cox-gala-apples" };

  const state = loadState();
  let realMonth = getCalendarMonth();
  let viewedMonth = realMonth;
  let activeFilter = "all";
  let lastUndo = null;
  let pendingFocus = null;

  const monthSelect = document.getElementById("monthSelect");
  const filterStrip = document.getElementById("filterStrip");
  const produceGrid = document.getElementById("produceGrid");
  const seasonCount = document.getElementById("seasonCount");
  const restoreHiddenBtn = document.getElementById("restoreHiddenBtn");

  const quickAddForm = document.getElementById("quickAddForm");
  const quickAddInput = document.getElementById("quickAddInput");
  const quickAddAisle = document.getElementById("quickAddAisle");
  const staplesChips = document.getElementById("staplesChips");
  const listGroups = document.getElementById("listGroups");
  const listSummary = document.getElementById("listSummary");
  const clearTickedBtn = document.getElementById("clearTickedBtn");
  const navBadge = document.getElementById("navBadge");

  const toastEl = document.getElementById("toast");
  const toastTextEl = document.getElementById("toastText");
  const toastUndoBtn = document.getElementById("toastUndoBtn");

  function getCalendarMonth() {
    return new Date().getMonth() + 1;
  }

  function normalizeName(name) {
    return name.trim().toLowerCase();
  }

  function migrateV1ToV2(v1) {
    const items = Array.isArray(v1?.items)
      ? v1.items
          .map((item) => {
            const mappedId = ID_MIGRATION[item.produceId] || item.produceId;
            const matchedProduce = mappedId
              ? PRODUCE_BY_ID.get(mappedId)
              : DATA.produce.find((p) => normalizeName(p.name) === normalizeName(item.name || ""));
            return {
              id: item.id || `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              name: String(item.name || "").trim(),
              aisle: DATA.aisles.includes(item.aisle) ? item.aisle : "Other",
              produceId: matchedProduce ? matchedProduce.id : null,
              fallbackNote: matchedProduce ? "" : String(item.note || item.fallbackNote || ""),
              ticked: Boolean(item.ticked)
            };
          })
          .filter((i) => i.name)
      : [];

    const hiddenIds = Array.isArray(v1?.hiddenIds)
      ? [...new Set(v1.hiddenIds.map((id) => ID_MIGRATION[id] || id))]
      : [];

    const aisleMap = {};
    items.forEach((item) => {
      aisleMap[normalizeName(item.name)] = item.aisle;
    });

    return { items, hiddenIds, aisleMap };
  }

  function loadState() {
    try {
      const rawV2 = localStorage.getItem(STORAGE_KEY_V2);
      if (rawV2) {
        const saved = JSON.parse(rawV2);
        return {
          items: Array.isArray(saved?.items) ? saved.items : [],
          hiddenIds: Array.isArray(saved?.hiddenIds) ? saved.hiddenIds : [],
          aisleMap: saved?.aisleMap && typeof saved.aisleMap === "object" ? saved.aisleMap : {}
        };
      }

      const rawV1 = localStorage.getItem(STORAGE_KEY_V1);
      if (rawV1) {
        const migrated = migrateV1ToV2(JSON.parse(rawV1));
        try {
          localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(migrated));
        } catch {
          // Ignore quota error on migration write
        }
        return migrated;
      }
    } catch {
      // Fall through to empty state
    }
    return { items: [], hiddenIds: [], aisleMap: {} };
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(state));
      return true;
    } catch {
      showToast("Storage full — changes may not persist", { persistentWarning: true });
      return false;
    }
  }

  function showToast(message, { allowUndo = false, persistentWarning = false, focusUndo = false } = {}) {
    toastTextEl.textContent = message;
    toastUndoBtn.classList.toggle("hidden", !allowUndo);
    toastEl.classList.add("show");
    if (allowUndo && focusUndo) toastUndoBtn.focus();
    clearTimeout(showToast.timer);
    const duration = persistentWarning ? 8000 : allowUndo ? 8000 : 2000;
    showToast.timer = setTimeout(() => {
      toastEl.classList.remove("show");
      toastUndoBtn.classList.add("hidden");
      lastUndo = null;
    }, duration);
  }

  toastEl.addEventListener("click", (e) => {
    if (e.target === toastUndoBtn) return;
    toastEl.classList.remove("show");
    toastUndoBtn.classList.add("hidden");
    lastUndo = null;
  });

  toastUndoBtn.addEventListener("click", () => {
    if (!lastUndo) return;
    const action = lastUndo;
    lastUndo = null;
    toastEl.classList.remove("show");
    toastUndoBtn.classList.add("hidden");

    if (action.type === "remove") {
      const insertAt = Math.min(Math.max(action.index, 0), state.items.length);
      state.items.splice(insertAt, 0, action.item);
      pendingFocus = { type: "list-item", id: action.item.id };
      const saved = saveState();
      renderSeason();
      renderList();
      if (saved) showToast(`Restored ${action.item.name}`);
    } else if (action.type === "hide") {
      state.hiddenIds = state.hiddenIds.filter((id) => id !== action.produceId);
      pendingFocus = { type: "hide-btn", id: action.produceId };
      const saved = saveState();
      renderSeason();
      if (saved) showToast("Restored to In Season");
    }
  });

  function getLiveProduceOrigin(produceId, month = realMonth) {
    const item = PRODUCE_BY_ID.get(produceId);
    if (!item) return "";
    return item.months[month]?.origin ?? "Not in season this month";
  }

  function syncMonthOnResume() {
    const nextRealMonth = getCalendarMonth();
    if (nextRealMonth !== realMonth) {
      const wasTrackingRealMonth = viewedMonth === realMonth;
      realMonth = nextRealMonth;
      if (wasTrackingRealMonth) {
        viewedMonth = realMonth;
        monthSelect.value = String(viewedMonth);
      }
      renderSeason();
      renderList();
    }
  }

  function initMonthPicker() {
    monthSelect.innerHTML = "";
    DATA.months.forEach((name, idx) => {
      const opt = document.createElement("option");
      opt.value = String(idx + 1);
      opt.textContent = name;
      opt.selected = idx + 1 === viewedMonth;
      monthSelect.appendChild(opt);
    });

    monthSelect.addEventListener("change", (e) => {
      viewedMonth = Number(e.target.value);
      renderSeason();
    });

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") syncMonthOnResume();
    });
  }

  function initTabs() {
    document.querySelectorAll(".nav-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        const target = tab.dataset.screen;
        document.querySelectorAll(".nav-tab").forEach((t) => {
          const isActive = t === tab;
          t.classList.toggle("active", isActive);
          if (isActive) t.setAttribute("aria-current", "page");
          else t.removeAttribute("aria-current");
        });
        document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === target));
      });
    });
  }

  function initFilters() {
    filterStrip.addEventListener("click", (e) => {
      const pill = e.target.closest(".filter-pill");
      if (!pill) return;
      activeFilter = pill.dataset.filter;
      filterStrip.querySelectorAll(".filter-pill").forEach((btn) => {
        const isPressed = btn === pill;
        btn.classList.toggle("active", isPressed);
        btn.setAttribute("aria-pressed", String(isPressed));
      });
      renderSeason();
    });

    restoreHiddenBtn.addEventListener("click", () => {
      state.hiddenIds = [];
      const saved = saveState();
      renderSeason();
      if (saved) showToast("Hidden produce restored");
    });
  }

  function findExistingItem(name, produceId = null) {
    const norm = normalizeName(name);
    return state.items.find((item) => {
      if (produceId && item.produceId === produceId) return true;
      return normalizeName(item.name) === norm;
    });
  }

  function addItem({ name, aisle = "", produceId = null, previewOrigin = "" }) {
    const cleanName = name.trim();
    if (!cleanName) return;

    const norm = normalizeName(cleanName);
    const existing = findExistingItem(cleanName, produceId);
    const rememberedAisle = state.aisleMap[norm];

    const chosenAisle = aisle
      ? aisle
      : existing
        ? existing.aisle
        : rememberedAisle || "Other";

    state.aisleMap[norm] = chosenAisle;

    if (existing) {
      const wasTicked = existing.ticked;
      existing.ticked = false;
      existing.aisle = chosenAisle;
      if (produceId) existing.produceId = produceId;
      const saved = saveState();
      renderSeason();
      renderList();
      if (saved) {
        showToast(wasTicked ? `Unticked ${cleanName}` : `${cleanName} is already on your list`);
      }
      return;
    }

    state.items.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      aisle: chosenAisle,
      produceId,
      fallbackNote: produceId ? "" : previewOrigin,
      ticked: false
    });

    const saved = saveState();
    renderSeason();
    renderList();
    if (saved) showToast(`Added ${cleanName}`);
  }

  function renderSeason() {
    const items = DATA.produce
      .map((item) => {
        const entry = item.months[viewedMonth];
        if (!entry) return null;
        return { ...item, ...entry };
      })
      .filter(Boolean)
      .filter((item) => !state.hiddenIds.includes(item.id))
      .filter((item) => {
        if (activeFilter === "all") return true;
        if (activeFilter === "peak") return item.status === "peak";
        if (activeFilter === "uk") return item.origin.includes("🇬🇧");
        return item.category === activeFilter || item.tags?.includes(activeFilter);
      });

    items.sort((a, b) =>
      a.status === b.status ? a.name.localeCompare(b.name) : a.status === "peak" ? -1 : 1
    );

    const previewNote = viewedMonth !== realMonth ? ` (previewing ${DATA.months[viewedMonth - 1]})` : "";
    seasonCount.textContent = `${items.length} ${items.length === 1 ? "item" : "items"} in ${DATA.months[viewedMonth - 1]}${previewNote}`;
    restoreHiddenBtn.classList.toggle("hidden", state.hiddenIds.length === 0);

    produceGrid.innerHTML = "";
    if (items.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      const p = document.createElement("p");
      p.textContent = `Nothing matches this filter for ${DATA.months[viewedMonth - 1]}.`;
      empty.appendChild(p);
      produceGrid.appendChild(empty);
      return;
    }

    items.forEach((item) => {
      const existing = findExistingItem(item.name, item.id);
      const isActiveInList = Boolean(existing && !existing.ticked);

      const card = document.createElement("article");
      card.className = `produce-card cat-${item.category}`;

      const top = document.createElement("div");
      top.className = "card-top";

      const badges = document.createElement("div");
      badges.className = "badge-row";
      const badge = document.createElement("span");
      badge.className = `status-badge ${item.status === "peak" ? "peak" : "in-season"}`;
      badge.textContent = item.status === "peak" ? "🔥 Peak Now" : "✨ In Season";
      badges.appendChild(badge);

      const hideBtn = document.createElement("button");
      hideBtn.className = "btn-hide";
      hideBtn.type = "button";
      hideBtn.dataset.hideId = item.id;
      hideBtn.textContent = "✕";
      hideBtn.setAttribute("aria-label", `Hide ${item.name}`);
      hideBtn.addEventListener("click", () => {
        state.hiddenIds.push(item.id);
        lastUndo = { type: "hide", produceId: item.id };
        const saved = saveState();
        renderSeason();
        if (saved) showToast(`Hidden ${item.name}`, { allowUndo: true, focusUndo: true });
      });

      top.append(badges, hideBtn);

      const title = document.createElement("h2");
      title.className = "item-title";
      title.textContent = item.name;

      const origin = document.createElement("p");
      origin.className = "origin-cue";
      origin.textContent = `Likely origin: ${item.origin}`;

      const body = document.createElement("div");
      body.append(top, title, origin);

      const addBtn = document.createElement("button");
      addBtn.className = `btn-add-item ${isActiveInList ? "in-list" : ""}`;
      addBtn.type = "button";
      addBtn.textContent = isActiveInList ? "✓ On My List" : "+ Add to List";
      addBtn.addEventListener("click", () => {
        addItem({
          name: item.name,
          aisle: "Fresh Produce",
          produceId: item.id,
          previewOrigin: item.origin
        });
      });

      card.append(body, addBtn);
      produceGrid.appendChild(card);
    });

    if (pendingFocus?.type === "hide-btn") {
      const target = produceGrid.querySelector(`[data-hide-id="${CSS.escape(pendingFocus.id)}"]`);
      if (target) target.focus();
      pendingFocus = null;
    }
  }

  function renderStaples() {
    staplesChips.innerHTML = "";
    DATA.staples.forEach((staple) => {
      const btn = document.createElement("button");
      btn.className = "staple-chip";
      btn.type = "button";
      btn.textContent = `+ ${staple.name}`;
      btn.addEventListener("click", () => addItem({ name: staple.name, aisle: staple.aisle }));
      staplesChips.appendChild(btn);
    });
  }

  function renderList() {
    const remaining = state.items.filter((i) => !i.ticked).length;
    const tickedCount = state.items.length - remaining;

    navBadge.textContent = String(remaining);
    navBadge.classList.toggle("hidden", remaining === 0);

    listGroups.innerHTML = "";
    if (state.items.length === 0) {
      listSummary.textContent = "Your list is empty";
      clearTickedBtn.classList.add("hidden");
      const empty = document.createElement("div");
      empty.className = "empty-state";
      const icon = document.createElement("div");
      icon.style.fontSize = "1.8rem";
      icon.textContent = "🧺";
      const p = document.createElement("p");
      p.textContent = "Tap items from In Season or add your weekly staples above.";
      empty.append(icon, p);
      listGroups.appendChild(empty);
      return;
    }

    listSummary.textContent = `${remaining} left to grab`;
    clearTickedBtn.classList.toggle("hidden", tickedCount === 0);

    DATA.aisles.forEach((aisle) => {
      const groupItems = state.items.filter((item) => item.aisle === aisle);
      if (groupItems.length === 0) return;

      const card = document.createElement("div");
      card.className = "aisle-card";

      const header = document.createElement("div");
      const slug = aisle.toLowerCase().replace(/[^a-z]+/g, "-");
      header.className = `aisle-header aisle-${slug}`;
      const hTitle = document.createElement("span");
      hTitle.textContent = aisle;
      const hCount = document.createElement("span");
      hCount.textContent = String(groupItems.length);
      header.append(hTitle, hCount);
      card.appendChild(header);

      groupItems.forEach((item) => {
        const rowWrapper = document.createElement("div");
        rowWrapper.className = "list-row";

        const row = document.createElement("div");
        row.className = `list-item ${item.ticked ? "ticked" : ""}`;
        row.dataset.itemId = item.id;
        row.tabIndex = 0;
        row.setAttribute("role", "checkbox");
        row.setAttribute("aria-checked", String(item.ticked));

        const check = document.createElement("span");
        check.className = "circle-check";
        check.setAttribute("aria-hidden", "true");
        check.textContent = "✓";

        const textWrap = document.createElement("div");
        textWrap.className = "list-item-text";

        const nameEl = document.createElement("div");
        nameEl.className = "list-item-name";
        nameEl.textContent = item.name;
        textWrap.appendChild(nameEl);

        const noteText = item.produceId
          ? getLiveProduceOrigin(item.produceId, realMonth)
          : item.fallbackNote;

        if (noteText) {
          const noteEl = document.createElement("div");
          noteEl.className = "list-item-note";
          noteEl.textContent = noteText === "Not in season this month"
            ? noteText
            : `Likely origin: ${noteText}`;
          textWrap.appendChild(noteEl);
        }

        const toggle = () => {
          item.ticked = !item.ticked;
          pendingFocus = { type: "list-item", id: item.id };
          saveState();
          renderList();
          renderSeason();
        };

        row.addEventListener("click", toggle);
        row.addEventListener("keydown", (e) => {
          if (e.target !== row) return;
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            toggle();
          }
        });

        row.append(check, textWrap);

        const removeBtn = document.createElement("button");
        removeBtn.className = "btn-remove-row";
        removeBtn.type = "button";
        removeBtn.textContent = "✕";
        removeBtn.setAttribute("aria-label", `Remove ${item.name}`);
        removeBtn.addEventListener("click", () => {
          const idx = state.items.findIndex((i) => i.id === item.id);
          lastUndo = { type: "remove", item, index: idx };
          state.items = state.items.filter((i) => i.id !== item.id);
          const saved = saveState();
          renderSeason();
          renderList();
          if (saved) showToast(`Removed ${item.name}`, { allowUndo: true, focusUndo: true });
        });

        rowWrapper.append(row, removeBtn);
        card.appendChild(rowWrapper);
      });

      listGroups.appendChild(card);
    });

    if (pendingFocus?.type === "list-item") {
      const target = listGroups.querySelector(`[data-item-id="${CSS.escape(pendingFocus.id)}"]`);
      if (target) target.focus();
      pendingFocus = null;
    }
  }

  quickAddForm.addEventListener("submit", (e) => {
    e.preventDefault();
    addItem({ name: quickAddInput.value, aisle: quickAddAisle.value });
    quickAddInput.value = "";
    quickAddAisle.value = "";
    quickAddInput.focus();
  });

  clearTickedBtn.addEventListener("click", () => {
    state.items = state.items.filter((i) => !i.ticked);
    const saved = saveState();
    renderSeason();
    renderList();
    if (saved) showToast("Cleared ticked items");
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  initMonthPicker();
  initTabs();
  initFilters();
  renderStaples();
  renderSeason();
  renderList();
})();