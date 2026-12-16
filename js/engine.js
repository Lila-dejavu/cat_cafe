/* =========================================================
   梨梨一十六 貓咪咖啡館 — 真實經營動線與核心引擎 (engine.js)
   ========================================================= */

window.GameEngine = (function () {
  const listeners = new Set();
  const floatListeners = new Set();

  // Coordinates in spacious 5x3 floor space (0..5, 0..3)
  const DOOR_POS = { x: 0.28, y: 2.72 };
  const BAR_ENTRANCE = { x: 3.35, y: 0.14 };
  const BAR_SPOTS = [
    { x: 3.35, y: 0.14 },
    { x: 3.65, y: 0.14 },
    { x: 3.05, y: 0.14 }
  ];

  // Runtime transient state
  // guest: { id, seatUid, col, row, x, y, guestType, recipeId, state, waitTimer, eatTimer, catId, brewProgress }
  // state: 'entering' | 'waiting_order' | 'waiting_food' | 'eating' | 'leaving'
  let guests = [];
  // coinDrop: { id, seatUid, col, row, amount, repGain, isCrit, recipeName, guestName, timer }
  let coinDrops = [];
  // catWorker map: catId -> { x, y, targetX, targetY, state, guestId, recipeId, brewProgress, idleTimer, barSlot }
  // state: 'idle' | 'to_bar' | 'brewing' | 'delivering' | 'sleepy'
  const catWorkers = {};

  let nextGuestId = 1;
  let nextDropId = 1;
  let spawnCooldown = 0.8;
  let saveTimer = 0;
  let uiSyncTimer = 0;
  let lastTick = performance.now();
  let rafId = null;

  const petCooldowns = {};
  const announcedGuests = new Set(['office_lady', 'photographer']);

  function onUpdate(fn) { listeners.add(fn); }
  function onFloat(fn) { floatListeners.add(fn); }
  function emitUpdate(reason = 'state') { listeners.forEach((fn) => fn(reason)); }
  function emitFloat(col, row, text, kind = 'coin') {
    floatListeners.forEach((fn) => fn({ col, row, text, kind }));
  }

  function getGuests() { return guests; }
  function getCoinDrops() { return coinDrops; }
  function getCatWorkers() { return catWorkers; }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function getRecipe(recipeId) {
    return window.GAME_DATA.RECIPES.find((r) => r.id === recipeId);
  }

  function getUnlockedGuests() {
    const state = window.GameState.get();
    const rankIdx = window.GameState.rankIndex(state.rank);
    return window.GAME_DATA.GUEST_TYPES.filter((g) => {
      if (state.metRegulars && state.metRegulars.includes(g.id)) return true; // 已認識的常客不沒收
      const rankOk = rankIdx >= window.GameState.rankIndex(g.minRank || 'C');
      if (rankOk && state.reputation >= g.minRep) return true;
      // 食譜捷徑：先研發招牌餐點也能吸引對應常客（仍需達到該批等級的前一級）
      if (g.unlockRecipe && state.unlockedRecipes.includes(g.unlockRecipe) &&
          rankIdx >= window.GameState.rankIndex(g.minRank || 'C') - 1) return true;
      return false;
    });
  }

  function checkNewGuestUnlocks() {
    const unlocked = getUnlockedGuests();
    unlocked.forEach((g) => {
      if (!announcedGuests.has(g.id)) {
        announcedGuests.add(g.id);
        const st = window.GameState.get();
        if (!st.metRegulars.includes(g.id)) st.metRegulars.push(g.id);
        window.GameState.addLog(`🎉 新常客「${g.name}」慕名而來，開始光顧 ${window.GameState.get().shopName}！`);
        window.SoundFX.unlock();
      }
    });
  }

  function getReadyExploreCount() {
    const now = Date.now();
    return window.GameState.get().cats.filter(
      (c) => c.explore && now >= c.explore.endAt
    ).length;
  }

  function ensureCatWorker(catId, idx = 0) {
    if (!catWorkers[catId]) {
      const startX = 1.6 + (idx % 3) * 0.9;
      const startY = 1.2 + (idx % 2) * 0.7;
      catWorkers[catId] = {
        x: startX,
        y: startY,
        targetX: startX,
        targetY: startY,
        state: 'idle',
        guestId: null,
        recipeId: null,
        brewProgress: 0,
        idleTimer: 1.5,
        barSlot: idx % BAR_SPOTS.length
      };
    }
    return catWorkers[catId];
  }

  function moveTowards(entity, tx, ty, speed, dt) {
    const dx = tx - entity.x;
    const dy = ty - entity.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= speed * dt || dist < 0.04) {
      entity.x = tx;
      entity.y = ty;
      return true;
    }
    entity.x += (dx / dist) * speed * dt;
    entity.y += (dy / dist) * speed * dt;
    return false;
  }

  function spawnGuestIfPossible() {
    const state = window.GameState.get();
    const seats = state.placedFurniture.filter((p) => {
      const meta = window.GameState.getFurnitureMeta(p.itemId);
      return meta && meta.isSeat;
    });
    if (seats.length === 0) return;

    const busySeats = new Set([
      ...guests.filter((g) => g.state !== 'leaving').map((g) => g.seatUid),
      ...coinDrops.map((d) => d.seatUid)
    ]);
    const freeSeats = seats.filter((s) => !busySeats.has(s.uid));
    if (freeSeats.length === 0) return;

    const seat = pickRandom(freeSeats);
    const recipeId = pickRandom(state.unlockedRecipes);
    const unlockedGuests = getUnlockedGuests();
    const guestType = pickRandom(unlockedGuests);
    const seatSide = Math.random() < 0.5 ? 'left' : 'right';

    guests.push({
      id: nextGuestId++,
      seatUid: seat.uid,
      seatSide,
      col: seat.col,
      row: seat.row,
      x: DOOR_POS.x,
      y: DOOR_POS.y,
      guestType,
      recipeId,
      state: 'entering',
      waitTimer: 0,
      eatTimer: 0,
      catId: null,
      brewProgress: 0
    });
  }

  function assignOrderToCat(guest, manualBoost = false) {
    const state = window.GameState.get();
    const activeCats = state.cats.filter((c) => c.job === 'barista' && !c.explore && c.stamina > 0);
    // Find an idle cafe cat
    let chosenCat = null;
    for (let i = 0; i < activeCats.length; i++) {
      const w = ensureCatWorker(activeCats[i].id, i);
      if (w.state === 'idle') {
        chosenCat = activeCats[i];
        break;
      }
    }

    if (!chosenCat) {
      // If no idle cat (all busy or sleeping), player can still manually take & brew!
      if (manualBoost) {
        guest.state = 'waiting_food';
        guest.brewProgress = Math.min(100, guest.brewProgress + 38);
        window.SoundFX.tap();
        emitFloat(guest.col, guest.row, '☕ 店長接單!', 'brew');
        if (guest.brewProgress >= 100) {
          deliverFoodToGuest(guest, null);
        }
      }
      return false;
    }

    const w = ensureCatWorker(chosenCat.id);
    const spot = BAR_SPOTS[w.barSlot % BAR_SPOTS.length];
    guest.state = 'waiting_food';
    guest.catId = chosenCat.id;
    w.state = 'to_bar';
    w.guestId = guest.id;
    w.recipeId = guest.recipeId;
    w.brewProgress = manualBoost ? 28 : 0;
    w.targetX = spot.x;
    w.targetY = spot.y;

    if (manualBoost) {
      window.SoundFX.tap();
      emitFloat(guest.col, guest.row, '📋 接單去吧台!', 'brew');
    }
    return true;
  }

  function deliverFoodToGuest(guest, workerCatId) {
    guest.state = 'eating';
    guest.eatTimer = 3.4;
    guest.brewProgress = 100;
    guest.catId = null;

    // Deduct basic ingredient cost (with 50% discount if matching pantry stock exists)
    const state = window.GameState.get();
    const D = window.GAME_DATA;
    const recipe = getRecipe(guest.recipeId);
    if (recipe) {
      let cost = window.GameState.getIngredientCost(recipe); // 基礎售價 × 34%
      let saved = 0;
      const ingKey = recipe.pantryDiscountIng;
      if (ingKey && (state.ingredients[ingKey] || 0) > 0) {
        state.ingredients[ingKey] -= 1;
        saved = Math.round(cost * D.ECONOMY.PANTRY_COST_DISCOUNT);
        cost = Math.max(1, cost - saved);
      }
      const paid = Math.min(state.coins, cost);
      state.coins = Math.max(0, state.coins - paid);
      state.todayLedger.ingredientCost += paid;
      state.todayLedger.pantrySaved += saved;
      emitFloat(guest.col, guest.row, `🫘 食材 -$${paid}${saved ? `（省$${saved}）` : ''}`, 'cost');
    }

    if (workerCatId) {
      const cat = window.GameState.get().cats.find((c) => c.id === workerCatId);
      const bonuses = window.GameState.getBonuses();
      if (cat) {
        const drain = Math.max(1, 2.2 * (1 - bonuses.staminaSave));
        cat.stamina = Math.max(0, +(cat.stamina - drain).toFixed(1));
        const moodDrain = Math.max(0.3, 0.9 * (1 - Math.min(0.6, bonuses.moodRegenBonus)));
        cat.mood = Math.max(10, +(cat.mood - moodDrain).toFixed(1));
        grantCatExp(cat, 6);
        window.GameState.grantJobExp(cat, 'barista', 6);
        if (cat.stamina <= 0) {
          const tpl = window.GameState.getCatTemplate(cat.id);
          window.GameState.addLog(`💤 ${tpl.name}忙累了正在打盹，餵點小魚乾或摸摸牠吧！`);
        }
      }
      const w = catWorkers[workerCatId];
      if (w) {
        w.state = 'idle';
        w.guestId = null;
        w.recipeId = null;
        w.brewProgress = 0;
        w.idleTimer = 0.8;
      }
    }

    window.SoundFX.serve();
    emitFloat(guest.col, guest.row, '💕 上餐囉!', 'heart');
    emitUpdate('serve');
  }

  function finishGuestAndDropCoins(guest) {
    const bonuses = window.GameState.getBonuses();
    const recipe = getRecipe(guest.recipeId) || window.GAME_DATA.RECIPES[0];

    let earned = recipe.price * bonuses.priceMult;
    if (recipe.category === 'dessert') earned *= bonuses.dessertMult;
    const isCrit = Math.random() < bonuses.critChance;
    if (isCrit) earned *= 1.5;

    const tipRate = window.GameState.getTipRate(bonuses, guest.guestType); // 5%–30%
    const tip = Math.round(earned * tipRate);
    const totalCoins = Math.max(1, Math.round(earned + tip));
    const repGain = +(recipe.rep * window.GAME_DATA.ECONOMY.REP_GAIN_FACTOR * bonuses.repMult).toFixed(2);

    coinDrops.push({
      id: nextDropId++,
      seatUid: guest.seatUid,
      col: guest.col,
      row: guest.row,
      amount: totalCoins,
      repGain,
      isCrit,
      recipeName: recipe.name,
      guestName: guest.guestType.name,
      tip, tipRate,
      timer: 4.0 // auto-collects after 4s if player doesn't click
    });

    guest.state = 'leaving';
  }

  function collectCoinDrop(dropId) {
    const idx = coinDrops.findIndex((d) => d.id === dropId);
    if (idx === -1) return false;
    const drop = coinDrops.splice(idx, 1)[0];
    const state = window.GameState.get();

    state.coins += drop.amount;
    state.totalEarned += drop.amount;
    state.totalServed += 1;
    const repResult = window.GameState.addReputation(drop.repGain);
    state.cats.forEach((c) => {
      if (!c.explore && (c.job === 'host' || c.job === 'healer') && c.stamina > 0) {
        window.GameState.grantJobExp(c, c.job, 2);
      }
    });
    if (repResult.rankedUp) celebrateRankUp(repResult.newRank);
    if (repResult.pointsGained > 0) {
      emitFloat(drop.col, drop.row, `🎟️ 口碑點 +${repResult.pointsGained}`, 'heart');
    }
    state.todayLedger.revenue += drop.amount;
    state.todayLedger.served += 1;

    window.SoundFX.coin();
    emitFloat(
      drop.col,
      drop.row,
      drop.isCrit ? `✨極品 +$${drop.amount}` : `+$${drop.amount}`,
      drop.isCrit ? 'crit' : 'coin'
    );

    if (drop.isCrit) {
      window.GameState.addLog(`✨ 極品「${drop.recipeName}」！${drop.guestName}留下 $${drop.amount} 小費！`);
    }
    checkNewGuestUnlocks();
    emitUpdate('collect');
    return true;
  }

  function celebrateRankUp(rankId) {
    const meta = window.GameState.rankMeta(rankId);
    window.GameState.addLog(`🏆 店鋪升級為 ${meta.name}！解鎖：${meta.unlocks.join('、')}`);
    window.SoundFX.unlock();
    emitUpdate('rankUp');
  }

  function promotionStatus(promo) {
    const state = window.GameState.get();
    const D = window.GAME_DATA;
    const rankOk = window.GameState.rankIndex(state.rank) >= window.GameState.rankIndex(promo.minRank);
    const last = state.promotions[promo.id] ? state.promotions[promo.id].lastDay : null;
    const cooldownLeft = last === null ? 0 : Math.max(0, promo.cooldownDays - (state.day - last));
    const recent = state.promotionHistory.filter((d) => state.day - d < 7).length;
    const factor = D.PROMOTION_DIMINISHING[Math.min(recent, D.PROMOTION_DIMINISHING.length - 1)];
    return {
      rankOk, cooldownLeft, factor,
      effectiveGain: Math.round(promo.repGain * factor),
      coinOk: state.coins >= promo.cost,
      missingCoins: Math.max(0, promo.cost - state.coins)
    };
  }

  function runPromotion(promoId) {
    const state = window.GameState.get();
    const promo = window.GAME_DATA.PROMOTIONS.find((x) => x.id === promoId);
    if (!promo) return { ok: false, msg: '找不到宣傳活動' };
    const st = promotionStatus(promo);
    if (!st.rankOk) return { ok: false, msg: `需要店鋪 ${promo.minRank} 級才能辦${promo.name}` };
    if (st.cooldownLeft > 0) return { ok: false, msg: `${promo.name}冷卻中，還要 ${st.cooldownLeft} 天` };
    if (!st.coinOk) return { ok: false, msg: `金幣不足，還差 $${st.missingCoins.toLocaleString()}` };
    state.coins -= promo.cost;
    state.todayLedger.promotionCost = (state.todayLedger.promotionCost || 0) + promo.cost;
    state.promotions[promo.id] = { lastDay: state.day };
    state.promotionHistory.push(state.day);
    state.promotionHistory = state.promotionHistory.filter((d) => state.day - d < 14);
    const r = window.GameState.addReputation(st.effectiveGain);
    window.SoundFX.unlock();
    window.GameState.addLog(`${promo.emoji} 辦了${promo.name}（-$${promo.cost.toLocaleString()}），累積人氣 +${st.effectiveGain}${st.factor < 1 ? `（一週內重複宣傳，效果 ${Math.round(st.factor * 100)}%）` : ''}！`);
    if (r.rankedUp) celebrateRankUp(r.newRank);
    checkNewGuestUnlocks();
    window.GameState.save();
    emitUpdate('promotion');
    return { ok: true, msg: `${promo.name}完成，累積人氣 +${st.effectiveGain}` };
  }

  function reputationSpendStatus(item) {
    const state = window.GameState.get();
    const rankOk = window.GameState.rankIndex(state.rank) >= window.GameState.rankIndex(item.minRank);
    const last = state.reputationSpends[item.id] ? state.reputationSpends[item.id].lastDay : null;
    const cooldownLeft = last === null ? 0 : Math.max(0, item.cooldownDays - (state.day - last));
    return {
      rankOk, cooldownLeft,
      pointsOk: state.reputationPoints >= item.cost,
      missingPoints: Math.max(0, item.cost - state.reputationPoints)
    };
  }

  function runReputationSpend(itemId) {
    const state = window.GameState.get();
    const D = window.GAME_DATA;
    const item = D.REPUTATION_SPEND.find((x) => x.id === itemId);
    if (!item) return { ok: false, msg: '找不到口碑點用途' };
    const st = reputationSpendStatus(item);
    if (!st.rankOk) return { ok: false, msg: `需要店鋪 ${item.minRank} 級` };
    if (st.cooldownLeft > 0) return { ok: false, msg: `${item.name}冷卻中，還要 ${st.cooldownLeft} 天` };
    if (!st.pointsOk) return { ok: false, msg: `口碑點不足，還差 ${st.missingPoints} 點` };
    state.reputationPoints -= item.cost;
    state.reputationSpends[item.id] = { lastDay: state.day };
    const fx = D.REPUTATION_SPEND_EFFECTS[item.id] || {};
    if (fx.mood || fx.stamina) {
      state.cats.forEach((c) => {
        c.mood = Math.min(100, c.mood + (fx.mood || 0));
        c.stamina = Math.min(100, c.stamina + (fx.stamina || 0));
      });
    }
    let msg = `${item.name}完成！`;
    if (fx.repGain) {
      const r = window.GameState.addReputation(fx.repGain);
      msg = `美食家專欄刊出，累積人氣 +${fx.repGain}！`;
      if (r.rankedUp) celebrateRankUp(r.newRank);
    }
    window.SoundFX.unlock();
    window.GameState.addLog(`${item.emoji} ${msg}（口碑點 -${item.cost}）`);
    checkNewGuestUnlocks();
    window.GameState.save();
    emitUpdate('reputationSpend');
    return { ok: true, msg };
  }

  function clickGuest(guestId) {
    const guest = guests.find((g) => g.id === guestId);
    if (!guest) return false;

    if (guest.state === 'waiting_order') {
      assignOrderToCat(guest, true);
      return true;
    }

    if (guest.state === 'waiting_food') {
      const bonuses = window.GameState.getBonuses();
      const boost = 36 * Math.min(1.8, bonuses.speedMult);
      if (guest.catId && catWorkers[guest.catId]) {
        const w = catWorkers[guest.catId];
        if (w.state === 'to_bar') {
          // Teleport-hurry cat right to bar and start brewing!
          w.x = w.targetX;
          w.y = w.targetY;
          w.state = 'brewing';
        }
        if (w.state === 'brewing') {
          w.brewProgress = Math.min(100, w.brewProgress + boost);
          guest.brewProgress = w.brewProgress;
          window.SoundFX.tap();
          emitFloat(w.x, w.y, '☕ 手沖加速!', 'brew');
          if (w.brewProgress >= 100) {
            w.state = 'delivering';
            w.targetX = guest.col + 0.5;
            w.targetY = guest.row + 0.65;
          }
          return true;
        }
      } else {
        // Manual player brewing when no cats free
        guest.brewProgress = Math.min(100, guest.brewProgress + boost);
        window.SoundFX.tap();
        emitFloat(guest.col, guest.row, '☕ 手沖加速!', 'brew');
        if (guest.brewProgress >= 100) {
          deliverFoodToGuest(guest, null);
        }
        return true;
      }
    }
    return false;
  }

  function manualBrewBoost() {
    // 1. Collect any coins waiting on tables first!
    if (coinDrops.length > 0) {
      collectCoinDrop(coinDrops[0].id);
      return;
    }
    // 2. Take waiting order
    const waitingOrder = guests.find((g) => g.state === 'waiting_order');
    if (waitingOrder) {
      clickGuest(waitingOrder.id);
      return;
    }
    // 3. Boost a brewing order
    const brewing = guests.find((g) => g.state === 'waiting_food');
    if (brewing) {
      clickGuest(brewing.id);
      return;
    }
    // 4. Invite a new guest right away!
    spawnGuestIfPossible();
    window.SoundFX.tap();
    emitUpdate('invite');
  }

  function grantCatExp(cat, amount) {
    cat.exp += amount;
    let leveled = false;
    while (cat.exp >= window.GameState.getExpForNextLevel(cat.level)) {
      cat.exp -= window.GameState.getExpForNextLevel(cat.level);
      cat.level += 1;
      cat.stamina = 100;
      cat.mood = Math.min(100, cat.mood + 20);
      leveled = true;
      const tpl = window.GameState.getCatTemplate(cat.id);
      window.GameState.addLog(`🎉 ${tpl.name} 升到 Lv.${cat.level} 了！煮咖啡與送餐更俐落！`);
      window.SoundFX.unlock();
    }
    return leveled;
  }

  function petCat(catId) {
    const state = window.GameState.get();
    const cat = state.cats.find((c) => c.id === catId);
    if (!cat) return { ok: false, msg: '找不到貓咪' };

    const D = window.GAME_DATA;
    const now = Date.now();
    const waitMs = petCooldowns[catId] ? D.ECONOMY.PET_COOLDOWN_MS - (now - petCooldowns[catId]) : 0;
    if (waitMs > 0) {
      return { ok: false, msg: `剛摸過囉，${Math.ceil(waitMs / 1000)} 秒後再摸摸牠～（摸頭只回復心情，體力要靠食物與休息）` };
    }
    petCooldowns[catId] = now;
    cat.mood = Math.min(100, Math.round(cat.mood + D.ECONOMY.PET_MOOD_GAIN));

    const tpl = window.GameState.getCatTemplate(cat.id);
    window.SoundFX.meow();
    window.GameState.save();
    emitUpdate('pet');
    return { ok: true, msg: `${tpl.name}心情 +${D.ECONOMY.PET_MOOD_GAIN}，開心地呼嚕呼嚕！${tpl.quote}` };
  }

  function feedCat(catId, snackId) {
    const state = window.GameState.get();
    const cat = state.cats.find((c) => c.id === catId);
    const snack = window.GAME_DATA.SNACKS.find((s) => s.id === snackId);
    if (!cat || !snack) return { ok: false, msg: '無效的點心' };
    if (state.coins < snack.cost) return { ok: false, msg: `金幣不足，還差 $${snack.cost - state.coins}` };

    state.coins -= snack.cost;
    state.todayLedger.snackCost += snack.cost;
    cat.stamina = Math.min(100, Math.round(cat.stamina + snack.stamina));
    cat.mood = Math.min(100, Math.round(cat.mood + snack.mood));
    cat.buff = { mult: snack.buffMult, untilDay: state.day + snack.buffDays - 1, label: snack.name };
    grantCatExp(cat, snack.exp);

    const tpl = window.GameState.getCatTemplate(cat.id);
    window.SoundFX.meow();
    window.GameState.addLog(`${snack.emoji} 餵了 ${tpl.name} 吃「${snack.name}」，體力與心情大增！`);
    window.GameState.save();
    emitUpdate('feed');
    return { ok: true, msg: `${tpl.name}體力 +${snack.stamina}、技能效果 +${Math.round((snack.buffMult - 1) * 100)}%（${snack.buffDays} 天）！` };
  }

  function releaseCatTask(catId) {
    const w = catWorkers[catId];
    if (w && w.guestId) {
      const g = guests.find((x) => x.id === w.guestId);
      if (g && g.state === 'waiting_food') {
        g.state = 'waiting_order';
        g.catId = null;
      }
      w.state = 'idle';
      w.guestId = null;
      w.recipeId = null;
      w.brewProgress = 0;
    }
  }

  function setCatJob(catId, job) {
    const state = window.GameState.get();
    const cat = state.cats.find((c) => c.id === catId);
    if (!cat) return { ok: false, msg: '找不到貓咪' };
    if (cat.explore) return { ok: false, msg: '貓咪正在外出探索中，回來才能換職務喔！' };
    if (!window.GAME_DATA.JOBS.some((j) => j.id === job)) return { ok: false, msg: '沒有這個職務' };
    if (job !== 'barista') releaseCatTask(catId);
    cat.job = job;
    window.SoundFX.tap();
    window.GameState.save();
    emitUpdate('job');
    return { ok: true };
  }

  function recruitCat(templateId) {
    const state = window.GameState.get();
    const tpl = window.GameState.getCatTemplate(templateId);
    if (!tpl) return { ok: false, msg: '找不到貓咪資料' };
    if (state.cats.some((c) => c.id === templateId)) return { ok: false, msg: '已經招募這隻貓咪了！' };
    if (state.reputation < tpl.minRep) return { ok: false, msg: `需要累積人氣 ${tpl.minRep.toLocaleString()}（還差 ${Math.ceil(tpl.minRep - state.reputation).toLocaleString()}）才能吸引牠喔！` };
    if (state.coins < tpl.hireCost) return { ok: false, msg: `金幣不足，還差 $${(tpl.hireCost - state.coins).toLocaleString()}` };

    state.coins -= tpl.hireCost;
    const newCat = window.GameState.createCatInstance(tpl);
    newCat.job = tpl.skillJob || 'barista';
    state.cats.push(newCat);
    ensureCatWorker(newCat.id, state.cats.length - 1);

    window.SoundFX.unlock();
    window.GameState.addLog(`🐾 歡迎新夥伴「${tpl.name}（${tpl.breed}）」加入 ${state.shopName}！`);
    window.GameState.save();
    emitUpdate('recruit');
    return { ok: true, msg: `成功招募 ${tpl.name}！` };
  }

  function startExplore(catId, mapId) {
    const state = window.GameState.get();
    const cat = state.cats.find((c) => c.id === catId);
    const map = window.GAME_DATA.EXPLORE_MAPS.find((m) => m.id === mapId);
    if (!cat || !map) return { ok: false, msg: '請先選擇貓咪與地點' };
    if (cat.explore) return { ok: false, msg: '這隻貓咪已經在探索中了' };
    if (state.reputation < map.minRep) return { ok: false, msg: `需要累積人氣 ${map.minRep.toLocaleString()}（還差 ${Math.ceil(map.minRep - state.reputation).toLocaleString()}）才能解鎖此地點` };
    if (cat.lastExploreDay === state.day) return { ok: false, msg: '這隻貓今天已經探索過了，明天再出發吧（每貓每天限 1 趟）' };
    if (cat.stamina < map.staminaCost) return { ok: false, msg: `體力不足（需要 ${map.staminaCost}，目前 ${Math.round(cat.stamina)}），先餵點零食或休息吧！` };

    releaseCatTask(catId);
    cat.stamina = Math.max(0, Math.round(cat.stamina - map.staminaCost));
    cat.job = 'explorer';
    cat.lastExploreDay = state.day;
    const now = Date.now();
    cat.explore = { mapId: map.id, startedAt: now, endAt: now + map.duration * 1000 };

    const tpl = window.GameState.getCatTemplate(cat.id);
    window.SoundFX.tap();
    window.GameState.addLog(`🎒 ${tpl.name} 背起小包包出發前往「${map.name}」探索食材！`);
    window.GameState.save();
    emitUpdate('explore');
    return { ok: true, msg: `${tpl.name} 出發探險囉！` };
  }

  function claimExplore(catId) {
    const state = window.GameState.get();
    const cat = state.cats.find((c) => c.id === catId);
    if (!cat || !cat.explore) return { ok: false, msg: '沒有進行中的探險' };
    if (Date.now() < cat.explore.endAt) return { ok: false, msg: '貓咪還在路上喔！' };

    const map = window.GAME_DATA.EXPLORE_MAPS.find((m) => m.id === cat.explore.mapId);
    const tpl = window.GameState.getCatTemplate(cat.id);
    const explorePower = tpl.baseStats.explore + (cat.level - 1) * 1.4;
    const bonuses = window.GameState.getBonuses();
    const skillMult = tpl.skillEffect.type === 'exploreBonus'
      ? 1 + tpl.skillEffect.value * window.GameState.getJobEffectMult(cat, 'explorer') : 1;
    const bonusMult = skillMult + bonuses.exploreBonus;

    const rolls = explorePower >= 9 ? 3 : 2;
    const gained = {};
    const totalWeight = map.rewards.reduce((s, r) => s + r.weight, 0);

    for (let i = 0; i < rolls; i++) {
      let roll = Math.random() * totalWeight;
      let picked = map.rewards[0];
      for (const r of map.rewards) {
        roll -= r.weight;
        if (roll <= 0) { picked = r; break; }
      }
      const rawQty = picked.min + Math.floor(Math.random() * (picked.max - picked.min + 1));
      const qty = Math.max(1, Math.round(rawQty * bonusMult));
      gained[picked.id] = (gained[picked.id] || 0) + qty;
      state.ingredients[picked.id] = (state.ingredients[picked.id] || 0) + qty;
    }

    // 稀有食材保底：沒出稀有就累積機率，出了歸零
    const rareIds = Object.keys(window.GAME_DATA.INGREDIENTS)
      .filter((id) => window.GAME_DATA.INGREDIENTS[id].rarity === 'rare');
    const mapRare = map.rewards.map((r) => r.id).filter((id) => rareIds.includes(id));
    let gotRare = Object.keys(gained).some((id) => rareIds.includes(id));
    if (!gotRare && mapRare.length > 0) {
      const pityChance = Math.min(1, window.GAME_DATA.ECONOMY.EXPLORE_RARE_BASE_CHANCE +
        state.explorePity * window.GAME_DATA.ECONOMY.EXPLORE_RARE_PITY_STEP);
      if (Math.random() < pityChance) {
        const rareId = pickRandom(mapRare);
        gained[rareId] = (gained[rareId] || 0) + 1;
        state.ingredients[rareId] = (state.ingredients[rareId] || 0) + 1;
        gotRare = true;
      }
    }
    state.explorePity = gotRare ? 0 : state.explorePity + 1;

    const coinsFound = Math.round(
      (map.coinRange[0] + Math.random() * (map.coinRange[1] - map.coinRange[0])) *
      (1 + (cat.level - 1) * 0.1)
    );
    state.coins += coinsFound;
    state.totalEarned += coinsFound;

    cat.job = 'explorer'; // 回來先待命，由玩家決定下一個職務
    cat.explore = null;
    grantCatExp(cat, 26);
    window.GameState.grantJobExp(cat, 'explorer', 26);

    const summary = Object.entries(gained)
      .map(([id, qty]) => `${window.GAME_DATA.INGREDIENTS[id].emoji}${window.GAME_DATA.INGREDIENTS[id].name}×${qty}`)
      .join('、');

    window.SoundFX.unlock();
    window.GameState.addLog(`🎁 ${tpl.name} 從「${map.name}」回來了！帶回 ${summary} 與 $${coinsFound}！`);
    window.GameState.save();
    emitUpdate('claimExplore');
    return { ok: true, msg: `收穫：${summary}、$${coinsFound}` };
  }

  function unlockRecipe(recipeId) {
    const state = window.GameState.get();
    const recipe = getRecipe(recipeId);
    if (!recipe) return { ok: false, msg: '找不到食譜' };
    if (state.unlockedRecipes.includes(recipeId)) return { ok: false, msg: '已解鎖此食譜' };
    if (state.reputation < (recipe.minRep || 0)) {
      return { ok: false, msg: `需要累積人氣 ${recipe.minRep.toLocaleString()}（還差 ${Math.ceil(recipe.minRep - state.reputation).toLocaleString()}）` };
    }
    if (state.coins < recipe.unlockCost.coins) return { ok: false, msg: `金幣不足，還差 $${(recipe.unlockCost.coins - state.coins).toLocaleString()}` };

    for (const [ingId, need] of Object.entries(recipe.unlockCost.ingredients)) {
      if ((state.ingredients[ingId] || 0) < need) {
        const ing = window.GAME_DATA.INGREDIENTS[ingId];
        return { ok: false, msg: `${ing.name}不足（需要 ${need} 個），派貓咪去探險找找吧！` };
      }
    }

    state.coins -= recipe.unlockCost.coins;
    for (const [ingId, need] of Object.entries(recipe.unlockCost.ingredients)) {
      state.ingredients[ingId] -= need;
    }
    state.unlockedRecipes.push(recipeId);

    window.SoundFX.unlock();
    window.GameState.addLog(`📖 成功研發新食譜「${recipe.name}」！客人現在會點這道囉！`);
    checkNewGuestUnlocks();
    window.GameState.save();
    emitUpdate('recipe');
    return { ok: true, msg: `已解鎖「${recipe.name}」！` };
  }

  function upgradeEquipment(eqId) {
    const state = window.GameState.get();
    const meta = window.GAME_DATA.EQUIPMENT.find((e) => e.id === eqId);
    if (!meta) return { ok: false, msg: '找不到設備' };
    const lv = state.equipment[eqId] || 1;
    if (lv >= meta.maxLevel) return { ok: false, msg: '已達最高等級！' };
    const needRank = window.GAME_DATA.ECONOMY.EQUIP_LEVEL_RANK_GATES[lv] || 'S';
    if (window.GameState.rankIndex(state.rank) < window.GameState.rankIndex(needRank)) {
      return { ok: false, msg: `升到 Lv.${lv + 1} 需要店鋪 ${needRank} 級（目前 ${state.rank} 級）` };
    }
    const cost = window.GameState.getEquipmentCost(eqId);
    if (state.coins < cost) return { ok: false, msg: `金幣不足，還差 $${(cost - state.coins).toLocaleString()}` };

    state.coins -= cost;
    state.equipment[eqId] = lv + 1;

    window.SoundFX.unlock();
    window.GameState.addLog(`⬆️ 「${meta.name}」升級到 Lv.${lv + 1}！`);
    window.GameState.save();
    emitUpdate('equipment');
    return { ok: true, msg: `${meta.name} 升至 Lv.${lv + 1}！` };
  }

  function buyFurniture(itemId) {
    const state = window.GameState.get();
    const meta = window.GameState.getFurnitureMeta(itemId);
    if (!meta) return { ok: false, msg: '找不到家具' };
    const owned = state.furnitureOwned[itemId] || 0;
    if (owned >= meta.maxOwn) return { ok: false, msg: '已達此家具持有上限！' };
    if (meta.minRank && window.GameState.rankIndex(state.rank) < window.GameState.rankIndex(meta.minRank)) {
      return { ok: false, msg: `「${meta.name}」需要店鋪 ${meta.minRank} 級（目前 ${state.rank} 級）` };
    }
    const cost = window.GameState.getFurnitureCost(itemId);
    if (state.coins < cost) return { ok: false, msg: `金幣不足，還差 $${(cost - state.coins).toLocaleString()}` };

    state.coins -= cost;
    state.furnitureOwned[itemId] = owned + 1;

    window.SoundFX.coin();
    window.GameState.addLog(`🛍️ 購買了「${meta.name}」！可以擺進店裡或點「一鍵擺放」喔～`);
    window.GameState.save();
    emitUpdate('furnitureBuy');
    return { ok: true, msg: `已購買「${meta.name}」！` };
  }

  function getPlacedAt(col, row) {
    return window.GameState.get().placedFurniture.find((p) => p.col === col && p.row === row);
  }

  function placeFurniture(itemId, col, row) {
    const state = window.GameState.get();
    const D = window.GAME_DATA;
    if (col < 0 || col >= D.GRID_COLS || row < 0 || row >= D.GRID_ROWS) return { ok: false, msg: '超出店內網格範圍' };
    if (window.GameState.getStoredCount(itemId) <= 0) return { ok: false, msg: '倉庫中沒有這個家具囉' };
    if (getPlacedAt(col, row)) return { ok: false, msg: '這個格子已經有家具了！' };

    state.placedFurniture.push({ uid: 'f_' + state.nextUid++, itemId, col, row });
    window.SoundFX.place();
    window.GameState.save();
    emitUpdate('furniturePlace');
    return { ok: true };
  }

  function moveFurniture(uid, col, row) {
    const state = window.GameState.get();
    const item = state.placedFurniture.find((p) => p.uid === uid);
    if (!item) return { ok: false, msg: '找不到家具' };
    if (getPlacedAt(col, row)) return { ok: false, msg: '目標格子已有其他家具' };

    item.col = col;
    item.row = row;
    guests.forEach((g) => {
      if (g.seatUid === uid) {
        g.col = col; g.row = row;
        if (g.state !== 'entering' && g.state !== 'leaving') { g.x = col + 0.5; g.y = row + 0.4; }
      }
    });
    coinDrops.forEach((d) => { if (d.seatUid === uid) { d.col = col; d.row = row; } });

    window.SoundFX.place();
    window.GameState.save();
    emitUpdate('furnitureMove');
    return { ok: true };
  }

  function removeFurniture(uid) {
    const state = window.GameState.get();
    const idx = state.placedFurniture.findIndex((p) => p.uid === uid);
    if (idx === -1) return { ok: false, msg: '找不到家具' };

    state.placedFurniture.splice(idx, 1);
    guests.filter((g) => g.seatUid === uid && g.catId).forEach((g) => releaseCatTask(g.catId));
    guests = guests.filter((g) => g.seatUid !== uid);
    coinDrops = coinDrops.filter((d) => d.seatUid !== uid);

    window.SoundFX.tap();
    window.GameState.save();
    emitUpdate('furnitureRemove');
    return { ok: true };
  }

  function autoArrangeFurniture() {
    const state = window.GameState.get();
    const D = window.GAME_DATA;

    const wallItems = [];
    const seatItems = [];
    const floorItems = [];

    Object.entries(state.furnitureOwned).forEach(([itemId, count]) => {
      const meta = window.GameState.getFurnitureMeta(itemId);
      if (!meta || count <= 0) return;
      for (let i = 0; i < count; i++) {
        if (meta.isSeat) seatItems.push(itemId);
        else if (meta.zone === 'wall') wallItems.push(itemId);
        else floorItems.push(itemId);
      }
    });

    const wallSlots = [
      [0, 0], [1, 0], [2, 0], [0, 2], [0, 1]
    ];
    const seatSlots = [
      [1, 0], [3, 0], [1, 2], [3, 2], [2, 1], [0, 1], [0, 2], [2, 2]
    ];
    const floorSlots = [
      [2, 1], [4, 1], [0, 1], [2, 2], [4, 2], [3, 0]
    ];

    const occupied = new Set();
    const nextPlaced = [];

    function putInFirstAvailable(itemId, preferredSlots) {
      for (const [c, r] of preferredSlots) {
        const key = `${c},${r}`;
        if (!occupied.has(key)) {
          occupied.add(key);
          nextPlaced.push({ uid: 'auto_' + state.nextUid++, itemId, col: c, row: r });
          return true;
        }
      }
      for (let r = 0; r < D.GRID_ROWS; r++) {
        for (let c = 0; c < D.GRID_COLS; c++) {
          const key = `${c},${r}`;
          if (!occupied.has(key)) {
            occupied.add(key);
            nextPlaced.push({ uid: 'auto_' + state.nextUid++, itemId, col: c, row: r });
            return true;
          }
        }
      }
      return false;
    }

    wallItems.forEach((id) => putInFirstAvailable(id, wallSlots));
    seatItems.forEach((id) => putInFirstAvailable(id, seatSlots));
    floorItems.forEach((id) => putInFirstAvailable(id, floorSlots));

    state.placedFurniture = nextPlaced;
    // Reset active table assignments cleanly
    Object.keys(catWorkers).forEach((cid) => releaseCatTask(cid));
    guests = [];
    coinDrops = [];
    spawnCooldown = 0.5;

    window.SoundFX.unlock();
    window.GameState.addLog('✨ 已完成「一鍵擺放」！整間咖啡店煥然一新～');
    window.GameState.save();
    emitUpdate('autoArrange');
    return { ok: true, msg: '✨ 已幫你把所有家具整齊擺放好囉！' };
  }

  function setTheme(themeId) {
    const state = window.GameState.get();
    const meta = window.GAME_DATA.SHOP_THEMES.find((t) => t.id === themeId);
    if (!meta) return { ok: false, msg: '找不到風格主題' };
    if (!state.unlockedThemes.includes(themeId)) {
      if (state.coins < meta.cost) return { ok: false, msg: `金幣不足（需要 $${meta.cost.toLocaleString()}，還差 $${(meta.cost - state.coins).toLocaleString()}）` };
      state.coins -= meta.cost;
      state.unlockedThemes.push(themeId);
      window.SoundFX.unlock();
      window.GameState.addLog(`🎨 解鎖並換上「${meta.name}」店內風格！`);
    } else {
      window.SoundFX.place();
    }
    state.currentTheme = themeId;
    window.GameState.save();
    emitUpdate('theme');
    return { ok: true, msg: `已套用「${meta.name}」風格！` };
  }

  function setCatHat(catId, hatId) {
    const state = window.GameState.get();
    const cat = state.cats.find((c) => c.id === catId);
    const hat = window.GAME_DATA.CAT_HATS.find((h) => h.id === hatId);
    if (!cat || !hat) return { ok: false, msg: '無效的造型配件' };
    if (!state.unlockedHats.includes(hatId)) {
      if (state.coins < hat.cost) return { ok: false, msg: `金幣不足（需要 $${hat.cost}，還差 $${hat.cost - state.coins}）` };
      state.coins -= hat.cost;
      state.unlockedHats.push(hatId);
      window.SoundFX.unlock();
      window.GameState.addLog(`👒 解鎖新造型「${hat.name}」！`);
    } else {
      window.SoundFX.tap();
    }
    cat.hat = hatId;
    const tpl = window.GameState.getCatTemplate(cat.id);
    window.GameState.save();
    emitUpdate('hat');
    return { ok: true, msg: `${tpl.name}換上「${hat.name}」造型囉！` };
  }

  function renameShop(newName) {
    const clean = (newName || '').trim().slice(0, 14);
    if (!clean) return false;
    window.GameState.get().shopName = clean;
    window.GameState.save();
    emitUpdate('rename');
    return true;
  }

  function toggleSound() {
    const s = window.GameState.get();
    s.soundEnabled = !s.soundEnabled;
    window.GameState.save();
    emitUpdate('sound');
    return s.soundEnabled;
  }

  function settleEndOfDay(state) {
    const fixed = window.GameState.getEstimatedDailyFixedCosts();
    const ledger = state.todayLedger;
    const closedDay = state.day;

    const fixedTotal = fixed.total;
    const paidFixed = Math.min(state.coins, fixedTotal);
    const shortfall = Math.max(0, fixedTotal - paidFixed);
    state.coins = Math.max(0, state.coins - paidFixed);

    if (shortfall > 0) {
      state.cats.forEach((cat) => {
        if (cat.job !== 'rest') {
          cat.mood = Math.max(10, Math.round(cat.mood - 10));
        }
      });
    }

    const totalCost = ledger.ingredientCost + fixed.wages + fixed.utility;
    const netProfit = ledger.revenue - totalCost;
    const marginPct = ledger.revenue > 0 ? Math.round((netProfit / ledger.revenue) * 100) : 0;

    const report = {
      day: closedDay,
      served: ledger.served,
      revenue: ledger.revenue,
      ingredientCost: ledger.ingredientCost,
      pantrySaved: ledger.pantrySaved,
      snackCost: ledger.snackCost,
      promotionCost: ledger.promotionCost || 0,
      repGained: Math.round(ledger.repGained || 0),
      pointsGained: ledger.pointsGained || 0,
      rank: state.rank,
      wages: fixed.wages,
      utility: fixed.utility,
      catCount: state.cats.length,
      totalCost,
      netProfit,
      marginPct,
      shortfall
    };

    state.ledgerHistory.unshift(report);
    if (state.ledgerHistory.length > 14) state.ledgerHistory.length = 14;
    state.lastDailyReport = report;

    const netSign = netProfit >= 0 ? `+$${netProfit.toLocaleString()}` : `-$${Math.abs(netProfit).toLocaleString()}`;
    window.GameState.addLog(
      `📊 第 ${closedDay} 天結算：營收 $${ledger.revenue.toLocaleString()}｜支出 $${totalCost.toLocaleString()}｜淨利 ${netSign}`
    );
    if (shortfall > 0) {
      window.GameState.addLog(`😿 結算餘額尚缺 $${shortfall}，貓咪們今天罐罐少一匙、心情小小低落了一下…`);
    }

    // Advance to next day and reset today's ledger
    state.day += 1;
    state.todayLedger = {
      day: state.day, served: 0, revenue: 0, ingredientCost: 0,
      pantrySaved: 0, snackCost: 0, promotionCost: 0, repGained: 0, pointsGained: 0
    };
    // 章節推進提示（100 天主線骨架）
    const chapter = window.GameState.getChapter(state.day);
    if (chapter.fromDay === state.day && state.day > 1) {
      window.GameState.addLog(`📖 第 ${chapter.id} 章「${chapter.name}」開始：第 ${chapter.fromDay}–${chapter.toDay} 天，${chapter.desc}`);
    }
    if (state.day === window.GAME_DATA.MAIN_DAYS) {
      window.GameState.addLog('🎪 第 100 天到了！祭典總決賽與結局將在後續階段開放，先自由經營吧。');
    }
    state.ingredients.coffee_bean = (state.ingredients.coffee_bean || 0) + 1;
    window.GameState.addLog(`☀️ 第 ${state.day} 天開始了！烘焙師送來 1 袋新鮮咖啡豆。`);
    window.GameState.save();
    emitUpdate('dailyReport');
  }

  function tick(now) {
    const dt = Math.min(0.15, (now - lastTick) / 1000);
    lastTick = now;

    const state = window.GameState.get();
    const bonuses = window.GameState.getBonuses();

    // Gentle day cycle + daily P&L settlement
    state.dayProgress += dt * 1.1;
    if (state.dayProgress >= 100) {
      state.dayProgress = 0;
      settleEndOfDay(state);
    }

    // Spawn guests walking in from entrance
    spawnCooldown -= dt * bonuses.guestRateMult;
    if (spawnCooldown <= 0) {
      spawnGuestIfPossible();
      spawnCooldown = 2.6 + Math.random() * 2.0;
    }

    // Update guests walking & dining (align seated guests directly onto left or right chair!)
    guests = guests.filter((g) => {
      const chairX = g.col + (g.seatSide === 'left' ? 0.17 : 0.83);
      const chairY = g.row + 0.50;
      if (g.state === 'entering') {
        const arrived = moveTowards(g, chairX, chairY, 1.8, dt);
        if (arrived) {
          g.state = 'waiting_order';
          g.waitTimer = 0;
        }
        return true;
      }
      if (g.state === 'waiting_order') {
        g.x = chairX; g.y = chairY;
        g.waitTimer += dt;
        if (g.waitTimer >= 1.1) {
          assignOrderToCat(g, false);
        }
        return true;
      }
      if (g.state === 'waiting_food') {
        g.x = chairX; g.y = chairY;
        return true;
      }
      if (g.state === 'eating') {
        g.x = chairX; g.y = chairY;
        g.eatTimer -= dt;
        if (g.eatTimer <= 0) {
          finishGuestAndDropCoins(g);
        }
        return true;
      }
      if (g.state === 'leaving') {
        const exited = moveTowards(g, DOOR_POS.x, DOOR_POS.y, 1.9, dt);
        return !exited;
      }
      return true;
    });

    // Update coin drops (auto-collect after 4s)
    for (let i = coinDrops.length - 1; i >= 0; i--) {
      coinDrops[i].timer -= dt;
      if (coinDrops[i].timer <= 0) {
        collectCoinDrop(coinDrops[i].id);
      }
    }

    // Update active cafe cats (walk to bar -> brew coffee -> deliver dish to table!)
    const cafeCats = state.cats.filter((c) => c.job === 'barista' && !c.explore);
    cafeCats.forEach((cat, idx) => {
      const w = ensureCatWorker(cat.id, idx);
      if (cat.stamina <= 0) {
        releaseCatTask(cat.id);
        w.state = 'sleepy';
        cat.stamina = Math.min(100, cat.stamina + dt * 1.6);
        return;
      } else if (w.state === 'sleepy') {
        w.state = 'idle';
      }

      const tpl = window.GameState.getCatTemplate(cat.id);
      const walkSpeed = 2.3 + (tpl ? tpl.baseStats.speed * 0.12 : 0);

      if (w.state === 'idle') {
        // Pick up any waiting order immediately
        const nextGuest = guests.find((g) => g.state === 'waiting_order' && g.waitTimer >= 0.7);
        if (nextGuest) {
          assignOrderToCat(nextGuest, false);
          return;
        }
        // Gentle idle stroll near center of 5x3 floor
        w.idleTimer -= dt;
        if (w.idleTimer <= 0) {
          w.targetX = 0.9 + Math.random() * 2.8;
          w.targetY = 0.6 + Math.random() * 1.8;
          w.idleTimer = 3.2 + Math.random() * 2.5;
        }
        moveTowards(w, w.targetX, w.targetY, walkSpeed * 0.42, dt);
      } else if (w.state === 'to_bar') {
        const arrived = moveTowards(w, w.targetX, w.targetY, walkSpeed, dt);
        if (arrived) {
          w.state = 'brewing';
        }
      } else if (w.state === 'brewing') {
        const g = guests.find((x) => x.id === w.guestId);
        if (!g) {
          w.state = 'idle';
          return;
        }
        const recipe = getRecipe(w.recipeId) || window.GAME_DATA.RECIPES[0];
        const catSpeed = (tpl ? tpl.baseStats.speed : 6) + (cat.level - 1) * 1.1;
        const rate = (18 + catSpeed * 2.4) * bonuses.speedMult * (3.5 / recipe.brewTime);
        w.brewProgress = Math.min(100, w.brewProgress + rate * dt);
        g.brewProgress = w.brewProgress;
        if (w.brewProgress >= 100) {
          w.state = 'delivering';
          w.targetX = g.col + 0.5;
          w.targetY = g.row + 0.65;
        }
      } else if (w.state === 'delivering') {
        const g = guests.find((x) => x.id === w.guestId);
        if (!g) {
          w.state = 'idle';
          return;
        }
        const arrived = moveTowards(w, g.col + 0.5, g.row + 0.65, walkSpeed * 1.05, dt);
        if (arrived) {
          deliverFoodToGuest(g, cat.id);
        }
      }
    });

    // 外場／療癒／探索待命的貓在店內散步，讓玩家看見牠們在工作
    state.cats.filter((c) => !c.explore && c.job !== 'barista' && c.job !== 'rest').forEach((cat, idx) => {
      const w = ensureCatWorker(cat.id, idx + 2);
      if (w.state === 'brewing' || w.state === 'delivering' || w.state === 'to_bar') {
        w.state = 'idle'; w.guestId = null; w.recipeId = null; w.brewProgress = 0;
      }
      w.idleTimer -= dt;
      if (w.idleTimer <= 0) {
        w.targetX = 0.7 + Math.random() * 3.2;
        w.targetY = 0.7 + Math.random() * 1.9;
        w.idleTimer = 3.5 + Math.random() * 3;
      }
      moveTowards(w, w.targetX, w.targetY, 0.9, dt);
    });

    // 休息快速回復；療癒陪伴讓全體貓咪緩慢回復心情／體力
    state.cats.forEach((cat) => {
      if (cat.explore) return;
      const regenBoost = 1 + bonuses.moodRegenBonus;
      if (cat.job === 'rest') {
        cat.stamina = Math.min(100, cat.stamina + dt * 4.5 * regenBoost);
        cat.mood = Math.min(100, cat.mood + dt * 3.0 * regenBoost);
      } else if (bonuses.healerCount > 0) {
        cat.mood = Math.min(100, cat.mood + dt * window.GAME_DATA.JOB_EFFECTS.healer.moodRegenPerCat * bonuses.healerCount);
        cat.stamina = Math.min(100, cat.stamina + dt * window.GAME_DATA.JOB_EFFECTS.healer.staminaRegenPerCat * bonuses.healerCount);
      }
    });

    // Live scene frame sync (~12fps DOM transform sync is ultra smooth & light!)
    uiSyncTimer += dt;
    if (uiSyncTimer >= 0.08) {
      uiSyncTimer = 0;
      emitUpdate('frame');
    }

    saveTimer += dt;
    if (saveTimer >= 8) {
      saveTimer = 0;
      window.GameState.save();
    }

    rafId = requestAnimationFrame(tick);
  }

  function start() {
    window.GameState.load();
    // Seed already-unlocked guests so we only announce new ones
    getUnlockedGuests().forEach((g) => announcedGuests.add(g.id));
    window.GameState.get().cats.forEach((c, i) => ensureCatWorker(c.id, i));
    lastTick = performance.now();
    spawnGuestIfPossible();
    if (!rafId) rafId = requestAnimationFrame(tick);
    emitUpdate('init');
  }

  return {
    start,
    onUpdate,
    onFloat,
    getGuests,
    getCoinDrops,
    getCatWorkers,
    getUnlockedGuests,
    getReadyExploreCount,
    clickGuest,
    collectCoinDrop,
    manualBrewBoost,
    petCat,
    feedCat,
    setCatJob,
    setCatRole: setCatJob,
    promotionStatus,
    runPromotion,
    reputationSpendStatus,
    runReputationSpend,
    recruitCat,
    startExplore,
    claimExplore,
    unlockRecipe,
    upgradeEquipment,
    buyFurniture,
    placeFurniture,
    moveFurniture,
    removeFurniture,
    autoArrangeFurniture,
    setTheme,
    setCatHat,
    renameShop,
    toggleSound
  };
})();
