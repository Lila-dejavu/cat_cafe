/* =========================================================
   梨梨一十六 貓咪咖啡館 — 使用者介面與互動 (ui.js)
   ========================================================= */

window.GameUI = (function () {
  let activeTab = 'cats';
  let selectedExploreCatId = null;
  let toastTimer = null;
  let dailyReportTimer = null;

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  function showDailyReportBanner(report) {
    const el = document.getElementById('daily-report-card');
    if (!el || !report) return;
    const netClass = report.netProfit >= 0 ? 'ledger-pos' : 'ledger-neg';
    const netStr = report.netProfit >= 0
      ? `+$${report.netProfit.toLocaleString()}`
      : `-$${Math.abs(report.netProfit).toLocaleString()}`;

    el.innerHTML = `
      <div class="daily-report-head">
        <span>📊 第 ${report.day} 天 營業結算</span>
        <button type="button" class="daily-report-close" aria-label="關閉">✕</button>
      </div>
      <div class="ledger-rows">
        <div class="ledger-row"><span>💰 今日營收（${report.served}客）</span><span class="ledger-pos">+$${report.revenue.toLocaleString()}</span></div>
        <div class="ledger-row"><span>🫘 食材成本${report.pantrySaved > 0 ? `（省$${report.pantrySaved}）` : ''}</span><span class="ledger-neg">-$${report.ingredientCost.toLocaleString()}</span></div>
        <div class="ledger-row"><span>🐾 員工薪資（${report.catCount}貓）</span><span class="ledger-neg">-$${report.wages.toLocaleString()}</span></div>
        <div class="ledger-row"><span>💡 水電與設備維護</span><span class="ledger-neg">-$${report.utility.toLocaleString()}</span></div>
        <div class="ledger-row divider"><span>📈 今日淨利（${report.marginPct}%）</span><span class="${netClass}">${netStr}</span></div>
      </div>
      <div class="ledger-muted">點擊查看完整帳本與歷史紀錄 →</div>
    `;

    el.classList.remove('hidden');
    const closeBtn = el.querySelector('.daily-report-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        el.classList.add('hidden');
      });
    }
    el.onclick = () => {
      el.classList.add('hidden');
      switchTab('ledger');
    };

    clearTimeout(dailyReportTimer);
    dailyReportTimer = setTimeout(() => el.classList.add('hidden'), 6500);
  }

  function switchTab(tabName) {
    activeTab = tabName;
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabName));
    renderActiveTab();
  }

  function formatSeconds(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m > 0 ? `${m}分${r.toString().padStart(2, '0')}秒` : `${r}秒`;
  }

  function renderHeader() {
    const state = window.GameState.get();
    const bonuses = window.GameState.getBonuses();

    document.getElementById('header-shop-name').textContent = state.shopName;
    document.title = `${state.shopName}｜日系貓咪咖啡館`;
    document.getElementById('stat-coins').textContent = Math.floor(state.coins).toLocaleString();
    document.getElementById('stat-rep').textContent = Math.floor(state.reputation).toLocaleString();
    document.getElementById('stat-comfort').textContent = bonuses.comfort;
    document.getElementById('stat-day').textContent = `第 ${state.day} 天`;
    document.getElementById('btn-sound').textContent = state.soundEnabled ? '🔊' : '🔇';

    const readyExplore = window.GameEngine.getReadyExploreCount();
    const badge = document.getElementById('badge-explore');
    if (readyExplore > 0) {
      badge.textContent = readyExplore;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }

  function renderDiary() {
    const state = window.GameState.get();
    document.getElementById('diary-summary').textContent =
      `已招待 ${state.totalServed} 位客人 · 累計營收 $${Math.floor(state.totalEarned).toLocaleString()}`;
    const list = document.getElementById('diary-list');
    list.innerHTML = state.logs
      .slice(0, 4)
      .map((line) => `<li>${line}</li>`)
      .join('');
  }

  function renderDecorBar() {
    const bar = document.getElementById('decor-bar');
    const toggleBtn = document.getElementById('btn-toggle-decor');
    const isDecor = window.CafeScene.isDecorateMode();

    toggleBtn.textContent = isDecor ? '✅ 完成佈置' : '🛋️ 網格佈置';
    toggleBtn.className = isDecor ? 'btn btn-primary' : 'btn btn-soft';

    if (!isDecor) {
      bar.classList.add('hidden');
      return;
    }

    bar.classList.remove('hidden');
    const state = window.GameState.get();
    const selPlacedUid = window.CafeScene.getSelectedPlacedUid();
    const selStorageId = window.CafeScene.getSelectedStorageItemId();

    let hint = '點選下方倉庫家具，再點地板空格即可擺放；或點場上家具移動／收回。';
    if (selPlacedUid) {
      const placed = state.placedFurniture.find((p) => p.uid === selPlacedUid);
      const meta = placed ? window.GameState.getFurnitureMeta(placed.itemId) : null;
      hint = `已選取場上的「${meta ? meta.name : '家具'}」：點空白格可移動位置，或點右側按鈕收回倉庫。`;
    } else if (selStorageId) {
      const meta = window.GameState.getFurnitureMeta(selStorageId);
      hint = `準備擺放「${meta ? meta.name : '家具'}」：請點擊咖啡廳地板上的綠色空格！`;
    }

    const storedItems = window.GAME_DATA.FURNITURE_CATALOG
      .map((f) => ({ meta: f, count: window.GameState.getStoredCount(f.id) }))
      .filter((x) => x.count > 0);

    const chipsHtml = storedItems.length > 0
      ? storedItems.map(({ meta, count }) => `
          <button type="button" class="decor-chip ${selStorageId === meta.id ? 'active' : ''}" data-pick-storage="${meta.id}">
            <span>${meta.iconText || meta.emoji}</span>
            <span>${meta.name}</span>
            <span class="pill-tag">×${count}</span>
          </button>
        `).join('')
      : '<span style="font-size:0.82rem;color:#8a7262;">倉庫裡目前沒有未擺放的家具，可以去「🛋️ 佈置」分頁選購新家具喔！</span>';

    bar.innerHTML = `
      <div class="decor-bar-head">
        <span>${hint}</span>
        <div class="action-row">
          ${selPlacedUid ? '<button type="button" class="btn btn-danger btn-sm" id="btn-remove-selected">📦 收回倉庫</button>' : ''}
          <button type="button" class="btn btn-gold btn-sm" id="btn-decor-auto">✨ 一鍵擺放</button>
        </div>
      </div>
      <div class="decor-shelf">${chipsHtml}</div>
    `;

    bar.querySelectorAll('[data-pick-storage]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.SoundFX.tap();
        window.CafeScene.selectStorageItem(btn.dataset.pickStorage);
        renderDecorBar();
      });
    });

    const removeBtn = document.getElementById('btn-remove-selected');
    if (removeBtn) {
      removeBtn.addEventListener('click', () => window.CafeScene.removeSelectedPlaced());
    }
    const autoBtn = document.getElementById('btn-decor-auto');
    if (autoBtn) {
      autoBtn.addEventListener('click', () => {
        const res = window.GameEngine.autoArrangeFurniture();
        showToast(res.msg);
        renderDecorBar();
      });
    }
  }

  /* ---------- TAB 1: CATS ---------- */
  function renderCatsTab(container) {
    const state = window.GameState.get();
    const D = window.GAME_DATA;

    const myCatsHtml = state.cats.map((cat) => {
      const tpl = window.GameState.getCatTemplate(cat.id);
      const nextExp = window.GameState.getExpForNextLevel(cat.level);
      const expPct = Math.min(100, Math.round((cat.exp / nextExp) * 100));
      const roleLabel = cat.role === 'cafe' ? '☕ 顧店中' : cat.role === 'explore' ? '🗺️ 探險中' : '💤 休息中';
      const roleClass = cat.role === 'cafe' ? 'green' : cat.role === 'explore' ? 'amber' : '';
      const wageInfo = window.GameState.getCatDailyWage(cat);

      const hatChipsHtml = D.CAT_HATS.map((h) => {
        const owned = state.unlockedHats.includes(h.id);
        const equipped = (cat.hat || 'none') === h.id;
        const canAfford = owned || state.coins >= h.cost;
        return `
          <button type="button" class="hat-chip ${equipped ? 'active' : ''}" data-set-hat="${cat.id}" data-hat="${h.id}" ${canAfford ? '' : 'disabled'}>
            ${h.emoji} ${h.name}${owned ? '' : ` $${h.cost}`}
          </button>
        `;
      }).join('');

      return `
        <div class="item-card">
          <div class="item-row">
            <div class="cat-avatar-box">${window.CafeScene.getCatSVG(tpl, cat.stamina <= 10, cat.hat || 'none')}</div>
            <div class="item-main">
              <div class="item-title">
                ${tpl.name}
                <span class="pill-tag">Lv.${cat.level}</span>
                <span class="pill-tag ${roleClass}">${roleLabel}</span>
                <span class="pill-tag" title="休息中僅領 30% 底薪">日薪 $${wageInfo.actualWage}${wageInfo.isResting ? '（休）' : ''}</span>
              </div>
              <div class="item-sub">${tpl.breed} · 技能【${tpl.skillName}】${tpl.skillDesc}</div>
            </div>
          </div>

          <div class="meter-grid">
            <div>
              <div class="meter-label"><span>⚡ 體力</span><span>${Math.round(cat.stamina)}/100</span></div>
              <div class="meter-track"><div class="meter-fill stamina" style="width:${Math.round(cat.stamina)}%"></div></div>
            </div>
            <div>
              <div class="meter-label"><span>💕 心情</span><span>${Math.round(cat.mood)}/100</span></div>
              <div class="meter-track"><div class="meter-fill mood" style="width:${Math.round(cat.mood)}%"></div></div>
            </div>
          </div>
          <div>
            <div class="meter-label"><span>✨ 經驗值</span><span>${cat.exp}/${nextExp}</span></div>
            <div class="meter-track"><div class="meter-fill exp" style="width:${expPct}%"></div></div>
          </div>

          <div class="action-row">
            <button type="button" class="btn btn-soft btn-sm" data-pet-cat="${cat.id}">✋ 摸摸頭</button>
            ${D.SNACKS.map((sn) => `
              <button type="button" class="btn btn-soft btn-sm" data-feed-cat="${cat.id}" data-snack="${sn.id}" ${state.coins < sn.cost ? 'disabled' : ''}>
                ${sn.emoji} ${sn.name} $${sn.cost}
              </button>
            `).join('')}
            ${cat.role !== 'explore' ? `
              <button type="button" class="btn btn-primary btn-sm" data-toggle-role="${cat.id}">
                ${cat.role === 'cafe' ? '💤 改去休息' : '☕ 上班顧店'}
              </button>
            ` : ''}
          </div>

          <div class="hat-row">
            <span style="font-size:0.74rem;color:#8a7262;font-weight:700;">👒 造型：</span>
            ${hatChipsHtml}
          </div>
        </div>
      `;
    }).join('');

    const unownedCats = D.CAT_TEMPLATES.filter((t) => !state.cats.some((c) => c.id === t.id));
    const recruitHtml = unownedCats.length > 0
      ? unownedCats.map((tpl) => {
          const repOk = state.reputation >= tpl.minRep;
          const coinOk = state.coins >= tpl.hireCost;
          return `
            <div class="item-card">
              <div class="item-row">
                <div class="cat-avatar-box">${window.CafeScene.getCatSVG(tpl, false)}</div>
                <div class="item-main">
                  <div class="item-title">${tpl.name} <span class="pill-tag">${tpl.breed}</span></div>
                  <div class="item-sub">${tpl.personality} · 【${tpl.skillName}】${tpl.skillDesc}</div>
                  <div class="item-sub">條件：口碑 ⭐${tpl.minRep} ${repOk ? '✅' : '（尚缺）'}</div>
                </div>
                <button type="button" class="btn btn-gold btn-sm" data-recruit="${tpl.id}" ${(!repOk || !coinOk) ? 'disabled' : ''}>
                  招募 $${tpl.hireCost}
                </button>
              </div>
            </div>
          `;
        }).join('')
      : '<div class="item-card"><div class="item-sub">🎉 你已經招募了所有可愛的貓咪夥伴！</div></div>';

    container.innerHTML = `
      <div class="section-title"><span>🐾 我的貓咪店員（${state.cats.length}/${D.CAT_TEMPLATES.length}）</span></div>
      ${myCatsHtml}
      <div class="section-title"><span>📣 招募新夥伴</span></div>
      ${recruitHtml}
    `;

    container.querySelectorAll('[data-pet-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = window.GameEngine.petCat(btn.dataset.petCat);
        showToast(res.msg);
      });
    });
    container.querySelectorAll('[data-feed-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = window.GameEngine.feedCat(btn.dataset.feedCat, btn.dataset.snack);
        showToast(res.msg);
      });
    });
    container.querySelectorAll('[data-toggle-role]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = state.cats.find((c) => c.id === btn.dataset.toggleRole);
        if (!cat) return;
        window.GameEngine.setCatRole(cat.id, cat.role === 'cafe' ? 'rest' : 'cafe');
      });
    });
    container.querySelectorAll('[data-recruit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = window.GameEngine.recruitCat(btn.dataset.recruit);
        showToast(res.msg);
      });
    });
    container.querySelectorAll('[data-set-hat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = window.GameEngine.setCatHat(btn.dataset.setHat, btn.dataset.hat);
        showToast(res.msg);
      });
    });
  }

  /* ---------- TAB 2: EXPLORE ---------- */
  function renderExploreTab(container) {
    const state = window.GameState.get();
    const D = window.GAME_DATA;
    const now = Date.now();

    // Pantry overview
    const pantryHtml = Object.values(D.INGREDIENTS).map((ing) => {
      const qty = state.ingredients[ing.id] || 0;
      return `<span class="pantry-chip ${qty === 0 ? 'empty' : ''}">${ing.emoji} ${ing.name} ×${qty}</span>`;
    }).join('');

    // Active explorations
    const exploringCats = state.cats.filter((c) => c.role === 'explore' && c.explore);
    const activeHtml = exploringCats.map((cat) => {
      const tpl = window.GameState.getCatTemplate(cat.id);
      const map = D.EXPLORE_MAPS.find((m) => m.id === cat.explore.mapId);
      const remain = (cat.explore.endAt - now) / 1000;
      const done = remain <= 0;
      return `
        <div class="item-card">
          <div class="item-row">
            <div class="cat-avatar-box">${window.CafeScene.getCatSVG(tpl, false)}</div>
            <div class="item-main">
              <div class="item-title">${tpl.name} → ${map.emoji} ${map.name}</div>
              <div class="item-sub">${done ? '🎉 已經帶著滿滿食材回來囉！' : `探險中… 剩餘 ${formatSeconds(remain)}`}</div>
            </div>
            ${done
              ? `<button type="button" class="btn btn-gold btn-sm" data-claim-explore="${cat.id}">🎁 領取收穫</button>`
              : `<span class="pill-tag amber">探索中</span>`}
          </div>
        </div>
      `;
    }).join('');

    // Selectable idle/cafe cats
    const availableCats = state.cats.filter((c) => c.role !== 'explore');
    if (!selectedExploreCatId || !availableCats.some((c) => c.id === selectedExploreCatId)) {
      selectedExploreCatId = availableCats[0] ? availableCats[0].id : null;
    }

    const catPickerHtml = availableCats.length > 0
      ? availableCats.map((cat) => {
          const tpl = window.GameState.getCatTemplate(cat.id);
          const active = cat.id === selectedExploreCatId;
          return `
            <button type="button" class="btn btn-sm ${active ? 'btn-primary' : 'btn-soft'}" data-pick-explore-cat="${cat.id}">
              🐾 ${tpl.name}（⚡${Math.round(cat.stamina)}）
            </button>
          `;
        }).join('')
      : '<span class="item-sub">所有貓咪都在外面探險中喔！</span>';

    const selectedCat = state.cats.find((c) => c.id === selectedExploreCatId);

    const mapsHtml = D.EXPLORE_MAPS.map((map) => {
      const repOk = state.reputation >= map.minRep;
      const canSend = repOk && selectedCat && selectedCat.stamina >= map.staminaCost;
      const dropNames = map.rewards
        .map((r) => `${D.INGREDIENTS[r.id].emoji}${D.INGREDIENTS[r.id].name}`)
        .join('、');

      return `
        <div class="item-card">
          <div class="item-row">
            <div class="item-main">
              <div class="item-title">
                ${map.emoji} ${map.name}
                <span class="pill-tag">⏱️ ${map.duration}秒</span>
                <span class="pill-tag">⚡ -${map.staminaCost}</span>
              </div>
              <div class="item-sub">${map.desc}</div>
              <div class="item-sub">可能獲得：${dropNames} + 金幣</div>
              ${!repOk ? `<div class="item-sub" style="color:#a83c38;">需要口碑 ⭐${map.minRep} 解鎖</div>` : ''}
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-send-map="${map.id}" ${canSend ? '' : 'disabled'}>
              出發！
            </button>
          </div>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <div class="section-title"><span>🧺 食材儲藏櫃</span></div>
      <div class="pantry-grid">${pantryHtml}</div>
      ${activeHtml ? `<div class="section-title"><span>🎒 探險隊動態</span></div>${activeHtml}` : ''}
      <div class="section-title"><span>🐾 選擇出發的貓咪</span></div>
      <div class="action-row">${catPickerHtml}</div>
      <div class="section-title"><span>🗺️ 探索地點</span></div>
      ${mapsHtml}
    `;

    container.querySelectorAll('[data-claim-explore]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = window.GameEngine.claimExplore(btn.dataset.claimExplore);
        showToast(res.msg);
      });
    });
    container.querySelectorAll('[data-pick-explore-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedExploreCatId = btn.dataset.pickExploreCat;
        window.SoundFX.tap();
        renderActiveTab();
      });
    });
    container.querySelectorAll('[data-send-map]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = window.GameEngine.startExplore(selectedExploreCatId, btn.dataset.sendMap);
        showToast(res.msg);
      });
    });
  }

  /* ---------- TAB 3: RECIPES ---------- */
  function renderRecipesTab(container) {
    const state = window.GameState.get();
    const D = window.GAME_DATA;
    const bonuses = window.GameState.getBonuses();

    const cardsHtml = D.RECIPES.map((rc) => {
      const unlocked = state.unlockedRecipes.includes(rc.id);
      const mult = bonuses.priceMult * (rc.category === 'dessert' ? bonuses.dessertMult : 1);
      const livePrice = Math.round(rc.price * mult);
      const dishThumb = `<div class="dish-thumb-box">${window.CafeScene.getDishVisual(rc, 'dish-thumb')}</div>`;

      if (unlocked) {
        return `
          <div class="item-card">
            <div class="item-row">
              ${dishThumb}
              <div class="item-main">
                <div class="item-title">
                  ${rc.name}
                  <span class="pill-tag green">供應中</span>
                  <span class="pill-tag amber">💰 售 $${livePrice}</span>
                  <span class="pill-tag">🫘 成本 $${rc.ingredientCost || 0}</span>
                </div>
                <div class="item-sub">${rc.desc}</div>
              </div>
            </div>
          </div>
        `;
      }

      const coinOk = state.coins >= rc.unlockCost.coins;
      let ingAllOk = true;
      const reqChips = Object.entries(rc.unlockCost.ingredients).map(([ingId, need]) => {
        const have = state.ingredients[ingId] || 0;
        const ok = have >= need;
        if (!ok) ingAllOk = false;
        const ing = D.INGREDIENTS[ingId];
        return `<span class="ing-req ${ok ? 'ok' : 'lack'}">${ing.emoji}${ing.name} ${have}/${need}</span>`;
      }).join('');

      return `
        <div class="item-card">
          <div class="item-row">
            ${dishThumb}
            <div class="item-main">
              <div class="item-title">
                ${rc.name}
                <span class="pill-tag">基礎售價 $${rc.price}</span>
              </div>
              <div class="item-sub">${rc.desc}</div>
              <div class="action-row" style="margin-top:6px;">
                <span class="ing-req ${coinOk ? 'ok' : 'lack'}">💰 $${rc.unlockCost.coins}</span>
                ${reqChips}
              </div>
            </div>
            <button type="button" class="btn btn-gold btn-sm" data-unlock-recipe="${rc.id}" ${(coinOk && ingAllOk) ? '' : 'disabled'}>
              研發解鎖
            </button>
          </div>
        </div>
      `;
    }).join('');

    // Guest unlock tracker right below recipes
    const unlockedGuests = window.GameEngine.getUnlockedGuests();
    const unlockedIds = new Set(unlockedGuests.map((g) => g.id));
    const guestsHtml = D.GUEST_TYPES.map((g) => {
      const ok = unlockedIds.has(g.id);
      return `
        <div class="item-card">
          <div class="item-row">
            <div class="cat-avatar-box">
              ${window.CafeScene.getGuestVisual(g, !ok)}
            </div>
            <div class="item-main">
              <div class="item-title">
                ${g.name}
                <span class="pill-tag ${ok ? 'green' : ''}">${ok ? '✨ 已造訪' : '🔒 未解鎖'}</span>
              </div>
              <div class="item-sub">${ok ? `小費倍率 ${Math.round(g.tipMult * 100)}%` : `解鎖條件：${g.unlockDesc}`}</div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <div class="section-title">
        <span>📖 梨梨菜單與食譜研發（${state.unlockedRecipes.length}/${D.RECIPES.length}）</span>
      </div>
      ${cardsHtml}
      <div class="section-title">
        <span>👥 常客名單與解鎖（${unlockedGuests.length}/${D.GUEST_TYPES.length}）</span>
      </div>
      ${guestsHtml}
    `;

    container.querySelectorAll('[data-unlock-recipe]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = window.GameEngine.unlockRecipe(btn.dataset.unlockRecipe);
        showToast(res.msg);
      });
    });
  }

  /* ---------- TAB 4: DECOR & FURNITURE ---------- */
  function renderDecorTab(container) {
    const state = window.GameState.get();
    const D = window.GAME_DATA;

    const listHtml = D.FURNITURE_CATALOG.map((item) => {
      const owned = state.furnitureOwned[item.id] || 0;
      const placed = window.GameState.getPlacedCount(item.id);
      const stored = window.GameState.getStoredCount(item.id);
      const maxed = owned >= item.maxOwn;
      const canBuy = !maxed && state.coins >= item.cost;

      return `
        <div class="item-card">
          <div class="item-row">
            <div class="furn-preview-box">${window.CafeScene.getFurnitureSVG(item.id)}</div>
            <div class="item-main">
              <div class="item-title">
                ${item.name}
                <span class="pill-tag">${item.isSeat ? '🪑 座位' : '✨ 裝飾'}</span>
                <span class="pill-tag green">持有 ${owned}/${item.maxOwn}</span>
              </div>
              <div class="item-sub">${item.desc}</div>
              <div class="item-sub">已擺放 ${placed} · 倉庫 ${stored}</div>
            </div>
          </div>
          <div class="action-row">
            <button type="button" class="btn btn-gold btn-sm" data-buy-furn="${item.id}" ${canBuy ? '' : 'disabled'}>
              ${maxed ? '已滿上限' : `購買 $${item.cost}`}
            </button>
            ${stored > 0 ? `
              <button type="button" class="btn btn-primary btn-sm" data-place-furn="${item.id}">
                📍 手動擺放（倉庫 ${stored}）
              </button>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');

    const themesHtml = D.SHOP_THEMES.map((t) => {
      const owned = state.unlockedThemes.includes(t.id);
      const active = state.currentTheme === t.id;
      const canBuy = owned || state.coins >= t.cost;
      return `
        <div class="theme-card ${active ? 'active' : ''}">
          <div class="item-title">${t.emoji} ${t.name}</div>
          <div class="item-sub">${t.desc}</div>
          <button type="button" class="btn btn-sm ${active ? 'btn-primary' : 'btn-gold'}" data-set-theme="${t.id}" ${(!canBuy || active) ? 'disabled' : ''}>
            ${active ? '✅ 使用中' : owned ? '套用風格' : `解鎖 $${t.cost}`}
          </button>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <div class="section-title"><span>🎨 店內風格主題</span></div>
      <div class="theme-grid">${themesHtml}</div>
      <div class="auto-banner">
        <p><strong>不太會裝飾也沒關係！</strong>買完喜歡的桌椅和植物後，點「✨ 一鍵擺放」就能自動排成超美的日系像素咖啡廳，或是進網格自己慢慢移喔～</p>
        <div class="action-row">
          <button type="button" class="btn btn-gold btn-sm" id="tab-btn-auto">✨ 一鍵擺放所有家具</button>
          <button type="button" class="btn btn-soft btn-sm" id="tab-btn-grid">🛋️ 開啟網格自由擺放</button>
        </div>
      </div>
      <div class="section-title"><span>🛍️ 像素家具與裝潢目錄</span></div>
      ${listHtml}
    `;

    container.querySelectorAll('[data-set-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = window.GameEngine.setTheme(btn.dataset.setTheme);
        showToast(res.msg);
      });
    });

    document.getElementById('tab-btn-auto').addEventListener('click', () => {
      const res = window.GameEngine.autoArrangeFurniture();
      showToast(res.msg);
    });
    document.getElementById('tab-btn-grid').addEventListener('click', () => {
      window.CafeScene.setDecorateMode(!window.CafeScene.isDecorateMode());
      renderDecorBar();
    });

    container.querySelectorAll('[data-buy-furn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = window.GameEngine.buyFurniture(btn.dataset.buyFurn);
        showToast(res.msg);
      });
    });
    container.querySelectorAll('[data-place-furn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.CafeScene.selectStorageItem(btn.dataset.placeFurn);
        renderDecorBar();
        showToast('請點擊左側地板上的綠色空格來擺放家具！');
      });
    });
  }

  /* ---------- TAB 5: EQUIPMENT ---------- */
  function renderEquipTab(container) {
    const state = window.GameState.get();
    const D = window.GAME_DATA;

    const eqHtml = D.EQUIPMENT.map((eq) => {
      const lv = state.equipment[eq.id] || 1;
      const maxed = lv >= eq.maxLevel;
      const cost = window.GameState.getEquipmentCost(eq.id);
      const canUpgrade = !maxed && state.coins >= cost;

      return `
        <div class="item-card">
          <div class="item-row">
            <div class="item-main">
              <div class="item-title">
                ${eq.emoji} ${eq.name}
                <span class="pill-tag green">Lv.${lv}/${eq.maxLevel}</span>
              </div>
              <div class="item-sub">${eq.desc}</div>
              <div class="item-sub">目前效果：<strong>${eq.effectLabel(lv)}</strong></div>
            </div>
            <button type="button" class="btn btn-gold btn-sm" data-upgrade-eq="${eq.id}" ${canUpgrade ? '' : 'disabled'}>
              ${maxed ? '已滿級' : `升級 $${cost}`}
            </button>
          </div>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <div class="section-title"><span>⚙️ 吧台與營業設備升級</span></div>
      ${eqHtml}
    `;

    container.querySelectorAll('[data-upgrade-eq]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = window.GameEngine.upgradeEquipment(btn.dataset.upgradeEq);
        showToast(res.msg);
      });
    });
  }

  /* ---------- TAB 6: LEDGER & OPERATING COSTS ---------- */
  function renderLedgerTab(container) {
    const state = window.GameState.get();
    const D = window.GAME_DATA;
    const bonuses = window.GameState.getBonuses();
    const ledger = state.todayLedger;
    const fixed = window.GameState.getEstimatedDailyFixedCosts();

    const estTotalCost = ledger.ingredientCost + fixed.wages + fixed.utility;
    const estNet = ledger.revenue - estTotalCost;
    const estMargin = ledger.revenue > 0 ? Math.round((estNet / ledger.revenue) * 100) : 0;
    const estNetClass = estNet >= 0 ? 'ledger-pos' : 'ledger-neg';
    const estNetStr = estNet >= 0 ? `+$${estNet.toLocaleString()}` : `-$${Math.abs(estNet).toLocaleString()}`;
    const dayPct = Math.min(100, Math.round(state.dayProgress));

    const wageListHtml = fixed.catBreakdown.map((c) => {
      const roleTag = c.role === 'cafe' ? '☕ 顧店' : c.role === 'explore' ? '🗺️ 探險' : '💤 排休（3折）';
      const roleClass = c.role === 'cafe' ? 'green' : c.role === 'explore' ? 'amber' : '';
      return `
        <div class="ledger-row">
          <span>${c.name} <span class="pill-tag">Lv.${c.level}</span> <span class="pill-tag ${roleClass}">${roleTag}</span></span>
          <span class="ledger-neg">-$${c.actualWage}/日</span>
        </div>
      `;
    }).join('');

    const recipeMarginHtml = D.RECIPES
      .filter((rc) => state.unlockedRecipes.includes(rc.id))
      .map((rc) => {
        const mult = bonuses.priceMult * (rc.category === 'dessert' ? bonuses.dessertMult : 1);
        const livePrice = Math.round(rc.price * mult);
        const cost = rc.ingredientCost || 0;
        const gross = livePrice - cost;
        const ingMeta = rc.pantryDiscountIng ? D.INGREDIENTS[rc.pantryDiscountIng] : null;
        const stock = rc.pantryDiscountIng ? (state.ingredients[rc.pantryDiscountIng] || 0) : 0;
        return `
          <div class="ledger-row">
            <span>${rc.emoji} ${rc.name} ${ingMeta ? `<span class="ledger-muted">(${ingMeta.emoji}×${stock}可半價)</span>` : ''}</span>
            <span>售$${livePrice} − 料$${cost} ＝ <strong class="ledger-pos">+$${gross}</strong></span>
          </div>
        `;
      }).join('');

    const historyHtml = state.ledgerHistory.length > 0
      ? state.ledgerHistory.map((h) => {
          const pos = h.netProfit >= 0;
          const netText = pos ? `+$${h.netProfit.toLocaleString()}` : `-$${Math.abs(h.netProfit).toLocaleString()}`;
          return `
            <div class="item-card">
              <div class="item-title">
                <span>📅 第 ${h.day} 天</span>
                <span class="pill-tag ${pos ? 'green' : 'red'}">淨利 ${netText}（${h.marginPct}%）</span>
                <span class="pill-tag">招待 ${h.served} 客</span>
              </div>
              <div class="item-sub">
                營收 +$${h.revenue.toLocaleString()} · 食材 -$${h.ingredientCost.toLocaleString()}${h.pantrySaved > 0 ? `（探險省$${h.pantrySaved}）` : ''} · 薪資 -$${h.wages.toLocaleString()} · 水電 -$${h.utility.toLocaleString()}
              </div>
            </div>
          `;
        }).join('')
      : '<div class="item-card"><div class="item-sub">第 1 天營業結束後，每天的營收與淨利報表都會記錄在這裡喔！</div></div>';

    container.innerHTML = `
      <div class="section-title">
        <span>📊 第 ${state.day} 天 即時損益預估</span>
        <span class="pill-tag amber">日結進度 ${dayPct}%</span>
      </div>
      <div class="ledger-summary-card">
        <div class="meter-track"><div class="meter-fill exp" style="width:${dayPct}%"></div></div>
        <div class="ledger-rows">
          <div class="ledger-row"><span>💰 今日累計營收（${ledger.served} 位客人）</span><span class="ledger-pos">+$${ledger.revenue.toLocaleString()}</span></div>
          <div class="ledger-row"><span>🫘 基本食材成本${ledger.pantrySaved > 0 ? ` <span class="ledger-muted">(探險庫存已省 $${ledger.pantrySaved})</span>` : ''}</span><span class="ledger-neg">-$${ledger.ingredientCost.toLocaleString()}</span></div>
          <div class="ledger-row"><span>🐾 預估今日員工薪資（日結扣款）</span><span class="ledger-neg">-$${fixed.wages.toLocaleString()}</span></div>
          <div class="ledger-row"><span>💡 預估水電與設備維護（日結扣款）</span><span class="ledger-neg">-$${fixed.utility.toLocaleString()}</span></div>
          ${ledger.snackCost > 0 ? `<div class="ledger-row"><span class="ledger-muted">🐟 今日另購貓咪零食（不計入毛利）</span><span class="ledger-muted">-$${ledger.snackCost.toLocaleString()}</span></div>` : ''}
          <div class="ledger-row divider"><span>📈 預估今日淨利（淨利率 ${estMargin}%）</span><span class="${estNetClass}">${estNetStr}</span></div>
        </div>
      </div>

      <div class="section-title"><span>🐾 員工日薪明細（排休僅領 30% 底薪）</span></div>
      <div class="item-card">
        <div class="ledger-rows">${wageListHtml}</div>
      </div>

      <div class="section-title"><span>📖 已解鎖餐點毛利表（有探險食材自動省 50% 成本）</span></div>
      <div class="item-card">
        <div class="ledger-rows">${recipeMarginHtml}</div>
      </div>

      <div class="section-title"><span>📅 歷史營業日報（最近 ${state.ledgerHistory.length} 天）</span></div>
      ${historyHtml}
    `;
  }

  function renderActiveTab() {
    const container = document.getElementById('tab-content');
    if (!container) return;
    if (activeTab === 'cats') renderCatsTab(container);
    else if (activeTab === 'explore') renderExploreTab(container);
    else if (activeTab === 'recipes') renderRecipesTab(container);
    else if (activeTab === 'decor') renderDecorTab(container);
    else if (activeTab === 'equip') renderEquipTab(container);
    else if (activeTab === 'ledger') renderLedgerTab(container);
  }

  let lastPanelSync = 0;

  function renderAll(reason) {
    renderHeader();
    renderDiary();
    if (reason === 'dailyReport') {
      showDailyReportBanner(window.GameState.get().lastDailyReport);
    }
    const now = performance.now();
    if (reason !== 'frame') {
      lastPanelSync = now;
      renderActiveTab();
    } else if (now - lastPanelSync > 650 && (activeTab === 'explore' || activeTab === 'cats' || activeTab === 'ledger')) {
      lastPanelSync = now;
      renderActiveTab();
    }
  }

  function onDecorateModeChange() {
    renderDecorBar();
  }

  function bindGlobalEvents() {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        window.SoundFX.tap();
        renderActiveTab();
      });
    });

    document.getElementById('btn-manual-brew').addEventListener('click', () => {
      window.GameEngine.manualBrewBoost();
    });

    document.getElementById('btn-toggle-decor').addEventListener('click', () => {
      window.SoundFX.tap();
      window.CafeScene.setDecorateMode(!window.CafeScene.isDecorateMode());
      renderDecorBar();
    });

    document.getElementById('btn-auto-arrange').addEventListener('click', () => {
      const res = window.GameEngine.autoArrangeFurniture();
      showToast(res.msg);
      renderDecorBar();
    });

    document.getElementById('btn-sound').addEventListener('click', () => {
      const on = window.GameEngine.toggleSound();
      showToast(on ? '🔊 已開啟療癒音效' : '🔇 已靜音');
    });

    document.getElementById('btn-rename').addEventListener('click', () => {
      const current = window.GameState.get().shopName;
      const next = window.prompt('請輸入新的咖啡館店名（最多 14 字）：', current);
      if (next !== null && next.trim()) {
        window.GameEngine.renameShop(next);
        showToast(`店名已更新為「${window.GameState.get().shopName}」！`);
      }
    });

    document.getElementById('btn-reset').addEventListener('click', () => {
      if (window.confirm('確定要重設「梨梨一十六」的遊戲存檔並重新開始嗎？')) {
        window.GameState.reset();
        window.location.reload();
      }
    });
  }

  function init() {
    bindGlobalEvents();
    window.GameEngine.onUpdate((reason) => renderAll(reason));
    window.GameEngine.start();
    window.CafeScene.init();
    renderAll('init');
    renderDecorBar();
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    showToast,
    renderDecorBar,
    onDecorateModeChange
  };
})();
