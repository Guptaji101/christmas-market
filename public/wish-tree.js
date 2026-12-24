(function () {
  'use strict';
  /* Permanent copy of the 2026 Wish Tree: the wishes come from wish-tree-data.js, no server needed.
     Based on wish-tree/public/tree.js. Everything is drawn on one 1920x1080 canvas for smooth motion,
     and the wish card is normal HTML so every language and emoji renders crisply. */

  var W = 1920, H = 1080;
  var CX = 865;                       // tree centre (between the QR panel and the card)
  var CARD_MS = 6000, IDLE_MS = 8000;
  var COLORS = {
    red:    ['#FF6B6B', '#B5121B', '#5E070C'],
    gold:   ['#FFF1B8', '#F2C14E', '#8A5A06'],
    green:  ['#9BE7B4', '#2E9E5B', '#0D3B22'],
    silver: ['#FFFFFF', '#C9D1D9', '#6B7580'],
    blue:   ['#A9CBFF', '#2F6FD6', '#0F2E66'],
  };

  var TEXT = {
    en: { count: '🎄 {n} wishes on our tree', thanks: 'Thank you for your wishes!', hint: 'Tap an ornament to read its wish', home: 'Home', title: 'Wish Tree' },
    ko: { count: '🎄 소원 {n}개가 달렸어요', thanks: '소원을 나눠 주셔서 감사합니다!', hint: '장식을 누르면 소원을 읽을 수 있어요', home: '홈', title: '소원 나무' },
    vi: { count: '🎄 {n} điều ước trên cây', thanks: 'Cảm ơn những điều ước của bạn!', hint: 'Chạm vào quả châu để đọc điều ước', home: 'Trang chủ', title: 'Cây điều ước' },
    ne: { count: '🎄 रूखमा {n} वटा इच्छा', thanks: 'तपाईंको इच्छाका लागि धन्यवाद!', hint: 'इच्छा पढ्न सजावटमा थिच्नुहोस्', home: 'गृहपृष्ठ', title: 'इच्छा रूख' },
  };
  var lang = 'en';
  try { lang = localStorage.getItem('uc-xmas-lang') || (navigator.language || 'en').slice(0, 2); } catch (e) { /* storage blocked */ }
  if (!TEXT[lang]) lang = 'en';
  document.documentElement.lang = lang;
  Array.prototype.forEach.call(document.querySelectorAll('[data-t]'), function (el) { el.textContent = TEXT[lang][el.getAttribute('data-t')]; });

  var stage = document.getElementById('stage');
  var canvas = document.getElementById('scene');
  var ctx = canvas.getContext('2d');
  var card = document.getElementById('card');
  var cardName = document.getElementById('card-name');
  var cardText = document.getElementById('card-text');
  var countEl = document.getElementById('count');

  /* ---------- fit the 1920x1080 stage to the screen ---------- */
  function fit() {
    var w = document.documentElement.clientWidth, h = document.documentElement.clientHeight;
    var phone = w < h;   // upright phone or tablet: tree on top, wish card below it (see body.phone in tree.css)
    var s = phone ? Math.min(w / 730, h / 1560) : Math.min(w / W, h / H);
    document.body.classList.toggle('phone', phone);
    stage.style.width = phone ? w / s + 'px' : '';
    stage.style.height = phone ? h / s + 'px' : '';
    stage.style.setProperty('--scene-left', (phone ? w / s / 2 - CX : 0) + 'px');
    stage.style.transform = 'scale(' + s + ') translate(-50%, -50%)';
  }
  window.addEventListener('resize', fit);
  fit();

  /* ---------- seeded random, so the layout is identical on every reload ---------- */
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* ---------- tree shape ---------- */
  var TIERS = [];
  for (var i = 0; i < 5; i++) TIERS.push({ top: 185 + i * 130, h: 230, hw: 120 + i * 65 });
  var BASE_Y = TIERS[4].top + TIERS[4].h;          // 935
  function halfWidthAt(y) {
    var best = 0;
    TIERS.forEach(function (t) {
      if (y >= t.top && y <= t.top + t.h) best = Math.max(best, t.hw * (y - t.top) / t.h);
    });
    return best;
  }

  /* ---------- ornament slots: a fixed hex grid inside the tree, spread out evenly ---------- */
  var SLOTS = (function () {
    var target = 520, s = 40, pts;
    do {
      pts = [];
      var row = 0;
      for (var y = 240; y <= BASE_Y - 14; y += s * 0.866, row++) {
        var hw = halfWidthAt(y) - s * 0.6;
        if (hw <= 0) continue;
        var off = (row % 2) * s / 2;
        for (var x = CX - hw + ((hw * 2) % s) / 2 + off; x <= CX + hw; x += s) {
          if (Math.abs(x - CX) <= hw) pts.push({ x: x, y: y });
        }
      }
      s -= 0.5;
    } while (pts.length < target && s > 12);
    // Order: farthest-point sampling from the top, so each new ornament lands where the tree is emptiest.
    var order = [], used = new Array(pts.length).fill(false), dist = new Array(pts.length).fill(Infinity);
    var first = 0;
    pts.forEach(function (p, k) { if (p.y < pts[first].y || (p.y === pts[first].y && Math.abs(p.x - CX) < Math.abs(pts[first].x - CX))) first = k; });
    var cur = first;
    for (var n = 0; n < pts.length; n++) {
      used[cur] = true; order.push(pts[cur]);
      var bestK = -1, bestD = -1;
      for (var k = 0; k < pts.length; k++) {
        if (used[k]) continue;
        var dx = pts[k].x - pts[cur].x, dy = pts[k].y - pts[cur].y;
        var d = dx * dx + dy * dy;
        if (d < dist[k]) dist[k] = d;
        if (dist[k] > bestD) { bestD = dist[k]; bestK = k; }
      }
      cur = bestK;
      if (cur < 0) break;
    }
    order.spacing = s + 0.5;
    return order;
  })();

  function slotPos(slot) {
    var p = SLOTS[slot % SLOTS.length];
    if (slot < SLOTS.length) return p;
    var r = rng(slot)();
    return { x: p.x + (r - 0.5) * 8, y: p.y + (r - 0.5) * 8 };
  }

  /* ---------- static tree picture (drawn once) ---------- */
  var treeLayer = document.createElement('canvas');
  treeLayer.width = W; treeLayer.height = H;
  (function drawTree() {
    var g = treeLayer.getContext('2d');
    // trunk
    var tg = g.createLinearGradient(CX - 40, 0, CX + 40, 0);
    tg.addColorStop(0, '#3B1D0E'); tg.addColorStop(.5, '#6B3A1E'); tg.addColorStop(1, '#3B1D0E');
    g.fillStyle = tg;
    g.fillRect(CX - 38, BASE_Y - 20, 76, 85);
    // tiers, back to front
    TIERS.forEach(function (t, idx) {
      var grad = g.createLinearGradient(CX - t.hw, t.top, CX + t.hw, t.top + t.h);
      grad.addColorStop(0, '#0F3A22'); grad.addColorStop(.45, '#184F30'); grad.addColorStop(1, '#0C2E1B');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(CX, t.top);
      var bottom = t.top + t.h, waves = 7 + idx * 2;
      g.lineTo(CX + t.hw, bottom - 8);
      for (var w = waves; w >= 0; w--) {
        var x = CX - t.hw + (2 * t.hw) * (w / waves);
        g.quadraticCurveTo(x + t.hw / waves, bottom + 18, x, bottom - 6);
      }
      g.closePath();
      g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 24; g.shadowOffsetY = 10;
      g.fill();
      g.shadowColor = 'transparent';
      // soft highlight on the left side of each tier
      var hl = g.createLinearGradient(CX - t.hw, 0, CX, 0);
      hl.addColorStop(0, 'rgba(120, 200, 140, .10)'); hl.addColorStop(1, 'rgba(120, 200, 140, 0)');
      g.fillStyle = hl;
      g.fill();
    });
  })();

  /* ---------- scenery: soft, translucent pictures around the tree (drawn once) ----------
     back layer  = moon, distant hills and pines, snowy ground, Santa and reindeer (behind the tree)
     front layer = gifts under the tree (in front of the trunk) */
  var GROUND_Y = 1032;
  function layer() { var c = document.createElement('canvas'); c.width = W; c.height = H; return c; }

  // Draws a figure at full strength on its own canvas, then lays it down see-through,
  // so overlapping shapes never look darker than the rest.
  function ghost(target, alpha, draw) {
    var c = layer(), g = c.getContext('2d');
    draw(g);
    var t = target.getContext('2d');
    t.globalAlpha = alpha; t.drawImage(c, 0, 0); t.globalAlpha = 1;
  }

  function santa(g, x, y, s) {                         // negative s = facing left
    g.save(); g.translate(x, y); g.scale(s, Math.abs(s));
    g.fillStyle = '#FFF8EC';
    // sack over the shoulder
    g.beginPath(); g.ellipse(-62, -118, 42, 52, -0.35, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(-40, -164); g.quadraticCurveTo(-30, -182, -18, -176); g.lineTo(-30, -152); g.fill();
    // boots, legs, coat
    g.beginPath(); g.roundRect(-34, -16, 28, 16, 6); g.roundRect(4, -16, 34, 16, 6); g.fill();
    g.fillRect(-26, -62, 22, 50); g.fillRect(4, -62, 22, 50);
    g.beginPath(); g.ellipse(0, -98, 54, 56, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(-50, -80); g.lineTo(-58, -50); g.lineTo(58, -50); g.lineTo(50, -80); g.fill();
    // arm holding the sack
    g.beginPath(); g.ellipse(-30, -128, 14, 30, 0.9, 0, Math.PI * 2); g.fill();
    // head, beard, hat
    g.beginPath(); g.arc(10, -166, 24, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(-12, -162); g.quadraticCurveTo(-6, -116, 14, -112); g.quadraticCurveTo(36, -118, 36, -160); g.fill();
    g.beginPath(); g.moveTo(-16, -182); g.quadraticCurveTo(0, -232, -40, -214); g.lineTo(34, -184); g.fill();
    g.beginPath(); g.arc(-42, -212, 10, 0, Math.PI * 2); g.fill();
    // gold details: hat brim, belt, buckle, coat trim
    g.fillStyle = '#F2C14E';
    g.beginPath(); g.roundRect(-20, -190, 58, 12, 6); g.fill();
    g.fillRect(-54, -84, 108, 10);
    g.strokeStyle = '#8E0E15'; g.lineWidth = 3; g.strokeRect(-9, -86, 18, 14);
    g.fillRect(-58, -54, 116, 6);
    // face (cut out of the silhouette)
    g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.arc(18, -170, 2.6, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  function reindeer(g, x, y, s, flip, nose) {
    g.save(); g.translate(x, y); g.scale(flip ? -s : s, s);
    g.fillStyle = '#FFF8EC';
    g.beginPath(); g.ellipse(0, -100, 72, 32, -0.05, 0, Math.PI * 2); g.fill();           // body
    g.beginPath(); g.ellipse(68, -112, 10, 7, -0.6, 0, Math.PI * 2); g.fill();           // tail
    [[-52, -2], [-36, 3], [38, -3], [54, 2]].forEach(function (l) {                      // legs
      g.beginPath(); g.moveTo(l[0] - 6, -92); g.lineTo(l[0] + 6, -92);
      g.lineTo(l[0] + 4 + l[1], -4); g.lineTo(l[0] - 4 + l[1], -4); g.fill();
      g.beginPath(); g.ellipse(l[0] + l[1], -4, 7, 5, 0, 0, Math.PI * 2); g.fill();
    });
    g.beginPath(); g.moveTo(-40, -124); g.lineTo(-74, -182); g.lineTo(-56, -190); g.lineTo(-22, -116); g.fill(); // neck
    g.beginPath(); g.ellipse(-82, -188, 28, 15, -0.35, 0, Math.PI * 2); g.fill();       // head
    g.beginPath(); g.ellipse(-62, -206, 12, 5, -1.1, 0, Math.PI * 2); g.fill();         // ear
    g.strokeStyle = '#FFF8EC'; g.lineWidth = 5; g.lineCap = 'round';                    // antlers
    [[-70, 0], [-58, 10]].forEach(function (a) {
      g.beginPath(); g.moveTo(a[0], -198); g.quadraticCurveTo(a[0] - 4 + a[1], -240, a[0] + 22 + a[1], -270); g.stroke();
      g.beginPath(); g.moveTo(a[0] + 2 + a[1] * 0.5, -226); g.lineTo(a[0] - 18 + a[1], -244); g.stroke();
      g.beginPath(); g.moveTo(a[0] + 10 + a[1], -248); g.lineTo(a[0] + 2 + a[1], -270); g.stroke();
    });
    g.fillStyle = '#F2C14E';                                                            // gold harness
    g.beginPath(); g.roundRect(-46, -128, 12, 56, 5); g.fill();
    g.beginPath(); g.arc(-40, -84, 7, 0, Math.PI * 2); g.fill();
    if (nose) { g.fillStyle = '#FF4B4B'; g.beginPath(); g.arc(-108, -180, 8, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }

  function snowman(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = '#FFF8EC';
    g.beginPath(); g.arc(0, -48, 50, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(0, -122, 36, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(0, -178, 26, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#B5121B';                                                              // scarf
    g.beginPath(); g.roundRect(-30, -158, 60, 12, 6); g.fill();
    g.beginPath(); g.roundRect(10, -156, 12, 38, 5); g.fill();
    g.fillStyle = '#F2C14E';                                                              // hat + carrot nose
    g.beginPath(); g.roundRect(-30, -204, 60, 8, 4); g.fill();
    g.fillRect(-20, -236, 40, 34);
    g.beginPath(); g.moveTo(4, -180); g.lineTo(30, -175); g.lineTo(4, -172); g.fill();
    g.strokeStyle = '#FFF8EC'; g.lineWidth = 4; g.lineCap = 'round';                     // twig arms
    g.beginPath(); g.moveTo(-34, -128); g.lineTo(-78, -160); g.moveTo(-62, -148); g.lineTo(-70, -170); g.stroke();
    g.beginPath(); g.moveTo(34, -128); g.lineTo(78, -152); g.moveTo(64, -144); g.lineTo(76, -166); g.stroke();
    g.globalCompositeOperation = 'destination-out';                                       // eyes + buttons
    [[-9, -186, 3.5], [9, -186, 3.5], [0, -128, 4], [0, -108, 4], [0, -62, 4.5]].forEach(function (d) {
      g.beginPath(); g.arc(d[0], d[1], d[2], 0, Math.PI * 2); g.fill();
    });
    g.restore();
  }

  function gift(g, x, w, h, body, ribbon) {
    var y = GROUND_Y - h;
    var grad = g.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, body[0]); grad.addColorStop(1, body[1]);
    g.fillStyle = grad;
    g.beginPath(); g.roundRect(x, y, w, h, 6); g.fill();
    g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x, y, w, h * 0.18);                // lid shine
    g.fillStyle = ribbon;
    g.fillRect(x + w / 2 - 6, y, 12, h); g.fillRect(x, y + h * 0.42, w, 10);
    var bx = x + w / 2, by = y - 2;                                                      // bow
    g.beginPath(); g.ellipse(bx - 13, by - 8, 14, 8, -0.5, 0, Math.PI * 2); g.ellipse(bx + 13, by - 8, 14, 8, 0.5, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(bx, by - 4, 6, 0, Math.PI * 2); g.fill();
  }

  var sceneBack = layer(), sceneFront = layer();
  (function drawScenery() {
    var r = rng(1225), g = sceneBack.getContext('2d');
    // soft moon, top right
    var mg = g.createRadialGradient(1792, 118, 40, 1792, 118, 190);
    mg.addColorStop(0, 'rgba(255,241,184,.22)'); mg.addColorStop(1, 'rgba(255,241,184,0)');
    g.fillStyle = mg; g.beginPath(); g.arc(1792, 118, 190, 0, Math.PI * 2); g.fill();
    ghost(sceneBack, 0.34, function (c) {                    // crescent moon
      c.fillStyle = '#FFF8EC'; c.beginPath(); c.arc(1792, 118, 52, 0, Math.PI * 2); c.fill();
      c.globalCompositeOperation = 'destination-out';
      c.beginPath(); c.arc(1816, 102, 46, 0, Math.PI * 2); c.fill();
    });

    // distant hills and a row of small pines
    g.fillStyle = 'rgba(58,5,8,.35)';
    g.beginPath(); g.moveTo(0, 1000);
    g.bezierCurveTo(320, 900, 620, 960, 960, 930); g.bezierCurveTo(1300, 900, 1600, 960, 1920, 910);
    g.lineTo(1920, H); g.lineTo(0, H); g.fill();
    g.fillStyle = 'rgba(40,3,6,.38)';
    for (var px = 20; px < W; px += 46 + r() * 50) {
      var ph = 50 + r() * 90, base = 990 - Math.sin(px / 300) * 30;
      g.beginPath(); g.moveTo(px, base - ph); g.lineTo(px + ph * 0.32, base); g.lineTo(px - ph * 0.32, base); g.fill();
    }

    // snowy ground with a gentle glow under the tree
    var sg = g.createLinearGradient(0, 985, 0, H);
    sg.addColorStop(0, 'rgba(255,248,236,.16)'); sg.addColorStop(1, 'rgba(255,248,236,.30)');
    g.fillStyle = sg;
    g.beginPath(); g.moveTo(0, 1040);
    g.bezierCurveTo(400, 990, 700, 1010, 960, 1000); g.bezierCurveTo(1250, 990, 1600, 1030, 1920, 1000);
    g.lineTo(1920, H); g.lineTo(0, H); g.fill();
    var pool = g.createRadialGradient(CX, 1020, 40, CX, 1020, 520);
    pool.addColorStop(0, 'rgba(255,225,150,.22)'); pool.addColorStop(1, 'rgba(255,225,150,0)');
    g.fillStyle = pool; g.beginPath(); g.ellipse(CX, 1020, 520, 90, 0, 0, Math.PI * 2); g.fill();

    // Santa (left, under the QR panel) and two reindeer (right), as soft see-through figures
    // A snowman under the QR panel; Santa and two reindeer to the right of the tree, all facing it.
    ghost(sceneBack, 0.30, function (c) { snowman(c, 250, GROUND_Y + 4, 0.62); });
    ghost(sceneBack, 0.34, function (c) { santa(c, 1340, GROUND_Y + 6, -0.9); });
    ghost(sceneBack, 0.28, function (c) {
      reindeer(c, 1770, GROUND_Y + 4, 0.74, false, false);
      reindeer(c, 1560, GROUND_Y + 8, 0.84, false, true);
    });

    // gifts under the tree
    ghost(sceneFront, 0.82, function (c) {
      gift(c, CX - 330, 118, 78,  ['#C8102E', '#7E0A12'], '#F2C14E');
      gift(c, CX - 205, 92, 112,  ['#F2C14E', '#B8821C'], '#B5121B');
      gift(c, CX - 105, 150, 66,  ['#2E9E5B', '#14522F'], '#FFF8EC');
      gift(c, CX + 58,  100, 96,  ['#FFF8EC', '#D9CBB0'], '#2E9E5B');
      gift(c, CX + 170, 128, 70,  ['#2F6FD6', '#173C80'], '#F2C14E');
      gift(c, CX + 308, 78,  54,  ['#C8102E', '#7E0A12'], '#FFF8EC');
      gift(c, CX - 400, 64,  46,  ['#2E9E5B', '#14522F'], '#F2C14E');
    });
  })();

  // tiny twinkling stars in the sky (kept faint so the tree stays the star of the show)
  var SKY = [];
  (function () {
    var r = rng(77);
    while (SKY.length < 60) {
      var x = r() * W, y = 95 + r() * 520;
      if (x > 470 && x < 1260 && y > 120) continue;        // keep the area around the tree clear
      SKY.push({ x: x, y: y, s: 0.8 + r() * 1.6, ph: r() * 6.28, sp: 0.4 + r() * 0.8 });
    }
  })();
  function drawSky(t) {
    ctx.fillStyle = '#FFF1B8';
    SKY.forEach(function (st) {
      ctx.globalAlpha = 0.12 + 0.38 * (0.5 + 0.5 * Math.sin(t / 1000 * st.sp + st.ph));
      ctx.beginPath(); ctx.arc(st.x, st.y, st.s, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  /* ---------- lights, bokeh, snow ---------- */
  var r0 = rng(2026);
  var LIGHTS = [];
  TIERS.forEach(function (t, idx) {
    var y0 = t.top + t.h * 0.78, hw = t.hw * 0.86, n = 10 + idx * 4;
    for (var k = 0; k <= n; k++) {
      var u = k / n, x = CX - hw + 2 * hw * u;
      var y = y0 - 26 * (1 - u) + 30 * Math.sin(Math.PI * u) * 0.9 - 10;
      LIGHTS.push({ x: x, y: y, ph: r0() * 6.28, sp: 0.8 + r0() * 0.9, c: ['#FFE9A8', '#FFD36B', '#FFF8EC', '#FF9C7A'][k % 4] });
    }
  });
  var BOKEH = [];
  for (var b = 0; b < 26; b++) {
    BOKEH.push({ x: r0() * W, y: r0() * H, r: 30 + r0() * 90, a: 0.05 + r0() * 0.1, sp: 4 + r0() * 8, c: r0() < 0.5 ? '255, 200, 110' : '255, 120, 90' });
  }
  var SNOW = [];
  for (var f = 0; f < 150; f++) {
    SNOW.push({ x: r0() * W, y: r0() * H, r: 1.2 + r0() * 3.2, sp: 18 + r0() * 38, dr: r0() * 6.28, a: 0.45 + r0() * 0.45 });
  }
  var SPARKS = [];

  /* ---------- ornament sprites (re-made only when the size changes) ---------- */
  var sprites = {}, spriteR = 0;
  function makeSprites(r) {
    spriteR = r;
    Object.keys(COLORS).forEach(function (name) {
      var c = COLORS[name], size = Math.ceil(r * 2 + 8);
      var s = document.createElement('canvas');
      s.width = size; s.height = size;
      var g = s.getContext('2d'), m = size / 2;
      var grad = g.createRadialGradient(m - r * 0.35, m - r * 0.4, r * 0.1, m, m, r);
      grad.addColorStop(0, c[0]); grad.addColorStop(0.45, c[1]); grad.addColorStop(1, c[2]);
      g.fillStyle = grad;
      g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)';
      g.beginPath(); g.ellipse(m - r * 0.35, m - r * 0.42, r * 0.22, r * 0.14, -0.6, 0, Math.PI * 2); g.fill();
      sprites[name] = s;
    });
  }

  /* ---------- wishes ---------- */
  var wishes = new Map();   // id -> { id, name, text, color, slot, x, y, born }
  var version = '';
  var initialised = false;
  var radius = 30;
  var queue = [];

  function recomputeRadius() {
    var list = Array.from(wishes.values());
    var minD = Infinity;
    for (var a = 0; a < list.length; a++) {
      for (var c = a + 1; c < list.length; c++) {
        var dx = list[a].x - list[c].x, dy = list[a].y - list[c].y;
        var d = dx * dx + dy * dy;
        if (d < minD) minD = d;
      }
    }
    var nn = Math.sqrt(minD);
    var r = Math.max(SLOTS.spacing * 0.42, Math.min(34, nn * 0.42));
    radius = Math.round(r * 2) / 2;
    if (radius !== spriteR) makeSprites(radius);
  }

  // The counter box changes size when a phone is turned, so fit the text again.
  window.addEventListener('resize', function () { if (wishes.size) updateCount(); });
  function updateCount() {
    var n = wishes.size;
    countEl.textContent = TEXT[lang].count.replace('{n}', n);
    // Shrink the text until it fits inside its box (e.g. "🎄 1234 wishes on our tree").
    var size = 30;
    countEl.style.fontSize = size + 'px';
    while (countEl.scrollWidth > countEl.clientWidth && size > 16) countEl.style.fontSize = (--size) + 'px';
  }

  function apply(data, fromCache) {
    if (!data || data.same || !Array.isArray(data.wishes)) return;
    version = data.v || '';
    var seen = new Set(), now = performance.now(), fresh = [];
    data.wishes.forEach(function (w) {
      seen.add(w.id);
      var existing = wishes.get(w.id);
      var pos = slotPos(w.slot);
      if (existing) {
        existing.name = w.name; existing.text = w.text; existing.color = w.color;
        if (existing.slot !== w.slot) { existing.slot = w.slot; existing.x = pos.x; existing.y = pos.y; }
      } else {
        var o = { id: w.id, name: w.name, text: w.text, color: COLORS[w.color] ? w.color : 'red', slot: w.slot, x: pos.x, y: pos.y, born: 0 };
        wishes.set(w.id, o);
        if (initialised && !fromCache) fresh.push(o);
      }
    });
    Array.from(wishes.keys()).forEach(function (id) {
      if (!seen.has(id)) { wishes.delete(id); queue = queue.filter(function (q) { return q.id !== id; }); if (highlight && highlight.id === id) endCard(); }
    });
    // New wishes drop in one after another; show the cards of (at most) the latest 6.
    fresh.forEach(function (o, k) { o.born = now + k * 450; });
    fresh.slice(-6).forEach(function (o) { queue.push(o); });
    initialised = true;
    recomputeRadius();
    updateCount();
  }

  apply({ v: '1', wishes: window.WISHES || [] }, true);
  if (!spriteR) makeSprites(radius);
  updateCount();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(updateCount);   // re-fit once Lora has loaded


  /* ---------- wish card ---------- */
  var highlight = null, cardUntil = 0, lastCardEnd = 0, cardIsNew = false;

  function showCard(o, isNew) {
    highlight = o; cardIsNew = isNew;
    // Hide "�" (a character that was broken on the visitor's phone) in wishes saved before the server fix.
    var fix = function (s) { return String(s || '').replace(/�/g, '').trim(); };
    cardName.textContent = (fix(o.name) || 'Anonymous') + ':';
    cardText.textContent = fix(o.text);
    cardText.classList.toggle('long', Array.from(o.text).length > 60);
    card.classList.add('show');
    var h = card.offsetHeight || 260;
    var top = Math.max(150, Math.min(800 - h, o.y - 110));   // stays above Santa and the reindeer
    card.style.top = top + 'px';
    card.style.setProperty('--tail', Math.max(44, Math.min(h - 44, o.y - top)) + 'px');
    cardUntil = performance.now() + CARD_MS + (isNew ? 900 : 0);
  }
  function endCard() {
    card.classList.remove('show');
    highlight = null; cardUntil = 0; lastCardEnd = performance.now();
  }
  function scheduleCards(now) {
    if (highlight && now >= cardUntil) endCard();
    if (queue.length && (!highlight || !cardIsNew)) {
      var next = queue.shift();
      if (wishes.has(next.id)) showCard(next, true);
      return;
    }
    if (!highlight && wishes.size && now - lastCardEnd >= IDLE_MS - CARD_MS && now - (cardUntil || 0) >= 0) {
      var list = Array.from(wishes.values()).filter(function (o) { return now > o.born + 1500; });
      if (list.length) {
        var pick = list[Math.floor(Math.random() * list.length)];
        if (list.length > 1 && lastPicked === pick.id) pick = list[(list.indexOf(pick) + 1) % list.length];
        lastPicked = pick.id;
        showCard(pick, false);
      }
    }
  }
  var lastPicked = null;

  // Tap or click an ornament to read its wish.
  function ornamentAt(e) {
    var r = canvas.getBoundingClientRect(), k = W / r.width;
    var x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k, best = null, d = Math.max(radius * 1.5, 22 * k);
    wishes.forEach(function (o) { var q = Math.hypot(o.x - x, o.y - y); if (q < d) { d = q; best = o; } });
    return best;
  }
  canvas.addEventListener('click', function (e) {
    var o = ornamentAt(e);
    if (!o) return;
    lastPicked = o.id;
    showCard(o, false);
    cardUntil += 6000;   // a wish someone chose stays a little longer
  });
  canvas.addEventListener('mousemove', function (e) { canvas.style.cursor = ornamentAt(e) ? 'pointer' : ''; });

  /* ---------- animation ---------- */
  function easeOutBounce(x) {
    var n1 = 7.5625, d1 = 2.75;
    if (x < 1 / d1) return n1 * x * x;
    if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
    if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
    return n1 * (x -= 2.625 / d1) * x + 0.984375;
  }
  function burst(x, y) {
    for (var k = 0; k < 16; k++) {
      var a = (Math.PI * 2 * k) / 16, sp = 60 + Math.random() * 90;
      SPARKS.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, life: 1, c: k % 2 ? '#F2C14E' : '#FFF8EC' });
    }
  }

  function drawBackground(t) {
    var bg = ctx.createRadialGradient(CX, 520, 80, CX, 560, 1250);
    bg.addColorStop(0, '#B5121B'); bg.addColorStop(0.55, '#8E0E15'); bg.addColorStop(1, '#3A0508');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    BOKEH.forEach(function (o) {
      var y = (o.y - t * o.sp / 1000) % (H + 200);
      if (y < -100) y += H + 200;
      var g = ctx.createRadialGradient(o.x, y, 0, o.x, y, o.r);
      g.addColorStop(0, 'rgba(' + o.c + ',' + o.a + ')'); g.addColorStop(1, 'rgba(' + o.c + ',0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(o.x, y, o.r, 0, Math.PI * 2); ctx.fill();
    });
  }

  function drawStar(t) {
    var x = CX, y = 162, R = 46, r = 19, glow = 0.55 + 0.25 * Math.sin(t / 900);
    var g = ctx.createRadialGradient(x, y, 4, x, y, 150);
    g.addColorStop(0, 'rgba(242,193,78,' + (0.55 * glow) + ')'); g.addColorStop(1, 'rgba(242,193,78,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 150, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    for (var k = 0; k < 10; k++) {
      var a = -Math.PI / 2 + (Math.PI * k) / 5, rr = k % 2 ? r : R;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    var sg = ctx.createLinearGradient(x, y - R, x, y + R);
    sg.addColorStop(0, '#FFF1B8'); sg.addColorStop(0.5, '#F2C14E'); sg.addColorStop(1, '#C7931F');
    ctx.fillStyle = sg;
    ctx.fill();
  }

  function drawLights(t) {
    LIGHTS.forEach(function (l) {
      var a = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t / 1000 * l.sp + l.ph));
      ctx.globalAlpha = a * 0.35;
      ctx.fillStyle = l.c;
      ctx.beginPath(); ctx.arc(l.x, l.y, 11, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = Math.min(1, a + 0.2);
      ctx.beginPath(); ctx.arc(l.x, l.y, 4.2, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function drawOrnaments(t) {
    var list = Array.from(wishes.values());
    for (var k = 0; k < list.length; k++) {
      var o = list[k];
      if (o.born > t) continue;
      var x = o.x, y = o.y, p = o.born ? Math.min(1, (t - o.born) / 1300) : 1;
      if (p < 1) y = o.y - (1 - easeOutBounce(p)) * (o.y + 80);
      if (o.born && p >= 1 && !o.landed) { o.landed = true; burst(o.x, o.y); }
      var sway = Math.sin(t / 1700 + o.slot) * 1.2;
      var rr = radius;
      if (highlight && highlight.id === o.id) {
        rr = radius * 1.55;
        var g = ctx.createRadialGradient(x, y, rr * 0.6, x, y, rr * 2.6);
        g.addColorStop(0, 'rgba(255,241,184,.85)'); g.addColorStop(1, 'rgba(255,241,184,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, rr * 2.6, 0, Math.PI * 2); ctx.fill();
      }
      // hook + cap
      ctx.strokeStyle = 'rgba(242,193,78,.8)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x, y - rr - 9); ctx.lineTo(x + sway, y - rr - 2); ctx.stroke();
      ctx.fillStyle = '#F2C14E';
      ctx.fillRect(x + sway - rr * 0.28, y - rr - 3, rr * 0.56, Math.max(3, rr * 0.26));
      var s = sprites[o.color] || sprites.red, size = s.width * (rr / spriteR);
      ctx.drawImage(s, x + sway - size / 2, y - size / 2, size, size);
    }
    // gold dotted line from the highlighted ornament to its card
    if (highlight && card.classList.contains('show') && !document.body.classList.contains('phone')) {
      ctx.save();
      ctx.setLineDash([6, 10]);
      ctx.strokeStyle = 'rgba(242,193,78,.85)'; ctx.lineWidth = 3;
      var top = parseFloat(card.style.top) || 300;
      var tail = parseFloat(card.style.getPropertyValue('--tail')) || 80;
      ctx.beginPath(); ctx.moveTo(highlight.x + radius * 1.7, highlight.y); ctx.lineTo(1256, top + tail); ctx.stroke();
      ctx.restore();
    }
  }

  function drawSparks(dt) {
    for (var k = SPARKS.length - 1; k >= 0; k--) {
      var s = SPARKS[k];
      s.life -= dt / 900;
      if (s.life <= 0) { SPARKS.splice(k, 1); continue; }
      s.x += s.vx * dt / 1000; s.y += s.vy * dt / 1000; s.vy += 120 * dt / 1000;
      ctx.globalAlpha = s.life;
      ctx.fillStyle = s.c;
      ctx.beginPath(); ctx.arc(s.x, s.y, 3.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawSnow(dt) {
    ctx.fillStyle = '#FFF8EC';
    SNOW.forEach(function (f) {
      f.y += f.sp * dt / 1000;
      f.dr += dt / 2600;
      f.x += Math.sin(f.dr) * 0.25;
      if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
      ctx.globalAlpha = f.a;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  var last = performance.now();
  function frame(t) {
    var dt = Math.min(64, t - last); last = t;
    scheduleCards(t);
    drawBackground(t);
    drawSky(t);
    ctx.drawImage(sceneBack, 0, 0);
    ctx.drawImage(treeLayer, 0, 0);
    ctx.drawImage(sceneFront, 0, 0);
    drawLights(t);
    drawStar(t);
    drawOrnaments(t);
    drawSparks(dt);
    drawSnow(dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- full screen (button or F key) and cursor ---------- */
  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {});
  }
  document.getElementById('fs').addEventListener('click', toggleFullscreen);
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) toggleFullscreen();
  });
  // For testing only: lets a test page read what is on the tree.
  window.__wishTree = { count: function () { return wishes.size; }, radius: function () { return radius; }, slots: SLOTS.length };
})();
