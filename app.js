(() => {
  "use strict";

  const RAW = window.BOBS_DATA;
  if (!RAW || !Array.isArray(RAW.produce)) {
    console.error("BOBS_DATA missing or invalid");
    return;
  }

  const $ = (id) => document.getElementById(id);
  const monthNow = new Date().getMonth() + 1;
  let viewedMonth = monthNow;
  let filter = "all";
  let search = "";
  let originSearch = "";
  let doneOpen = false;
  let editingId = null;
  const openCards = new Set();

  const KEY = "bobs_list_state_v4";
  const AISLE_ORDER = [
    "Fresh Produce", "Bakery", "Chilled & Dairy", "Meat & Fish",
    "Freezer", "Cupboard", "Drinks", "Household", "Other"
  ];
  const SUBCATEGORY_ORDER = {
    "Fresh Produce": ["Fruit", "Berries", "Salad", "Vegetables", "Potatoes & Roots", "Herbs", "Exotic Produce"],
    "Bakery": ["Bread", "Bakery & Cakes"],
    "Chilled & Dairy": ["Milk & Cream", "Yoghurt", "Cheese", "Eggs", "Butter & Spreads", "Chilled Foods"],
    "Meat & Fish": ["Meat", "Poultry", "Fish & Seafood", "Plant-based"],
    "Freezer": ["Frozen Fruit & Vegetables", "Frozen Meals", "Frozen Desserts"],
    "Cupboard": ["Rice & Grains", "Pasta & Noodles", "Tinned & Jarred", "Oils & Condiments", "Baking", "Dried Fruit & Nuts", "Snacks", "Breakfast"],
    "Drinks": ["Water", "Juice", "Tea & Coffee", "Other Drinks"],
    "Household": ["Cleaning", "Laundry", "Paper & Household", "Personal Care"],
    "Other": ["Uncategorised"]
  };

  // Canonical id map for near-duplicates in the research dataset
  const DUPES = {
    parsnips: "parsnip",
    pears: "pear",
    "carrot-storage": "carrot",
    strawberries: "strawberry",
    raspberries: "raspberry",
    cherries: "cherry",
    passionfruit: "passion-fruit",
    mangoes: "mango",
    avocados: "avocado",
    peppers: "pepper",
    "sweet-potatoes": "sweet-potato",
    pomegranates: "pomegranate"
  };

  // Build a clean, non-mutated produce list once
  function buildProduceList(rawList) {
    const merged = new Map();
    for (const p of rawList) {
      const id = DUPES[p.id] || p.id;
      const existing = merged.get(id);
      if (!existing) {
        merged.set(id, {
          ...p,
          id,
          altNames: p.altNames ? [...p.altNames] : [],
          months: p.months ? { ...p.months } : {}
        });
        continue;
      }
      // Merge months carefully
      const months = { ...existing.months };
      for (const [k, val] of Object.entries(p.months || {})) {
        if (!months[k]) {
          months[k] = { ...val };
        } else if (val.origin && months[k].origin && !months[k].origin.includes(val.origin)) {
          months[k] = {
            ...months[k],
            altUnverified: val.verification ? val.origin : months[k].altUnverified,
            origin: months[k].origin + "; also listed: " + val.origin + (val.verification ? " (unverified)" : "")
          };
        }
      }
      existing.months = months;
      if (p.name && p.name !== existing.name) {
        existing.altNames = [...new Set([...(existing.altNames || []), p.name])];
      }
      if (p.notes && !existing.notes) existing.notes = p.notes;
      if (p.organicPriority === "high") existing.organicPriority = "high";
    }
    return [...merged.values()];
  }

  const PRODUCE = buildProduceList(RAW.produce);
  const MONTHS = RAW.months || ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const SOURCES = RAW.meta?.sources || [];
  const STAPLES = Array.isArray(RAW.staples) ? RAW.staples : [];

  // ---- State (with migration) ----
  let saved = { items: [], hiddenIds: [], aisleMap: {}, favourites: [], staples: [] };
  try {
    const raw =
      localStorage.getItem(KEY) ||
      localStorage.getItem("bobs_list_state_v3") ||
      localStorage.getItem("bobs_list_state_v2") ||
      localStorage.getItem("bobs_list_state_v1");
    if (raw) saved = { ...saved, ...JSON.parse(raw) };
  } catch (_) {}

  const state = {
    items: Array.isArray(saved.items) ? saved.items : [],
    hiddenIds: Array.isArray(saved.hiddenIds) ? saved.hiddenIds : [],
    aisleMap: saved.aisleMap || {},
    favourites: Array.isArray(saved.favourites) ? saved.favourites : [],
    staples: Array.isArray(saved.staples) ? saved.staples : []
  };

  // ---- Helpers ----
  const norm = (s) => (s || "").trim().toLowerCase();
  const monthName = (n) => MONTHS[n - 1] || "";
  const isVeg = (p) =>
    !["fruit", "exotic", "citrus"].includes(p.category) &&
    !/(apple|pear|berry|berries|grape|mango|orange|lemon|lime|banana|melon|kiwi|fig|plum|peach|nectarine|cherry|cherries|papaya|lychee|currant|damson|greengage|pomegranate|passionfruit|avocado|pineapple|grapefruit|clementine|date|guava|persimmon|apricot)/i.test(p.name);
  const isFruit = (p) => !isVeg(p);

  let toastTimer = null;
  const toast = (msg) => {
    const t = $("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 1900);
  };

  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (_) {
      toast("Could not save changes on this device");
    }
  };

  const monthItems = (n) => PRODUCE.filter((p) => p.months && p.months[n]);

  function organicLabel(p) {
    if (p.organicPriority === "high") return "Higher priority";
    if (p.organicPriority === "moderate") return "Moderate priority";
    if (p.organicPriority === "low") return "Lower priority";
    return "Not specifically ranked";
  }

  // ---- Catalogue ----
  const EXTRA_CATALOGUE = [
    ["bananas","Bananas","Fresh Produce","Fruit",["banana"]],
    ["blueberries","Blueberries","Fresh Produce","Berries",["blueberry"]],
    ["green-grapes","Green Grapes","Fresh Produce","Fruit",["grapes","grape"]],
    ["pears","Pears","Fresh Produce","Fruit",["pear","ripe pears","ripe and ready pears"]],
    ["roasting-potatoes","Roasting Potatoes","Fresh Produce","Potatoes & Roots",["potatoes","roast potatoes","best potatoes"]],
    ["carrots","Carrots","Fresh Produce","Potatoes & Roots",["carrot"]],
    ["onions","Brown Onions","Fresh Produce","Vegetables",["onions","onion"]],
    ["red-onions","Red Onions","Fresh Produce","Vegetables",["red onion"]],
    ["garlic","Garlic","Fresh Produce","Vegetables",["garlic bulbs"]],
    ["broccoli","Broccoli","Fresh Produce","Vegetables",["broccoli florets"]],
    ["spinach","Spinach","Fresh Produce","Salad",["baby spinach"]],
    ["lettuce","Lettuce","Fresh Produce","Salad",["lettuce leaves"]],
    ["cucumber","Cucumber","Fresh Produce","Salad",["cucumbers"]],
    ["lemons","Lemons","Fresh Produce","Fruit",["lemon"]],
    ["limes","Limes","Fresh Produce","Fruit",["lime"]],
    ["oranges","Oranges","Fresh Produce","Fruit",["orange"]],
    ["avocados","Avocados","Fresh Produce","Fruit",["avocado"]],
    ["fresh-basil","Fresh Basil","Fresh Produce","Herbs",["basil"]],
    ["fresh-coriander","Fresh Coriander","Fresh Produce","Herbs",["coriander","cilantro"]],
    ["bread","Bread","Bakery","Bread",["loaf","loaf of bread"]],
    ["white-bread","White Bread","Bakery","Bread",["loaf of white bread"]],
    ["wholemeal-bread","Wholemeal Bread","Bakery","Bread",["wholemeal loaf"]],
    ["bagels","Bagels","Bakery","Bread",["bagel"]],
    ["wraps","Tortilla Wraps","Bakery","Bread",["wraps","tortilla"]],
    ["croissants","Croissants","Bakery","Bakery & Cakes",["croissant"]],
    ["whole-milk","Whole Milk","Chilled & Dairy","Milk & Cream",["full fat milk","milk"]],
    ["semi-skimmed-milk","Semi-skimmed Milk","Chilled & Dairy","Milk & Cream",["semi skimmed milk"]],
    ["skimmed-milk","Skimmed Milk","Chilled & Dairy","Milk & Cream",["skimmed milk"]],
    ["oat-milk","Oat Milk","Chilled & Dairy","Milk & Cream",["oat drink"]],
    ["cheddar","Cheddar Cheese","Chilled & Dairy","Cheese",["cheddar"]],
    ["mozzarella","Mozzarella","Chilled & Dairy","Cheese",["mozzarella cheese"]],
    ["eggs","Free-range Eggs","Chilled & Dairy","Eggs",["eggs","egg"]],
    ["butter","Salted Butter","Chilled & Dairy","Butter & Spreads",["butter"]],
    ["cream-cheese","Cream Cheese","Chilled & Dairy","Cheese",["soft cheese"]],
    ["hummus","Hummus","Chilled & Dairy","Chilled Foods",["houmous"]],
    ["chicken-breast","Chicken Breast","Meat & Fish","Poultry",["chicken breasts","chicken"]],
    ["minced-beef","Beef Mince","Meat & Fish","Meat",["mince","minced beef"]],
    ["salmon","Salmon Fillets","Meat & Fish","Fish & Seafood",["salmon"]],
    ["tuna-steaks","Tuna Steaks","Meat & Fish","Fish & Seafood",["tuna"]],
    ["sausages","Sausages","Meat & Fish","Meat",["sausage"]],
    ["tofu","Tofu","Meat & Fish","Plant-based",["firm tofu"]],
    ["frozen-peas","Frozen Peas","Freezer","Frozen Fruit & Vegetables",["peas"]],
    ["frozen-berries","Frozen Mixed Berries","Freezer","Frozen Fruit & Vegetables",["frozen berries"]],
    ["frozen-spinach","Frozen Spinach","Freezer","Frozen Fruit & Vegetables",[]],
    ["ice-cream","Ice Cream","Freezer","Frozen Desserts",["icecream"]],
    ["basmati-rice","Basmati Rice","Cupboard","Rice & Grains",["rice","basmati"]],
    ["brown-rice","Brown Rice","Cupboard","Rice & Grains",[]],
    ["penne","Penne Pasta","Cupboard","Pasta & Noodles",["penne past","pasta","penne pasta"]],
    ["spaghetti","Spaghetti","Cupboard","Pasta & Noodles",["spagetti"]],
    ["noodles","Noodles","Cupboard","Pasta & Noodles",["egg noodles"]],
    ["chickpeas","Chickpeas","Cupboard","Tinned & Jarred",["chick pea","garbanzo beans"]],
    ["kidney-beans","Kidney Beans","Cupboard","Tinned & Jarred",["red kidney beans"]],
    ["chopped-tomatoes","Tinned Chopped Tomatoes","Cupboard","Tinned & Jarred",["tinned tomatoes","chopped tomatoes"]],
    ["tomato-puree","Tomato Purée","Cupboard","Tinned & Jarred",["tomato paste"]],
    ["coconut-milk","Coconut Milk","Cupboard","Tinned & Jarred",[]],
    ["olive-oil","Extra Virgin Olive Oil","Cupboard","Oils & Condiments",["olive oil","evoo"]],
    ["rapeseed-oil","Rapeseed Oil","Cupboard","Oils & Condiments",[]],
    ["soy-sauce","Soy Sauce","Cupboard","Oils & Condiments",["soya sauce"]],
    ["balsamic-vinegar","Balsamic Vinegar","Cupboard","Oils & Condiments",[]],
    ["plain-flour","Plain Flour","Cupboard","Baking",["flour"]],
    ["self-raising-flour","Self-raising Flour","Cupboard","Baking",["self raising flour"]],
    ["caster-sugar","Caster Sugar","Cupboard","Baking",["sugar"]],
    ["bicarbonate","Bicarbonate of Soda","Cupboard","Baking",["bicarb","baking soda"]],
    ["walnuts","Walnuts","Cupboard","Dried Fruit & Nuts",["walnut pieces"]],
    ["almonds","Almonds","Cupboard","Dried Fruit & Nuts",["almond"]],
    ["peanut-butter","Peanut Butter","Cupboard","Breakfast",[]],
    ["porridge-oats","Porridge Oats","Cupboard","Breakfast",["oats"]],
    ["cornflakes","Cornflakes","Cupboard","Breakfast",["corn flakes"]],
    ["crisps","Crisps","Cupboard","Snacks",["crisps"]],
    ["hula-hoops","Hula Hoops","Cupboard","Snacks",["hula hoops crisps"]],
    ["still-water","Still Water","Drinks","Water",["water"]],
    ["orange-juice","Orange Juice","Drinks","Juice",[]],
    ["apple-juice","Apple Juice","Drinks","Juice",[]],
    ["tea-bags","Tea Bags","Drinks","Tea & Coffee",["tea"]],
    ["coffee","Ground Coffee","Drinks","Tea & Coffee",["coffee"]],
    ["washing-up-liquid","Washing-up Liquid","Household","Cleaning",["washing up liquid"]],
    ["dishwasher-tablets","Dishwasher Tablets","Household","Cleaning",[]],
    ["laundry-detergent","Laundry Detergent","Household","Laundry",["washing powder","washing liquid"]],
    ["toilet-roll","Toilet Roll","Household","Paper & Household",["toilet paper"]],
    ["kitchen-roll","Kitchen Roll","Household","Paper & Household",[]],
    ["bin-bags","Bin Bags","Household","Cleaning",["rubbish bags"]],
    ["toothpaste","Toothpaste","Household","Personal Care",[]]
  ];

  const singular = (s) => norm(s).replace(/ies$/, "y").replace(/oes$/, "o").replace(/s$/, "");

  function stapleSubcategory(x) {
    if (x.aisle === "Bakery") return "Bread";
    if (x.aisle === "Cupboard") return /tomato/i.test(x.name) ? "Tinned & Jarred" : "Oils & Condiments";
    if (/milk|cream$/i.test(x.name)) return "Milk & Cream";
    if (/yoghurt/i.test(x.name)) return "Yoghurt";
    if (/egg/i.test(x.name)) return "Eggs";
    if (/butter/i.test(x.name)) return "Butter & Spreads";
    return "Chilled Foods";
  }

  // Retired catalogue ids -> the entry that replaced them (for saved state)
  const ID_ALIAS = {};

  function makeCatalogue() {
    const map = new Map();
    const byName = new Map();
    const add = (id, name, aisle, subcategory, aliases = [], produceId = null) => {
      const hit = map.get(id) || byName.get(singular(name));
      if (hit) {
        if (hit.id !== id) ID_ALIAS[id] = hit.id;
        hit.aliases = [...new Set([...hit.aliases, norm(name), ...aliases.map(norm)])];
        // Curated entries know the right shelf better than the produce heuristic
        if (hit.produceId && !produceId) hit.subcategory = subcategory;
        return;
      }
      const entry = {
        id,
        name,
        aisle,
        subcategory,
        aliases: [...new Set([norm(name), ...aliases.map(norm)])],
        produceId
      };
      map.set(id, entry);
      byName.set(singular(name), entry);
    };

    PRODUCE.forEach((p) =>
      add(p.id, p.name, "Fresh Produce", isVeg(p) ? "Vegetables" : "Fruit",
        [singular(p.name), ...(p.altNames || [])], p.id)
    );
    EXTRA_CATALOGUE.forEach((x) => add(x[0], x[1], x[2], x[3], x[4]));
    STAPLES.forEach((x, i) => add("staple-" + i, x.name, x.aisle, stapleSubcategory(x)));
    return [...map.values()];
  }

  const CATALOGUE = makeCatalogue();

  const aliasId = (id) => ID_ALIAS[id] || id;
  state.favourites = [...new Set(state.favourites.map(aliasId))];
  state.staples = [...new Set(state.staples.map(aliasId))];
  Object.keys(ID_ALIAS).forEach((old) => {
    if (state.aisleMap[old]) state.aisleMap[ID_ALIAS[old]] ||= state.aisleMap[old];
  });

  // Normalise persisted items against current catalogue
  state.items = state.items
    .map((i) => (DUPES[i.produceId] ? { ...i, produceId: DUPES[i.produceId] } : i))
    .map((i) => {
      const savedId = aliasId(i.catalogueItemId);
      const cat =
        CATALOGUE.find((c) => c.produceId && c.produceId === i.produceId) ||
        CATALOGUE.find((c) => c.id === savedId) ||
        findExact(i.name);
      const key = cat?.id || norm(i.name);
      const mapped = state.aisleMap[key];
      // Repairs items the old quick-add wrongly filed under "Other"
      const keep = AISLE_ORDER.includes(i.aisle) && !(i.aisle === "Other" && cat);
      return {
        ...i,
        aisle: mapped || (keep ? i.aisle : cat?.aisle || "Other"),
        subcategory: cat?.subcategory || i.subcategory || "Uncategorised",
        produceId: i.produceId || cat?.produceId || null,
        catalogueItemId: cat?.id || null,
        isFavourite: !!i.isFavourite
      };
    });

  // Deduplicate after migration (e.g. both "pear" and "pears" saved historically).
  {
    const seen = new Map();
    const deduped = [];
    for (const item of state.items) {
      const key =
        (item.produceId && "p:" + item.produceId) ||
        (item.catalogueItemId && "c:" + item.catalogueItemId) ||
        "n:" + norm(item.name);
      const prev = seen.get(key);
      if (!prev) {
        seen.set(key, item);
        deduped.push(item);
      } else {
        if (!item.ticked) prev.ticked = false;
        if (item.isFavourite) prev.isFavourite = true;
        if (item.quantity && !prev.quantity) {
          prev.quantity = item.quantity;
          prev.unit = item.unit || prev.unit;
        }
      }
    }
    state.items = deduped;
  }

  // ---- List actions ----
  function findExistingItem(name, produceId, catalogueItem) {
    const pid = produceId || catalogueItem?.produceId || null;
    const cid = catalogueItem?.id || null;
    const n = norm(name);
    return state.items.find((i) => {
      if (pid && i.produceId === pid) return true;
      if (cid && i.catalogueItemId === cid) return true;
      if (n && norm(i.name) === n) return true;
      if (pid && i.produceId && (DUPES[pid] === i.produceId || DUPES[i.produceId] === pid)) return true;
      return false;
    });
  }

  function addItem(name, aisle = "Other", produceId = null, catalogueItem = null, label = null) {
    const cat =
      catalogueItem ||
      (produceId && CATALOGUE.find((x) => x.produceId === produceId)) ||
      CATALOGUE.find((x) => norm(x.name) === norm(name));
    const resolvedProduceId = produceId || cat?.produceId || null;
    const mapKey = cat?.id || resolvedProduceId || norm(name);
    const chosenAisle =
      (aisle && aisle !== "Auto" && aisle !== "" ? aisle : null) ||
      state.aisleMap[mapKey] ||
      cat?.aisle ||
      "Other";

    const existing = findExistingItem(name, resolvedProduceId, cat);
    if (existing) {
      existing.ticked = false;
      save();
      renderList();
      renderSeason();
      toast("Already on your list");
      return;
    }
    state.items.push({
      id: Date.now() + "-" + Math.random().toString(36).slice(2, 7),
      catalogueItemId: cat?.id || null,
      name: label || cat?.name || name,
      aisle: chosenAisle,
      subcategory: cat?.subcategory || "Uncategorised",
      produceId: resolvedProduceId,
      ticked: false,
      quantity: "",
      unit: "",
      notes: "",
      isFavourite: !!(cat?.id && state.favourites.includes(cat.id))
    });
    save();
    renderList();
    renderSeason();
    toast("Added " + (cat?.name || name));
  }

  function editAisle(item, value) {
    item.aisle = value;
    if (!item.subcategory) item.subcategory = "Uncategorised";
    // Persist override so re-adds / migration respect the user's aisle choice.
    const key = item.catalogueItemId || item.produceId || norm(item.name);
    if (key) state.aisleMap[key] = value;
    save();
    renderList();
  }

  function hideProduce(id) {
    if (!state.hiddenIds.includes(id)) {
      state.hiddenIds.push(id);
      save();
      renderSeason();
      toast("Hidden from this device");
    }
  }

  function restoreHidden() {
    state.hiddenIds = [];
    save();
    renderSeason();
    toast("Hidden produce restored");
  }

  // ---- Suggestions ----
  function fuzzyScore(query, candidate) {
    if (candidate.startsWith(query)) return 0;
    if (candidate.includes(query)) return 2;
    let qi = 0;
    for (const ch of candidate) {
      if (ch === query[qi]) qi++;
      if (qi === query.length) return 4 + (candidate.length - query.length) * 0.02;
    }
    return 99;
  }

  function suggestionsFor(query) {
    const q = norm(query);
    if (!q) return [];
    return CATALOGUE.map((c) => {
      const names = [c.name, ...c.aliases];
      let score = 99;
      names.forEach((n, i) => {
        if (n === q) score = Math.min(score, i === 0 ? 0 : 1);
        else if (n.startsWith(q)) score = Math.min(score, i === 0 ? 2 : 3);
        else if (n.includes(q)) score = Math.min(score, i === 0 ? 5 : 6);
        else if (q.length >= 4) score = Math.min(score, fuzzyScore(q, n) + 8);
      });
      if (state.favourites.includes(c.id)) score -= 0.25;
      return { c, score };
    })
      .filter((x) => x.score < 20)
      .sort((a, b) => a.score - b.score || a.c.name.localeCompare(b.c.name))
      .slice(0, 8)
      .map((x) => x.c);
  }

  let suggestionIndex = -1;

  function closeSuggestions() {
    const box = $("suggestionList");
    if (box) box.hidden = true;
    suggestionIndex = -1;
    $("quickAddInput")?.setAttribute("aria-expanded", "false");
    $("quickAddInput")?.removeAttribute("aria-activedescendant");
  }

  function highlight(options) {
    options.forEach((o, i) => {
      o.classList.toggle("active", i === suggestionIndex);
      o.setAttribute("aria-selected", String(i === suggestionIndex));
    });
    const hit = options[suggestionIndex];
    if (hit) {
      $("quickAddInput").setAttribute("aria-activedescendant", hit.id);
      hit.scrollIntoView({ block: "nearest" });
    }
  }

  function renderSuggestions() {
    const input = $("quickAddInput");
    const box = $("suggestionList");
    if (!input || !box) return;
    const typed = input.value.trim();
    const items = suggestionsFor(typed);
    closeSuggestions();
    box.textContent = "";
    if (!typed) return;

    const option = (name, meta, onPick) => {
      const b = document.createElement("button");
      b.type = "button";
      b.id = "suggestion-" + box.children.length;
      b.className = "suggestion-option";
      b.setAttribute("role", "option");
      b.setAttribute("aria-selected", "false");
      const n = document.createElement("span");
      n.className = "suggestion-name";
      n.textContent = name;
      const m = document.createElement("span");
      m.className = "suggestion-meta";
      m.textContent = meta;
      b.append(n, m);
      b.addEventListener("click", onPick);
      box.append(b);
    };

    if (!items.some((c) => norm(c.name) === norm(typed))) {
      option(`Add “${typed}”`, "As typed", () => submitQuickAdd());
    }
    items.forEach((c) =>
      option(c.name, c.aisle + " · " + c.subcategory, () => {
        addItem(c.name, $("quickAddAisle").value, c.produceId, c);
        resetQuickAdd();
      })
    );
    box.hidden = false;
    input.setAttribute("aria-expanded", "true");
  }

  function resetQuickAdd() {
    $("quickAddInput").value = "";
    $("quickAddAisle").value = "";
    closeSuggestions();
  }

  function submitQuickAdd() {
    const typed = $("quickAddInput")?.value.trim();
    if (!typed) return;
    const cat = findExact(typed);
    const exactName = cat && singular(cat.name) === singular(typed);
    const label = exactName ? cat.name : typed.charAt(0).toUpperCase() + typed.slice(1);
    addItem(label, $("quickAddAisle").value, cat?.produceId || null, cat, label);
    resetQuickAdd();
  }

  // ---- Emoji / colour helpers ----
  const EMOJI = [
    [/pineapple/, "🍍"],
    [/watermelon/, "🍉"],
    [/sweet potato/, "🍠"],
    [/potato/, "🥔"],
    [/peach|nectarine/, "🍑"],
    [/apple/, "🍎"],
    [/pear$/, "🍐"],
    [/strawberr|raspberr|loganberr|tayberr/, "🍓"],
    [/blackberr|elderberr/, "🫐"],
    [/blueberr|currant|damson|plum/, "🫐"],
    [/cherr/, "🍒"],
    [/grape(?!fruit)/, "🍇"],
    [/banana|plantain/, "🍌"],
    [/mango/, "🥭"],
    [/avocado/, "🥑"],
    [/kiwi/, "🥝"],
    [/melon/, "🍈"],
    [/coconut/, "🥥"],
    [/lemon|lime/, "🍋"],
    [/orange|clementine|mandarin|grapefruit/, "🍊"],
    [/tomato/, "🍅"],
    [/carrot/, "🥕"],
    [/broccoli|cauliflower/, "🥦"],
    [/mushroom/, "🍄"],
    [/garlic/, "🧄"],
    [/onion|shallot/, "🧅"],
    [/chilli/, "🌶️"],
    [/pepper/, "🫑"],
    [/cucumber|courgette/, "🥒"],
    [/aubergine/, "🍆"],
    [/sweetcorn/, "🌽"],
    [/chestnut/, "🌰"],
    [/ginger/, "🫚"],
    [/\bpea\b|bean|mangetout/, "🫛"]
  ];

  function kindOf(p) {
    const n = norm(p.name);
    if (/orange|lemon|lime|clementine|mandarin|grapefruit/.test(n)) return "citrus";
    if (/basil|coriander|dill|mint|parsley|sorrel|lettuce|rocket|spinach|kale|cress|cabbage|greens|chard|salad|chicory|pak choi/.test(n))
      return "leaf";
    return isFruit(p) ? "fruit" : "veg";
  }

  function emojiOf(p) {
    const n = norm(p.name);
    const hit = EMOJI.find(([r]) => r.test(n));
    return hit ? hit[1] : { citrus: "🍊", leaf: "🥬", fruit: "🧺", veg: "🌱" }[kindOf(p)];
  }

  const NAME_HUE = [
    [/red cabbage|red onion|beetroot|plum|fig/, [300, 60]],
    [/rhubarb|dragon|lychee/, [340, 80]],
    [/raspberr|redcurrant|radish|pomegranate|cranberr/, [355, 80]],
    [/squash|pumpkin|apricot|persimmon/, [28, 90]],
    [/blackberr|blackcurrant|elderberr|loganberr|tayberr|damson|passion/, [270, 60]],
    [/parsnip|swede|turnip|celeriac|artichoke|date/, [42, 55]]
  ];
  const EMOJI_HUE = [
    ["🍎🍓🍒🍅🌶🍉", [355, 85]],
    ["🥕🍊🥭🍑🍠", [28, 95]],
    ["🍋🍌🍍🌽", [50, 95]],
    ["🍇🍆🫐", [270, 65]],
    ["🥔🧄🧅🥥🌰🍄🫚", [35, 50]],
    ["🥦🥒🥑🥝🫛🫑🥬🍈🍐🌱", [110, 50]]
  ];

  function hueOf(p) {
    const n = norm(p.name);
    const byName = NAME_HUE.find(([r]) => r.test(n));
    if (byName) return byName[1];
    const e = Array.from(emojiOf(p))[0];
    const hit = EMOJI_HUE.find(([set]) => set.includes(e));
    return hit ? hit[1] : [35, 40];
  }

  const sourceName = (id) => {
    const s = SOURCES.find((x) => x.id === id);
    return s ? `${s.organisation}, “${s.title}”` : id;
  };

  // ---- Produce card (safe DOM) ----
  function card(p) {
    const m = p.months?.[viewedMonth];
    const priority = p.organicPriority === "high";
    const alt = m?.altUnverified;
    const unverified = !!(m?.verification || alt);
    const on = state.items.some((i) => i.produceId === p.id && !i.ticked);

    const el = document.createElement("article");
    el.className = "produce-card" + (openCards.has(p.id) ? " is-open" : "");
    const [hue, sat] = hueOf(p);
    el.style.setProperty("--tint", `hsl(${hue} ${sat}% 93%)`);
    el.style.setProperty("--edge", `hsl(${hue} ${sat}% 79%)`);

    const row = document.createElement("div");
    row.className = "card-row";

    const icon = document.createElement("span");
    icon.className = "card-emoji";
    icon.textContent = emojiOf(p);
    icon.setAttribute("aria-hidden", "true");

    const more = document.createElement("button");
    more.type = "button";
    more.className = "card-main";
    more.setAttribute("aria-expanded", String(openCards.has(p.id)));

    const h = document.createElement("span");
    h.className = "item-title";
    h.textContent = p.name;

    const origin = document.createElement("span");
    origin.className = "origin-cue";
    const originText = (m?.origin || "See origin notes").split(" — ")[0];
    origin.textContent =
      originText + (alt ? ` · also listed: ${alt} (unverified)` : unverified ? " · unverified" : "");

    const tags = document.createElement("span");
    tags.className = "badge-row";
    if (m?.status === "peak") {
      const x = document.createElement("span");
      x.className = "mini-badge peak";
      x.textContent = "Peak now";
      tags.append(x);
    } else if (m) {
      const x = document.createElement("span");
      x.className = "mini-badge";
      x.textContent = "In season";
      tags.append(x);
    }
    if (priority) {
      const x = document.createElement("span");
      x.className = "mini-badge organic";
      x.textContent = "Organic priority";
      tags.append(x);
    }
    if (unverified) {
      const x = document.createElement("span");
      x.className = "mini-badge unverified";
      x.textContent = "Draft origin";
      tags.append(x);
    }

    const cue = document.createElement("span");
    cue.className = "details-cue";
    cue.textContent = openCards.has(p.id) ? "Tap to close" : "Tap for details";

    more.append(h, origin, tags, cue);
    more.setAttribute("aria-label", p.name + " — tap for details");

    const add = document.createElement("button");
    add.type = "button";
    add.dataset.addId = p.id;
    add.className = "btn-add-item" + (on ? " in-list" : "");
    add.textContent = on ? "✓" : "+";
    add.setAttribute("aria-label", (on ? "On your list: " : "Add to list: ") + p.name);
    add.addEventListener("click", (e) => {
      e.stopPropagation();
      addItem(p.name, "", p.id);
      document.querySelector(`[data-add-id="${p.id}"]`)?.focus({ preventScroll: true });
    });

    row.append(icon, more, add);

    const detail = document.createElement("div");
    detail.className = "card-detail";
    detail.id = "detail-" + p.id;

    const lines = [
      ["Season", m?.origin || "No UK season listed for this month"],
      ["Evidence confidence", unverified ? (alt ? "Low for the additional origin (unverified draft lead)" : "Low for this month’s origin (unverified draft lead)") : p.evidenceConfidence || "Not recorded"],
      ["UK import partners", (p.commonUkImportOrigins || []).join(", ") || "Not recorded"],
      ["Notes", p.notes || "None"],
      ["Organic priority", organicLabel(p)],
      ["Buying direction", p.buyingDirection || "Compare the labelled origin, freshness and growing method."],
      ["Origin evidence", p.originEvidenceType || "No product-specific import ranking in this release."],
      ["Handling", p.skinHandlingNote || "Wash produce before preparation and follow normal food-hygiene practice."],
      ["Evidence note", p.evidenceNote || "No additional evidence note recorded."],
      ["Sources", (p.sourceIds || []).map(sourceName).join("; ") || "Not recorded"]
    ];

    lines.forEach(([k, v]) => {
      const d = document.createElement("p");
      d.className = "detail-line";
      const b = document.createElement("b");
      b.textContent = k + ": ";
      d.append(b, document.createTextNode(v));
      detail.append(d);
    });

    const actions = document.createElement("div");
    actions.className = "card-actions-extra";
    const hideBtn = document.createElement("button");
    hideBtn.type = "button";
    hideBtn.className = "btn-hide";
    hideBtn.textContent = "Hide on this device";
    hideBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      hideProduce(p.id);
    });
    actions.append(hideBtn);
    detail.append(actions);

    more.setAttribute("aria-controls", detail.id);
    more.addEventListener("click", () => {
      const open = el.classList.toggle("is-open");
      if (open) openCards.add(p.id);
      else openCards.delete(p.id);
      more.setAttribute("aria-expanded", String(open));
      cue.textContent = open ? "Tap to close" : "Tap for details";
      more.setAttribute("aria-label", p.name + (open ? " — tap to close details" : " — tap for details"));
    });

    el.append(row, detail);
    return el;
  }

  // ---- Renderers ----
  function renderMonthPicker() {
    const sel = $("monthSelect");
    if (!sel) return;
    sel.textContent = "";
    MONTHS.forEach((m, i) => {
      const opt = document.createElement("option");
      opt.value = String(i + 1);
      opt.textContent = m;
      if (i + 1 === viewedMonth) opt.selected = true;
      sel.append(opt);
    });
    sel.onchange = (e) => {
      viewedMonth = +e.target.value;
      renderSeason();
      renderGuide();
    };
  }

  function renderSeason() {
    const q = norm(search);
    let items = monthItems(viewedMonth).filter((p) => !state.hiddenIds.includes(p.id));
    items = items.filter((p) => {
      if (filter === "peak" && p.months[viewedMonth]?.status !== "peak") return false;
      if (filter === "uk" && !/🇬🇧|UK|British|Yorkshire|Wye Valley/i.test(p.months[viewedMonth]?.origin || "")) return false;
      if (filter === "fruit" && !isFruit(p)) return false;
      if (filter === "vegetable" && !isVeg(p)) return false;
      if (filter === "organic" && p.organicPriority !== "high") return false;
      return !q || [p.name, ...(p.altNames || [])].some((n) => norm(n).includes(q));
    });
    items.sort((a, b) => {
      const sa = a.months[viewedMonth]?.status;
      const sb = b.months[viewedMonth]?.status;
      if (sa === sb) return a.name.localeCompare(b.name);
      return sa === "peak" ? -1 : 1;
    });

    const heading = $("seasonHeading");
    const intro = $("seasonIntro");
    const count = $("seasonCount");
    const restoreBtn = $("restoreHiddenBtn");
    if (heading) heading.textContent = `What’s good in ${monthName(viewedMonth)}?`;
    if (intro) intro.textContent = "Seasonal UK produce, plus well-timed imports worth looking out for.";
    if (count) count.textContent = `${items.length} items`;
    if (restoreBtn) restoreBtn.classList.toggle("hidden", !state.hiddenIds.length);

    const grid = $("produceGrid");
    if (!grid) return;
    grid.textContent = "";
    if (!items.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "No produce matches this view. Try another filter or month.";
      grid.append(empty);
      return;
    }
    items.forEach((p) => grid.append(card(p)));
  }

  function renderGuide() {
    const items = monthItems(viewedMonth);
    const peak = items.filter((p) => p.months[viewedMonth]?.status === "peak").length;
    const summary = $("guideSummary");
    if (summary) {
      summary.textContent = "";
      const strong = document.createElement("strong");
      strong.textContent = `${monthName(viewedMonth)}: ${items.length} seasonal entries`;
      const p = document.createElement("p");
      p.textContent = `${peak} marked as peak availability. Use the season screen to explore individual crops and their evidence.`;
      summary.append(strong, p);
    }

    const grid = $("monthGrid");
    if (!grid) return;
    grid.textContent = "";
    MONTHS.forEach((m, i) => {
      const n = i + 1;
      const c = monthItems(n).length;
      const btn = document.createElement("button");
      btn.className = "month-card" + (n === viewedMonth ? " current" : "");
      btn.type = "button";
      const b = document.createElement("b");
      b.textContent = m;
      const small = document.createElement("small");
      small.textContent = `${c} seasonal entries${n === viewedMonth ? " · selected" : ""}`;
      btn.append(b, small);
      btn.addEventListener("click", () => {
        viewedMonth = n;
        const sel = $("monthSelect");
        if (sel) sel.value = String(viewedMonth);
        renderGuide();
        renderSeason();
        showScreen("seasonScreen");
      });
      grid.append(btn);
    });
  }

  function renderOrganic() {
    const list = PRODUCE.filter((p) => p.organicPriority === "high").sort(
      (a, b) => (b.panMultipleResiduePercent || 0) - (a.panMultipleResiduePercent || 0)
    );
    const count = $("organicCount");
    if (count) count.textContent = `${list.length} listed products`;
    const root = $("organicList");
    if (!root) return;
    root.textContent = "";
    list.forEach((p) => {
      const el = document.createElement("article");
      el.className = "organic-card";
      const head = document.createElement("div");
      head.className = "organic-card-head";
      const h = document.createElement("h3");
      h.textContent = p.name;
      const badge = document.createElement("span");
      badge.className = "priority-label";
      badge.textContent = "Higher priority";
      head.append(h, badge);
      const note = document.createElement("p");
      note.textContent = p.organicEvidence || "Included in PAN UK’s 2026 organic-priority analysis.";
      const stats = document.createElement("div");
      stats.className = "stat-row";
      if (p.panMultipleResiduePercent != null) {
        const s = document.createElement("span");
        s.className = "stat";
        const b = document.createElement("b");
        b.textContent = p.panMultipleResiduePercent + "%";
        s.append(b, document.createTextNode(" PAN multiple-residue figure"));
        stats.append(s);
      }
      if (p.hseSamplesTested != null) {
        const s = document.createElement("span");
        s.className = "stat";
        const b = document.createElement("b");
        b.textContent = String(p.hseSamplesTested);
        s.append(b, document.createTextNode(" HSE samples"));
        stats.append(s);
      }
      if (p.hseMultipleResidueSamples != null) {
        const s = document.createElement("span");
        s.className = "stat";
        const b = document.createElement("b");
        b.textContent = String(p.hseMultipleResidueSamples);
        s.append(b, document.createTextNode(" HSE samples with multiple residues"));
        stats.append(s);
      }
      if (p.hseAboveMrlSamples != null) {
        const s = document.createElement("span");
        s.className = "stat";
        const b = document.createElement("b");
        b.textContent = String(p.hseAboveMrlSamples);
        s.append(b, document.createTextNode(" above MRL"));
        stats.append(s);
      }
      const note2 = document.createElement("p");
      note2.className = "evidence-note";
      note2.textContent =
        "Residue detection is not the same as a health-risk finding. See source notes for sample and methodology limitations.";
      el.append(head, note, stats, note2);
      root.append(el);
    });
  }

  function renderOrigins() {
    const q = norm(originSearch);
    const items = PRODUCE.filter(
      (p) =>
        (!q || [p.name, ...(p.altNames || [])].some((n) => norm(n).includes(q))) &&
        (p.commonUkImportOrigins?.length || Object.keys(p.months || {}).length)
    ).sort((a, b) => a.name.localeCompare(b.name));

    const root = $("originList");
    if (!root) return;
    root.textContent = "";
    items.forEach((p) => {
      const el = document.createElement("article");
      el.className = "origin-card";
      const h = document.createElement("h3");
      h.textContent = p.name;
      const m = p.months?.[viewedMonth];
      const season = document.createElement("p");
      season.textContent = m
        ? `${monthName(viewedMonth)} seasonal note: ${m.origin}`
        : `${monthName(viewedMonth)}: no UK seasonal entry recorded.`;
      const label = document.createElement("p");
      label.textContent = p.originEvidenceType || "Origin information is indicative; check current pack label.";
      const countries = document.createElement("div");
      countries.className = "origin-countries";
      (p.commonUkImportOrigins || []).forEach((c) => {
        const s = document.createElement("span");
        s.className = "country-chip";
        s.textContent = c;
        countries.append(s);
      });
      const buying = document.createElement("p");
      buying.textContent = p.buyingDirection || "Compare actual origin, harvest timing and production method.";
      el.append(h, season, label, countries, buying);
      root.append(el);
    });
  }

  function renderSources() {
    const root = $("sourceList");
    if (!root) return;
    root.textContent = "";
    SOURCES.forEach((s) => {
      const el = document.createElement("article");
      el.className = "source-card";
      const id = document.createElement("span");
      id.className = "source-id";
      id.textContent = s.id;
      const h = document.createElement("h3");
      h.textContent = s.title;
      const p = document.createElement("p");
      p.textContent = `${s.organisation} · ${s.date}. ${s.use}`;
      const lim = document.createElement("p");
      lim.textContent = "Limitation: " + s.limitation;
      const a = document.createElement("a");
      a.href = s.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = "Open source ↗";
      el.append(id, h, p, lim, a);
      root.append(el);
    });
  }

  const COLOURS = {
    "Fresh Produce": ["#e3f3df", "#4e9a45"],
    Bakery: ["#fff0cc", "#d99a12"],
    "Chilled & Dairy": ["#e0edff", "#3f7fd6"],
    "Meat & Fish": ["#ffe1e4", "#d65368"],
    Freezer: ["#d9f4f4", "#1f9a9e"],
    Cupboard: ["#fbe5d6", "#c4672f"],
    Drinks: ["#eee3fb", "#8a5ac2"],
    Household: ["#e5e9ef", "#66758c"],
    Other: ["#eeebe6", "#8d8478"]
  };

  function paint(el, aisle) {
    const [pale, strong] = COLOURS[aisle] || COLOURS.Other;
    el.style.setProperty("--pale", pale);
    el.style.setProperty("--strong", strong);
  }

  function renderStaples() {
    const root = $("staplesChips");
    if (!root) return;
    root.textContent = "";
    const all = [
      ...STAPLES,
      ...CATALOGUE.filter((c) => state.staples.includes(c.id) || state.favourites.includes(c.id)).map((c) => ({
        name: c.name,
        aisle: c.aisle,
        catalogueId: c.id
      }))
    ];
    const unique = [...new Map(all.map((x) => [norm(x.name), x])).values()];

    AISLE_ORDER.forEach((aisle) => {
      const group = unique.filter((x) => x.aisle === aisle);
      if (!group.length) return;
      const title = document.createElement("h3");
      title.textContent = aisle;
      const wrap = document.createElement("div");
      wrap.className = "staples-chips";
      group.forEach((x) => {
        const c =
          CATALOGUE.find((z) => z.id === x.catalogueId) ||
          CATALOGUE.find((z) => norm(z.name) === norm(x.name));
        const on = state.items.some(
          (i) =>
            !i.ticked &&
            (norm(i.name) === norm(x.name) || (c?.produceId && i.produceId === c.produceId))
        );
        const b = document.createElement("button");
        b.type = "button";
        b.className = "staple-chip";
        paint(b, aisle);
        b.textContent = (on ? "✓ " : "+ ") + x.name;
        b.setAttribute("aria-pressed", String(on));
        b.addEventListener("click", () => addItem(x.name, "", c?.produceId, c));
        wrap.append(b);
      });
      root.append(title, wrap);
    });
  }

  function findExact(text) {
    const t = norm(text);
    for (const v of [t, t.replace(/s$/, ""), t.replace(/es$/, "")]) {
      const hit =
        CATALOGUE.find((c) => norm(c.name) === v) ||
        CATALOGUE.find((c) => c.aliases.includes(v));
      if (hit) return hit;
    }
    return null;
  }

  function parseList(text) {
    return text
      .split(/\n/)
      .map((l) => l.replace(/^\s*\[[^\]]*\]\s*[^:]+:/, ""))
      .join("\n")
      .split(/[\n,;•]+/)
      .map((l) =>
        l
          .replace(/^\s*(?:[-*–·▪☐✓]+|\d+[.)](?=\s))\s*/, "")
          .replace(/[.!]+$/, "")
          .trim()
      )
      .filter(Boolean)
      .map((raw) => {
        const bare = raw.replace(/^\d+\s*(?:x\s+|x(?=[a-z])|\s)/i, "");
        const exact = findExact(raw);
        const cat = exact || findExact(bare);
        return {
          cat,
          label: !exact && bare !== raw ? raw : cat?.name || raw,
          aisle: state.aisleMap[cat?.id || norm(raw)] || cat?.aisle || "Other"
        };
      });
  }

  let pending = [];

  function resetPaste() {
    pending = [];
    const rows = $("pasteRows");
    if (rows) rows.textContent = "";
    const go = $("pasteGo");
    if (go) go.textContent = "Check list";
  }

  function previewPaste() {
    pending = parseList($("pasteText")?.value || "");
    const root = $("pasteRows");
    if (!root) return;
    root.textContent = "";
    pending.forEach((p) => {
      p.keep = true;
      const row = document.createElement("div");
      row.className = "paste-row";
      paint(row, p.aisle);
      const label = document.createElement("label");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = true;
      box.addEventListener("change", () => {
        p.keep = box.checked;
        countPending();
      });
      label.append(box, document.createTextNode(p.label));
      const sel = document.createElement("select");
      sel.setAttribute("aria-label", "Aisle for " + p.label);
      AISLE_ORDER.forEach((a) => {
        const op = document.createElement("option");
        op.value = a;
        op.textContent = a;
        if (a === p.aisle) op.selected = true;
        sel.append(op);
      });
      sel.addEventListener("change", () => {
        p.aisle = sel.value;
        paint(row, p.aisle);
      });
      row.append(label, sel);
      root.append(row);
    });
    countPending();
  }

  function countPending() {
    const n = pending.filter((p) => p.keep).length;
    const go = $("pasteGo");
    if (go) go.textContent = `Add ${n} item${n === 1 ? "" : "s"}`;
  }

  function submitPaste() {
    if (!pending.length) {
      previewPaste();
      return;
    }
    const chosen = pending.filter((p) => p.keep);
    chosen.forEach((p) => addItem(p.label, p.aisle, p.cat?.produceId || null, p.cat, p.label));
    const sheet = $("pasteSheet");
    if (sheet) sheet.close();
    const ta = $("pasteText");
    if (ta) ta.value = "";
    resetPaste();
    toast(`Pasted ${chosen.length} item${chosen.length === 1 ? "" : "s"}`);
  }

  function renderList() {
    renderStaples();
    const remaining = state.items.filter((i) => !i.ticked).length;
    const ticked = state.items.length - remaining;
    const badge = $("navBadge");
    if (badge) {
      badge.textContent = String(remaining);
      badge.classList.toggle("hidden", !remaining);
    }
    const summary = $("listSummary");
    if (summary) {
      summary.textContent = state.items.length
        ? `${remaining} left to grab · ${ticked} done`
        : "Your list is empty";
    }
    const clearBtn = $("clearTickedBtn");
    if (clearBtn) clearBtn.classList.toggle("hidden", !ticked);

    const root = $("listGroups");
    if (!root) return;
    root.textContent = "";

    if (!state.items.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "Your list is empty. Add seasonal produce or tap a weekly staple above.";
      root.append(empty);
      return;
    }

    const mode = $("listViewMode")?.value || "aisle";
    const active = state.items.filter((i) => !i.ticked);
    const done = state.items.filter((i) => i.ticked);

    const sortItems = (arr) =>
      arr.sort((a, b) => {
        if (mode === "flat") return a.name.localeCompare(b.name);
        const ai = SUBCATEGORY_ORDER[a.aisle] || [];
        const as = ai.indexOf(a.subcategory);
        const bs = ai.indexOf(b.subcategory);
        return (as < 0 ? 99 : as) - (bs < 0 ? 99 : bs) || a.name.localeCompare(b.name);
      });

    const makeRow = (item) => {
      const row = document.createElement("div");
      row.className = "list-row" + (item.ticked ? " done-row" : "");
      paint(row, item.aisle);

      const b = document.createElement("button");
      b.type = "button";
      b.className = "list-item" + (item.ticked ? " ticked" : "");
      b.setAttribute("aria-pressed", String(item.ticked));
      const circle = document.createElement("span");
      circle.className = "circle-check";
      circle.textContent = "✓";
      const textWrap = document.createElement("span");
      textWrap.style.minWidth = "0";
      const text = document.createElement("span");
      text.className = "list-item-name";
      text.textContent = item.name;
      textWrap.append(text);
      if (item.quantity) {
        const q = document.createElement("small");
        q.className = "list-item-note";
        q.textContent = " · " + item.quantity + (item.unit ? " " + item.unit : "");
        textWrap.append(q);
      }
      b.append(circle, textWrap);
      b.addEventListener("click", () => {
        item.ticked = !item.ticked;
        save();
        renderList();
        renderSeason();
      });

      if (item.isFavourite) {
        const star = document.createElement("span");
        star.className = "fav-mark";
        star.textContent = " ★";
        star.setAttribute("aria-label", "favourite");
        text.append(star);
      }

      const more = document.createElement("button");
      more.type = "button";
      more.className = "row-more";
      more.textContent = "⋯";
      more.dataset.editId = item.id;
      more.setAttribute("aria-label", "Edit " + item.name);
      more.addEventListener("click", () => openItemSheet(item.id));

      row.append(b, more);
      return row;
    };

    const groups =
      mode === "flat"
        ? [{ aisle: "All items", items: sortItems([...active]) }]
        : AISLE_ORDER.map((aisle) => ({
            aisle,
            items: sortItems(active.filter((i) => i.aisle === aisle))
          })).filter((g) => g.items.length);

    groups.forEach((g) => {
      if (!g.items.length) return;
      const group = document.createElement("section");
      group.className = "aisle-card";
      paint(group, g.aisle);
      const head = document.createElement("div");
      head.className = "aisle-header";
      const left = document.createElement("span");
      left.textContent = g.aisle;
      const right = document.createElement("span");
      right.textContent = String(g.items.length);
      head.append(left, right);
      group.append(head);
      let last = "";
      g.items.forEach((item) => {
        if (mode === "aisle" && item.subcategory && item.subcategory !== last) {
          const sub = document.createElement("div");
          sub.className = "list-subhead";
          sub.textContent = item.subcategory;
          group.append(sub);
          last = item.subcategory;
        }
        group.append(makeRow(item));
      });
      root.append(group);
    });

    if (done.length) {
      const section = document.createElement("section");
      section.className = "done-section";
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "done-toggle";
      toggle.setAttribute("aria-expanded", String(doneOpen));
      const tLeft = document.createElement("span");
      tLeft.textContent = `✓ Done · ${done.length}`;
      const tRight = document.createElement("span");
      tRight.textContent = "Show / hide";
      toggle.append(tLeft, tRight);
      const content = document.createElement("div");
      content.className = "done-items";
      content.hidden = !doneOpen;
      done.forEach((i) => content.append(makeRow(i)));
      toggle.addEventListener("click", () => {
        doneOpen = !doneOpen;
        content.hidden = !doneOpen;
        toggle.setAttribute("aria-expanded", String(doneOpen));
      });
      section.append(toggle, content);
      root.append(section);
    }
  }

  // ---- Item edit sheet ----
  const editingItem = () => state.items.find((i) => i.id === editingId);

  function paintFavButton(item) {
    const b = $("itemFavBtn");
    b.textContent = item.isFavourite ? "★ Remove from favourites" : "☆ Add to favourites";
    b.setAttribute("aria-pressed", String(!!item.isFavourite));
  }

  function openItemSheet(id) {
    editingId = id;
    const item = editingItem();
    if (!item) return;
    $("itemSheetTitle").textContent = item.name;
    $("itemAisle").value = item.aisle;
    paintFavButton(item);
    $("itemSheet").showModal();
  }

  function initItemSheet() {
    AISLE_ORDER.forEach((a) => $("itemAisle").append(new Option(a, a)));
    $("itemAisle").addEventListener("change", (e) => {
      const item = editingItem();
      if (item) editAisle(item, e.target.value);
    });
    $("itemFavBtn").addEventListener("click", () => {
      const item = editingItem();
      if (!item) return;
      item.isFavourite = !item.isFavourite;
      const id = item.catalogueItemId;
      if (id) {
        state.favourites = state.favourites.filter((x) => x !== id);
        if (item.isFavourite) state.favourites.push(id);
      }
      save();
      renderList();
      paintFavButton(item);
    });
    $("itemRemoveBtn").addEventListener("click", () => {
      const item = editingItem();
      if (!item) return;
      state.items = state.items.filter((x) => x.id !== item.id);
      save();
      $("itemSheet").close();
      renderList();
      renderSeason();
      toast("Removed " + item.name);
    });
    $("itemSheet").addEventListener("close", () => {
      document.querySelector(`[data-edit-id="${editingId}"]`)?.focus({ preventScroll: true });
    });
  }

  const NAV_SCREENS = new Set([
    "seasonScreen",
    "guideScreen",
    "organicScreen",
    "originsScreen",
    "listScreen"
  ]);

  function showScreen(id) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
    // Only highlight a bottom-nav tab when the screen is one of the five nav destinations.
    // Evidence (sourcesScreen) is reached from the header and should not leave a stale tab active.
    document.querySelectorAll(".nav-tab").forEach((b) => {
      const isActive = NAV_SCREENS.has(id) && b.dataset.screen === id;
      b.classList.toggle("active", isActive);
    });
    if (id === "guideScreen") renderGuide();
    if (id === "organicScreen") renderOrganic();
    if (id === "originsScreen") renderOrigins();
    if (id === "sourcesScreen") renderSources();
  }

  function init() {
    renderMonthPicker();
    renderSeason();
    renderGuide();
    renderOrganic();
    renderOrigins();
    renderSources();
    renderList();
    initItemSheet();

    $("regularsBtn")?.addEventListener("click", () => $("regularsSheet")?.showModal());
    $("pasteBtn")?.addEventListener("click", () => $("pasteSheet")?.showModal());
    $("pasteText")?.addEventListener("input", resetPaste);
    $("pasteGo")?.addEventListener("click", submitPaste);

    // Single listener for every data-screen control (nav tabs + Evidence shortcut).
    document.querySelectorAll("[data-screen]").forEach((b) =>
      b.addEventListener("click", () => showScreen(b.dataset.screen))
    );
    document.querySelector("[data-home]")?.addEventListener("click", (e) => {
      e.preventDefault();
      showScreen("seasonScreen");
    });

    $("restoreHiddenBtn")?.addEventListener("click", restoreHidden);

    $("filterStrip")?.addEventListener("click", (e) => {
      const b = e.target.closest("[data-filter]");
      if (!b) return;
      filter = b.dataset.filter;
      document.querySelectorAll(".filter-pill").forEach((x) => {
        x.classList.toggle("active", x === b);
        x.setAttribute("aria-pressed", String(x === b));
      });
      renderSeason();
    });

    $("produceSearch")?.addEventListener("input", (e) => {
      search = e.target.value;
      renderSeason();
    });
    $("originSearch")?.addEventListener("input", (e) => {
      originSearch = e.target.value;
      renderOrigins();
    });

    $("quickAddInput")?.addEventListener("input", renderSuggestions);
    $("quickAddInput")?.addEventListener("keydown", (e) => {
      const box = $("suggestionList");
      if (!box || box.hidden) return;
      const options = [...box.querySelectorAll("button")];
      if (e.key === "Escape") {
        closeSuggestions();
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const step = e.key === "ArrowDown" ? 1 : -1;
        suggestionIndex =
          suggestionIndex < 0 && step < 0
            ? options.length - 1
            : (suggestionIndex + step + options.length) % options.length;
        highlight(options);
      } else if (e.key === "Enter" && suggestionIndex >= 0) {
        e.preventDefault();
        options[suggestionIndex]?.click();
      }
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".autocomplete-wrap")) closeSuggestions();
    });

    $("quickAddForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      submitQuickAdd();
    });

    $("listViewMode")?.addEventListener("change", renderList);
    $("clearTickedBtn")?.addEventListener("click", () => {
      state.items = state.items.filter((i) => !i.ticked);
      save();
      renderList();
      renderSeason();
      toast("Cleared ticked items");
    });
  }

  init();
})();
