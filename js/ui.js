/* =========================================================
   梨梨一十六 貓咪咖啡館 — 使用者介面與互動 (ui.js)
   ========================================================= */

window.GameUI = (function () {
  let activeTab = 'cats';
  let selectedExploreCatId = null;
  let toastTimer = null;
  let dailyReportTimer = null;
  let saveCodeDraft = '';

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
    document.getElementById('stat-rank').textContent = `${state.rank} 級`;
    document.getElementById('stat-rep').textContent = Math.floor(state.reputation).toLocaleString();
    document.getElementById('stat-points').textContent = state.reputationPoints.toLocaleString();
    const verEl = document.getElementById('game-version');
    if (verEl) verEl.textContent = `v${window.GAME_DATA.VERSION}`;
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

  function suggestedGoal(state) {
    const D = window.GAME_DATA;
    const info = window.GameState.getRankInfo(state);
    const nextCat = D.CAT_TEMPLATES.find((t) => !state.cats.some((c) => c.id === t.id));
    if (nextCat && state.reputation >= nextCat.minRep && state.coins < nextCat.hireCost) {
      return `存 $${(nextCat.hireCost - state.coins).toLocaleString()} 招募「${nextCat.name}」`;
    }
    const nextRecipe = D.RECIPES.find((r) => !state.unlockedRecipes.includes(r.id));
    if (nextRecipe && state.reputation < nextRecipe.minRep) {
      return `累積人氣達 ${nextRecipe.minRep.toLocaleString()} 研發「${nextRecipe.name}」`;
    }
    if (info.next) {
      const parts = [];
      if (info.repMissing > 0) parts.push(`累積人氣還差 ${info.repMissing.toLocaleString()}`);
      if (info.servedMissing > 0) parts.push(`招待客人還差 ${info.servedMissing} 位`);
      return `升 ${info.next.id} 級：${parts.join('、') || '即將升級'}`;
    }
    return '已是 S 級，朝第 100 天祭典邁進！';
  }

  function renderGoalPanel() {
    const el = document.getElementById('goal-panel');
    if (!el) return;
    const state = window.GameState.get();
    const D = window.GAME_DATA;
    const info = window.GameState.getRankInfo(state);
    const chapter = window.GameState.getChapter(state.day);
    const dayInMain = Math.min(state.day, D.MAIN_DAYS);
    const promoHtml = D.PROMOTIONS.map((promo) => {
      const st = window.GameEngine.promotionStatus(promo);
      let reason = '';
      if (!st.rankOk) reason = `需 ${promo.minRank} 級`;
      else if (st.cooldownLeft > 0) reason = `冷卻 ${st.cooldownLeft} 天`;
      else if (!st.coinOk) reason = `還差 $${st.missingCoins.toLocaleString()}`;
      const disabled = reason !== '';
      return `<button type="button" class="btn btn-sm ${disabled ? 'btn-soft' : 'btn-gold'}" data-promotion="${promo.id}" ${disabled ? 'disabled' : ''}
        title="${promo.desc} 每種每 7 天一次，一週內連續宣傳效果遞減。">
        ${promo.emoji} ${promo.name} $${promo.cost.toLocaleString()} → 人氣 +${st.effectiveGain}${st.factor < 1 ? `（${Math.round(st.factor * 100)}%）` : ''}${reason ? `（${reason}）` : ''}
      </button>`;
    }).join('');
    const spendHtml = D.REPUTATION_SPEND.map((item) => {
      const st = window.GameEngine.reputationSpendStatus(item);
      let reason = '';
      if (!st.rankOk) reason = `需 ${item.minRank} 級`;
      else if (st.cooldownLeft > 0) reason = `冷卻 ${st.cooldownLeft} 天`;
      else if (!st.pointsOk) reason = `還差 ${st.missingPoints} 點`;
      const disabled = reason !== '';
      return `<button type="button" class="btn btn-sm ${disabled ? 'btn-soft' : 'btn-primary'}" data-rep-spend="${item.id}" ${disabled ? 'disabled' : ''} title="${item.desc}">
        ${item.emoji} ${item.name} 🎟️${item.cost}${reason ? `（${reason}）` : ''}
      </button>`;
    }).join('');
    el.innerHTML = `
      <div class="goal-head">
        <span>🏆 ${info.current.name}</span>
        <span class="pill-tag amber">第 ${chapter.id} 章「${chapter.name}」· 第 ${state.day} 天</span>
      </div>
      <div class="meter-label"><span>100 天主線進度</span><span>${dayInMain}/${D.MAIN_DAYS} 天</span></div>
      <div class="meter-track"><div class="meter-fill exp" style="width:${Math.round(dayInMain / D.MAIN_DAYS * 100)}%"></div></div>
      ${info.next ? `
        <div class="meter-label"><span>升 ${info.next.id} 級（人氣 ${info.next.minRep.toLocaleString()} · 招待 ${info.next.minServed} 位）</span>
        <span>${Math.round(info.repProgress * 100)}%</span></div>
        <div class="meter-track"><div class="meter-fill mood" style="width:${Math.round(info.repProgress * 100)}%"></div></div>
        <div class="goal-next">🎯 ${suggestedGoal(state)}<br><span class="ledger-muted">${info.next.id} 級解鎖：${info.next.unlocks.join('、')}</span></div>
      ` : `<div class="goal-next">🎯 ${suggestedGoal(state)}</div>`}
      <div class="goal-actions"><span class="goal-actions-label">📣 宣傳（金幣換人氣）</span><div class="action-row">${promoHtml}</div></div>
      <div class="goal-actions"><span class="goal-actions-label">🎟️ 口碑點 ${state.reputationPoints}（人氣每 +100 得 10 點）</span><div class="action-row">${spendHtml}</div></div>
    `;
    el.querySelectorAll('[data-promotion]').forEach((btn) => {
      btn.addEventListener('click', () => showToast(window.GameEngine.runPromotion(btn.dataset.promotion).msg));
    });
    el.querySelectorAll('[data-rep-spend]').forEach((btn) => {
      btn.addEventListener('click', () => showToast(window.GameEngine.runReputationSpend(btn.dataset.repSpend).msg));
    });
  }

  function renderDiary() {
    const state = window.GameState.get();
    document.getElementById('diary-summary').textContent =
      `已招待 ${state.totalServed} 位客人 · 累計營收 $${Math.floor(state.totalEarned).toLocaleString()}`;
    const ledger = state.todayLedger;
    const fixed = window.GameState.getEstimatedDailyFixedCosts();
    const estNet = ledger.revenue - ledger.ingredientCost - fixed.wages - fixed.utility - (ledger.promotionCost || 0);
    const summaryEl = document.getElementById('today-summary');
    if (summaryEl) {
      summaryEl.innerHTML = `今日：營收 <strong class="ledger-pos">+$${ledger.revenue.toLocaleString()}</strong>
        · 食材 <strong class="ledger-neg">-$${ledger.ingredientCost.toLocaleString()}</strong>
        · 預估薪資水電 <strong class="ledger-neg">-$${(fixed.wages + fixed.utility).toLocaleString()}</strong>
        · 預估淨利 <strong class="${estNet >= 0 ? 'ledger-pos' : 'ledger-neg'}">${estNet >= 0 ? '+' : '-'}$${Math.abs(estNet).toLocaleString()}</strong>
        · 人氣 +${Math.round(ledger.repGained || 0)}`;
    }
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
      const jobMeta = D.JOBS.find((j) => j.id === cat.job) || D.JOBS[0];
      const jobLv = window.GameState.getJobLevel(cat, cat.job);
      const roleLabel = cat.explore ? '🗺️ 探索中' : `${jobMeta.emoji} ${jobMeta.name} Lv.${jobLv}`;
      const roleClass = cat.explore ? 'amber' : cat.job === 'rest' ? '' : 'green';
      const skillActive = !cat.explore && cat.job === tpl.skillJob;
      const buffLabel = cat.buff && state.day <= cat.buff.untilDay
        ? `<span class="pill-tag amber">🍰 技能 +${Math.round((cat.buff.mult - 1) * 100)}%（至第 ${cat.buff.untilDay} 天）</span>` : '';
      const wageInfo = window.GameState.getCatDailyWage(cat);

      const hatChipsHtml = D.CAT_HATS.map((h) => {
        const owned = state.unlockedHats.includes(h.id);
        const equipped = (cat.hat || 'none') === h.id;
        const canAfford = owned || state.coins >= h.cost;
        return `
          <button type="button" class="hat-chip ${equipped ? 'active' : ''}" data-set-hat="${cat.id}" data-hat="${h.id}" ${canAfford ? '' : 'disabled'}
            title="${h.effectLabel}${h.tags.length ? ` · 標籤：${h.tags.join('、')}` : ''}${canAfford ? '' : ` · 還差 $${h.cost - state.coins}`}">
            ${h.emoji} ${h.name}${owned ? '' : ` $${h.cost}`}${canAfford ? '' : `（還差$${h.cost - state.coins}）`}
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
                <span class="pill-tag" title="休息中領全薪 85%；薪資隨店鋪等級調整">日薪 $${wageInfo.actualWage}${wageInfo.isResting ? '（休）' : ''}</span>
                ${buffLabel}
              </div>
              <div class="item-sub">${tpl.breed} · 技能【${tpl.skillName}】${tpl.skillDesc}
                <span class="pill-tag ${skillActive ? 'green' : ''}">${skillActive ? '技能生效中' : `需擔任${(D.JOBS.find((j) => j.id === tpl.skillJob) || {}).name || ''}`}</span>
              </div>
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
            <button type="button" class="btn btn-soft btn-sm" data-pet-cat="${cat.id}" title="心情 +${D.ECONOMY.PET_MOOD_GAIN}，冷卻 ${D.ECONOMY.PET_COOLDOWN_MS / 1000} 秒；不回復體力">✋ 摸摸頭（心情+${D.ECONOMY.PET_MOOD_GAIN}）</button>
            ${D.SNACKS.map((sn) => `
              <button type="button" class="btn btn-soft btn-sm" data-feed-cat="${cat.id}" data-snack="${sn.id}" ${state.coins < sn.cost ? 'disabled' : ''} title="${sn.desc}">
                ${sn.emoji} ${sn.name} $${sn.cost}${state.coins < sn.cost ? `（還差$${sn.cost - state.coins}）` : ''}
              </button>
            `).join('')}
          </div>
          <div class="job-row">
            <span class="job-row-label">職務：</span>
            ${D.JOBS.map((j) => `
              <button type="button" class="btn btn-sm ${cat.job === j.id && !cat.explore ? 'btn-primary' : 'btn-soft'}"
                data-set-job="${cat.id}" data-job="${j.id}" ${cat.explore ? 'disabled' : ''} title="${j.desc}（目前職務經驗 ${Math.round((cat.jobExp && cat.jobExp[j.id]) || 0)}）">
                ${j.emoji} ${j.name}
              </button>
            `).join('')}
            ${cat.explore ? '<span class="item-sub">探索中，回來才能換職務</span>' : ''}
          </div>

          <details class="hat-details">
            <summary>👒 造型與配件效果（點開）</summary>
            <div class="hat-row">${hatChipsHtml}</div>
          </details>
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
                  <div class="item-sub">條件：累積人氣 ⭐${tpl.minRep.toLocaleString()} ${repOk ? '✅' : `（還差 ${Math.ceil(tpl.minRep - state.reputation).toLocaleString()}）`}
                    · 適合職務：${(D.JOBS.find((j) => j.id === tpl.skillJob) || {}).name || ''}</div>
                </div>
                <button type="button" class="btn btn-gold btn-sm" data-recruit="${tpl.id}" ${(!repOk || !coinOk) ? 'disabled' : ''}>
                  招募 $${tpl.hireCost.toLocaleString()}${!coinOk ? `（還差$${(tpl.hireCost - state.coins).toLocaleString()}）` : ''}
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
    container.querySelectorAll('[data-set-job]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = window.GameEngine.setCatJob(btn.dataset.setJob, btn.dataset.job);
        if (res && res.msg) showToast(res.msg);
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
    const exploringCats = state.cats.filter((c) => c.explore);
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
    const availableCats = state.cats.filter((c) => !c.explore);
    if (!selectedExploreCatId || !availableCats.some((c) => c.id === selectedExploreCatId)) {
      selectedExploreCatId = availableCats[0] ? availableCats[0].id : null;
    }

    const catPickerHtml = availableCats.length > 0
      ? availableCats.map((cat) => {
          const tpl = window.GameState.getCatTemplate(cat.id);
          const active = cat.id === selectedExploreCatId;
          return `
            <button type="button" class="btn btn-sm ${active ? 'btn-primary' : 'btn-soft'}" data-pick-explore-cat="${cat.id}">
              🐾 ${tpl.name}（⚡${Math.round(cat.stamina)}${cat.lastExploreDay === state.day ? '·今日已探索' : ''}）
            </button>
          `;
        }).join('')
      : '<span class="item-sub">所有貓咪都在外面探險中喔！</span>';

    const selectedCat = state.cats.find((c) => c.id === selectedExploreCatId);

    const mapsHtml = D.EXPLORE_MAPS.map((map) => {
      const repOk = state.reputation >= map.minRep;
      const staminaOk = selectedCat && selectedCat.stamina >= map.staminaCost;
      const dailyOk = selectedCat && selectedCat.lastExploreDay !== state.day;
      const canSend = repOk && staminaOk && dailyOk;
      const reason = !repOk ? `人氣還差 ${Math.ceil(map.minRep - state.reputation).toLocaleString()}`
        : !dailyOk ? '今日已探索' : !staminaOk ? `體力需 ${map.staminaCost}` : '';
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
              <div class="item-sub">可能獲得：${dropNames}（食材為主，另有少量金幣 $${map.coinRange[0]}–$${map.coinRange[1]}）</div>
              ${!repOk ? `<div class="item-sub" style="color:#a83c38;">需要累積人氣 ⭐${map.minRep.toLocaleString()} 解鎖</div>` : ''}
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-send-map="${map.id}" ${canSend ? '' : 'disabled'}>
              ${canSend ? '出發！' : reason}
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
      <div class="section-title"><span>🗺️ 探索地點（每貓每天 1 趟，出發期間不能顧店）</span></div>
      <div class="item-card"><div class="item-sub">✨ 稀有食材保底：已連續 ${state.explorePity} 趟沒出稀有食材，
        下一趟含稀有食材的地點額外機率 ${Math.round(Math.min(1, D.ECONOMY.EXPLORE_RARE_BASE_CHANCE + state.explorePity * D.ECONOMY.EXPLORE_RARE_PITY_STEP) * 100)}%（出稀有後歸零）</div></div>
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
        const ingCost = window.GameState.getIngredientCost(rc);
        return `
          <div class="item-card">
            <div class="item-row">
              ${dishThumb}
              <div class="item-main">
                <div class="item-title">
                  ${rc.name}
                  <span class="pill-tag green">供應中</span>
                  <span class="pill-tag amber">💰 售 $${livePrice}</span>
                  <span class="pill-tag">🫘 食材成本 $${ingCost}（基礎售價 34%）</span>
                </div>
                <div class="item-sub">${rc.desc} 標籤：${(rc.tags || []).join('、')}</div>
              </div>
            </div>
          </div>
        `;
      }

      const coinOk = state.coins >= rc.unlockCost.coins;
      const repOk = state.reputation >= (rc.minRep || 0);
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
                <span class="ing-req ${repOk ? 'ok' : 'lack'}">⭐ 人氣 ${rc.minRep || 0}${repOk ? '' : `（還差 ${Math.ceil(rc.minRep - state.reputation).toLocaleString()}）`}</span>
                <span class="ing-req ${coinOk ? 'ok' : 'lack'}">💰 $${rc.unlockCost.coins.toLocaleString()}${coinOk ? '' : `（還差 $${(rc.unlockCost.coins - state.coins).toLocaleString()}）`}</span>
                ${reqChips}
              </div>
            </div>
            <button type="button" class="btn btn-gold btn-sm" data-unlock-recipe="${rc.id}" ${(coinOk && ingAllOk && repOk) ? '' : 'disabled'}>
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
              <div class="item-sub">${ok ? `小費率加成 +${((g.tipMult - 1) * 4).toFixed(1)} 個百分點` : `解鎖條件：${g.unlockDesc}`}</div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <div class="section-title">
        <span>📖 梨梨菜單與食譜研發（${state.unlockedRecipes.length}/${D.RECIPES.length}）</span>
      </div>
      <div class="item-card"><div class="item-sub">💡 目前小費率約 ${Math.round(window.GameState.getTipRate(bonuses, null) * 100)}%
        （基礎 5% + 舒適度 ${bonuses.comfort}×0.12% + 職務／主題／家具加成，上限 30%）；食材成本為基礎售價 34%，有對應食材庫存自動半價。</div></div>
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
      const cost = window.GameState.getFurnitureCost(item.id);
      const rankOk = !item.minRank || window.GameState.rankIndex(state.rank) >= window.GameState.rankIndex(item.minRank);
      const canBuy = !maxed && rankOk && state.coins >= cost;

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
              <div class="item-sub">${item.desc} 標籤：${(item.tags || []).join('、')}${item.minRank ? ` · 需 ${item.minRank} 級` : ''}</div>
              <div class="item-sub">已擺放 ${placed} · 倉庫 ${stored} · 重複購買價格遞增（每多持有 1 件 +60%）</div>
            </div>
          </div>
          <div class="action-row">
            <button type="button" class="btn btn-gold btn-sm" data-buy-furn="${item.id}" ${canBuy ? '' : 'disabled'}>
              ${maxed ? '已滿上限' : !rankOk ? `需 ${item.minRank} 級` : `購買 $${cost.toLocaleString()}${state.coins < cost ? `（還差$${(cost - state.coins).toLocaleString()}）` : ''}`}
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
          <div class="item-sub">效果：${t.effectLabel} · 標籤：${(t.tags || []).join('、')}</div>
          <button type="button" class="btn btn-sm ${active ? 'btn-primary' : 'btn-gold'}" data-set-theme="${t.id}" ${(!canBuy || active) ? 'disabled' : ''}>
            ${active ? '✅ 使用中' : owned ? '套用風格' : `解鎖 $${t.cost.toLocaleString()}${canBuy ? '' : `（還差$${(t.cost - state.coins).toLocaleString()}）`}`}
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
      const needRank = D.ECONOMY.EQUIP_LEVEL_RANK_GATES[lv] || 'S';
      const rankOk = window.GameState.rankIndex(state.rank) >= window.GameState.rankIndex(needRank);
      const canUpgrade = !maxed && rankOk && state.coins >= cost;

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
              ${maxed ? '已滿級' : !rankOk ? `需 ${needRank} 級升 Lv.${lv + 1}` : `升級 $${cost.toLocaleString()}${state.coins < cost ? `（還差$${(cost - state.coins).toLocaleString()}）` : ''}`}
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

    const estTotalCost = ledger.ingredientCost + fixed.wages + fixed.utility + (ledger.promotionCost || 0);
    const estNet = ledger.revenue - estTotalCost;
    const estMargin = ledger.revenue > 0 ? Math.round((estNet / ledger.revenue) * 100) : 0;
    const estNetClass = estNet >= 0 ? 'ledger-pos' : 'ledger-neg';
    const estNetStr = estNet >= 0 ? `+$${estNet.toLocaleString()}` : `-$${Math.abs(estNet).toLocaleString()}`;
    const dayPct = Math.min(100, Math.round(state.dayProgress));

    const wageListHtml = fixed.catBreakdown.map((c) => {
      const jobMeta = D.JOBS.find((j) => j.id === c.job) || D.JOBS[0];
      const roleTag = c.exploring ? '🗺️ 探索中' : `${jobMeta.emoji} ${jobMeta.name}${c.isResting ? '（85%薪）' : ''}`;
      const roleClass = c.exploring ? 'amber' : c.isResting ? '' : 'green';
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
        const cost = window.GameState.getIngredientCost(rc);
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
          <div class="ledger-row"><span>💡 預估水電與設備維護（日結扣款，隨等級調整）</span><span class="ledger-neg">-$${fixed.utility.toLocaleString()}</span></div>
          ${(ledger.promotionCost || 0) > 0 ? `<div class="ledger-row"><span>📣 今日宣傳支出</span><span class="ledger-neg">-$${ledger.promotionCost.toLocaleString()}</span></div>` : ''}
          <div class="ledger-row"><span>⭐ 今日累積人氣 / 🎟️ 口碑點</span><span class="ledger-pos">+${Math.round(ledger.repGained || 0)} / +${ledger.pointsGained || 0}</span></div>
          ${ledger.snackCost > 0 ? `<div class="ledger-row"><span class="ledger-muted">🐟 今日另購貓咪零食（不計入毛利）</span><span class="ledger-muted">-$${ledger.snackCost.toLocaleString()}</span></div>` : ''}
          <div class="ledger-row divider"><span>📈 預估今日淨利（淨利率 ${estMargin}%）</span><span class="${estNetClass}">${estNetStr}</span></div>
        </div>
      </div>

      <div class="section-title"><span>🐾 員工日薪明細（休息領 85%，薪資隨店鋪等級調整）</span></div>
      <div class="item-card">
        <div class="ledger-rows">${wageListHtml}</div>
      </div>

      <div class="section-title"><span>📖 已解鎖餐點毛利表（有探險食材自動省 50% 成本）</span></div>
      <div class="item-card">
        <div class="ledger-rows">${recipeMarginHtml}</div>
      </div>

      <div class="section-title"><span>📅 歷史營業日報（最近 ${state.ledgerHistory.length} 天）</span></div>
      ${historyHtml}

      <div class="section-title"><span>💾 存檔備份（版本 v${D.VERSION}）</span></div>
      <div class="item-card">
        <div class="item-sub">⚠️ 存檔存在這台裝置的瀏覽器裡，清除瀏覽資料或換裝置會遺失。建議定期複製存檔代碼備份，或下載存檔檔。</div>
        <textarea id="save-code" class="save-code" rows="4" placeholder="點「產生存檔代碼」後複製保存；匯入時把代碼貼回這裡再點「匯入存檔」">${saveCodeDraft}</textarea>
        <div class="action-row">
          <button type="button" class="btn btn-primary btn-sm" id="btn-export-save">📋 產生存檔代碼</button>
          <button type="button" class="btn btn-soft btn-sm" id="btn-download-save">⬇️ 下載存檔檔</button>
          <button type="button" class="btn btn-gold btn-sm" id="btn-import-save">📥 匯入存檔</button>
        </div>
      </div>
    `;
    const codeEl = container.querySelector('#save-code');
    codeEl.addEventListener('input', () => { saveCodeDraft = codeEl.value; });
    container.querySelector('#btn-export-save').addEventListener('click', () => {
      saveCodeDraft = window.GameState.exportSave();
      codeEl.value = saveCodeDraft;
      codeEl.select();
      if (navigator.clipboard) navigator.clipboard.writeText(saveCodeDraft).catch(() => {});
      showToast('存檔代碼已產生並嘗試複製，請貼到安全的地方保存');
    });
    container.querySelector('#btn-download-save').addEventListener('click', () => {
      const blob = new Blob([window.GameState.exportSave()], { type: 'text/plain' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `lila16-cat-cafe-day${state.day}-v${D.VERSION}.txt`;
      a.click();
      URL.revokeObjectURL(a.href);
    });
    container.querySelector('#btn-import-save').addEventListener('click', () => {
      if (!window.confirm('匯入會覆蓋目前進度，確定嗎？')) return;
      const res = window.GameState.importSave(codeEl.value);
      showToast(res.msg);
      if (res.ok) window.location.reload();
    });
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
    if (reason === 'rankUp') {
      const meta = window.GameState.rankMeta(window.GameState.get().rank);
      showToast(`🏆 店鋪升級為 ${meta.name}！解鎖：${meta.unlocks.join('、')}`);
    }
    if (reason !== 'frame') renderGoalPanel();
    const now = performance.now();
    if (reason !== 'frame') {
      lastPanelSync = now;
      renderActiveTab();
    } else if (now - lastPanelSync > 650 && (activeTab === 'explore' || activeTab === 'cats' ||
        (activeTab === 'ledger' && document.activeElement?.id !== 'save-code'))) {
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
