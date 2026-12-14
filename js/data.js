/* =========================================================
   梨梨一十六 貓咪咖啡館 — 遊戲資料庫 (data.js)
   ========================================================= */

window.GAME_DATA = {
  DEFAULT_SHOP_NAME: '梨梨一十六',
  GRID_COLS: 5,
  GRID_ROWS: 3,

  ECONOMY: {
    REST_WAGE_RATIO: 0.3,
    BASE_UTILITY_COST: 25,
    EQUIP_UTILITY_PER_LEVEL: 10,
    PANTRY_COST_DISCOUNT: 0.5
  },

  SHOP_THEMES: [
    {
      id: 'wood_warm',
      name: '暖陽原木和風',
      emoji: '☀️',
      cost: 0,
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
      cost: 140,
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
      cost: 220,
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
      cost: 320,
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
    { id: 'none',    name: '原味萌臉', emoji: '🐾', cost: 0 },
    { id: 'chef',    name: '小廚師帽', emoji: '👨‍🍳', cost: 0 },
    { id: 'beret',   name: '日系貝雷帽', emoji: '🎨', cost: 45 },
    { id: 'ribbon',  name: '粉嫩蝴蝶結', emoji: '🎀', cost: 55 },
    { id: 'sakura',  name: '春櫻髮飾', emoji: '🌸', cost: 70 },
    { id: 'santa',   name: '聖誕帽',   emoji: '🎅', cost: 85 },
    { id: 'orange',  name: '頭頂小橘子', emoji: '🍊', cost: 110 }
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
      rep: 3,
      brewTime: 3.6,
      unlockedByDefault: true,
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
      rep: 5,
      brewTime: 3.9,
      unlockedByDefault: false,
      desc: '手煮完熟草莓果醬拌入鮮奶，酸甜粉嫩。',
      unlockCost: { coins: 85, ingredients: { strawberry: 2, milk: 2 } }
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
      rep: 6,
      brewTime: 4.1,
      unlockedByDefault: false,
      desc: '茶筅手刷京都抹茶，回甘濃郁。',
      unlockCost: { coins: 140, ingredients: { matcha: 2, milk: 2 } }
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
      rep: 8,
      brewTime: 4.4,
      unlockedByDefault: false,
      desc: '微鹹焦糖與香草交織的療癒香氣。',
      unlockCost: { coins: 210, ingredients: { caramel: 2, vanilla: 1, coffee_bean: 2 } }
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
      rep: 10,
      brewTime: 4.8,
      unlockedByDefault: false,
      desc: '雲朵般蓬鬆，淋上貓薄荷花蜜與鮮奶油。',
      unlockCost: { coins: 300, ingredients: { cream: 3, honey: 1, milk: 2 } }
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
      rep: 13,
      brewTime: 5.2,
      unlockedByDefault: false,
      desc: '秋季限定的溫柔栗子泥，入口即化。',
      unlockCost: { coins: 420, ingredients: { chestnut: 3, cream: 2, vanilla: 2 } }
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
      rep: 16,
      brewTime: 5.5,
      unlockedByDefault: false,
      desc: '濃縮咖啡浸潤手指餅乾，灑上苦甜可可粉。',
      unlockCost: { coins: 580, ingredients: { cocoa: 3, cream: 3, coffee_bean: 3 } }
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
      rep: 22,
      brewTime: 6.0,
      unlockedByDefault: false,
      desc: '集結店內所有人氣食材的夢幻招牌聖代！',
      unlockCost: { coins: 820, ingredients: { honey: 3, strawberry: 3, matcha: 2, caramel: 2 } }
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
      skillName: '暖心拉花',
      skillDesc: '顧店時所有餐點售價 +12%',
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
      skillName: '輕快肉球',
      skillDesc: '顧店時出餐速度 +16%',
      skillEffect: { type: 'speedBonus', value: 0.16 },
      baseStats: { craft: 5, speed: 8, explore: 5 },
      hireCost: 90,
      dailyWage: 30,
      wagePerLevel: 7,
      minRep: 0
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
      skillName: '尋寶雷達',
      skillDesc: '外出探險時食材收穫 +30%',
      skillEffect: { type: 'exploreBonus', value: 0.30 },
      baseStats: { craft: 5, speed: 6, explore: 9 },
      hireCost: 165,
      dailyWage: 45,
      wagePerLevel: 8,
      minRep: 10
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
      skillName: '職人手沖',
      skillDesc: '顧店時極品特調機率 +12%',
      skillEffect: { type: 'critBonus', value: 0.12 },
      baseStats: { craft: 9, speed: 6, explore: 6 },
      hireCost: 270,
      dailyWage: 65,
      wagePerLevel: 10,
      minRep: 30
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
      skillName: '招牌迎賓',
      skillDesc: '顧店時客人小費 +22%',
      skillEffect: { type: 'tipBonus', value: 0.22 },
      baseStats: { craft: 7, speed: 7, explore: 7 },
      hireCost: 390,
      dailyWage: 85,
      wagePerLevel: 12,
      minRep: 60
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
      skillName: '治癒氣場',
      skillDesc: '店內貓咪體力消耗減少 20%',
      skillEffect: { type: 'staminaSave', value: 0.20 },
      baseStats: { craft: 8, speed: 7, explore: 8 },
      hireCost: 540,
      dailyWage: 110,
      wagePerLevel: 14,
      minRep: 100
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
      skillName: '甜點達人',
      skillDesc: '顧店時甜點類售價 +25%',
      skillEffect: { type: 'dessertBonus', value: 0.25 },
      baseStats: { craft: 10, speed: 7, explore: 8 },
      hireCost: 720,
      dailyWage: 140,
      wagePerLevel: 16,
      minRep: 150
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
      skillName: '金牌品鑑',
      skillDesc: '顧店時所有餐點售價 +18%',
      skillEffect: { type: 'priceBonus', value: 0.18 },
      baseStats: { craft: 9, speed: 8, explore: 8 },
      hireCost: 880,
      dailyWage: 170,
      wagePerLevel: 18,
      minRep: 200
    }
  ],

  SNACKS: [
    { id: 'niboshi',     name: '小魚乾',       emoji: '🐟', cost: 16, stamina: 38, mood: 18, exp: 20, desc: '香脆開胃，恢復體力。' },
    { id: 'churu',       name: '鮪魚肉泥條',   emoji: '🍣', cost: 42, stamina: 72, mood: 38, exp: 48, desc: '貓咪最愛！大幅提升心情與經驗。' },
    { id: 'catnip_cake', name: '貓薄荷奶油杯', emoji: '🧁', cost: 95, stamina: 100, mood: 65, exp: 115, desc: '夢幻點心，元氣滿滿衝等級！' }
  ],

  EXPLORE_MAPS: [
    {
      id: 'farm',
      name: '晨露牧場',
      emoji: '🐄',
      duration: 16,
      staminaCost: 18,
      minRep: 0,
      desc: '微風吹過草地，能帶回新鮮牛奶、奶油與咖啡豆。',
      rewards: [
        { id: 'milk', weight: 45, min: 1, max: 3 },
        { id: 'cream', weight: 30, min: 1, max: 2 },
        { id: 'coffee_bean', weight: 25, min: 1, max: 3 }
      ],
      coinRange: [15, 32]
    },
    {
      id: 'orchard',
      name: '森林果園',
      emoji: '🍓',
      duration: 24,
      staminaCost: 24,
      minRep: 12,
      desc: '陽光灑落的秘密果園，盛產草莓與糖漬栗子。',
      rewards: [
        { id: 'strawberry', weight: 45, min: 1, max: 3 },
        { id: 'chestnut', weight: 35, min: 1, max: 2 },
        { id: 'milk', weight: 20, min: 1, max: 2 }
      ],
      coinRange: [28, 52]
    },
    {
      id: 'teahill',
      name: '茶香山丘',
      emoji: '🍵',
      duration: 34,
      staminaCost: 30,
      minRep: 35,
      desc: '雲霧繚繞的京都風茶園，能採到宇治抹茶與可可。',
      rewards: [
        { id: 'matcha', weight: 45, min: 1, max: 3 },
        { id: 'cocoa', weight: 35, min: 1, max: 2 },
        { id: 'coffee_bean', weight: 20, min: 2, max: 3 }
      ],
      coinRange: [45, 78]
    },
    {
      id: 'harbor',
      name: '海風香料市集',
      emoji: '⛵',
      duration: 44,
      staminaCost: 36,
      minRep: 75,
      desc: '異國商船停靠的小港，專賣香草豆莢與海鹽焦糖。',
      rewards: [
        { id: 'vanilla', weight: 40, min: 1, max: 2 },
        { id: 'caramel', weight: 40, min: 1, max: 2 },
        { id: 'cocoa', weight: 20, min: 1, max: 3 }
      ],
      coinRange: [68, 115]
    },
    {
      id: 'garden',
      name: '星光秘密花園',
      emoji: '🌙',
      duration: 55,
      staminaCost: 44,
      minRep: 130,
      desc: '只有貓咪知道入口的夢幻花田，蘊藏珍貴貓薄荷花蜜。',
      rewards: [
        { id: 'honey', weight: 45, min: 1, max: 2 },
        { id: 'strawberry', weight: 25, min: 2, max: 3 },
        { id: 'matcha', weight: 15, min: 1, max: 2 },
        { id: 'vanilla', weight: 15, min: 1, max: 2 }
      ],
      coinRange: [100, 165]
    }
  ],

  EQUIPMENT: [
    {
      id: 'espresso',
      name: '復古義式咖啡機',
      emoji: '⚙️',
      maxLevel: 5,
      baseCost: 90,
      costScale: 1.75,
      desc: '每升 1 級，全店出餐速度 +15%',
      effectLabel: (lv) => `出餐速度 +${(lv - 1) * 15}%`
    },
    {
      id: 'grinder',
      name: '手搖慢焙磨豆機',
      emoji: '☕',
      maxLevel: 5,
      baseCost: 110,
      costScale: 1.8,
      desc: '每升 1 級，全品項售價 +14%',
      effectLabel: (lv) => `餐點售價 +${(lv - 1) * 14}%`
    },
    {
      id: 'pastry_case',
      name: '木質玻璃點心櫃',
      emoji: '🧁',
      maxLevel: 5,
      baseCost: 130,
      costScale: 1.8,
      desc: '每升 1 級，極品特調機率 +5%、小費 +10%',
      effectLabel: (lv) => `特調 +${(lv - 1) * 5}% / 小費 +${(lv - 1) * 10}%`
    },
    {
      id: 'signboard',
      name: '手寫黑板立牌',
      emoji: '🪧',
      maxLevel: 5,
      baseCost: 100,
      costScale: 1.75,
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
      unlockDesc: '開店常客'
    },
    {
      id: 'photographer',
      name: '眼鏡文青阿哲',
      sprite: 'assets/sprites/guest_photographer.png',
      tipMult: 1.1,
      minRep: 0,
      unlockDesc: '開店常客'
    },
    {
      id: 'student_rina',
      name: '甜點女孩莉娜',
      sprite: 'assets/sprites/guest_student_rina.png',
      tipMult: 1.25,
      minRep: 12,
      unlockRecipe: 'strawberry_latte',
      unlockDesc: '口碑達 12 或解鎖草莓歐蕾'
    },
    {
      id: 'grandma',
      name: '散步的慈祥奶奶',
      sprite: 'assets/sprites/guest_grandma.png',
      tipMult: 1.4,
      minRep: 35,
      unlockRecipe: 'matcha_latte',
      unlockDesc: '口碑達 35 或解鎖宇治抹茶歐蕾'
    },
    {
      id: 'student_boy',
      name: '高中生小翔',
      sprite: 'assets/sprites/guest_student_boy.png',
      tipMult: 1.15,
      minRep: 0,
      unlockDesc: '放學常客'
    },
    {
      id: 'artist',
      name: '畫家小姐姐',
      sprite: 'assets/sprites/guest_artist.png',
      tipMult: 1.35,
      minRep: 20,
      unlockDesc: '口碑達 20 來店寫生'
    },
    {
      id: 'gentleman',
      name: '外國旅人紳士',
      sprite: 'assets/sprites/guest_gentleman.png',
      tipMult: 1.5,
      minRep: 50,
      unlockDesc: '口碑達 50 慕名而來'
    },
    {
      id: 'little_girl',
      name: '可愛小妹妹',
      sprite: 'assets/sprites/guest_little_girl.png',
      tipMult: 1.2,
      minRep: 8,
      unlockDesc: '口碑達 8 抱著小熊來玩'
    }
  ]
};
