/* =========================================================
   梨梨一十六 貓咪咖啡館 — 狀態管理與存檔 (state.js)
   Phase 1 (v1.1.0 / save v2)：存檔遷移、人氣拆分、店鋪等級、職務
   ========================================================= */

window.GameState = (function () {
  // 沿用舊 key，才能讀到 v1 存檔並遷移；版本看 state.version
  const SAVE_KEY = 'lila16_cat_cafe_v1';
  const EXPORT_PREFIX = 'LILA16-CAFE-';

  function emptyJobExp() {
    return { barista: 0, host: 0, healer: 0, explorer: 0, rest: 0 };
  }

  function createCatInstance(template) {
    return {
      id: template.id,
      level: 1,
      exp: 0,
      stamina: 100,
      mood: 90,
      hat: template.starter ? 'chef' : 'none',
      job: template.skillJob || 'barista', // barista|host|healer|explorer|rest
      jobExp: emptyJobExp(),
      buff: null, // { mult, untilDay, label }
      explore: null, // { mapId, startedAt, endAt }
      lastExploreDay: 0
    };
  }

  function createDefaultState() {
    const D = window.GAME_DATA;
    const starterCat = D.CAT_TEMPLATES.find((c) => c.starter);
    return {
      version: D.SAVE_VERSION,
      shopName: D.DEFAULT_SHOP_NAME,
      coins: 120,
      reputation: 0,          // 累積人氣（只增不減，決定等級與解鎖）
      reputationPoints: 0,    // 口碑點（可消耗）
      repMilestone: 0,        // 已結算口碑點的累積人氣里程碑（每 100 一段）
      rank: 'C',
      totalServed: 0,
      totalEarned: 0,
      day: 1,
      dayProgress: 0,
      soundEnabled: true,
      currentTheme: 'wood_warm',
      unlockedThemes: ['wood_warm'],
      unlockedHats: ['none', 'chef'],
      metRegulars: ['office_lady', 'photographer'],
      promotions: {},         // id -> { lastDay }
      promotionHistory: [],   // 最近宣傳天數（算一週內遞減）
      reputationSpends: {},   // id -> { lastDay }
      explorePity: 0,         // 稀有食材保底計數
      lastRankUp: null,

      ingredients: {
        coffee_bean: 4, milk: 2, cream: 0, strawberry: 0, chestnut: 0,
        matcha: 0, cocoa: 0, vanilla: 0, caramel: 0, honey: 0
      },
      unlockedRecipes: D.RECIPES.filter((r) => r.unlockedByDefault).map((r) => r.id),
      cats: [createCatInstance(starterCat)],
      equipment: { espresso: 1, grinder: 1, pastry_case: 1, signboard: 1 },
      furnitureOwned: {
        wood_table: 2, window_table: 2, rug_cream: 1, plant_monstera: 1, warm_lamp: 1
      },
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
        day: 1, served: 0, revenue: 0, ingredientCost: 0,
        pantrySaved: 0, snackCost: 0, promotionCost: 0, repGained: 0, pointsGained: 0
      },
      ledgerHistory: [],
      lastDailyReport: null,
      logs: ['歡迎來到「梨梨一十六」！點擊客人點餐氣泡可幫忙加速煮咖啡喔 ☕'],
      lastSavedAt: Date.now()
    };
  }

  let state = createDefaultState();

  /* ---------- 店鋪等級 ---------- */
  function rankIndex(rankId) {
    return window.GAME_DATA.RANKS.findIndex((r) => r.id === rankId);
  }
  function rankMeta(rankId) {
    return window.GAME_DATA.RANKS[rankIndex(rankId)] || window.GAME_DATA.RANKS[0];
  }
  // Phase 1 條件：累積人氣 + 招待人數。styleSets/contestWins 待 Phase 2/3 啟用，不先擋。
  function computeRank(s) {
    let current = window.GAME_DATA.RANKS[0];
    for (const r of window.GAME_DATA.RANKS) {
      if (s.reputation >= r.minRep && s.totalServed >= r.minServed) current = r;
    }
    return current;
  }
  function getRankInfo(s) {
    s = s || state;
    const idx = rankIndex(computeRank(s).id);
    const current = window.GAME_DATA.RANKS[idx];
    const next = window.GAME_DATA.RANKS[idx + 1] || null;
    return {
      current,
      next,
      repMissing: next ? Math.max(0, Math.ceil(next.minRep - s.reputation)) : 0,
      servedMissing: next ? Math.max(0, next.minServed - s.totalServed) : 0,
      repProgress: next
        ? Math.min(1, Math.max(0, (s.reputation - current.minRep) / (next.minRep - current.minRep)))
        : 1
    };
  }
  function refreshRank(s) {
    const before = s.rank;
    s.rank = computeRank(s).id;
    return { before, after: s.rank, rankedUp: rankIndex(s.rank) > rankIndex(before || 'C') };
  }

  /* ---------- 累積人氣 / 口碑點 ---------- */
  // 回傳 { pointsGained, rankedUp, newRank }；累積人氣只增不減
  function addReputation(amount) {
    const D = window.GAME_DATA;
    const beforeRank = state.rank;
    state.reputation = Math.max(0, state.reputation + Math.max(0, amount));
    const milestone = Math.floor(state.reputation / 100);
    let pointsGained = 0;
    if (milestone > state.repMilestone) {
      pointsGained = (milestone - state.repMilestone) * D.ECONOMY.REP_POINTS_PER_100;
      state.reputationPoints += pointsGained;
      state.repMilestone = milestone;
    }
    state.todayLedger.repGained = (state.todayLedger.repGained || 0) + Math.max(0, amount);
    state.todayLedger.pointsGained = (state.todayLedger.pointsGained || 0) + pointsGained;
    const r = refreshRank(state);
    if (r.rankedUp) {
      state.lastRankUp = { rank: state.rank, day: state.day, at: Date.now() };
    }
    return { pointsGained, rankedUp: r.rankedUp, newRank: state.rank, beforeRank };
  }

  function getChapter(day) {
    const d = day || state.day;
    const chapters = window.GAME_DATA.CHAPTERS;
    return chapters.find((c) => d >= c.fromDay && d <= c.toDay) || chapters[chapters.length - 1];
  }

  /* ---------- 職務 ---------- */
  function getJobLevel(cat, jobId) {
    const exp = (cat.jobExp && cat.jobExp[jobId]) || 0;
    let lv = 1;
    window.GAME_DATA.JOB_LEVEL_THRESHOLDS.forEach((t, i) => { if (exp >= t) lv = i + 1; });
    return lv;
  }
  // 職務效果倍率：職務等級每級 +10%，食物 buff 再乘上
  function getJobEffectMult(cat, jobId) {
    let mult = 1 + (getJobLevel(cat, jobId) - 1) * 0.1;
    if (cat.buff && state.day <= cat.buff.untilDay) mult *= cat.buff.mult;
    return mult;
  }
  function grantJobExp(cat, jobId, amount) {
    if (!cat.jobExp) cat.jobExp = emptyJobExp();
    cat.jobExp[jobId] = (cat.jobExp[jobId] || 0) + amount;
  }
  function isExploring(cat) { return !!(cat.explore); }
  function isInShop(cat) { return !cat.explore && cat.job !== 'rest'; }

  /* ---------- 遷移 v1 -> v2 ---------- */
  function migrateCat(c) {
    const tpl = getCatTemplate(c.id);
    const jobFromRole = { cafe: null, rest: 'rest', explore: 'explorer' };
    let job = c.job;
    if (!job) {
      // 舊 role=cafe 的貓依技能歸屬職務，讓被動技能繼續發揮、不重複疊加
      job = jobFromRole[c.role] || (tpl ? tpl.skillJob : 'barista') || 'barista';
    }
    return Object.assign({}, c, {
      hat: (!c.hat || c.hat === 'glasses') ? 'none' : c.hat,
      job,
      jobExp: Object.assign(emptyJobExp(), c.jobExp || {}),
      buff: c.buff || null,
      explore: c.explore || null,
      lastExploreDay: c.lastExploreDay || 0,
      role: undefined
    });
  }

  function migrateState(parsed) {
    const D = window.GAME_DATA;
    const def = createDefaultState();
    const isV1 = !parsed.version || parsed.version === 1;
    const s = Object.assign(def, parsed);
    s.version = D.SAVE_VERSION;
    s.ingredients = Object.assign({}, def.ingredients, parsed.ingredients || {});
    s.equipment = Object.assign({}, def.equipment, parsed.equipment || {});
    s.furnitureOwned = Object.assign({}, parsed.furnitureOwned || def.furnitureOwned);
    if (!Array.isArray(s.placedFurniture)) s.placedFurniture = def.placedFurniture;
    const outOfBounds = s.placedFurniture.some((p) => p.col >= D.GRID_COLS || p.row >= D.GRID_ROWS);
    if (outOfBounds) s.placedFurniture = def.placedFurniture.slice();
    if (!Array.isArray(s.cats) || s.cats.length === 0) s.cats = def.cats;
    s.cats = s.cats.map(migrateCat);
    if (!Array.isArray(s.unlockedRecipes) || s.unlockedRecipes.length === 0) s.unlockedRecipes = def.unlockedRecipes;
    if (!Array.isArray(s.logs)) s.logs = def.logs;
    if (!Array.isArray(s.unlockedThemes)) s.unlockedThemes = def.unlockedThemes;
    if (!Array.isArray(s.unlockedHats)) s.unlockedHats = def.unlockedHats;
    s.unlockedHats = s.unlockedHats.filter((h) => h !== 'glasses');
    if (!s.currentTheme) s.currentTheme = def.currentTheme;
    s.todayLedger = Object.assign({}, def.todayLedger, s.todayLedger || {});
    if (!Array.isArray(s.ledgerHistory)) s.ledgerHistory = [];
    if (s.lastDailyReport === undefined) s.lastDailyReport = null;
    s.promotions = s.promotions || {};
    s.promotionHistory = Array.isArray(s.promotionHistory) ? s.promotionHistory : [];
    s.reputationSpends = s.reputationSpends || {};
    s.explorePity = s.explorePity || 0;

    // 人氣拆分：舊 reputation 直接成為累積人氣，口碑點依里程碑補發
    s.reputation = Math.max(0, s.reputation || 0);
    const milestone = Math.floor(s.reputation / 100);
    if (isV1 || parsed.reputationPoints === undefined) {
      s.reputationPoints = milestone * D.ECONOMY.REP_POINTS_PER_100;
    }
    s.repMilestone = milestone;

    // 常客：舊存檔已符合舊條件的常客視為已認識，之後分批規則不沒收
    if (!Array.isArray(parsed.metRegulars)) {
      s.metRegulars = D.GUEST_TYPES
        .filter((g) => (parsed.reputation || 0) >= 50 || g.minRep <= (parsed.reputation || 0) ||
          (g.unlockRecipe && s.unlockedRecipes.includes(g.unlockRecipe)))
        .map((g) => g.id);
      if (s.metRegulars.length === 0) s.metRegulars = def.metRegulars.slice();
    }

    // 桌椅靠右邊界的舊佈置搬回內側（沿用 v1 邏輯）
    const innerSeatSlots = [
      { col: 1, row: 0 }, { col: 3, row: 0 }, { col: 1, row: 2 }, { col: 3, row: 2 },
      { col: 2, row: 1 }, { col: 0, row: 1 }, { col: 0, row: 2 }, { col: 2, row: 2 }
    ];
    s.placedFurniture.forEach((p) => {
      if ((p.itemId === 'wood_table' || p.itemId === 'window_table') && p.col >= 4) {
        const free = innerSeatSlots.find((slot) =>
          !s.placedFurniture.some((o) => o !== p && o.col === slot.col && o.row === slot.row && o.itemId !== 'rug_cream'));
        if (free) { p.col = free.col; p.row = free.row; } else { p.col = 3; }
      }
    });
    const seatCount = s.placedFurniture.filter((p) => p.itemId === 'wood_table' || p.itemId === 'window_table').length;
    if (seatCount < 4) {
      s.furnitureOwned.wood_table = Math.max(s.furnitureOwned.wood_table || 0, 2);
      s.furnitureOwned.window_table = Math.max(s.furnitureOwned.window_table || 0, 2);
      [{ itemId: 'window_table', col: 1, row: 0 }, { itemId: 'wood_table', col: 3, row: 0 },
       { itemId: 'wood_table', col: 1, row: 2 }, { itemId: 'window_table', col: 3, row: 2 }
      ].forEach((slot) => {
        const occupied = s.placedFurniture.some((p) => p.col === slot.col && p.row === slot.row && p.itemId !== 'rug_cream');
        const curSeats = s.placedFurniture.filter((p) => p.itemId === 'wood_table' || p.itemId === 'window_table').length;
        if (!occupied && curSeats < 4) {
          s.placedFurniture.push({ uid: 'auto_' + (s.nextUid++), itemId: slot.itemId, col: slot.col, row: slot.row });
        }
      });
    }

    s.rank = computeRank(s).id;
    if (isV1) {
      s.logs.unshift(`🎉 遊戲更新 v${D.VERSION}：存檔已遷移，累積人氣 ${Math.floor(s.reputation).toLocaleString()}、口碑點 ${s.reputationPoints}、店鋪 ${s.rank} 級，原有進度完整保留！`);
      if (s.logs.length > 24) s.logs.length = 24;
    }
    return s;
  }

  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return state;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && (parsed.version === 1 || parsed.version === 2)) {
        state = migrateState(parsed);
        save();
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

  /* ---------- 匯出 / 匯入 ---------- */
  function exportSave() {
    const json = JSON.stringify(state);
    return EXPORT_PREFIX + btoa(unescape(encodeURIComponent(json)));
  }
  function importSave(code) {
    try {
      const clean = String(code || '').trim();
      const body = clean.startsWith(EXPORT_PREFIX) ? clean.slice(EXPORT_PREFIX.length) : clean;
      const parsed = JSON.parse(decodeURIComponent(escape(atob(body))));
      if (!parsed || typeof parsed !== 'object' || ![1, 2].includes(parsed.version)) {
        return { ok: false, msg: '存檔代碼格式不正確' };
      }
      state = migrateState(parsed);
      save();
      return { ok: true, msg: `匯入成功：第 ${state.day} 天、${state.rank} 級、累積人氣 ${Math.floor(state.reputation).toLocaleString()}` };
    } catch (e) {
      return { ok: false, msg: '存檔代碼無法解析，請確認有完整複製' };
    }
  }

  function get() { return state; }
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
    return Math.max(0, (state.furnitureOwned[itemId] || 0) - getPlacedCount(itemId));
  }
  function getEquipmentCost(eqId) {
    const meta = window.GAME_DATA.EQUIPMENT.find((e) => e.id === eqId);
    const lv = state.equipment[eqId] || 1;
    return Math.round(meta.baseCost * Math.pow(meta.costScale, lv - 1));
  }
  function getFurnitureCost(itemId) {
    const meta = getFurnitureMeta(itemId);
    const owned = state.furnitureOwned[itemId] || 0;
    return Math.round(meta.cost * (1 + owned * window.GAME_DATA.ECONOMY.FURNITURE_REPEAT_COST_GROWTH));
  }
  function getIngredientCost(recipe) {
    return Math.max(1, Math.round(recipe.price * window.GAME_DATA.ECONOMY.INGREDIENT_COST_RATIO));
  }
  function getExpForNextLevel(level) { return 50 + (level - 1) * 35; }

  function getCatDailyWage(cat) {
    const D = window.GAME_DATA;
    const tpl = getCatTemplate(cat.id);
    if (!tpl) return { fullWage: 0, actualWage: 0, isResting: false };
    const scale = rankMeta(state.rank).wageScale;
    const fullWage = Math.round(((tpl.dailyWage || 20) + (cat.level - 1) * (tpl.wagePerLevel || 5)) * scale);
    const isResting = cat.job === 'rest' && !cat.explore;
    const actualWage = Math.max(1, Math.round(fullWage * (isResting ? D.ECONOMY.REST_WAGE_RATIO : 1)));
    return { fullWage, actualWage, isResting };
  }

  function getEstimatedDailyFixedCosts() {
    const D = window.GAME_DATA;
    const catBreakdown = state.cats.map((cat) => {
      const tpl = getCatTemplate(cat.id);
      const w = getCatDailyWage(cat);
      return {
        id: cat.id, name: tpl ? tpl.name : cat.id, level: cat.level,
        job: cat.explore ? 'explorer' : cat.job, exploring: !!cat.explore,
        fullWage: w.fullWage, actualWage: w.actualWage, isResting: w.isResting
      };
    });
    const wages = catBreakdown.reduce((sum, c) => sum + c.actualWage, 0);
    const extraEquipLevels = Object.values(state.equipment || {})
      .reduce((sum, lv) => sum + Math.max(0, (lv || 1) - 1), 0);
    const utility = Math.round(
      (D.ECONOMY.BASE_UTILITY_COST + extraEquipLevels * D.ECONOMY.EQUIP_UTILITY_PER_LEVEL) *
      rankMeta(state.rank).utilityScale
    );
    return { wages, utility, total: wages + utility, catBreakdown };
  }

  function getBonuses() {
    const D = window.GAME_DATA;
    const eq = state.equipment;
    let speedMult = 1 + (eq.espresso - 1) * 0.15;
    let priceMult = 1 + (eq.grinder - 1) * 0.14;
    let dessertMult = 1;
    let critChance = 0.08 + (eq.pastry_case - 1) * 0.05;
    let guestRateMult = 1 + (eq.signboard - 1) * 0.15;
    let repMult = 1 + (eq.signboard - 1) * 0.12;
    let staminaSave = 0;
    let comfort = 0;
    let moodRegenBonus = 0;
    let tipRateBonus = (eq.pastry_case - 1) * 0.01; // 點心櫃每級小費率 +1 個百分點
    let exploreBonus = 0;

    state.placedFurniture.forEach((p) => {
      const meta = getFurnitureMeta(p.itemId);
      if (!meta) return;
      comfort += meta.comfort || 0;
      if (meta.tipBonus) tipRateBonus += meta.tipBonus * D.ECONOMY.FURNITURE_TIP_SCALE;
      if (meta.repBonus) repMult += meta.repBonus;
      if (meta.priceBonus) priceMult += meta.priceBonus;
      if (meta.moodBonus) moodRegenBonus += meta.moodBonus;
    });

    // 主題效果（不再是純外觀）
    const theme = D.SHOP_THEMES.find((t) => t.id === state.currentTheme);
    if (theme && theme.effect) {
      if (theme.effect.tipRate) tipRateBonus += theme.effect.tipRate;
      if (theme.effect.repMult) repMult += theme.effect.repMult;
      if (theme.effect.dessertMult) dessertMult += theme.effect.dessertMult;
    }

    guestRateMult += Math.min(0.6, comfort * 0.004);

    const baristas = state.cats.filter((c) => c.job === 'barista' && !c.explore && c.stamina > 0);
    const hosts = state.cats.filter((c) => c.job === 'host' && !c.explore && c.stamina > 0);
    const healers = state.cats.filter((c) => c.job === 'healer' && !c.explore && c.stamina > 0);
    let totalCraft = 0;
    let totalSpeed = 0;

    // 被動技能只在擔任對應職務時生效，避免全員疊加；帽子效果跟著貓走
    state.cats.forEach((cat) => {
      if (cat.explore || cat.job === 'rest') return;
      const tpl = getCatTemplate(cat.id);
      if (!tpl) return;
      const hat = D.CAT_HATS.find((h) => h.id === cat.hat);
      if (hat && hat.effect) {
        if (hat.effect.speedMult && cat.job === 'barista') speedMult += hat.effect.speedMult;
        if (hat.effect.tipRate) tipRateBonus += hat.effect.tipRate;
        if (hat.effect.repMult) repMult += hat.effect.repMult;
        if (hat.effect.moodRegen) moodRegenBonus += hat.effect.moodRegen;
        if (hat.effect.exploreBonus) exploreBonus += hat.effect.exploreBonus;
      }
      if (cat.stamina <= 0) return;
      if (cat.job !== tpl.skillJob) return;
      const mult = getJobEffectMult(cat, cat.job);
      const ef = tpl.skillEffect;
      const v = ef.value * mult;
      if (ef.type === 'priceBonus') priceMult += v;
      if (ef.type === 'speedBonus') speedMult += v;
      if (ef.type === 'critBonus') critChance += v;
      if (ef.type === 'tipBonus') tipRateBonus += v * 0.18; // 舊 +22% 小費 → 約 +4 個百分點小費率
      if (ef.type === 'staminaSave') staminaSave += v;
      if (ef.type === 'dessertBonus') dessertMult += v;
      if (ef.type === 'exploreBonus') exploreBonus += v;
    });

    baristas.forEach((cat) => {
      const tpl = getCatTemplate(cat.id);
      if (!tpl) return;
      const moodFactor = cat.mood >= 60 ? 1.1 : cat.mood >= 30 ? 1.0 : 0.8;
      const lvFactor = 1 + (cat.level - 1) * 0.12;
      totalCraft += tpl.baseStats.craft * lvFactor * moodFactor;
      totalSpeed += tpl.baseStats.speed * lvFactor * moodFactor;
    });
    priceMult += Math.min(D.ECONOMY.CRAFT_PRICE_CAP, totalCraft * D.ECONOMY.CRAFT_PRICE_PER_POINT);

    // 外場迎賓 / 療癒陪伴職務效果（依職務等級與食物 buff 放大）
    hosts.forEach((cat) => {
      const m = getJobEffectMult(cat, 'host');
      guestRateMult += D.JOB_EFFECTS.host.guestRatePerCat * m;
      tipRateBonus += D.JOB_EFFECTS.host.tipRatePerCat * m;
      repMult += D.JOB_EFFECTS.host.repPerCat * m;
    });
    healers.forEach((cat) => {
      const m = getJobEffectMult(cat, 'healer');
      tipRateBonus += D.JOB_EFFECTS.healer.tipRatePerCat * m;
      moodRegenBonus += D.JOB_EFFECTS.healer.moodRegenPerCat * m;
    });

    const autoBrewRate = baristas.length > 0 ? (0.45 + totalSpeed * 0.065) * speedMult : 0;
    return {
      speedMult,
      priceMult: Math.min(D.ECONOMY.PRICE_MULT_CAP, priceMult),
      dessertMult: Math.min(D.ECONOMY.DESSERT_MULT_CAP, dessertMult),
      tipRateBonus,
      critChance: Math.min(0.65, critChance),
      guestRateMult,
      repMult,
      staminaSave: Math.min(0.6, staminaSave),
      comfort,
      moodRegenBonus,
      exploreBonus,
      autoBrewRate,
      baristaCount: baristas.length,
      hostCount: hosts.length,
      healerCount: healers.length,
      cafeCatCount: baristas.length
    };
  }

  // 小費率：基礎 5% + 舒適度 + 職務/主題/家具/技能，夾在 5%–30%
  function getTipRate(bonuses, guestType) {
    const D = window.GAME_DATA;
    let rate = D.ECONOMY.TIP_RATE_BASE + bonuses.comfort * D.ECONOMY.TIP_RATE_PER_COMFORT + bonuses.tipRateBonus;
    if (guestType) rate += (guestType.tipMult - 1) * 0.04; // 常客個性：最多約 +2 個百分點
    return Math.min(D.ECONOMY.TIP_RATE_MAX, Math.max(D.ECONOMY.TIP_RATE_MIN, rate));
  }

  return {
    load, save, reset, get, addLog, createCatInstance, migrateState,
    exportSave, importSave,
    getCatTemplate, getFurnitureMeta, getPlacedCount, getStoredCount,
    getEquipmentCost, getFurnitureCost, getIngredientCost, getExpForNextLevel,
    getCatDailyWage, getEstimatedDailyFixedCosts, getBonuses, getTipRate,
    rankIndex, rankMeta, computeRank, getRankInfo, refreshRank,
    addReputation, getChapter, getJobLevel, getJobEffectMult, grantJobExp,
    isExploring, isInShop
  };
})();
