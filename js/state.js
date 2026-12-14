/* =========================================================
   梨梨一十六 貓咪咖啡館 — 狀態管理與存檔 (state.js)
   ========================================================= */

window.GameState = (function () {
  const SAVE_KEY = 'lila16_cat_cafe_v1';

  function createCatInstance(template) {
    return {
      id: template.id,
      level: 1,
      exp: 0,
      stamina: 100,
      mood: 90,
      hat: template.starter ? 'chef' : 'none',
      role: template.starter ? 'cafe' : 'rest', // 'cafe' | 'explore' | 'rest'
      explore: null // { mapId, startedAt, endAt }
    };
  }

  function createDefaultState() {
    const D = window.GAME_DATA;
    const starterCat = D.CAT_TEMPLATES.find((c) => c.starter);
    return {
      version: 1,
      shopName: D.DEFAULT_SHOP_NAME,
      coins: 120,
      reputation: 0,
      totalServed: 0,
      totalEarned: 0,
      day: 1,
      dayProgress: 0, // 0..100
      soundEnabled: true,
      currentTheme: 'wood_warm',
      unlockedThemes: ['wood_warm'],
      unlockedHats: ['none', 'chef'],

      ingredients: {
        coffee_bean: 4,
        milk: 2,
        cream: 0,
        strawberry: 0,
        chestnut: 0,
        matcha: 0,
        cocoa: 0,
        vanilla: 0,
        caramel: 0,
        honey: 0
      },

      unlockedRecipes: D.RECIPES.filter((r) => r.unlockedByDefault).map((r) => r.id),

      cats: [createCatInstance(starterCat)],

      equipment: {
        espresso: 1,
        grinder: 1,
        pastry_case: 1,
        signboard: 1
      },

      // Owned furniture counts (includes both placed and stored — 4 clustered table sets!)
      furnitureOwned: {
        wood_table: 2,
        window_table: 2,
        rug_cream: 1,
        plant_monstera: 1,
        warm_lamp: 1
      },

      // Placed items on spacious 5x3 grid with 4 clustered table-and-chair sets
      placedFurniture: [
        { uid: 'init_rug', itemId: 'rug_cream',      col: 2, row: 1 },
        { uid: 'init_1',   itemId: 'plant_monstera', col: 0, row: 0 },
        { uid: 'init_2',   itemId: 'window_table',   col: 1, row: 0 },
        { uid: 'init_3',   itemId: 'wood_table',     col: 3, row: 0 },
        { uid: 'init_4',   itemId: 'wood_table',     col: 1, row: 2 },
        { uid: 'init_5',   itemId: 'window_table',   col: 3, row: 2 }
      ],
      nextUid: 6,

      todayLedger: {
        day: 1,
        served: 0,
        revenue: 0,
        ingredientCost: 0,
        pantrySaved: 0,
        snackCost: 0
      },
      ledgerHistory: [],
      lastDailyReport: null,

      logs: [
        '歡迎來到「梨梨一十六」！點擊客人點餐氣泡可幫忙加速煮咖啡喔 ☕'
      ],
      lastSavedAt: Date.now()
    };
  }

  let state = createDefaultState();

  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return state;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.version === 1) {
        const def = createDefaultState();
        state = Object.assign(def, parsed);
        state.ingredients = Object.assign(def.ingredients, parsed.ingredients || {});
        state.equipment = Object.assign(def.equipment, parsed.equipment || {});
        state.furnitureOwned = Object.assign({}, parsed.furnitureOwned || def.furnitureOwned);
        if (!Array.isArray(state.placedFurniture)) state.placedFurniture = def.placedFurniture;
        // Migrate old 8x5 placed coordinates cleanly into 5x3 bounds
        const D = window.GAME_DATA;
        const outOfBounds = state.placedFurniture.some((p) => p.col >= D.GRID_COLS || p.row >= D.GRID_ROWS);
        if (outOfBounds) {
          state.placedFurniture = def.placedFurniture.slice();
        }
        if (!Array.isArray(state.cats) || state.cats.length === 0) state.cats = def.cats;
        if (!Array.isArray(state.unlockedRecipes) || state.unlockedRecipes.length === 0) {
          state.unlockedRecipes = def.unlockedRecipes;
        }
        if (!Array.isArray(state.logs)) state.logs = def.logs;
        if (!Array.isArray(state.unlockedThemes)) state.unlockedThemes = def.unlockedThemes;
        if (!Array.isArray(state.unlockedHats)) state.unlockedHats = def.unlockedHats;
        if (!state.currentTheme) state.currentTheme = def.currentTheme;
        if (!state.todayLedger || typeof state.todayLedger !== 'object') {
          state.todayLedger = Object.assign({}, def.todayLedger, { day: state.day || 1 });
        } else {
          state.todayLedger = Object.assign({}, def.todayLedger, state.todayLedger);
        }
        if (!Array.isArray(state.ledgerHistory)) state.ledgerHistory = [];
        if (state.lastDailyReport === undefined) state.lastDailyReport = null;
        // Relocate any table sitting on the rightmost edge (col >= 4) cleanly into inner columns (col 0..3)
        const innerSeatSlots = [
          { col: 1, row: 0 }, { col: 3, row: 0 },
          { col: 1, row: 2 }, { col: 3, row: 2 },
          { col: 2, row: 1 }, { col: 0, row: 1 },
          { col: 0, row: 2 }, { col: 2, row: 2 }
        ];
        state.placedFurniture.forEach((p) => {
          if ((p.itemId === 'wood_table' || p.itemId === 'window_table') && p.col >= 4) {
            const free = innerSeatSlots.find((s) =>
              !state.placedFurniture.some((o) => o !== p && o.col === s.col && o.row === s.row && o.itemId !== 'rug_cream')
            );
            if (free) {
              p.col = free.col;
              p.row = free.row;
            } else {
              p.col = 3;
            }
          }
        });
        // Ensure at least 4 clustered table sets exist in café layout (strictly inside col 0..3)
        const seatCount = state.placedFurniture.filter((p) => p.itemId === 'wood_table' || p.itemId === 'window_table').length;
        if (seatCount < 4) {
          state.furnitureOwned.wood_table = Math.max(state.furnitureOwned.wood_table || 0, 2);
          state.furnitureOwned.window_table = Math.max(state.furnitureOwned.window_table || 0, 2);
          const desired = [
            { itemId: 'window_table', col: 1, row: 0 },
            { itemId: 'wood_table',   col: 3, row: 0 },
            { itemId: 'wood_table',   col: 1, row: 2 },
            { itemId: 'window_table', col: 3, row: 2 }
          ];
          desired.forEach((slot) => {
            const occupied = state.placedFurniture.some((p) => p.col === slot.col && p.row === slot.row && p.itemId !== 'rug_cream');
            const curSeats = state.placedFurniture.filter((p) => p.itemId === 'wood_table' || p.itemId === 'window_table').length;
            if (!occupied && curSeats < 4) {
              state.placedFurniture.push({ uid: 'auto_' + (state.nextUid++), itemId: slot.itemId, col: slot.col, row: slot.row });
            }
          });
        }
        state.cats.forEach((c) => {
          if (!c.hat || c.hat === 'glasses') c.hat = 'none';
        });
        state.unlockedHats = state.unlockedHats.filter((h) => h !== 'glasses');
      }
    } catch (e) {
      console.warn('讀取存檔失敗，改用預設進度', e);
    }
    return state;
  }

  function save() {
    try {
      state.lastSavedAt = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('存檔失敗', e);
    }
  }

  function reset() {
    localStorage.removeItem(SAVE_KEY);
    state = createDefaultState();
    save();
    return state;
  }

  function get() {
    return state;
  }

  function addLog(text) {
    state.logs.unshift(text);
    if (state.logs.length > 24) state.logs.length = 24;
  }

  function getCatTemplate(catId) {
    return window.GAME_DATA.CAT_TEMPLATES.find((c) => c.id === catId);
  }

  function getFurnitureMeta(itemId) {
    return window.GAME_DATA.FURNITURE_CATALOG.find((f) => f.id === itemId);
  }

  function getPlacedCount(itemId) {
    return state.placedFurniture.filter((p) => p.itemId === itemId).length;
  }

  function getStoredCount(itemId) {
    const owned = state.furnitureOwned[itemId] || 0;
    return Math.max(0, owned - getPlacedCount(itemId));
  }

  function getEquipmentCost(eqId) {
    const meta = window.GAME_DATA.EQUIPMENT.find((e) => e.id === eqId);
    const lv = state.equipment[eqId] || 1;
    return Math.round(meta.baseCost * Math.pow(meta.costScale, lv - 1));
  }

  function getExpForNextLevel(level) {
    return 50 + (level - 1) * 35;
  }

  function getCatDailyWage(cat) {
    const D = window.GAME_DATA;
    const tpl = getCatTemplate(cat.id);
    if (!tpl) return { fullWage: 0, actualWage: 0, isResting: false };
    const base = tpl.dailyWage || 20;
    const perLv = tpl.wagePerLevel || 5;
    const fullWage = Math.round(base + (cat.level - 1) * perLv);
    const isResting = cat.role === 'rest';
    const ratio = isResting ? D.ECONOMY.REST_WAGE_RATIO : 1;
    const actualWage = Math.max(1, Math.round(fullWage * ratio));
    return { fullWage, actualWage, isResting };
  }

  function getEstimatedDailyFixedCosts() {
    const D = window.GAME_DATA;
    const catBreakdown = state.cats.map((cat) => {
      const tpl = getCatTemplate(cat.id);
      const w = getCatDailyWage(cat);
      return {
        id: cat.id,
        name: tpl ? tpl.name : cat.id,
        level: cat.level,
        role: cat.role,
        fullWage: w.fullWage,
        actualWage: w.actualWage,
        isResting: w.isResting
      };
    });
    const wages = catBreakdown.reduce((sum, c) => sum + c.actualWage, 0);
    const extraEquipLevels = Object.values(state.equipment || {}).reduce(
      (sum, lv) => sum + Math.max(0, (lv || 1) - 1),
      0
    );
    const utility = D.ECONOMY.BASE_UTILITY_COST + extraEquipLevels * D.ECONOMY.EQUIP_UTILITY_PER_LEVEL;
    return {
      wages,
      utility,
      total: wages + utility,
      catBreakdown
    };
  }

  function getBonuses() {
    const D = window.GAME_DATA;
    const eq = state.equipment;

    let speedMult = 1 + (eq.espresso - 1) * 0.15;
    let priceMult = 1 + (eq.grinder - 1) * 0.14;
    let dessertMult = 1;
    let tipMult = 1 + (eq.pastry_case - 1) * 0.10;
    let critChance = 0.08 + (eq.pastry_case - 1) * 0.05;
    let guestRateMult = 1 + (eq.signboard - 1) * 0.15;
    let repMult = 1 + (eq.signboard - 1) * 0.12;
    let staminaSave = 0;
    let comfort = 0;
    let moodRegenBonus = 0;

    // Placed furniture bonuses
    state.placedFurniture.forEach((p) => {
      const meta = getFurnitureMeta(p.itemId);
      if (!meta) return;
      comfort += meta.comfort || 0;
      if (meta.tipBonus) tipMult += meta.tipBonus;
      if (meta.repBonus) repMult += meta.repBonus;
      if (meta.priceBonus) priceMult += meta.priceBonus;
      if (meta.moodBonus) moodRegenBonus += meta.moodBonus;
    });

    // Comfort also gives gentle tip & guest boost
    tipMult += comfort * 0.004;
    guestRateMult += Math.min(0.6, comfort * 0.004);

    // Active cafe cats
    const cafeCats = state.cats.filter((c) => c.role === 'cafe' && c.stamina > 0);
    let totalCraft = 0;
    let totalSpeed = 0;

    cafeCats.forEach((cat) => {
      const tpl = getCatTemplate(cat.id);
      if (!tpl) return;
      const moodFactor = cat.mood >= 60 ? 1.1 : cat.mood >= 30 ? 1.0 : 0.8;
      const lvFactor = 1 + (cat.level - 1) * 0.12;
      totalCraft += tpl.baseStats.craft * lvFactor * moodFactor;
      totalSpeed += tpl.baseStats.speed * lvFactor * moodFactor;

      const ef = tpl.skillEffect;
      if (ef.type === 'priceBonus') priceMult += ef.value;
      if (ef.type === 'speedBonus') speedMult += ef.value;
      if (ef.type === 'critBonus') critChance += ef.value;
      if (ef.type === 'tipBonus') tipMult += ef.value;
      if (ef.type === 'staminaSave') staminaSave += ef.value;
      if (ef.type === 'dessertBonus') dessertMult += ef.value;
    });

    // Cafe cat work speed contribution
    const autoBrewRate = cafeCats.length > 0 ? (0.45 + totalSpeed * 0.065) * speedMult : 0;
    priceMult += totalCraft * 0.008;

    return {
      speedMult,
      priceMult,
      dessertMult,
      tipMult,
      critChance: Math.min(0.65, critChance),
      guestRateMult,
      repMult,
      staminaSave: Math.min(0.6, staminaSave),
      comfort,
      moodRegenBonus,
      autoBrewRate,
      cafeCatCount: cafeCats.length
    };
  }

  return {
    load,
    save,
    reset,
    get,
    addLog,
    createCatInstance,
    getCatTemplate,
    getFurnitureMeta,
    getPlacedCount,
    getStoredCount,
    getEquipmentCost,
    getExpForNextLevel,
    getCatDailyWage,
    getEstimatedDailyFixedCosts,
    getBonuses
  };
})();
