(function () {
  'use strict';
  /* Big-screen Wish Tree. Everything is drawn on one 1920x1080 canvas for smooth motion,
     and the wish card is normal HTML so every language and emoji renders crisply. */

  var W = 1920, H = 1080;
  var CX = 865;                       // tree centre (between the QR panel and the card)
  var POLL_MS = 3000, CARD_MS = 6000, IDLE_MS = 8000;
  var COLORS = {
    red:    ['#FF6B6B', '#B5121B', '#5E070C'],
    gold:   ['#FFF1B8', '#F2C14E', '#8A5A06'],
    green:  ['#9BE7B4', '#2E9E5B', '#0D3B22'],
    silver: ['#FFFFFF', '#C9D1D9', '#6B7580'],
    blue:   ['#A9CBFF', '#2F6FD6', '#0F2E66'],
  };

  var stage = document.getElementById('stage');
  var canvas = document.getElementById('scene');
  var ctx = canvas.getContext('2d');
  var card = document.getElementById('card');
  var cardName = document.getElementById('card-name');
  var cardText = document.getElementById('card-text');
  var countEl = document.getElementById('count');
  var emptyEl = document.getElementById('empty');

  /* ---------- fit the 1920x1080 stage to the screen ---------- */
  function fit() {
    var s = Math.min(window.innerWidth / W, window.innerHeight / H);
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

  function updateCount() {
    var n = wishes.size;
    countEl.textContent = '🎄 ' + n + (n === 1 ? ' wish' : ' wishes') + ' on our tree';
    emptyEl.hidden = n > 0;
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
    if (!fromCache) {
      try { localStorage.setItem('wt-tree-cache', JSON.stringify({ v: data.v, wishes: data.wishes })); } catch (e) { /* full */ }
    }
  }

  // Show the last known tree immediately (also when the network is down).
  try { apply(JSON.parse(localStorage.getItem('wt-tree-cache') || 'null'), true); } catch (e) { /* ignore */ }
  if (!spriteR) makeSprites(radius);
  updateCount();

  function poll() {
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 8000);
    fetch('/wt/api/tree?v=' + encodeURIComponent(version), { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('bad'); return r.json(); })
      .then(function (data) { apply(data, false); })
      .catch(function () { /* stay quiet and keep showing what we have */ })
      .then(function () { clearTimeout(timer); setTimeout(poll, POLL_MS); });
  }
  poll();

  /* ---------- wish card ---------- */
  var highlight = null, cardUntil = 0, lastCardEnd = 0, cardIsNew = false;

  function showCard(o, isNew) {
    highlight = o; cardIsNew = isNew;
    cardName.textContent = (o.name || 'Anonymous') + ':';
    cardText.textContent = o.text;
    cardText.classList.toggle('long', Array.from(o.text).length > 60);
    card.classList.add('show');
    var h = card.offsetHeight || 260;
    var top = Math.max(150, Math.min(H - h - 50, o.y - 110));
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
    if (highlight && card.classList.contains('show')) {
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
    ctx.drawImage(treeLayer, 0, 0);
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
  var cursorTimer;
  document.addEventListener('mousemove', function () {
    document.body.classList.add('show-cursor');
    clearTimeout(cursorTimer);
    cursorTimer = setTimeout(function () { document.body.classList.remove('show-cursor'); }, 2500);
  });

  // For testing only: lets a test page read what is on the tree.
  window.__wishTree = { count: function () { return wishes.size; }, radius: function () { return radius; }, slots: SLOTS.length };
})();
