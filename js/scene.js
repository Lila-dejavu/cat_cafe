/* =========================================================
   梨梨一十六 貓咪咖啡館 — 60fps 純 16-bit 像素 Canvas 引擎 (scene.js)
   ========================================================= */

window.CafeScene = (function () {
  const W = 320;
  const H = 180;
  const RENDER_SCALE = 2; // 640x360 backing buffer for crisp Kairosoft AI sprites
  const FLOOR_X = 24;
  const FLOOR_Y = 82;
  const TILE_W = 54;
  const TILE_H = 30;

  // Track horizontal movement direction so characters always face the way they walk
  const entityFacing = {}; // id -> { lastX, faceRight }
  function updateFacing(id, x) {
    let rec = entityFacing[id];
    if (!rec) {
      rec = { lastX: x, faceRight: false };
      entityFacing[id] = rec;
    } else {
      const dx = x - rec.lastX;
      if (dx > 0.08) rec.faceRight = true;
      else if (dx < -0.08) rec.faceRight = false;
      rec.lastX = x;
    }
    return rec.faceRight;
  }

  /* ================= SPRITE REGISTRY (LOADED + RESERVED SLOTS) ================= */
  const SPRITE_MANIFEST = {
    // Floor & Wall tiles (tile_wall_cafe reserved for upcoming batch)
    tile_floor_wood: 'assets/sprites/tile_floor_wood.png',
    tile_wall_cafe:  'assets/sprites/tile_wall_cafe.png',

    // 8 Cat Baristas
    cat_yuzu:       'assets/sprites/cat_yuzu.png',
    cat_mochi:      'assets/sprites/cat_mochi.png',
    cat_kuro:       'assets/sprites/cat_kuro.png',
    cat_matcha_cat: 'assets/sprites/cat_matcha_cat.png',
    cat_kinako:     'assets/sprites/cat_kinako.png',
    cat_yuki:       'assets/sprites/cat_yuki.png',
    cat_azuki:      'assets/sprites/cat_azuki.png',
    cat_milo:       'assets/sprites/cat_milo.png',

    // 8 Guests (standing + dedicated seated sprites!)
    guest_office_lady:      'assets/sprites/guest_office_lady.png',
    guest_photographer:     'assets/sprites/guest_photographer.png',
    guest_student_rina:     'assets/sprites/guest_student_rina.png',
    guest_grandma:          'assets/sprites/guest_grandma.png',
    guest_student_boy:      'assets/sprites/guest_student_boy.png',
    guest_artist:           'assets/sprites/guest_artist.png',
    guest_gentleman:        'assets/sprites/guest_gentleman.png',
    guest_little_girl:      'assets/sprites/guest_little_girl.png',
    guest_office_lady_sit:  'assets/sprites/guest_office_lady_sit.png',
    guest_photographer_sit: 'assets/sprites/guest_photographer_sit.png',
    guest_student_rina_sit: 'assets/sprites/guest_student_rina_sit.png',
    guest_grandma_sit:      'assets/sprites/guest_grandma_sit.png',
    guest_student_boy_sit:  'assets/sprites/guest_student_boy_sit.png',
    guest_artist_sit:       'assets/sprites/guest_artist_sit.png',
    guest_gentleman_sit:    'assets/sprites/guest_gentleman_sit.png',
    guest_little_girl_sit:  'assets/sprites/guest_little_girl_sit.png',

    // 9 Dishes
    dish_americano:         'assets/sprites/dish_americano.png',
    dish_latte:             'assets/sprites/dish_latte.png',
    dish_strawberry_latte:  'assets/sprites/dish_strawberry_latte.png',
    dish_matcha_latte:      'assets/sprites/dish_matcha_latte.png',
    dish_caramel_macchiato: 'assets/sprites/dish_caramel_macchiato.png',
    dish_cat_pancake:       'assets/sprites/dish_cat_pancake.png',
    dish_mont_blanc:        'assets/sprites/dish_mont_blanc.png',
    dish_tiramisu:          'assets/sprites/dish_tiramisu.png',
    dish_sakura_parfait:    'assets/sprites/dish_sakura_parfait.png',

    // Separate Tables & Chairs (loaded now)
    furn_wood_table:  'assets/sprites/furn_wood_table.png',
    furn_round_table: 'assets/sprites/furn_round_table.png',
    furn_chair_right: 'assets/sprites/furn_chair_right.png',
    furn_chair_left:  'assets/sprites/furn_chair_left.png',

    // Reserved slots for upcoming interior & furniture batch (auto-activates when PNGs arrive!)
    furn_pink_rug:        'assets/sprites/furn_pink_rug.png',
    furn_round_table_set: 'assets/sprites/furn_round_table_set.png',
    furn_counter_set:      'assets/sprites/furn_counter_set.png',
    furn_back_bar:         'assets/sprites/furn_back_bar.png',
    furn_espresso_machine: 'assets/sprites/furn_espresso_machine.png',
    furn_sofa:             'assets/sprites/furn_sofa.png',
    furn_bookshelf:       'assets/sprites/furn_bookshelf.png',
    furn_cat_tower:       'assets/sprites/furn_cat_tower.png',
    furn_plant:           'assets/sprites/furn_plant.png',
    furn_pendant_lamp:    'assets/sprites/furn_pendant_lamp.png',
    furn_window:          'assets/sprites/furn_window.png',
    furn_menu_board:      'assets/sprites/furn_menu_board.png',
    ui_heart_bubble:      'assets/sprites/ui_heart_bubble.png',
    ui_coin_stack:        'assets/sprites/ui_coin_stack.png'
  };

  const SPRITES = {};
  const SPRITE_READY = {};
  Object.keys(SPRITE_MANIFEST).forEach((key) => {
    const img = new Image();
    img.onload = () => { SPRITE_READY[key] = img.naturalWidth > 0; };
    img.onerror = () => { SPRITE_READY[key] = false; };
    img.src = SPRITE_MANIFEST[key];
    SPRITES[key] = img;
  });

  function getSprite(key) {
    return SPRITE_READY[key] ? SPRITES[key] : null;
  }

  function drawEllipseShadow(c, cx, cy, rx, ry, alpha = 0.26) {
    c.save();
    c.fillStyle = `rgba(38, 22, 12, ${alpha})`;
    c.beginPath();
    c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  let canvas = null;
  let ctx = null;
  let decorateMode = false;
  let selectedStorageItemId = null;
  let selectedPlacedUid = null;
  let rafId = null;
  let floats = []; // { x, y, text, color, bg, life, maxLife }
  let petals = []; // sakura petals for sakura_kyoto theme

  // Initialize drifting petals for sakura theme
  for (let i = 0; i < 12; i++) {
    petals.push({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: 0.15 + Math.random() * 0.2,
      vy: 0.2 + Math.random() * 0.2
    });
  }

  function px(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function getThemePalette() {
    const state = window.GameState.get();
    const t = window.GAME_DATA.SHOP_THEMES.find((x) => x.id === state.currentTheme)
      || window.GAME_DATA.SHOP_THEMES[0];
    return { id: t.id, p: t.palette };
  }

  function gridToPx(gx, gy) {
    return {
      x: FLOOR_X + gx * TILE_W,
      y: FLOOR_Y + gy * TILE_H
    };
  }

  /* ================= PIXEL DISHES (9 UNIQUE AI SPRITES + FALLBACK) ================= */
  function drawPixelDish(c, recipeId, cx, cy) {
    const dishImg = getSprite('dish_' + recipeId);
    if (dishImg) {
      c.save();
      c.imageSmoothingEnabled = true;
      c.drawImage(dishImg, cx - 6.5, cy - 8.5, 13, 13);
      c.restore();
      return;
    }
    const x = Math.round(cx);
    const y = Math.round(cy);
    switch (recipeId) {
      case 'americano':
        // Wooden coaster + ceramic mug + dark coffee
        px(c, x - 5, y + 2, 10, 2, '#9c683d');
        px(c, x - 4, y - 4, 7, 6, '#f4ebd9');
        px(c, x - 3, y - 3, 5, 2, '#4a2c1c');
        px(c, x + 3, y - 3, 2, 4, '#d9cbb3');
        px(c, x + 3, y - 2, 1, 2, '#f4ebd9');
        break;
      case 'latte':
        // Saucer + latte cup + cat-paw foam art
        px(c, x - 6, y + 2, 12, 2, '#e3d4be');
        px(c, x - 5, y - 4, 9, 6, '#fff8eb');
        px(c, x - 4, y - 3, 7, 2, '#c88c5a');
        px(c, x - 2, y - 3, 3, 2, '#fffdf7'); // paw foam
        px(c, x + 4, y - 3, 2, 3, '#e3d4be');
        break;
      case 'strawberry_latte':
        // Tall pink layered glass + cream + strawberry
        px(c, x - 4, y - 7, 8, 10, '#f5d7dc');
        px(c, x - 3, y - 2, 6, 4, '#eb8fa3');
        px(c, x - 3, y - 5, 6, 3, '#fff7f8');
        px(c, x - 2, y - 8, 4, 2, '#ffffff');
        px(c, x + 1, y - 9, 3, 3, '#d94558'); // strawberry
        px(c, x + 2, y - 10, 1, 1, '#5d945f');
        break;
      case 'matcha_latte':
        // Ceramic matcha bowl + vibrant green foam
        px(c, x - 5, y + 2, 10, 2, '#d9cbb5');
        px(c, x - 5, y - 4, 10, 6, '#f2eadc');
        px(c, x - 4, y - 3, 8, 2, '#6ba368');
        px(c, x - 1, y - 3, 2, 1, '#edf7ec');
        break;
      case 'caramel_macchiato':
        // Clear mug + caramel stripes + foam
        px(c, x - 4, y - 6, 8, 9, '#e6d7c3');
        px(c, x - 3, y - 1, 6, 3, '#8f5830');
        px(c, x - 3, y - 4, 6, 3, '#f7ebd9');
        px(c, x - 3, y - 6, 6, 2, '#d98c36'); // caramel drizzle
        px(c, x + 4, y - 4, 2, 4, '#d4c3ad');
        break;
      case 'cat_pancake':
        // Ceramic plate + fluffy cat-paw soufflé pancake + honey + cream
        px(c, x - 7, y + 1, 14, 3, '#f0e6d8');
        px(c, x - 5, y - 4, 10, 5, '#f2c777');
        px(c, x - 4, y - 5, 8, 2, '#d99848');
        px(c, x - 2, y - 4, 4, 3, '#e8a235'); // honey drizzle
        px(c, x + 3, y - 3, 3, 3, '#fffdf7'); // cream
        break;
      case 'mont_blanc':
        // Plate + chestnut pyramid + glazed chestnut on top
        px(c, x - 6, y + 1, 12, 3, '#ede4d5');
        px(c, x - 5, y - 2, 10, 3, '#c48f5a');
        px(c, x - 4, y - 5, 8, 3, '#b57f4b');
        px(c, x - 2, y - 7, 4, 2, '#c48f5a');
        px(c, x - 1, y - 9, 3, 2, '#6b3a24'); // chestnut
        break;
      case 'tiramisu':
        // Lace plate + layered tiramisu + cocoa top
        px(c, x - 7, y + 1, 14, 3, '#f5ede0');
        px(c, x - 5, y - 5, 10, 6, '#f5e4c8');
        px(c, x - 5, y - 2, 10, 1, '#7d4c2d');
        px(c, x - 5, y - 6, 10, 2, '#5c331c'); // cocoa powder
        break;
      case 'sakura_parfait':
        // Tall parfait glass + strawberries + matcha + vanilla + flower
        px(c, x - 3, y + 2, 6, 2, '#dce8ed');
        px(c, x - 1, y, 2, 2, '#dce8ed');
        px(c, x - 4, y - 6, 8, 6, '#f7d5dc');
        px(c, x - 3, y - 4, 6, 2, '#82b578'); // matcha layer
        px(c, x - 3, y - 2, 6, 2, '#e35b6d'); // strawberry layer
        px(c, x - 3, y - 8, 6, 3, '#fff9eb'); // ice cream
        px(c, x - 1, y - 10, 3, 2, '#f59ab0'); // blossom
        px(c, x, y - 9, 1, 1, '#ffe066');
        break;
      default:
        px(c, x - 4, y - 4, 8, 6, '#fff8eb');
        px(c, x - 3, y - 3, 6, 2, '#6b3e26');
    }
  }

  /* ================= PIXEL CAT SPRITE (KAIROSOFT 32x32 BIPEDAL + OUTFIT HAT!) ================= */
  const KAIRO_CAT_GRID = [
    '...........L.......L............', // 05 (y = cy - 21)
    '..........LHL.....LHL...........', // 06
    '..........LPPLLLLLPPL...........', // 07
    '.........LHHHDHSHHHHOL..........', // 08
    '.........LHHHDHSHHHOSL..........', // 09
    '........LHOOHHHHHHHOOSL.........', // 10
    '........LOOOQOOOOQOOOSL.........', // 11 (Q = eyes)
    '........LOOOQOOOOQOOOSL.........', // 12
    '........LBCCPOCCOOOBOSL.........', // 13
    '.........KCCCCCCOOOOSK..........', // 14
    '..........KKCCCCCCOSK...........', // 15
    '...........KWWWRWWKK............', // 16
    '..........KOGWRRRGWOK...........', // 17
    '..........KOWGGGGGWWK...........', // 18
    '..........KCCGGGGGWOK...........', // 19
    '..........KCCWGGGGGWOOK.........', // 20
    '..........KKWGFFFGWKK...........', // 21
    '...........KWGGGGGWK............', // 22
    '...........KTTGGGTTK............', // 23
    '...........KCCKKKCCK............', // 24 (feet)
    '...........KMMK.KMMK............', // 25
    '............KK...KK.............'  // 26 (y = cy)
  ];

  function shadeHex(hex, amount) {
    if (!hex || hex[0] !== '#' || hex.length !== 7) return hex;
    const n = parseInt(hex.slice(1), 16);
    const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
    const r = clamp(((n >> 16) & 255) + amount);
    const g = clamp(((n >> 8) & 255) + amount);
    const b = clamp((n & 255) + amount);
    return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
  }

  function drawPixelCat(c, tpl, x, y, opts = {}) {
    const cx = Math.round(x);
    const cy = Math.round(y);
    const t = opts.time || 0;
    const walking = !!opts.walking;
    const sleepy = !!opts.sleepy;
    const hat = opts.hat || 'none';
    const bob = walking ? Math.sin(t * 14) * 1.2 : 0;

    // Use crisp AI Kairosoft sprite PNG when loaded
    const img = getSprite('cat_' + tpl.id);
    if (img) {
      if (!opts.noShadow) {
        drawEllipseShadow(c, cx, cy + 0.5, 9.5, 3, 0.28);
      }
      c.save();
      c.imageSmoothingEnabled = true;
      const w = 34;
      const h = 34;
      const sway = walking ? Math.sin(t * 14) * 0.04 : 0;
      c.translate(cx, cy + bob);
      if (opts.faceRight) c.scale(-1, 1);
      if (sway) c.rotate(sway);
      c.drawImage(img, -w / 2, -h + 2, w, h);
      c.restore();

      // Overlay equipped hat / glasses cleanly aligned to the cat's head & eyes (accounting for tail offset & facing)
      const headDx = opts.faceRight ? 2.5 : -2.5;
      const hx = cx + headDx;
      const hy = cy - 28 + bob;
      const eyeY = cy - 19 + bob;
      if (hat === 'chef') {
        px(c, hx - 4, hy - 3, 8, 4, '#FFFFFF');
        px(c, hx - 3, hy - 4, 6, 1, '#FFFFFF');
        px(c, hx - 4, hy + 1, 8, 1, '#E8E0D2');
        px(c, hx - 5, hy - 2, 1, 3, '#7A4A30');
        px(c, hx + 4, hy - 2, 1, 3, '#7A4A30');
      } else if (hat === 'beret') {
        px(c, hx - 1, hy - 3, 3, 1, '#4A2B1D');
        px(c, hx - 4, hy - 2, 8, 3, '#8C4A3B');
        px(c, hx - 3, hy - 2, 5, 1, '#B36250');
        px(c, hx - 3, hy + 1, 6, 1, '#4A2B1D');
      } else if (hat === 'ribbon') {
        px(c, hx - 4, hy,     3, 2, '#F0829C');
        px(c, hx + 1, hy,     3, 2, '#F0829C');
        px(c, hx - 1, hy + 1, 2, 1, '#C94A6A');
      } else if (hat === 'sakura') {
        px(c, hx + 2, hy + 1, 3, 3, '#F7A8BC');
        px(c, hx + 3, hy + 2, 1, 1, '#FFE066');
      } else if (hat === 'santa') {
        // Cozy Kairosoft-style red & white Santa hat sitting cleanly on top of the head
        px(c, hx - 5, hy,     10, 2, '#FFFDF9'); // fluffy white trim
        px(c, hx - 4, hy - 2, 8,  2, '#D93B3B'); // red body base
        px(c, hx - 3, hy - 4, 6,  2, '#E84A4A'); // red upper cone
        px(c, hx - 1, hy - 5, 4,  1, '#D93B3B'); // curved tip
        px(c, hx + 2, hy - 4, 2,  2, '#D93B3B'); // drooping tail
        px(c, hx + 3, hy - 2, 3,  2, '#FFFDF9'); // white pom-pom
      } else if (hat === 'orange') {
        px(c, hx - 2, hy - 2, 5, 3, '#F29530');
        px(c, hx - 1, hy - 3, 3, 1, '#F29530');
        px(c, hx,     hy - 4, 2, 1, '#5C9455');
      }

      if (sleepy) {
        c.save();
        c.fillStyle = '#5c4030';
        c.font = 'bold 6px sans-serif';
        c.fillText('zZ', cx + 6, cy - 22 + Math.sin(t * 3) * 1.5);
        c.restore();
      }
      return;
    }

    const tailWag = Math.round(Math.sin(t * 5) * 1);
    const blink = !sleepy && (Math.floor(t * 10) % 45 === 0);
    const step = walking ? (Math.sin(t * 14) > 0 ? 1 : -1) : 0;

    // Kairosoft warm selective-outline palette (exact approved palette for yuzu, auto-mapped for other breeds)
    const isYuzu = tpl.id === 'yuzu';
    const coat = isYuzu ? '#F7A94B' : tpl.coat;
    const pal = {
      K: '#4A2B1D',
      L: isYuzu ? '#92542A' : shadeHex(tpl.accent || coat, -42),
      D: isYuzu ? '#C4662A' : tpl.accent,
      S: isYuzu ? '#E08438' : shadeHex(coat, -22),
      O: coat,
      H: isYuzu ? '#FFD27D' : shadeHex(coat, 28),
      C: isYuzu ? '#FFF8EC' : (tpl.belly || '#FFF8EC'),
      M: isYuzu ? '#E8D2B8' : shadeHex(tpl.belly || '#FFF8EC', -24),
      P: isYuzu ? '#F8A6AE' : (tpl.earInner || '#F8A6AE'),
      B: '#FAB6A8',
      W: '#FFFFFF',
      T: '#7A4A30',
      R: '#DA4C4C',
      G: isYuzu ? '#4C885C' : (tpl.apron || '#4C885C'),
      F: isYuzu ? '#366844' : shadeHex(tpl.apron || '#4C885C', -24)
    };

    const ox = cx - 15;
    const oy = cy - 21 + bob;

    // Soft isometric ground shadow (strictly under the feet)
    if (!opts.noShadow) {
      px(c, cx - 4, cy + 1, 9, 1, 'rgba(62,45,34,0.18)');
      px(c, cx - 3, cy + 2, 7, 1, 'rgba(62,45,34,0.12)');
    }

    // Animated wagging striped cat tail (attached cleanly at hip height, well off the floor)
    const ty = cy - 9 + bob + tailWag;
    // Base connected directly to right hip (ox + 19..21, y = cy - 5)
    px(c, ox + 19, cy - 6 + bob, 3, 3, pal.L);
    px(c, ox + 19, cy - 5 + bob, 2, 1, pal.O);
    // Mid curve rising upward
    px(c, ox + 21, ty + 2, 3, 3, pal.L);
    px(c, ox + 21, ty + 3, 2, 1, pal.S);
    px(c, ox + 22, ty + 2, 1, 1, pal.O);
    // Upper tip with cream end
    px(c, ox + 22, ty - 1, 3, 3, pal.L);
    px(c, ox + 23, ty,     1, 2, pal.O);
    px(c, ox + 23, ty - 1, 1, 1, pal.C);

    // Draw 32x32 Kairosoft bipedal cat body + head + apron
    for (let row = 0; row < KAIRO_CAT_GRID.length; row++) {
      const line = KAIRO_CAT_GRID[row];
      const isFootRow = row >= 19;
      for (let col = 0; col < 32; col++) {
        const ch = line[col];
        if (ch === '.' || ch === 'Q') continue;
        let color = pal[ch];
        // Optional calico secondary patch on upper-right head
        if (tpl.patch2 && row >= 3 && row <= 6 && col >= 17 && col <= 20 && (ch === 'O' || ch === 'H' || ch === 'S')) {
          color = tpl.patch2;
        }
        let dy = oy + row;
        if (isFootRow && step !== 0) {
          if (col < 15 && step > 0) dy -= 1;
          if (col >= 15 && step < 0) dy -= 1;
        }
        px(c, ox + col, dy, 1, 1, color);
      }
    }

    // Crisp Kairosoft 1x2 dark eyes (or sleepy/blink line)
    if (sleepy || blink) {
      px(c, ox + 10, oy + 7, 2, 1, '#2B1B18');
      px(c, ox + 15, oy + 7, 2, 1, '#2B1B18');
    } else {
      px(c, ox + 11, oy + 6, 1, 2, '#2B1B18');
      px(c, ox + 16, oy + 6, 1, 2, '#2B1B18');
    }

    // Equipped Hat / Outfit Accessory (tucked cleanly between/on the Kairosoft cat ears!)
    if (hat === 'chef') {
      px(c, ox + 12, oy - 3, 7, 4, '#FFFFFF');
      px(c, ox + 13, oy - 4, 5, 1, '#FFFFFF');
      px(c, ox + 12, oy + 1, 7, 1, '#E8E0D2');
      px(c, ox + 11, oy - 2, 1, 3, '#92542A');
      px(c, ox + 19, oy - 2, 1, 3, '#92542A');
      px(c, ox + 13, oy - 5, 5, 1, '#92542A');
    } else if (hat === 'beret') {
      px(c, ox + 14, oy - 3, 3, 1, '#4A2B1D');
      px(c, ox + 12, oy - 2, 7, 3, '#7A4A30');
      px(c, ox + 13, oy - 2, 4, 1, '#9E6642');
      px(c, ox + 13, oy + 1, 5, 1, '#4A2B1D');
    } else if (hat === 'ribbon') {
      px(c, ox + 12, oy,     3, 2, '#F0829C');
      px(c, ox + 16, oy,     3, 2, '#F0829C');
      px(c, ox + 15, oy + 1, 1, 1, '#C94A6A');
    } else if (hat === 'sakura') {
      px(c, ox + 17, oy + 1, 3, 3, '#F7A8BC');
      px(c, ox + 18, oy + 2, 1, 1, '#FFE066');
    } else if (hat === 'glasses') {
      px(c, ox + 10, oy + 5, 3, 4, '#5C4030');
      px(c, ox + 11, oy + 6, 1, 2, 'rgba(220,245,255,0.55)');
      px(c, ox + 15, oy + 5, 3, 4, '#5C4030');
      px(c, ox + 16, oy + 6, 1, 2, 'rgba(220,245,255,0.55)');
      px(c, ox + 13, oy + 6, 2, 1, '#5C4030');
    } else if (hat === 'orange') {
      px(c, ox + 13, oy - 2, 5, 3, '#F29530');
      px(c, ox + 14, oy - 3, 3, 1, '#F29530');
      px(c, ox + 15, oy - 4, 2, 1, '#5C9455');
    }
  }

  /* ================= PIXEL GUEST SPRITE (WALKING & TRUE SIDE-SEATED!) ================= */
  const GUEST_PALETTES = {
    office_lady:  { hair: '#6e4933', shirt: '#82a684', skirt: '#d6b992', skin: '#ffe0c4', glasses: false },
    photographer: { hair: '#3b332e', shirt: '#b87d4b', skirt: '#4d4640', skin: '#ffe0c4', glasses: true  },
    student_rina: { hair: '#8c5b3e', shirt: '#e69ea3', skirt: '#f5e4c8', skin: '#ffe4cc', bow: '#d9717c' },
    grandma:      { hair: '#c9c4be', shirt: '#b09aa8', skirt: '#70584d', skin: '#fce0c7', bun: true }
  };

  function drawPixelGuest(c, guestType, x, y, opts = {}) {
    const cx = Math.round(x);
    const cy = Math.round(y);
    const t = opts.time || 0;
    const seated = !!opts.seated;
    const faceLeft = !!opts.faceLeft;
    const happy = !!opts.happy;

    const sitImg = seated ? getSprite('guest_' + guestType.id + '_sit') : null;
    const img = sitImg || getSprite('guest_' + guestType.id);
    if (img) {
      const w = 36;
      const h = 36;
      if (!seated) {
        drawEllipseShadow(c, cx, cy + 0.5, 10, 3.2, 0.28);
      }
      c.save();
      c.imageSmoothingEnabled = true;
      const bob = seated ? 0 : Math.sin(t * 12) * 1.1;
      c.translate(cx, cy + bob);
      if (seated && sitImg) {
        // Dedicated seated sprites naturally face RIGHT; flip horizontally when seated on the right chair facing LEFT!
        if (faceLeft) c.scale(-1, 1);
        c.drawImage(sitImg, -w / 2, -h + 4, w, h);
      } else {
        // Walking sprites naturally face slightly down-left; flip when walking right
        if ((seated && !faceLeft) || (!seated && opts.faceRight)) c.scale(-1, 1);
        c.drawImage(img, -w / 2, -h + 2, w, h);
      }
      c.restore();
      return;
    }

    const pal = GUEST_PALETTES[guestType.id] || GUEST_PALETTES.office_lady;

    c.save();
    c.translate(cx, cy);
    if (faceLeft) c.scale(-1, 1);

    if (seated) {
      // TRUE SIDE-SEATED POSE FACING RIGHT (sits cleanly ON the pixel chair!)
      // Legs bent forward on chair seat
      px(c, -3, -6, 7, 3, pal.skirt);
      px(c, 2, -4, 3, 5, '#ffe0c4');
      px(c, 2, 0, 4, 2, '#6b4730'); // shoes

      // Seated torso
      px(c, -6, -15, 10, 10, '#4f3628');
      px(c, -5, -14, 8, 8, pal.shirt);
      // Arm resting toward table
      px(c, 1, -11, 5, 3, pal.shirt);
      px(c, 5, -11, 2, 2, pal.skin);

      // Head (larger cute chibi head, taller than cats!)
      px(c, -7, -27, 13, 12, '#4f3628');
      px(c, -6, -26, 11, 10, pal.skin);
      // Hair (back + bangs)
      px(c, -7, -27, 13, 4, pal.hair);
      px(c, -7, -23, 5, 8, pal.hair);
      if (pal.bun) px(c, -9, -25, 3, 4, pal.hair);
      if (pal.bow) px(c, -6, -25, 3, 2, pal.bow);

      // Side-view eye & cheek
      if (happy) {
        px(c, 1, -21, 3, 1, '#4a3326');
      } else {
        px(c, 1, -22, 2, 2, '#4a3326');
      }
      if (pal.glasses) {
        px(c, 0, -23, 4, 4, '#543b2c');
        px(c, 1, -22, 2, 2, '#fff8eb');
        px(c, 2, -22, 1, 2, '#3b281e');
      }
      px(c, 0, -19, 2, 1, '#f29c9c');
    } else {
      // WALKING POSE (2-frame gentle step)
      const bob = Math.round(Math.sin(t * 12) * 1);
      const step = Math.sin(t * 12) > 0 ? 1 : -1;

      px(c, -6, -1, 12, 3, 'rgba(72,44,22,0.22)');
      // Legs
      px(c, -4, -5 + (step > 0 ? -1 : 0), 3, 5, pal.skirt);
      px(c, 1,  -5 + (step < 0 ? -1 : 0), 3, 5, pal.skirt);
      px(c, -4, -1 + (step > 0 ? -1 : 0), 3, 2, '#6b4730');
      px(c, 1,  -1 + (step < 0 ? -1 : 0), 3, 2, '#6b4730');

      // Torso
      px(c, -6, -15 + bob, 12, 10, '#4f3628');
      px(c, -5, -14 + bob, 10, 8, pal.shirt);
      px(c, -5, -8 + bob, 10, 3, pal.skirt);

      // Head
      px(c, -7, -27 + bob, 14, 12, '#4f3628');
      px(c, -6, -26 + bob, 12, 10, pal.skin);
      px(c, -7, -27 + bob, 14, 4, pal.hair);
      px(c, -7, -23 + bob, 2, 6, pal.hair);
      px(c, 5,  -23 + bob, 2, 6, pal.hair);
      if (pal.bun) px(c, -3, -30 + bob, 6, 3, pal.hair);
      if (pal.bow) px(c, 4, -26 + bob, 3, 2, pal.bow);

      // Eyes
      px(c, -4, -22 + bob, 2, 2, '#3b281e');
      px(c, 2,  -22 + bob, 2, 2, '#3b281e');
      if (pal.glasses) {
        px(c, -5, -23 + bob, 4, 4, '#543b2c');
        px(c, -4, -22 + bob, 2, 2, '#fff8eb');
        px(c, -3, -22 + bob, 1, 2, '#3b281e');
        px(c, 1,  -23 + bob, 4, 4, '#543b2c');
        px(c, 2,  -22 + bob, 2, 2, '#fff8eb');
        px(c, 3,  -22 + bob, 1, 2, '#3b281e');
      }
      px(c, -5, -19 + bob, 2, 1, '#f29c9c');
      px(c, 3,  -19 + bob, 2, 1, '#f29c9c');
    }

    c.restore();
  }

  /* ================= PIXEL FURNITURE SPRITES ================= */
  function drawPixelFurniture(c, itemId, cx, cy, isFrontLayer = false) {
    const x = Math.round(cx);
    const y = Math.round(cy);

    switch (itemId) {
      case 'wood_table': {
        const sqChair = getSprite('furn_chair_left'); // square-back chair (faces left)
        const tbl = getSprite('furn_wood_table');
        if (!isFrontLayer) {
          if (sqChair) {
            drawEllipseShadow(c, x - 16, y + 1, 7, 2.5, 0.24);
            drawEllipseShadow(c, x + 16, y + 1, 7, 2.5, 0.24);
            c.save();
            c.imageSmoothingEnabled = true;
            // Left square-back chair (mirrored to face right toward table)
            c.save();
            c.translate(x - 16, y - 8);
            c.scale(-1, 1);
            c.drawImage(sqChair, -10, -10, 20, 20);
            c.restore();
            // Right square-back chair (faces left toward table)
            c.drawImage(sqChair, x + 6, y - 18, 20, 20);
            c.restore();
            break;
          }
          px(c, x - 20, y + 3, 40, 4, 'rgba(72,44,22,0.18)');
          px(c, x - 21, y - 12, 3, 15, '#6e472a');
          px(c, x - 20, y - 11, 2, 7, '#c7915b');
          px(c, x - 20, y - 3, 9, 3, '#c7915b');
          px(c, x - 13, y, 2, 4, '#6e472a');
          px(c, x + 18, y - 12, 3, 15, '#6e472a');
          px(c, x + 18, y - 11, 2, 7, '#c7915b');
          px(c, x + 11, y - 3, 9, 3, '#c7915b');
          px(c, x + 11, y, 2, 4, '#6e472a');
        } else {
          if (tbl) {
            drawEllipseShadow(c, x, y + 3, 12, 3.4, 0.28);
            c.save();
            c.imageSmoothingEnabled = true;
            c.drawImage(tbl, x - 12.5, y - 19, 25, 25);
            c.restore();
            break;
          }
          px(c, x - 2, y - 3, 4, 8, '#7d5232');
          px(c, x - 6, y + 4, 12, 2, '#6e472a');
          px(c, x - 11, y - 11, 22, 9, '#6e472a');
          px(c, x - 10, y - 10, 20, 7, '#e6b883');
          px(c, x - 8, y - 9, 16, 4, '#f3d2a4');
        }
        break;
      }
      case 'window_table': {
        const rndChair = getSprite('furn_chair_right'); // round-back chair (faces right)
        const tbl = getSprite('furn_round_table');
        if (!isFrontLayer) {
          if (rndChair) {
            drawEllipseShadow(c, x - 16, y + 1, 7, 2.5, 0.24);
            drawEllipseShadow(c, x + 16, y + 1, 7, 2.5, 0.24);
            c.save();
            c.imageSmoothingEnabled = true;
            // Left round-back chair (faces right toward table)
            c.drawImage(rndChair, x - 26, y - 18, 20, 20);
            // Right round-back chair (mirrored to face left toward table)
            c.save();
            c.translate(x + 16, y - 8);
            c.scale(-1, 1);
            c.drawImage(rndChair, -10, -10, 20, 20);
            c.restore();
            c.restore();
            break;
          }
          px(c, x - 22, y + 3, 44, 4, 'rgba(72,44,22,0.2)');
          px(c, x - 22, y - 14, 10, 14, '#7d443b');
          px(c, x - 21, y - 13, 8, 10, '#e3988c');
          px(c, x - 20, y - 4, 9, 4, '#d17f73');
          px(c, x + 12, y - 14, 10, 14, '#7d443b');
          px(c, x + 13, y - 13, 8, 10, '#e3988c');
          px(c, x + 11, y - 4, 9, 4, '#d17f73');
        } else {
          if (tbl) {
            drawEllipseShadow(c, x, y + 3, 11.5, 3.3, 0.28);
            c.save();
            c.imageSmoothingEnabled = true;
            c.drawImage(tbl, x - 12.5, y - 19, 25, 25);
            c.restore();
            break;
          }
          px(c, x - 10, y - 11, 20, 10, '#6e472a');
          px(c, x - 9, y - 10, 18, 7, '#eab984');
          px(c, x - 8, y - 9, 16, 4, '#f7dcb6');
          px(c, x - 8, y - 1, 2, 6, '#7d5232');
          px(c, x + 6, y - 1, 2, 6, '#7d5232');
        }
        break;
      }
      case 'plant_monstera': {
        const plantImg = getSprite('furn_plant');
        if (plantImg) {
          drawEllipseShadow(c, x, y + 2, 9, 2.8, 0.25);
          c.save(); c.imageSmoothingEnabled = true;
          c.drawImage(plantImg, x - 14, y - 26, 28, 28);
          c.restore();
        }
        // Reserved slot: hide old blocky placeholder until AI furn_plant.png is generated
        break;
      }
      case 'warm_lamp': {
        const lampImg = getSprite('furn_pendant_lamp');
        if (lampImg) {
          drawEllipseShadow(c, x, y + 2, 7, 2.4, 0.25);
          c.save(); c.imageSmoothingEnabled = true;
          c.drawImage(lampImg, x - 12, y - 26, 24, 28);
          c.restore();
        }
        // Reserved slot: hide old blocky placeholder until AI furn_pendant_lamp.png is generated
        break;
      }
      case 'cat_tower': {
        const towerImg = getSprite('furn_cat_tower');
        if (towerImg) {
          drawEllipseShadow(c, x, y + 2, 12, 3.2, 0.26);
          c.save(); c.imageSmoothingEnabled = true;
          c.drawImage(towerImg, x - 15, y - 30, 30, 32);
          c.restore();
        }
        // Reserved slot: hide old blocky placeholder until AI furn_cat_tower.png is generated
        break;
      }
      case 'rug_cream': {
        const rugImg = getSprite('furn_pink_rug');
        if (rugImg) {
          c.save(); c.imageSmoothingEnabled = true;
          c.drawImage(rugImg, x - 34, y - 16, 68, 34);
          c.restore();
        }
        // Reserved slot: hide old blocky placeholder until AI furn_pink_rug.png is generated
        break;
      }
      case 'cat_bed':
        px(c, x - 11, y - 4, 22, 8, '#8c5e35');
        px(c, x - 10, y - 3, 20, 6, '#d9aa73');
        px(c, x - 8, y - 4, 16, 5, '#fff6e6');
        break;
      case 'bookshelf': {
        drawEllipseShadow(c, x, y + 2, 12, 3.2, 0.26);
        const shelfImg = getSprite('furn_bookshelf');
        if (shelfImg) {
          c.save(); c.imageSmoothingEnabled = true;
          c.drawImage(shelfImg, x - 14, y - 28, 28, 30);
          c.restore(); break;
        }
        px(c, x - 12, y - 24, 24, 26, '#6e472a');
        px(c, x - 11, y - 23, 22, 24, '#c48d5a');
        px(c, x - 9, y - 20, 18, 7, '#7d5232');
        px(c, x - 9, y - 10, 18, 7, '#7d5232');
        // Colorful pixel books
        px(c, x - 8, y - 19, 3, 6, '#d97168');
        px(c, x - 4, y - 19, 3, 6, '#76a67c');
        px(c, x,     y - 18, 3, 5, '#e6be65');
        px(c, x + 4, y - 19, 4, 6, '#7c96b8');
        px(c, x - 8, y - 9, 4, 6, '#f0d5b0');
        px(c, x - 3, y - 9, 3, 6, '#c47c8e');
        px(c, x + 2, y - 8, 6, 5, '#76a67c');
        break;
      }
      case 'sakura_vase':
        px(c, x - 5, y - 9, 10, 11, '#f2eae0');
        px(c, x - 1, y - 19, 2, 11, '#754d36');
        px(c, x - 6, y - 21, 5, 4, '#f5a9bc');
        px(c, x + 1, y - 22, 5, 4, '#fcd0db');
        px(c, x - 2, y - 24, 5, 4, '#f5a9bc');
        break;
      case 'record_player':
        px(c, x - 10, y - 14, 20, 11, '#6e472a');
        px(c, x - 9, y - 13, 18, 9, '#c48954');
        px(c, x - 6, y - 12, 9, 7, '#2e2927');
        px(c, x - 3, y - 10, 3, 3, '#d97168');
        px(c, x - 8, y - 3, 2, 6, '#6e472a');
        px(c, x + 6, y - 3, 2, 6, '#6e472a');
        break;
      case 'maneki_neko':
        px(c, x - 8, y - 3, 16, 5, '#c44545');
        px(c, x - 6, y - 15, 12, 12, '#fffaf0');
        px(c, x - 3, y - 9, 6, 4, '#f0c451');
        px(c, x - 4, y - 13, 2, 2, '#3b281e');
        px(c, x + 2, y - 13, 2, 2, '#3b281e');
        break;
    }
  }

  /* ================= ROOM BACKGROUND & COUNTER DEPTH LAYERS ================= */
  function drawRoomBack(c, time) {
    const { id: themeId, p } = getThemePalette();
    const state = window.GameState.get();

    // 1. Wall & Wood Wainscoting (reserved tile_wall_cafe slot)
    const wallTile = getSprite('tile_wall_cafe');
    if (wallTile) {
      c.save();
      c.imageSmoothingEnabled = false;
      for (let wx = 0; wx < W; wx += 64) {
        c.drawImage(wallTile, wx, 0, 64, 80);
      }
      c.restore();
    } else {
      px(c, 0, 0, W, 38, p.wallTop);
      px(c, 0, 38, W, 24, p.wallBot);
      px(c, 0, 56, W, 24, p.wainscot);
      px(c, 0, 55, W, 2, p.wainscotDark);
      for (let x = 0; x < W; x += 12) {
        px(c, x, 57, 1, 23, p.wainscotDark);
      }
    }

    // 2. Seamless Dark Wood Floor Planks (y = 80..180, Layer 1: 地板)
    const floorTile = getSprite('tile_floor_wood');
    if (floorTile) {
      c.save();
      c.imageSmoothingEnabled = false;
      for (let fy = 80; fy < H; fy += 32) {
        for (let fx = 0; fx < W; fx += 32) {
          c.drawImage(floorTile, fx, fy, 32, 32);
        }
      }
      // Subtle top baseboard shadow where wall meets floor
      px(c, 0, 80, W, 3, 'rgba(38, 22, 12, 0.26)');
      c.restore();
    } else {
      for (let row = 0; row < 10; row++) {
        const fy = 80 + row * 10;
        px(c, 0, fy, W, 10, row % 2 === 0 ? p.floorA : p.floorB);
        px(c, 0, fy, W, 1, p.floorLine);
        const offset = (row % 2) * 24;
        for (let fx = offset; fx < W; fx += 48) {
          px(c, fx, fy, 1, 10, p.floorLine);
        }
      }
    }

    // 3. Arched Window (left wall — AI sprite slot)
    const winImg = getSprite('furn_window');
    if (winImg) {
      c.save();
      c.imageSmoothingEnabled = true;
      c.drawImage(winImg, 12, 6, 38, 46);
      c.restore();
    } else {
      px(c, 12, 8, 38, 42, p.wainscotDark);
      px(c, 14, 10, 34, 38, p.skyTop);
      px(c, 14, 28, 34, 20, p.skyBot);
      px(c, 36, 14, 7, 7, p.sun);
      if (themeId === 'midnight_jazz') {
        px(c, 18, 15, 2, 2, '#fff9d6');
        px(c, 26, 20, 1, 1, '#fff9d6');
        px(c, 22, 12, 1, 1, '#fff9d6');
      } else {
        px(c, 18, 18, 10, 3, 'rgba(255,255,255,0.8)');
        px(c, 28, 25, 9, 3, 'rgba(255,255,255,0.7)');
      }
      px(c, 30, 10, 2, 38, p.wainscotDark);
      px(c, 14, 28, 34, 2, p.wainscotDark);
    }

    // Warm diagonal sunlight patch on wooden floor
    c.fillStyle = p.lightBeam;
    c.beginPath();
    c.moveTo(14, 50);
    c.lineTo(50, 50);
    c.lineTo(106, 118);
    c.lineTo(44, 118);
    c.closePath();
    c.fill();

    // 4. Hanging Wooden Signboard (Shop Name!)
    px(c, 74, 5, 92, 17, '#5c3a22');
    px(c, 76, 7, 88, 13, '#7a4f30');
    px(c, 77, 8, 86, 1, '#e8c494');
    c.fillStyle = '#fff5e0';
    c.font = 'bold 9px "Zen Maru Gothic", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('🐾 ' + state.shopName, 120, 14);

    // 5. A-Frame Standing Menu Board planted firmly ON THE FLOOR beside the counter!
    const menuImg = getSprite('furn_menu_board');
    if (menuImg) {
      drawEllipseShadow(c, 176, 87, 11, 3, 0.28);
      c.save();
      c.imageSmoothingEnabled = true;
      c.drawImage(menuImg, 165, 62, 22, 26);
      c.restore();
    }

    // 6. Hanging Warm Pendant Lamps (AI sprite slot)
    const pendImg = getSprite('furn_pendant_lamp');
    [60, 212, 254, 294].forEach((lx) => {
      if (pendImg) {
        c.save();
        c.imageSmoothingEnabled = true;
        c.drawImage(pendImg, lx - 8, 0, 16, 20);
        c.restore();
      } else {
        px(c, lx, 0, 1, 12, '#5c3a22');
        px(c, lx - 4, 12, 9, 5, '#ffe08a');
        px(c, lx - 3, 11, 7, 2, '#9c683d');
        px(c, lx - 7, 15, 15, 7, 'rgba(255,224,130,0.22)');
      }
    });

    // 7. RIGHT ESPRESSO BAR — BACK LAYER (Grounded Back-Bar Work Counter flush against back wall!)
    const backBarImg = getSprite('furn_back_bar');
    if (backBarImg) {
      c.save();
      c.imageSmoothingEnabled = true;
      c.drawImage(backBarImg, 195, 22, 116, 48);
      c.restore();
    } else if (!getSprite('furn_counter_set')) {
      // Fallback old pixel back counter wall
      px(c, 196, 42, 116, 20, '#d9c6ac');
      px(c, 202, 42, 24, 18, '#5c4030');
      px(c, 204, 44, 20, 14, '#f5ebd6');
      px(c, 206, 46, 16, 4, '#c7915b');
      px(c, 208, 52, 4, 4, '#4a3528');
      px(c, 216, 52, 4, 4, '#4a3528');
      px(c, 230, 47, 9, 13, '#6e472a');
      px(c, 231, 43, 7, 5, '#9c683d');
      px(c, 272, 44, 36, 17, '#6e472a');
      px(c, 274, 46, 32, 13, '#e3f2f5');
      px(c, 276, 53, 28, 1, '#c49668');
      px(c, 277, 49, 6, 4, '#f5a9bc');
      px(c, 286, 49, 6, 4, '#c78c52');
      px(c, 295, 49, 6, 4, '#87b57e');
      px(c, 278, 55, 6, 3, '#f2c973');
      px(c, 289, 55, 7, 3, '#7d4a2d');
    }

    // Steam from espresso machine whenever a cat is brewing!
    const workers = window.GameEngine.getCatWorkers();
    const anyBrewing = Object.values(workers).some((w) => w.state === 'brewing');
    if (anyBrewing) {
      for (let i = 0; i < 3; i++) {
        const phase = (time * 1.4 + i * 0.35) % 1;
        const sy = 41 - phase * 14;
        const sx = 212 + Math.sin(time * 4 + i) * 3;
        c.fillStyle = `rgba(255,252,245,${(1 - phase) * 0.85})`;
        c.fillRect(Math.round(sx), Math.round(sy), 3, 3);
      }
    }
  }

  function drawBaristasBehindCounter(c, time) {
    const state = window.GameState.get();
    const workers = window.GameEngine.getCatWorkers();
    const cafeCats = state.cats.filter((cat) => cat.job === 'barista' && !cat.explore);
    let idx = 0;

    cafeCats.forEach((cat) => {
      const w = workers[cat.id];
      if (!w || w.state !== 'brewing') return;
      const tpl = window.GameState.getCatTemplate(cat.id);
      if (!tpl) return;
      const bx = 262 - idx * 18;
      const by = 64;
      idx++;
      drawPixelCat(c, tpl, bx, by, { time, hat: cat.hat, noShadow: true });

      // Pixel progress bar right above barista cat
      px(c, bx - 12, by - 33, 24, 5, '#4f3628');
      px(c, bx - 11, by - 32, 22, 3, '#f5ebd6');
      px(c, bx - 11, by - 32, Math.round(22 * (w.brewProgress / 100)), 3, '#6f9e73');
    });
  }

  function drawCounterFrontLedge(c) {
    const counterImg = getSprite('furn_counter_set');
    if (counterImg) {
      drawEllipseShadow(c, 253, 82, 59, 4, 0.25);
      c.save();
      c.imageSmoothingEnabled = true;
      c.drawImage(counterImg, 192, 46, 122, 38);
      c.restore();
      return;
    }
    const { p } = getThemePalette();
    // Solid wooden counter front drawn OVER the barista cat's lower body!
    px(c, 194, 59, 118, 4, p.counterTrim);
    px(c, 194, 62, 118, 16, p.counterFront);
    px(c, 194, 62, 118, 2, p.counterTop);
    for (let x = 200; x < 310; x += 10) {
      px(c, x, 64, 1, 13, 'rgba(65,36,18,0.28)');
    }
    px(c, 194, 77, 118, 2, 'rgba(56,32,16,0.35)');
  }

  function drawDecorGridOverlay(c) {
    const D = window.GAME_DATA;
    const state = window.GameState.get();
    const placedMap = {};
    state.placedFurniture.forEach((p) => { placedMap[`${p.col},${p.row}`] = p; });

    for (let r = 0; r < D.GRID_ROWS; r++) {
      for (let col = 0; col < D.GRID_COLS; col++) {
        const x = FLOOR_X + col * TILE_W;
        const y = FLOOR_Y + r * TILE_H;
        const placed = placedMap[`${col},${r}`];

        if (placed && placed.uid === selectedPlacedUid) {
          c.fillStyle = 'rgba(235, 185, 75, 0.42)';
          c.fillRect(x + 1, y + 1, TILE_W - 2, TILE_H - 2);
          c.strokeStyle = '#c47f1d';
        } else if (!placed && (selectedStorageItemId || selectedPlacedUid)) {
          c.fillStyle = 'rgba(111, 158, 115, 0.34)';
          c.fillRect(x + 1, y + 1, TILE_W - 2, TILE_H - 2);
          c.strokeStyle = '#4c7d50';
        } else {
          c.fillStyle = 'rgba(255, 250, 238, 0.16)';
          c.fillRect(x + 1, y + 1, TILE_W - 2, TILE_H - 2);
          c.strokeStyle = 'rgba(108, 70, 43, 0.45)';
        }
        c.lineWidth = 1;
        c.strokeRect(Math.round(x) + 1.5, Math.round(y) + 1.5, Math.round(TILE_W) - 3, Math.round(TILE_H) - 3);
      }
    }
  }

  function drawOrderBubble(c, bx, by, recipeId, progress, isWaitingOrder, isHappy) {
    const x = Math.round(bx);
    const y = Math.round(by);
    if (isHappy) {
      const heartImg = getSprite('ui_heart_bubble');
      if (heartImg) {
        c.save();
        c.imageSmoothingEnabled = true;
        c.drawImage(heartImg, x - 9, y - 15, 18, 18);
        c.restore();
        return;
      }
      px(c, x - 11, y - 11, 22, 11, '#d97a88');
      px(c, x - 10, y - 10, 20, 9, '#fff0f3');
      // Tiny pixel heart
      px(c, x - 3, y - 8, 2, 2, '#e0536b');
      px(c, x + 1, y - 8, 2, 2, '#e0536b');
      px(c, x - 4, y - 7, 8, 2, '#e0536b');
      px(c, x - 2, y - 5, 4, 2, '#e0536b');
      px(c, x - 1, y - 3, 2, 1, '#e0536b');
      return;
    }

    // Crisp speech bubble frame
    const borderCol = isWaitingOrder ? '#d97c38' : '#6e472a';
    px(c, x - 11, y - 18, 22, 18, borderCol);
    px(c, x - 10, y - 17, 20, 16, '#fffdf7');
    px(c, x - 2, y, 4, 2, borderCol);

    drawPixelDish(c, recipeId, x, y - 9);

    if (!isWaitingOrder) {
      px(c, x - 8, y - 4, 16, 2, '#e6d6bf');
      px(c, x - 8, y - 4, Math.round(16 * (progress / 100)), 2, '#6f9e73');
    } else {
      // Cute "!" dot indicator for waiting order
      px(c, x + 8, y - 20, 4, 6, '#e05b4c');
      px(c, x + 9, y - 19, 2, 3, '#fff');
      px(c, x + 9, y - 15, 2, 1, '#fff');
    }
  }

  function drawPendantGlowOverlay(c, time) {
    // Layer 6: 吊燈光暈 (Warm golden light cones cast over the café)
    const lampXs = [58, 212, 260, 302];
    const pulse = 0.94 + Math.sin(time * 2.2) * 0.06;
    c.save();
    lampXs.forEach((lx) => {
      const grad = c.createRadialGradient(lx, 18, 2, lx, 24, 34);
      grad.addColorStop(0, `rgba(255, 238, 175, ${0.28 * pulse})`);
      grad.addColorStop(0.5, `rgba(255, 224, 140, ${0.11 * pulse})`);
      grad.addColorStop(1, 'rgba(255, 224, 140, 0)');
      c.fillStyle = grad;
      c.beginPath();
      c.arc(lx, 24, 34, 0, Math.PI * 2);
      c.fill();
    });
    c.restore();
  }

  function renderFrame() {
    if (!ctx) return;
    const time = performance.now() / 1000;
    const state = window.GameState.get();
    const D = window.GAME_DATA;

    ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
    ctx.imageSmoothingEnabled = false;

    // 1. Room walls, floor, window, signboard, back of espresso counter
    drawRoomBack(ctx, time);

    // 2. Barista cats standing BEHIND the right espresso counter!
    if (!decorateMode) {
      drawBaristasBehindCounter(ctx, time);
    }

    // 3. Solid wooden counter front ledge (physically occludes barista cat's legs!)
    drawCounterFrontLedge(ctx);

    // 4. Decorate mode grid highlight
    if (decorateMode) {
      drawDecorGridOverlay(ctx);
    }

    // 5. Floor Rugs (always beneath tables & feet)
    state.placedFurniture.forEach((p) => {
      if (p.itemId === 'rug_cream') {
        const pos = gridToPx(p.col + 0.5, p.row + 0.55);
        drawPixelFurniture(ctx, p.itemId, pos.x, pos.y);
      }
    });

    // 6. Y-Sorted Draw Queue (furniture, seated/walking guests, cats, tabletop dishes, coin drops!)
    const drawables = [];

    // Furniture
    state.placedFurniture.forEach((p) => {
      if (p.itemId === 'rug_cream') return;
      const meta = window.GameState.getFurnitureMeta(p.itemId);
      const pos = gridToPx(p.col + 0.5, p.row + 0.62);
      if (meta && meta.isSeat) {
        // Chairs behind guest, tabletop slightly in front
        drawables.push({ y: pos.y - 3, draw: () => drawPixelFurniture(ctx, p.itemId, pos.x, pos.y, false) });
        drawables.push({ y: pos.y + 1, draw: () => drawPixelFurniture(ctx, p.itemId, pos.x, pos.y, true) });
      } else {
        drawables.push({ y: pos.y, draw: () => drawPixelFurniture(ctx, p.itemId, pos.x, pos.y) });
      }
    });

    if (!decorateMode) {
      const guests = window.GameEngine.getGuests();
      const drops = window.GameEngine.getCoinDrops();
      const workers = window.GameEngine.getCatWorkers();

      // Guests
      guests.forEach((g) => {
        const isSeated = g.state === 'waiting_order' || g.state === 'waiting_food' || g.state === 'eating';
        let gx, gy;
        if (isSeated) {
          const tablePos = gridToPx(g.col + 0.5, g.row + 0.62);
          gx = tablePos.x + (g.seatSide === 'left' ? -15 : 15);
          gy = tablePos.y - 1;
          drawables.push({
            y: tablePos.y - 1,
            draw: () => {
              drawPixelGuest(ctx, g.guestType, gx, gy, {
                time,
                seated: true,
                faceLeft: g.seatSide === 'right',
                happy: g.state === 'eating'
              });
              // Bubble right above guest's head
              if (g.state === 'waiting_order') {
                drawOrderBubble(ctx, gx, gy - 36, g.recipeId, 0, true, false);
              } else if (g.state === 'waiting_food') {
                drawOrderBubble(ctx, gx, gy - 36, g.recipeId, g.brewProgress, false, false);
              } else if (g.state === 'eating') {
                drawOrderBubble(ctx, gx, gy - 36, g.recipeId, 100, false, true);
              }
            }
          });
          // Served pixel dish placed RIGHT ON TOP OF THE WOODEN TABLE!
          if (g.state === 'eating') {
            drawables.push({
              y: tablePos.y + 2,
              draw: () => drawPixelDish(ctx, g.recipeId, tablePos.x, tablePos.y - 11)
            });
          }
        } else {
          const pos = gridToPx(g.x, g.y);
          const faceRight = updateFacing('guest_' + g.id, pos.x);
          drawables.push({
            y: pos.y,
            draw: () => drawPixelGuest(ctx, g.guestType, pos.x, pos.y, { time, seated: false, faceRight })
          });
        }
      });

      // Collectible Coin Stacks on Tables
      drops.forEach((d) => {
        const pos = gridToPx(d.col + 0.5, d.row + 0.62);
        const bob = Math.sin(time * 6) * 1.5;
        drawables.push({
          y: pos.y + 4,
          draw: () => {
            const coinImg = getSprite('ui_coin_stack');
            if (coinImg) {
              ctx.save();
              ctx.imageSmoothingEnabled = true;
              ctx.drawImage(coinImg, pos.x - 8, pos.y - 18 + bob, 16, 16);
              ctx.restore();
              return;
            }
            px(ctx, pos.x - 5, pos.y - 11 + bob, 10, 6, '#b87d1a');
            px(ctx, pos.x - 4, pos.y - 10 + bob, 8, 4, '#ffd859');
            px(ctx, pos.x - 2, pos.y - 9 + bob, 4, 2, '#fff5b8');
          }
        });
      });

      // Active Floor Cats (walking to bar, delivering tray with pixel dish, or strolling)
      state.cats.filter((cat) => !cat.explore && cat.job !== 'rest').forEach((cat) => {
        const w = workers[cat.id];
        if (!w || w.state === 'brewing') return; // Brewing cats are already behind the counter!
        const tpl = window.GameState.getCatTemplate(cat.id);
        if (!tpl) return;
        const pos = gridToPx(w.x, w.y);
        const walking = w.state === 'to_bar' || w.state === 'delivering';
        const sleepy = w.state === 'sleepy' || cat.stamina <= 0;
        const faceRight = updateFacing('cat_' + cat.id, pos.x);

        drawables.push({
          y: pos.y + 2,
          draw: () => {
            drawPixelCat(ctx, tpl, pos.x, pos.y, { time, walking, sleepy, hat: cat.hat, faceRight });
            // Serving tray with matching pixel dish held in front paw when delivering!
            if (w.state === 'delivering' && w.recipeId) {
              const trayDx = faceRight ? 9 : -9;
              drawPixelDish(ctx, w.recipeId, pos.x + trayDx, pos.y - 11);
            }
          }
        });
      });
    }

    drawables.sort((a, b) => a.y - b.y);
    drawables.forEach((d) => d.draw());

    // 6.5 Pendant Lamp Warm Glow Overlay (吊燈光暈)
    drawPendantGlowOverlay(ctx, time);

    // 7. Drifting Sakura Petals in Kyoto Sakura theme
    if (state.currentTheme === 'sakura_kyoto') {
      petals.forEach((pt) => {
        pt.x = (pt.x + pt.vx) % W;
        pt.y = (pt.y + pt.vy) % H;
        px(ctx, pt.x, pt.y, 2, 2, '#f7b2c4');
      });
    }

    // 8. Floating Pixel Texts (+$48, 💕, ☕)
    floats = floats.filter((f) => {
      f.life -= 0.016;
      f.y -= 0.28;
      if (f.life <= 0) return false;
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life * 1.6);
      ctx.font = 'bold 8px "Zen Maru Gothic", sans-serif';
      const tw = ctx.measureText(f.text).width + 6;
      px(ctx, f.x - tw / 2, f.y - 6, tw, 10, f.bg);
      ctx.fillStyle = f.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f.text, Math.round(f.x), Math.round(f.y - 1));
      ctx.restore();
      return true;
    });

    rafId = requestAnimationFrame(renderFrame);
  }

  /* ================= CANVAS POINTER INTERACTION ================= */
  function handleCanvasClick(e) {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * W;
    const my = ((e.clientY - rect.top) / rect.height) * H;
    const D = window.GAME_DATA;

    if (decorateMode) {
      const col = Math.floor((mx - FLOOR_X) / TILE_W);
      const row = Math.floor((my - FLOOR_Y) / TILE_H);
      if (col >= 0 && col < D.GRID_COLS && row >= 0 && row < D.GRID_ROWS) {
        handleTileClick(col, row);
      }
      return;
    }

    // 1. Check coin drops first
    const drops = window.GameEngine.getCoinDrops();
    for (const d of drops) {
      const pos = gridToPx(d.col + 0.5, d.row + 0.62);
      if (Math.hypot(mx - pos.x, my - (pos.y - 8)) <= 18) {
        window.GameEngine.collectCoinDrop(d.id);
        return;
      }
    }

    // 2. Check barista cats behind counter (click to speed up brewing!)
    if (mx >= 194 && mx <= 312 && my >= 36 && my <= 78) {
      const workers = window.GameEngine.getCatWorkers();
      const brewing = Object.values(workers).find((w) => w.state === 'brewing' && w.guestId);
      if (brewing) {
        window.GameEngine.clickGuest(brewing.guestId);
        return;
      }
    }

    // 3. Check seated guests (click to take order / boost brewing!)
    const guests = window.GameEngine.getGuests();
    for (const g of guests) {
      const isSeated = g.state === 'waiting_order' || g.state === 'waiting_food';
      if (!isSeated) continue;
      const tablePos = gridToPx(g.col + 0.5, g.row + 0.62);
      const gx = tablePos.x + (g.seatSide === 'left' ? -15 : 15);
      const gy = tablePos.y - 16;
      if (Math.hypot(mx - gx, my - gy) <= 24 || Math.hypot(mx - tablePos.x, my - tablePos.y) <= 22) {
        window.GameEngine.clickGuest(g.id);
        return;
      }
    }

    // 4. Check floor cats (click to pet!)
    const state = window.GameState.get();
    const workers = window.GameEngine.getCatWorkers();
    for (const cat of state.cats.filter((c) => !c.explore && c.job !== 'rest')) {
      const w = workers[cat.id];
      if (!w || w.state === 'brewing') continue;
      const pos = gridToPx(w.x, w.y);
      if (Math.hypot(mx - pos.x, my - (pos.y - 10)) <= 16) {
        const res = window.GameEngine.petCat(cat.id);
        if (res.ok) {
          spawnFloat(w.x, w.y, '💕 呼嚕!', 'heart');
          if (window.GameUI) window.GameUI.showToast(res.msg);
        } else if (window.GameUI) {
          window.GameUI.showToast(res.msg);
        }
        return;
      }
    }
  }

  function handleTileClick(col, row) {
    const state = window.GameState.get();
    const placed = state.placedFurniture.find((p) => p.col === col && p.row === row);

    if (placed) {
      selectedPlacedUid = selectedPlacedUid === placed.uid ? null : placed.uid;
      selectedStorageItemId = null;
      window.SoundFX.tap();
      if (window.GameUI) window.GameUI.renderDecorBar();
      return;
    }

    if (selectedPlacedUid) {
      const res = window.GameEngine.moveFurniture(selectedPlacedUid, col, row);
      if (res.ok) selectedPlacedUid = null;
      else if (window.GameUI) window.GameUI.showToast(res.msg);
      if (window.GameUI) window.GameUI.renderDecorBar();
    } else if (selectedStorageItemId) {
      const res = window.GameEngine.placeFurniture(selectedStorageItemId, col, row);
      if (res.ok && window.GameState.getStoredCount(selectedStorageItemId) <= 0) {
        selectedStorageItemId = null;
      } else if (!res.ok && window.GameUI) {
        window.GameUI.showToast(res.msg);
      }
      if (window.GameUI) window.GameUI.renderDecorBar();
    }
  }

  function spawnFloat(col, row, text, kind = 'coin') {
    const pos = gridToPx(col + 0.5, row + 0.25);
    const colors = {
      coin:  { color: '#7a4b09', bg: '#fff2bd' },
      crit:  { color: '#a82a4c', bg: '#ffe0ea' },
      brew:  { color: '#2d5c33', bg: '#e6f5e8' },
      heart: { color: '#b83d5e', bg: '#ffedf2' },
      cost:  { color: '#8a3b2e', bg: '#ffe9e2' }
    };
    const sty = colors[kind] || colors.coin;
    floats.push({ x: pos.x, y: pos.y, text, color: sty.color, bg: sty.bg, life: 1.0 });
  }

  /* ================= MINI PIXEL ICON RENDERERS FOR RIGHT-SIDE UI TABS ================= */
  const iconCache = {};
  function renderMiniIcon(key, size, drawFn) {
    if (iconCache[key]) return iconCache[key];
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const octx = off.getContext('2d');
    octx.imageSmoothingEnabled = false;
    drawFn(octx);
    const url = off.toDataURL('image/png');
    iconCache[key] = url;
    return url;
  }

  function getCatVisual(tpl, isSleepy = false, hat = 'none') {
    if (SPRITE_MANIFEST['cat_' + tpl.id]) {
      return `<img class="px-thumb" src="${SPRITE_MANIFEST['cat_' + tpl.id]}" alt="${tpl.name}" style="object-fit:contain;">`;
    }
    const url = renderMiniIcon(`cat_${tpl.id}_${isSleepy ? 1 : 0}_${hat}`, 34, (c) => {
      drawPixelCat(c, tpl, 17, 31, { sleepy: isSleepy, hat, noShadow: true });
    });
    return `<img class="px-thumb" src="${url}" alt="${tpl.name}">`;
  }

  function getFurnitureVisual(itemId) {
    const directMap = {
      wood_table: 'assets/sprites/furn_wood_table.png',
      window_table: 'assets/sprites/furn_round_table.png'
    };
    if (directMap[itemId]) {
      return `<img class="px-thumb" src="${directMap[itemId]}" alt="${itemId}" style="object-fit:contain;">`;
    }
    const url = renderMiniIcon(`furn_${itemId}`, 44, (c) => {
      const meta = window.GameState.getFurnitureMeta(itemId);
      if (meta && meta.isSeat) {
        drawPixelFurniture(c, itemId, 22, 30, false);
        drawPixelFurniture(c, itemId, 22, 30, true);
      } else {
        drawPixelFurniture(c, itemId, 22, 34);
      }
    });
    return `<img class="px-thumb" src="${url}" alt="${itemId}">`;
  }

  function getDishVisual(recipe, cls = 'px-thumb') {
    if (SPRITE_MANIFEST['dish_' + recipe.id]) {
      return `<img class="${cls}" src="${SPRITE_MANIFEST['dish_' + recipe.id]}" alt="${recipe.name}" style="object-fit:contain;">`;
    }
    const url = renderMiniIcon(`dish_${recipe.id}`, 24, (c) => {
      drawPixelDish(c, recipe.id, 12, 15);
    });
    return `<img class="${cls}" src="${url}" alt="${recipe.name}">`;
  }

  function getGuestVisual(guestType, locked = false) {
    if (SPRITE_MANIFEST['guest_' + guestType.id]) {
      return `<img class="px-thumb ${locked ? 'locked-img' : ''}" src="${SPRITE_MANIFEST['guest_' + guestType.id]}" alt="${guestType.name}" style="object-fit:contain;">`;
    }
    const url = renderMiniIcon(`guest_${guestType.id}`, 34, (c) => {
      drawPixelGuest(c, guestType, 17, 32, { seated: false });
    });
    return `<img class="px-thumb ${locked ? 'locked-img' : ''}" src="${url}" alt="${guestType.name}">`;
  }

  function setDecorateMode(enabled, preselectItemId = null) {
    decorateMode = !!enabled;
    selectedStorageItemId = preselectItemId || null;
    selectedPlacedUid = null;
    if (window.GameUI && window.GameUI.onDecorateModeChange) {
      window.GameUI.onDecorateModeChange(decorateMode);
    }
  }

  function selectStorageItem(itemId) {
    decorateMode = true;
    selectedStorageItemId = itemId;
    selectedPlacedUid = null;
    if (window.GameUI && window.GameUI.onDecorateModeChange) {
      window.GameUI.onDecorateModeChange(true);
    }
  }

  function removeSelectedPlaced() {
    if (!selectedPlacedUid) return;
    window.GameEngine.removeFurniture(selectedPlacedUid);
    selectedPlacedUid = null;
    if (window.GameUI) window.GameUI.renderDecorBar();
  }

  function init() {
    canvas = document.getElementById('cafe-canvas');
    if (!canvas) return;
    canvas.width = W * RENDER_SCALE;
    canvas.height = H * RENDER_SCALE;
    ctx = canvas.getContext('2d');
    canvas.addEventListener('click', handleCanvasClick);
    window.GameEngine.onFloat(({ col, row, text, kind }) => spawnFloat(col, row, text, kind));
    if (!rafId) rafId = requestAnimationFrame(renderFrame);
  }

  return {
    init,
    render: () => {},
    getCatSVG: getCatVisual,
    getFurnitureSVG: getFurnitureVisual,
    getDishVisual,
    getGuestVisual,
    setDecorateMode,
    isDecorateMode: () => decorateMode,
    selectStorageItem,
    getSelectedPlacedUid: () => selectedPlacedUid,
    getSelectedStorageItemId: () => selectedStorageItemId,
    removeSelectedPlaced
  };
})();
