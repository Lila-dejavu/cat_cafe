/* =========================================================
   梨梨一十六 貓咪咖啡館 — 遊戲資料庫 (data.js)
   ========================================================= */

window.GAME_DATA = {
  VERSION: '1.1.1',
  SAVE_VERSION: 2,
  DEFAULT_SHOP_NAME: '梨梨一十六',
  GRID_COLS: 5,
  GRID_ROWS: 3,
  MAIN_DAYS: 100,

  // Phase 1 骨架：所有價格／門檻／獎勵集中在此，邏輯不寫死數字
  ECONOMY: {
    REST_WAGE_RATIO: 0.85,          // 休息是體力管理，不是省薪水漏洞
    BASE_UTILITY_COST: 30,
    EQUIP_UTILITY_PER_LEVEL: 12,
    PANTRY_COST_DISCOUNT: 0.5,      // 消耗 1 份對應食材，食材成本減半
    INGREDIENT_COST_RATIO: 0.34,    // 食材成本 = 基礎售價 × 34%（隨菜單價走，不被售價倍率稀釋）
    REP_GAIN_FACTOR: 0.7,           // 累積人氣成長校準：目標 B≈第25天、A≈第50天、S≈第85–95天
    REP_POINTS_PER_100: 10,         // 累積人氣每 +100 → 口碑點 +10
    TIP_RATE_MIN: 0.05,
    TIP_RATE_MAX: 0.30,
    TIP_RATE_BASE: 0.05,
    TIP_RATE_PER_COMFORT: 0.0012,   // 舒適度每點 +0.12 個百分點小費率
    FURNITURE_TIP_SCALE: 0.3,       // 家具 tipBonus 換算成小費率的比例
    PRICE_MULT_CAP: 2.0,
    DESSERT_MULT_CAP: 1.3,
    CRAFT_PRICE_PER_POINT: 0.003,
    CRAFT_PRICE_CAP: 0.25,
    PET_MOOD_GAIN: 5,
    PET_COOLDOWN_MS: 20000,
    EXPLORE_DAILY_LIMIT_PER_CAT: 1,
    EXPLORE_RARE_BASE_CHANCE: 0.10,
    EXPLORE_RARE_PITY_STEP: 0.08,   // 每次沒出稀有食材，保底機率 +8%
    FURNITURE_REPEAT_COST_GROWTH: 0.6, // 重複買同家具，每多持有 1 件價格 +60%
    EQUIP_LEVEL_RANK_GATES: ['C', 'C', 'B', 'A', 'S'] // 升到 Lv.2/3/4/5 需要的店鋪等級
  },

  CHAPTERS: [
    { id: 1, name: '開店',     fromDay: 1,  toDay: 25,  desc: '學食譜、迎接第一批貓、基本家具' },
    { id: 2, name: '小有名氣', fromDay: 26, toDay: 50,  desc: '風格套裝、特殊客人、第一次擴建（後續階段）' },
    { id: 3, name: '名店之路', fromDay: 51, toDay: 75,  desc: '大型比賽、擴建工程、稀有貓與食譜熟練度（後續階段）' },
    { id: 4, name: '小鎮第一', fromDay: 76, toDay: 100, desc: '衝 S 級、第 100 天祭典總決賽（後續階段）' }
  ],

  // 店鋪等級：Phase 1 只用已存在的條件（累積人氣＋招待人數）；
  // styleSets / contestWins 欄位先保留，Phase 2/3 系統上線後再啟用，不先擋等級。
  RANKS: [
    { id: 'C', name: 'C 級 · 小小咖啡館', minRep: 0,     minServed: 0,    styleSets: 0, contestWins: 0,
      wageScale: 1.0,  utilityScale: 1.0,
      unlocks: ['基本經營', '小型宣傳', '第一批常客'] },
    { id: 'B', name: 'B 級 · 街坊名店',   minRep: 1500,  minServed: 300,  styleSets: 1, contestWins: 0,
      wageScale: 1.15, utilityScale: 1.2,
      unlocks: ['中型宣傳', '第二批常客', '設備可升 Lv.3'] },
    { id: 'A', name: 'A 級 · 小鎮人氣店', minRep: 4000,  minServed: 800,  styleSets: 2, contestWins: 1,
      wageScale: 1.35, utilityScale: 1.45,
      unlocks: ['大型宣傳', '美食家邀請', '第三批常客', '設備可升 Lv.4'] },
    { id: 'S', name: 'S 級 · 傳說中的店', minRep: 12000, minServed: 1800, styleSets: 3, contestWins: 1,
      wageScale: 1.6,  utilityScale: 1.75,
      unlocks: ['設備可升 Lv.5', '祭典總決賽資格（Phase 4）'] }
  ],

  PROMOTIONS: [
    { id: 'small',  name: '小型宣傳', emoji: '📣', cost: 2000,  repGain: 40,  minRank: 'C', cooldownDays: 7,
      desc: '在小鎮佈告欄貼海報，累積人氣 +40。' },
    { id: 'medium', name: '中型宣傳', emoji: '📰', cost: 5000,  repGain: 100, minRank: 'B', cooldownDays: 7,
      desc: '地方小報專訪，累積人氣 +100。B 級解鎖。' },
    { id: 'large',  name: '大型宣傳', emoji: '📺', cost: 12000, repGain: 220, minRank: 'A', cooldownDays: 7,
      desc: '美食節目採訪，累積人氣 +220。A 級解鎖。' }
  ],
  // 同一週內連續辦宣傳（不同規模也算）效果遞減，防止買人氣
  PROMOTION_DIMINISHING: [1, 0.7, 0.5],

  // 口碑點消耗（Phase 1 先開兩個小用途；比賽報名／限定套裝資格待 Phase 2/3）
  REPUTATION_SPEND: [
    { id: 'cat_party', name: '貓咪同樂會', emoji: '🎉', cost: 50, minRank: 'C', cooldownDays: 3,
      desc: '全體貓咪心情 +20、體力 +20。' },
    { id: 'gourmet', name: '邀請美食家', emoji: '🍽️', cost: 100, minRank: 'A', cooldownDays: 7,
      desc: '美食家來店寫專欄，累積人氣 +80。A 級解鎖。' }
  ],
  REPUTATION_SPEND_EFFECTS: {
    cat_party: { mood: 20, stamina: 20 },
    gourmet: { repGain: 80 }
  },

  JOBS: [
    { id: 'barista',  name: '咖啡師',   emoji: '☕', desc: '在吧台煮咖啡、出餐。技能屬於咖啡師的貓在此職務才發揮被動技能。' },
    { id: 'host',     name: '外場迎賓', emoji: '🛎️', desc: '招呼客人：來客速度、小費率與人氣獲取提升。' },
    { id: 'healer',   name: '療癒陪伴', emoji: '💕', desc: '陪客人與同伴：全體貓咪心情／體力回復，小費率小幅提升。' },
    { id: 'explorer', name: '探索待命', emoji: '🎒', desc: '待命出發探索食材（出發後不能顧店，每貓每天限 1 趟）。' },
    { id: 'rest',     name: '休息',     emoji: '💤', desc: '快速回復體力與心情；日薪為全薪 85%，是體力管理不是省錢招。' }
  ],
  JOB_LEVEL_THRESHOLDS: [0, 100, 250, 500, 900], // 職務經驗累積門檻 → 職務 Lv.1–5，每級效果 +10%
  JOB_EFFECTS: {
    host:   { guestRatePerCat: 0.08, tipRatePerCat: 0.015, repPerCat: 0.05 },
    healer: { tipRatePerCat: 0.008, moodRegenPerCat: 0.35, staminaRegenPerCat: 0.25 }
  },

  SHOP_THEMES: [
    {
      id: 'wood_warm',
      name: '暖陽原木和風',
      emoji: '☀️',
      cost: 0,
      tags: ['和風', '原木'],
      effect: { tipRate: 0.01 },
      effectLabel: '小費率 +1 個百分點',
      desc: '溫暖奶油白牆與蜂蜜橡木地板，陽光從拱窗斜灑進來。',
      palette: {
        wallTop: '#f6ead4', wallBot: '#eed9b7', wainscot: '#b88252', wainscotDark: '#8c5d36',
        floorA: '#dfb582', floorB: '#d6a974', floorLine: '#be8e58',
        counterTop: '#c48a54', counterFront: '#9b6639', counterTrim: '#e8c494',
        skyTop: '#9fd8f5', skyBot: '#e3f5ff', sun: '#fff2a6', lightBeam: 'rgba(255,240,185,0.22)'
      }
    },
    {
      id: 'sakura_kyoto',
      name: '京都春櫻茶屋',
      emoji: '🌸',
      cost: 400,
      tags: ['和風', '櫻花'],
      effect: { repMult: 0.05 },
      effectLabel: '人氣獲取 +5%',
      desc: '粉嫩和紙牆面搭深胡桃木，窗外櫻花瓣隨微風飄落。',
      palette: {
        wallTop: '#fbe7eb', wallBot: '#f5d2da', wainscot: '#8a5a4e', wainscotDark: '#633c34',
        floorA: '#e4c2a2', floorB: '#d9b594', floorLine: '#be9878',
        counterTop: '#a66b5c', counterFront: '#7d4c40', counterTrim: '#f2ccd2',
        skyTop: '#f5c2d1', skyBot: '#fff0f4', sun: '#fff5c4', lightBeam: 'rgba(255,214,228,0.22)'
      }
    },
    {
      id: 'cream_bakery',
      name: '歐風奶油甜點吧',
      emoji: '🧁',
      cost: 700,
      tags: ['甜點', '法式'],
      effect: { dessertMult: 0.04 },
      effectLabel: '甜點售價 +4%',
      desc: '薄荷奶油配色與格紋木地板，甜美清新的午茶氛圍。',
      palette: {
        wallTop: '#fff7e6', wallBot: '#f5ecd4', wainscot: '#8db39b', wainscotDark: '#668c74',
        floorA: '#ecd4b0', floorB: '#e3c79e', floorLine: '#cba97e',
        counterTop: '#9dc2aa', counterFront: '#739981', counterTrim: '#fff3d6',
        skyTop: '#a8e0e8', skyBot: '#eafaff', sun: '#fff4a8', lightBeam: 'rgba(255,248,205,0.22)'
      }
    },
    {
      id: 'midnight_jazz',
      name: '深夜爵士咖啡館',
      emoji: '🌙',
      cost: 1200,
      tags: ['爵士', '深夜'],
      effect: { tipRate: 0.03 },
      effectLabel: '小費率 +3 個百分點',
      desc: '沉穩深胡桃木與星空窗景，暖黃吊燈下享受微醺夜色。',
      palette: {
        wallTop: '#4c3b36', wallBot: '#3d2e2a', wainscot: '#6b4731', wainscotDark: '#472d1e',
        floorA: '#8c6244', floorB: '#7f563a', floorLine: '#634029',
        counterTop: '#8f5d38', counterFront: '#5e3a21', counterTrim: '#d9a86c',
        skyTop: '#1d2742', skyBot: '#324269', sun: '#ffe999', lightBeam: 'rgba(255,212,128,0.16)'
      }
    }
  ],

  CAT_HATS: [
    { id: 'none',    name: '原味萌臉',   emoji: '🐾', cost: 0,   tags: [],           effect: {},                     effectLabel: '純外觀' },
    { id: 'chef',    name: '小廚師帽',   emoji: '👨‍🍳', cost: 0,   tags: ['料理'],     effect: { speedMult: 0.02 },   effectLabel: '咖啡師出餐速度 +2%' },
    { id: 'beret',   name: '日系貝雷帽', emoji: '🎨', cost: 150, tags: ['文青'],     effect: { tipRate: 0.005 },    effectLabel: '小費率 +0.5 個百分點' },
    { id: 'ribbon',  name: '粉嫩蝴蝶結', emoji: '🎀', cost: 180, tags: ['可愛'],     effect: { moodRegen: 0.05 },   effectLabel: '貓咪心情回復 +5%' },
    { id: 'sakura',  name: '春櫻髮飾',   emoji: '🌸', cost: 240, tags: ['和風', '櫻花'], effect: { repMult: 0.02 }, effectLabel: '人氣獲取 +2%' },
    { id: 'santa',   name: '聖誕帽',     emoji: '🎅', cost: 300, tags: ['節慶'],     effect: { tipRate: 0.008 },    effectLabel: '小費率 +0.8 個百分點' },
    { id: 'orange',  name: '頭頂小橘子', emoji: '🍊', cost: 420, tags: ['可愛', '鄉村'], effect: { exploreBonus: 0.05 }, effectLabel: '探索收穫 +5%' }
  ],

  INGREDIENTS: {
    coffee_bean: { id: 'coffee_bean', name: '烘焙咖啡豆', emoji: '🫘', rarity: 'common' },
    milk:        { id: 'milk',        name: '北海道鮮奶', emoji: '🥛', rarity: 'common' },
    cream:       { id: 'cream',       name: '柔滑鮮奶油', emoji: '🍦', rarity: 'common' },
    strawberry:  { id: 'strawberry',  name: '完熟草莓',   emoji: '🍓', rarity: 'uncommon' },
    chestnut:    { id: 'chestnut',    name: '糖漬栗子',   emoji: '🌰', rarity: 'uncommon' },
    matcha:      { id: 'matcha',      name: '宇治抹茶粉', emoji: '🍵', rarity: 'uncommon' },
    cocoa:       { id: 'cocoa',       name: '苦甜可可',   emoji: '🍫', rarity: 'uncommon' },
    vanilla:     { id: 'vanilla',     name: '香草豆莢',   emoji: '🌼', rarity: 'rare' },
    caramel:     { id: 'caramel',     name: '焦糖海鹽',   emoji: '🍯', rarity: 'rare' },
    honey:       { id: 'honey',       name: '貓薄荷花蜜', emoji: '✨', rarity: 'rare' }
  },

  RECIPES: [
    {
      id: 'americano',
      name: '手沖美式',
      emoji: '☕',
      sprite: 'assets/sprites/dish_americano.png',
      category: 'coffee',
      price: 28,
      ingredientCost: 10,
      pantryDiscountIng: 'coffee_bean',
      rep: 2,
      brewTime: 3.0,
      unlockedByDefault: true,

      minRep: 0,
      tags: ['咖啡','經典'],
      desc: '溫潤中深焙，梨梨一十六的招牌起點。',
      unlockCost: { coins: 0, ingredients: {} }
    },
    {
      id: 'latte',
      name: '貓掌拿鐵',
      emoji: '🐾',
      sprite: 'assets/sprites/dish_latte.png',
      category: 'coffee',
      price: 44,
      ingredientCost: 16,
      pantryDiscountIng: 'milk',
      rep: 2,
      brewTime: 3.6,
      unlockedByDefault: true,

      minRep: 0,
      tags: ['咖啡','可愛'],
      desc: '綿密奶泡畫上軟萌肉球拉花，人見人愛。',
      unlockCost: { coins: 0, ingredients: {} }
    },
    {
      id: 'strawberry_latte',
      name: '草莓歐蕾',
      emoji: '🍓',
      sprite: 'assets/sprites/dish_strawberry_latte.png',
      category: 'coffee',
      price: 74,
      ingredientCost: 28,
      pantryDiscountIng: 'strawberry',
      rep: 3,
      brewTime: 3.9,
      unlockedByDefault: false,

      minRep: 80,
      tags: ['咖啡','草莓','甜點'],
      desc: '手煮完熟草莓果醬拌入鮮奶，酸甜粉嫩。',
      unlockCost: { coins: 150, ingredients: { strawberry: 2, milk: 2 } }
    },
    {
      id: 'matcha_latte',
      name: '宇治抹茶歐蕾',
      emoji: '🍵',
      sprite: 'assets/sprites/dish_matcha_latte.png',
      category: 'coffee',
      price: 92,
      ingredientCost: 35,
      pantryDiscountIng: 'matcha',
      rep: 3,
      brewTime: 4.1,
      unlockedByDefault: false,

      minRep: 220,
      tags: ['咖啡','和風','抹茶'],
      desc: '茶筅手刷京都抹茶，回甘濃郁。',
      unlockCost: { coins: 300, ingredients: { matcha: 2, milk: 2 } }
    },
    {
      id: 'caramel_macchiato',
      name: '海鹽焦糖瑪奇朵',
      emoji: '🍮',
      sprite: 'assets/sprites/dish_caramel_macchiato.png',
      category: 'coffee',
      price: 118,
      ingredientCost: 45,
      pantryDiscountIng: 'caramel',
      rep: 4,
      brewTime: 4.4,
      unlockedByDefault: false,

      minRep: 500,
      tags: ['咖啡','焦糖'],
      desc: '微鹹焦糖與香草交織的療癒香氣。',
      unlockCost: { coins: 600, ingredients: { caramel: 2, vanilla: 1, coffee_bean: 2 } }
    },
    {
      id: 'cat_pancake',
      name: '舒芙蕾貓掌鬆餅',
      emoji: '🥞',
      sprite: 'assets/sprites/dish_cat_pancake.png',
      category: 'dessert',
      price: 155,
      ingredientCost: 60,
      pantryDiscountIng: 'cream',
      rep: 5,
      brewTime: 4.8,
      unlockedByDefault: false,

      minRep: 1000,
      tags: ['甜點','可愛'],
      desc: '雲朵般蓬鬆，淋上貓薄荷花蜜與鮮奶油。',
      unlockCost: { coins: 1000, ingredients: { cream: 3, honey: 1, milk: 2 } }
    },
    {
      id: 'mont_blanc',
      name: '和風栗子蒙布朗',
      emoji: '🌰',
      sprite: 'assets/sprites/dish_mont_blanc.png',
      category: 'dessert',
      price: 195,
      ingredientCost: 75,
      pantryDiscountIng: 'chestnut',
      rep: 6,
      brewTime: 5.2,
      unlockedByDefault: false,

      minRep: 1800,
      tags: ['甜點','和風','栗子'],
      desc: '秋季限定的溫柔栗子泥，入口即化。',
      unlockCost: { coins: 1600, ingredients: { chestnut: 3, cream: 2, vanilla: 2 } }
    },
    {
      id: 'tiramisu',
      name: '深夜微醺提拉米蘇',
      emoji: '🍰',
      sprite: 'assets/sprites/dish_tiramisu.png',
      category: 'dessert',
      price: 245,
      ingredientCost: 95,
      pantryDiscountIng: 'cocoa',
      rep: 7,
      brewTime: 5.5,
      unlockedByDefault: false,

      minRep: 3000,
      tags: ['甜點','深夜','咖啡'],
      desc: '濃縮咖啡浸潤手指餅乾，灑上苦甜可可粉。',
      unlockCost: { coins: 2400, ingredients: { cocoa: 3, cream: 3, coffee_bean: 3 } }
    },
    {
      id: 'sakura_parfait',
      name: '梨梨特調花蜜聖代',
      emoji: '🍨',
      sprite: 'assets/sprites/dish_sakura_parfait.png',
      category: 'dessert',
      price: 330,
      ingredientCost: 130,
      pantryDiscountIng: 'honey',
      rep: 9,
      brewTime: 6.0,
      unlockedByDefault: false,

      minRep: 5000,
      tags: ['甜點','櫻花','招牌'],
      desc: '集結店內所有人氣食材的夢幻招牌聖代！',
      unlockCost: { coins: 3600, ingredients: { honey: 3, strawberry: 3, matcha: 2, caramel: 2 } }
    }
  ],

  CAT_TEMPLATES: [
    {
      id: 'yuzu',
      name: '柚子',
      breed: '暖橘虎斑',
      sprite: 'assets/sprites/cat_yuzu.png',
      coat: '#e9a45c',
      accent: '#c97b36',
      belly: '#fff5e4',
      earInner: '#f4b6b6',
      apron: '#7a9e7e',
      personality: '溫柔愛撒嬌的元老店長',
      quote: '「今天的豆子烘得剛剛好喵～」',
      skillJob: 'barista',
      skillName: '暖心拉花',
      skillDesc: '擔任對應職務時所有餐點售價 +12%',
      skillEffect: { type: 'priceBonus', value: 0.12 },
      baseStats: { craft: 6, speed: 6, explore: 5 },
      hireCost: 0,
      dailyWage: 18,
      wagePerLevel: 5,
      minRep: 0,
      starter: true
    },
    {
      id: 'mochi',
      name: '麻糬',
      breed: '軟綿三花',
      sprite: 'assets/sprites/cat_mochi.png',
      coat: '#fff8ee',
      accent: '#e28d4b',
      patch2: '#4c403a',
      belly: '#ffffff',
      earInner: '#f5b8bc',
      apron: '#d98a7c',
      personality: '手腳俐落的元氣學徒',
      quote: '「客人久等了，熱騰騰的來囉！」',
      skillJob: 'barista',
      skillName: '輕快肉球',
      skillDesc: '擔任對應職務時出餐速度 +16%',
      skillEffect: { type: 'speedBonus', value: 0.16 },
      baseStats: { craft: 5, speed: 8, explore: 5 },
      hireCost: 90,
      dailyWage: 30,
      wagePerLevel: 7,
      minRep: 40
    },
    {
      id: 'kuro',
      name: '黑糖',
      breed: '優雅賓士',
      sprite: 'assets/sprites/cat_kuro.png',
      coat: '#3d3735',
      accent: '#272220',
      belly: '#fffaf3',
      earInner: '#d89a9e',
      apron: '#c79b5b',
      personality: '熱愛出門散步的探險家',
      quote: '「森林裡的香味我最清楚了喵。」',
      skillJob: 'explorer',
      skillName: '尋寶雷達',
      skillDesc: '外出探險時食材收穫 +30%',
      skillEffect: { type: 'exploreBonus', value: 0.30 },
      baseStats: { craft: 5, speed: 6, explore: 9 },
      hireCost: 250,
      dailyWage: 45,
      wagePerLevel: 8,
      minRep: 150
    },
    {
      id: 'matcha_cat',
      name: '小茶',
      breed: '銀虎斑美短',
      sprite: 'assets/sprites/cat_matcha_cat.png',
      coat: '#c4c2be',
      accent: '#7c7b78',
      belly: '#f7f5f0',
      earInner: '#eab3b7',
      apron: '#6b8e6e',
      personality: '講究水溫的職人貓咪',
      quote: '「92 度的手沖才是靈魂所在。」',
      skillJob: 'barista',
      skillName: '職人手沖',
      skillDesc: '擔任對應職務時極品特調機率 +12%',
      skillEffect: { type: 'critBonus', value: 0.12 },
      baseStats: { craft: 9, speed: 6, explore: 6 },
      hireCost: 500,
      dailyWage: 65,
      wagePerLevel: 10,
      minRep: 350
    },
    {
      id: 'kinako',
      name: '黃豆粉',
      breed: '奶油暹羅',
      sprite: 'assets/sprites/cat_kinako.png',
      coat: '#f3e5cc',
      accent: '#6f5543',
      belly: '#fdf7ec',
      earInner: '#d9a49c',
      apron: '#b57863',
      personality: '最會跟客人眨眼討小費',
      quote: '「多坐一會兒嘛，今天有新甜點喔～」',
      skillJob: 'host',
      skillName: '招牌迎賓',
      skillDesc: '擔任對應職務時客人小費 +22%',
      skillEffect: { type: 'tipBonus', value: 0.22 },
      baseStats: { craft: 7, speed: 7, explore: 7 },
      hireCost: 850,
      dailyWage: 85,
      wagePerLevel: 12,
      minRep: 700
    },
    {
      id: 'yuki',
      name: '雪見',
      breed: '毛絨布偶',
      sprite: 'assets/sprites/cat_yuki.png',
      coat: '#f7f3ee',
      accent: '#9c8c7e',
      belly: '#ffffff',
      earInner: '#f4bec2',
      apron: '#849eb0',
      personality: '散發療癒氣場的雲朵貓',
      quote: '「深呼吸～慢慢喝杯咖啡吧喵。」',
      skillJob: 'healer',
      skillName: '治癒氣場',
      skillDesc: '療癒陪伴時全體貓咪體力消耗減少 20%',
      skillEffect: { type: 'staminaSave', value: 0.20 },
      baseStats: { craft: 8, speed: 7, explore: 8 },
      hireCost: 1300,
      dailyWage: 110,
      wagePerLevel: 14,
      minRep: 1200
    },
    {
      id: 'azuki',
      name: '紅豆',
      breed: '焦糖玳瑁',
      sprite: 'assets/sprites/cat_azuki.png',
      coat: '#7a523e',
      accent: '#d89248',
      patch2: '#3b2b25',
      belly: '#f0dcc7',
      earInner: '#df9c9c',
      apron: '#c97a82',
      personality: '偷吃鮮奶油被抓包的甜點師',
      quote: '「這不是偷吃，是在幫店長試味道！」',
      skillJob: 'barista',
      skillName: '甜點達人',
      skillDesc: '擔任對應職務時甜點類售價 +25%',
      skillEffect: { type: 'dessertBonus', value: 0.25 },
      baseStats: { craft: 10, speed: 7, explore: 8 },
      hireCost: 1900,
      dailyWage: 140,
      wagePerLevel: 16,
      minRep: 2000
    },
    {
      id: 'milo',
      name: '灰灰',
      breed: '英國短毛藍貓',
      sprite: 'assets/sprites/cat_milo.png',
      coat: '#8996a6',
      accent: '#5d6978',
      belly: '#fff5e4',
      earInner: '#e6b2b8',
      apron: '#f2d074',
      personality: '圓臉穩重的金牌咖啡品鑑師',
      quote: '「這杯香氣層次很到位喵。」',
      skillJob: 'barista',
      skillName: '金牌品鑑',
      skillDesc: '擔任對應職務時所有餐點售價 +18%',
      skillEffect: { type: 'priceBonus', value: 0.18 },
      baseStats: { craft: 9, speed: 8, explore: 8 },
      hireCost: 2600,
      dailyWage: 170,
      wagePerLevel: 18,
      minRep: 3200
    }
  ],

  SNACKS: [
    { id: 'niboshi',     name: '小魚乾',       emoji: '🐟', cost: 16, stamina: 38, mood: 10, exp: 20, buffMult: 1.15, buffDays: 1, desc: '體力 +38、心情 +10、經驗 +20；技能效果 +15%（1 天）。' },
    { id: 'churu',       name: '鮪魚肉泥條',   emoji: '🍣', cost: 42, stamina: 72, mood: 22, exp: 48, buffMult: 1.30, buffDays: 1, desc: '體力 +72、心情 +22、經驗 +48；技能效果 +30%（1 天）。' },
    { id: 'catnip_cake', name: '貓薄荷奶油杯', emoji: '🧁', cost: 95, stamina: 100, mood: 40, exp: 115, buffMult: 1.50, buffDays: 2, desc: '體力 +100、心情 +40、經驗 +115；技能效果 +50%（2 天）。' }
  ],

  EXPLORE_MAPS: [
    {
      id: 'farm',
      name: '晨露牧場',
      emoji: '🐄',
      duration: 30,
      staminaCost: 25,
      minRep: 0,
      desc: '微風吹過草地，能帶回新鮮牛奶、奶油與咖啡豆。',
      rewards: [
        { id: 'milk', weight: 45, min: 1, max: 3 },
        { id: 'cream', weight: 30, min: 1, max: 2 },
        { id: 'coffee_bean', weight: 25, min: 1, max: 3 }
      ],
      coinRange: [4, 10]
    },
    {
      id: 'orchard',
      name: '森林果園',
      emoji: '🍓',
      duration: 45,
      staminaCost: 30,
      minRep: 80,
      desc: '陽光灑落的秘密果園，盛產草莓與糖漬栗子。',
      rewards: [
        { id: 'strawberry', weight: 45, min: 1, max: 3 },
        { id: 'chestnut', weight: 35, min: 1, max: 2 },
        { id: 'milk', weight: 20, min: 1, max: 2 }
      ],
      coinRange: [8, 16]
    },
    {
      id: 'teahill',
      name: '茶香山丘',
      emoji: '🍵',
      duration: 60,
      staminaCost: 36,
      minRep: 250,
      desc: '雲霧繚繞的京都風茶園，能採到宇治抹茶與可可。',
      rewards: [
        { id: 'matcha', weight: 45, min: 1, max: 3 },
        { id: 'cocoa', weight: 35, min: 1, max: 2 },
        { id: 'coffee_bean', weight: 20, min: 2, max: 3 }
      ],
      coinRange: [12, 24]
    },
    {
      id: 'harbor',
      name: '海風香料市集',
      emoji: '⛵',
      duration: 75,
      staminaCost: 42,
      minRep: 600,
      desc: '異國商船停靠的小港，專賣香草豆莢與海鹽焦糖。',
      rewards: [
        { id: 'vanilla', weight: 40, min: 1, max: 2 },
        { id: 'caramel', weight: 40, min: 1, max: 2 },
        { id: 'cocoa', weight: 20, min: 1, max: 3 }
      ],
      coinRange: [18, 36]
    },
    {
      id: 'garden',
      name: '星光秘密花園',
      emoji: '🌙',
      duration: 90,
      staminaCost: 50,
      minRep: 1200,
      desc: '只有貓咪知道入口的夢幻花田，蘊藏珍貴貓薄荷花蜜。',
      rewards: [
        { id: 'honey', weight: 45, min: 1, max: 2 },
        { id: 'strawberry', weight: 25, min: 2, max: 3 },
        { id: 'matcha', weight: 15, min: 1, max: 2 },
        { id: 'vanilla', weight: 15, min: 1, max: 2 }
      ],
      coinRange: [26, 52]
    }
  ],

  EQUIPMENT: [
    {
      id: 'espresso',
      name: '復古義式咖啡機',
      emoji: '⚙️',
      maxLevel: 5,
      baseCost: 120,
      costScale: 2.0,
      desc: '每升 1 級，全店出餐速度 +15%',
      effectLabel: (lv) => `出餐速度 +${(lv - 1) * 15}%`
    },
    {
      id: 'grinder',
      name: '手搖慢焙磨豆機',
      emoji: '☕',
      maxLevel: 5,
      baseCost: 150,
      costScale: 2.0,
      desc: '每升 1 級，全品項售價 +14%',
      effectLabel: (lv) => `餐點售價 +${(lv - 1) * 14}%`
    },
    {
      id: 'pastry_case',
      name: '木質玻璃點心櫃',
      emoji: '🧁',
      maxLevel: 5,
      baseCost: 180,
      costScale: 2.0,
      desc: '每升 1 級，極品特調機率 +5%、小費 +10%',
      effectLabel: (lv) => `特調 +${(lv - 1) * 5}% / 小費 +${(lv - 1) * 10}%`
    },
    {
      id: 'signboard',
      name: '手寫黑板立牌',
      emoji: '🪧',
      maxLevel: 5,
      baseCost: 140,
      costScale: 2.0,
      desc: '每升 1 級，來客速度 +15%、人氣獲取 +12%',
      effectLabel: (lv) => `來客 +${(lv - 1) * 15}% / 人氣 +${(lv - 1) * 12}%`
    }
  ],

  FURNITURE_CATALOG: [
    {
      id: 'wood_table',
      name: '溫潤原木桌椅',
      emoji: '🪑',
      sprite: 'assets/sprites/furn_wood_table.png',
      category: 'seat',
      zone: 'dining',
      isSeat: true,
      cost: 70,
      maxOwn: 6,
      comfort: 5,
      tags: ['原木','鄉村'],
      desc: '增加 1 組客人座位，舒適度 +5。'
    },
    {
      id: 'window_table',
      name: '日系雙人卡座',
      emoji: '🛋️',
      sprite: 'assets/sprites/furn_window_table.png',
      category: 'seat',
      zone: 'dining',
      isSeat: true,
      cost: 170,
      maxOwn: 4,
      comfort: 10,
      tipBonus: 0.04,
      tags: ['原木','窗邊'],
      desc: '增加 1 組高級座位，舒適度 +10、小費 +4%。'
    },
    {
      id: 'plant_monstera',
      name: '龜背芋植栽',
      emoji: '🪴',
      sprite: 'assets/sprites/furn_plant_monstera.png',
      category: 'decor',
      zone: 'wall',
      isSeat: false,
      cost: 55,
      maxOwn: 5,
      comfort: 6,
      tags: ['森林','綠意'],
      desc: '為店內增添綠意，舒適度 +6。'
    },
    {
      id: 'rug_cream',
      name: '奶油編織地毯',
      emoji: '🧶',
      sprite: 'assets/sprites/furn_rug_cream.png',
      category: 'decor',
      zone: 'floor',
      isSeat: false,
      cost: 80,
      maxOwn: 4,
      comfort: 7,
      tags: ['鄉村','柔軟'],
      desc: '柔軟腳感與日系氛圍，舒適度 +7。'
    },
    {
      id: 'warm_lamp',
      name: '昭和暖黃立燈',
      emoji: '🛋️',
      iconText: '💡',
      sprite: 'assets/sprites/furn_warm_lamp.png',
      category: 'decor',
      zone: 'wall',
      isSeat: false,
      cost: 115,
      maxOwn: 4,
      comfort: 9,
      tipBonus: 0.05,
      tags: ['昭和','暖光'],
      desc: '柔和燈光讓客人更放鬆，舒適度 +9、小費 +5%。'
    },
    {
      id: 'cat_tower',
      name: '原木貓跳台',
      emoji: '🏰',
      sprite: 'assets/sprites/furn_cat_tower.png',
      category: 'decor',
      zone: 'wall',
      isSeat: false,
      cost: 135,
      maxOwn: 3,
      comfort: 12,
      moodBonus: 0.12,
      tags: ['貓咪','原木'],
      desc: '貓咪最愛的秘密基地！舒適度 +12、減緩心情下降。'
    },
    {
      id: 'cat_bed',
      name: '藤編貓窩籃',
      emoji: '🧺',
      sprite: 'assets/sprites/furn_cat_bed.png',
      category: 'decor',
      zone: 'floor',
      isSeat: false,
      cost: 125,
      maxOwn: 3,
      comfort: 10,
      moodBonus: 0.10,
      tags: ['貓咪','鄉村'],
      desc: '曬太陽打盹專用，舒適度 +10、貓咪恢復更快。'
    },
    {
      id: 'sakura_vase',
      name: '櫻花陶藝花瓶',
      emoji: '🌸',
      category: 'decor',
      zone: 'wall',
      isSeat: false,
      cost: 165,
      maxOwn: 3,
      comfort: 12,
      repBonus: 0.06,
      tags: ['和風','櫻花'],
      desc: '季節感滿分的和風花藝，舒適度 +12、人氣 +6%。'
    },
    {
      id: 'bookshelf',
      name: '文青繪本書櫃',
      emoji: '📚',
      sprite: 'assets/sprites/furn_bookshelf.png',
      category: 'decor',
      zone: 'wall',
      isSeat: false,
      cost: 210,
      maxOwn: 2,
      comfort: 15,
      repBonus: 0.08,
      tags: ['文青','和風'],
      desc: '擺滿咖啡雜誌與貓咪繪本，舒適度 +15、人氣 +8%。'
    },
    {
      id: 'record_player',
      name: '復古黑膠唱機',
      emoji: '📻',
      category: 'decor',
      zone: 'wall',
      isSeat: false,
      cost: 270,
      maxOwn: 2,
      comfort: 18,
      tipBonus: 0.08,
      tags: ['爵士','復古'],
      minRank: 'B',
      desc: '流淌輕柔爵士樂，舒適度 +18、小費 +8%。'
    },
    {
      id: 'maneki_neko',
      name: '和風招財貓架',
      emoji: '🐱',
      category: 'decor',
      zone: 'wall',
      isSeat: false,
      cost: 340,
      maxOwn: 2,
      comfort: 16,
      priceBonus: 0.08,
      tags: ['和風','招財'],
      minRank: 'B',
      desc: '帶來滿滿好運！舒適度 +16、餐點售價 +8%。'
    }
  ],

  GUEST_TYPES: [
    {
      id: 'office_lady',
      name: '上班族小美',
      sprite: 'assets/sprites/guest_office_lady.png',
      tipMult: 1.0,
      minRep: 0,
      minRank: 'C',
      unlockDesc: '開店常客（C 級）'
    },
    {
      id: 'photographer',
      name: '眼鏡文青阿哲',
      sprite: 'assets/sprites/guest_photographer.png',
      tipMult: 1.1,
      minRep: 0,
      minRank: 'C',
      unlockDesc: '開店常客（C 級）'
    },
    {
      id: 'student_rina',
      name: '甜點女孩莉娜',
      sprite: 'assets/sprites/guest_student_rina.png',
      tipMult: 1.25,
      minRep: 800,
      minRank: 'B',
      unlockRecipe: 'strawberry_latte',
      unlockDesc: 'B 級且累積人氣達 800（或先解鎖草莓歐蕾）'
    },
    {
      id: 'grandma',
      name: '散步的慈祥奶奶',
      sprite: 'assets/sprites/guest_grandma.png',
      tipMult: 1.4,
      minRep: 2500,
      minRank: 'A',
      unlockRecipe: 'matcha_latte',
      unlockDesc: 'A 級且累積人氣達 2,500（或先解鎖宇治抹茶歐蕾）'
    },
    {
      id: 'student_boy',
      name: '高中生小翔',
      sprite: 'assets/sprites/guest_student_boy.png',
      tipMult: 1.15,
      minRep: 350,
      minRank: 'C',
      unlockDesc: '累積人氣達 350，放學後來坐坐'
    },
    {
      id: 'artist',
      name: '畫家小姐姐',
      sprite: 'assets/sprites/guest_artist.png',
      tipMult: 1.35,
      minRep: 1500,
      minRank: 'B',
      unlockDesc: 'B 級來店寫生'
    },
    {
      id: 'gentleman',
      name: '外國旅人紳士',
      sprite: 'assets/sprites/guest_gentleman.png',
      tipMult: 1.5,
      minRep: 4000,
      minRank: 'A',
      unlockDesc: 'A 級慕名而來'
    },
    {
      id: 'little_girl',
      name: '可愛小妹妹',
      sprite: 'assets/sprites/guest_little_girl.png',
      tipMult: 1.2,
      minRep: 120,
      minRank: 'C',
      unlockDesc: '累積人氣達 120 抱著小熊來玩'
    }
  ]
};
