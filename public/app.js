(function () {
  'use strict';

  var LANGS = ['en', 'ko', 'vi', 'ne'];
  var STORAGE_KEY = 'uc-xmas-lang';
  var SITE = window.SITE || {};
  var I18N = window.I18N || {};
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var current = 'en';
  var hintIndex = -1;
  var countdownState = 'before';

  /* ---------- Helpers ---------- */
  function lookup(lang, key) {
    var value = I18N[lang];
    var parts = key.split('.');
    for (var i = 0; i < parts.length; i++) {
      if (value == null) return undefined;
      value = value[parts[i]];
    }
    return value;
  }
  function t(key) {
    var v = lookup(current, key);
    return v === undefined ? lookup('en', key) : v;
  }
  function localName(obj) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    return obj[current] || obj.en || '';
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  var toastTimer;
  function toast(message) {
    var el = $('[data-toast]');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }

  /* ---------- Language ---------- */
  function initialLang() {
    try {
      var fromUrl = new URLSearchParams(window.location.search).get('lang');
      if (fromUrl && LANGS.indexOf(fromUrl) !== -1) return fromUrl;
    } catch (e) { /* old browser */ }
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved && LANGS.indexOf(saved) !== -1) return saved;
    } catch (e) { /* storage blocked */ }
    var browser = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en']);
    for (var i = 0; i < browser.length; i++) {
      var code = String(browser[i]).toLowerCase().slice(0, 2);
      if (LANGS.indexOf(code) !== -1) return code;
    }
    return 'en';
  }

  function applyLang(lang) {
    current = LANGS.indexOf(lang) !== -1 ? lang : 'en';
    document.documentElement.lang = current;

    $all('[data-i18n]').forEach(function (el) {
      var v = t(el.getAttribute('data-i18n'));
      if (typeof v === 'string') el.textContent = v;
    });
    $all('[data-i18n-aria]').forEach(function (el) {
      var v = t(el.getAttribute('data-i18n-aria'));
      if (typeof v === 'string') el.setAttribute('aria-label', v);
    });
    $all('[data-i18n-alt]').forEach(function (el) {
      var v = t(el.getAttribute('data-i18n-alt'));
      if (typeof v === 'string') el.setAttribute('alt', v);
    });

    document.title = t('meta.title');
    var desc = $('meta[name="description"]');
    if (desc) desc.setAttribute('content', t('meta.description'));

    $all('.lang button').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-lang') === current ? 'true' : 'false');
    });

    try { localStorage.setItem(STORAGE_KEY, current); } catch (e) { /* ignore */ }

    renderMenu();
    renderStampPrize();
    renderStampProgress();
    renderCountdownStatus();
    if (hintIndex >= 0) showHint(false);
  }

  /* ---------- Menu & prizes ---------- */
  function renderMenu() {
    var box = $('[data-menu]');
    if (!box) return;
    var items = SITE.menu || [];
    box.textContent = '';
    if (!items.length) {
      var soon = document.createElement('div');
      soon.className = 'soon';
      var badge = document.createElement('span');
      badge.className = 'soon-badge';
      badge.textContent = t('menu.soon');
      var p = document.createElement('p');
      p.textContent = t('menu.soonText');
      soon.appendChild(badge);
      soon.appendChild(p);
      box.appendChild(soon);
      return;
    }
    var ul = document.createElement('ul');
    ul.className = 'price-list';
    items.forEach(function (item) {
      var li = document.createElement('li');
      var name = document.createElement('span');
      name.textContent = localName(item.name);
      var price = document.createElement('span');
      price.className = 'price';
      price.textContent = item.price || '';
      li.appendChild(name);
      li.appendChild(price);
      ul.appendChild(li);
    });
    box.appendChild(ul);
  }

  /* ---------- Stamp Rally ---------- */
  function renderStampPrize() {
    var el = $('[data-stamp-prize]');
    if (el) el.textContent = localName(SITE.stampPrize) || '';
  }

  function renderStampProgress() {
    var stamps = $all('[data-stamp]');
    if (!stamps.length) return;
    var total = stamps.length;
    var needed = SITE.stampsNeeded || 5;
    var have = stamps.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; }).length;
    var fill = $('[data-progress]');
    if (fill) fill.style.width = (have / total * 100) + '%';
    var goal = $('.progress-goal');
    if (goal) goal.style.left = (needed / total * 100) + '%';
    var countText = String(t('stamp.count')).replace('{n}', have);
    var status = have >= needed
      ? t('stamp.done')
      : String(t('stamp.need')).replace('{k}', needed - have);
    var count = $('[data-stamp-count]');
    if (count) count.textContent = countText + ' · ' + status;
    var card = $('.stamp-card');
    if (card) card.classList.toggle('is-ready', have >= needed);
  }

  function toggleStamp(btn) {
    var on = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    renderStampProgress();
  }

  function resetStamps() {
    $all('[data-stamp]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    renderStampProgress();
  }

  /* ---------- Countdown ---------- */
  function pad(n) { return n < 10 ? '0' + n : String(n); }

  function renderCountdownStatus() {
    var status = $('[data-countdown-status]');
    if (!status) return;
    if (countdownState === 'live') status.textContent = t('countdown.live');
    else if (countdownState === 'over') status.textContent = t('countdown.over');
    else status.textContent = '';
  }

  function startCountdown() {
    var wrap = $('[data-countdown]');
    if (!wrap) return;
    var start = Date.parse(SITE.eventStart);
    var end = Date.parse(SITE.eventEnd);
    var cells = {};
    $all('[data-cd]', wrap).forEach(function (el) { cells[el.getAttribute('data-cd')] = el; });

    function set(name, value) {
      var el = cells[name];
      if (!el) return;
      var text = name === 'days' ? String(value) : pad(value);
      if (el.textContent !== text) {
        el.textContent = text;
        if (!reduceMotion) {
          el.classList.remove('tick');
          void el.offsetWidth;
          el.classList.add('tick');
        }
      }
    }

    function tick() {
      var now = Date.now();
      var state = now < start ? 'before' : (now < end ? 'live' : 'over');
      if (state !== countdownState) {
        countdownState = state;
        wrap.setAttribute('data-state', state);
        renderCountdownStatus();
      }
      if (state === 'before') {
        var diff = Math.max(0, start - now);
        var days = Math.floor(diff / 86400000); diff -= days * 86400000;
        var hours = Math.floor(diff / 3600000); diff -= hours * 3600000;
        var minutes = Math.floor(diff / 60000); diff -= minutes * 60000;
        var seconds = Math.floor(diff / 1000);
        set('days', days);
        set('hours', hours);
        set('minutes', minutes);
        set('seconds', seconds);
      }
    }
    countdownState = '';
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- Mystery Santa ---------- */
  function showHint(advance) {
    var hints = t('santa.hints') || [];
    if (!hints.length) return;
    if (advance) hintIndex = (hintIndex + 1) % hints.length;
    var el = $('[data-hint]');
    if (!el) return;
    el.textContent = hints[hintIndex];
    if (advance && !reduceMotion) {
      el.classList.remove('show');
      void el.offsetWidth;
      el.classList.add('show');
    }
  }

  function wiggleSanta() {
    var fig = $('.santa-figure');
    if (!fig || reduceMotion) return;
    fig.classList.remove('wiggle');
    void fig.getBoundingClientRect();
    fig.classList.add('wiggle');
  }

  /* ---------- Calendar ---------- */
  function icsDate(iso) {
    return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  }
  function icsEscape(s) {
    return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  }
  function downloadCalendar() {
    var pageUrl = window.location.origin + window.location.pathname;
    var lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//UC Christmas Market//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      'UID:uc-christmas-market-20261208@uc-christmas-market',
      'DTSTAMP:' + icsDate(new Date().toISOString()),
      'DTSTART:' + icsDate(SITE.eventStart),
      'DTEND:' + icsDate(SITE.eventEnd),
      'SUMMARY:' + icsEscape(t('ics.title')),
      'LOCATION:' + icsEscape(t('info.place') + ', ' + t('info.address')),
      'DESCRIPTION:' + icsEscape(t('hero.tagline') + ' ' + pageUrl),
      'END:VEVENT',
      'END:VCALENDAR'
    ];
    var blob = new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'uc-christmas-market.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    toast(t('toast.calendar'));
  }

  /* ---------- Share ---------- */
  function share() {
    var url = window.location.origin + window.location.pathname + '?lang=' + current;
    var data = { title: t('meta.title'), text: t('hero.tagline'), url: url };
    if (navigator.share) {
      navigator.share(data).catch(function () { /* user closed the sheet */ });
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { toast(t('toast.copied')); }, function () { toast(url); });
    } else {
      toast(url);
    }
  }

  /* ---------- Snow ---------- */
  function startSnow() {
    var canvas = $('.snow');
    if (!canvas || reduceMotion || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var width = 0, height = 0, flakes = [], raf = 0, visible = true;

    function makeFlake(anywhere) {
      return {
        x: Math.random() * width,
        y: anywhere ? Math.random() * height : -6,
        r: Math.random() * 2.4 + 0.8,
        speed: Math.random() * 0.6 + 0.35,
        drift: Math.random() * Math.PI * 2,
        alpha: Math.random() * 0.5 + 0.35
      };
    }
    function resize() {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (w === width && Math.abs(h - height) < 80) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = w; height = h;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.round(Math.min(110, w / 7));
      flakes = [];
      for (var i = 0; i < count; i++) flakes.push(makeFlake(true));
    }
    function frame() {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#FFF6E9';
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.speed;
        f.drift += 0.012;
        f.x += Math.sin(f.drift) * 0.35;
        if (f.y > height + 6) flakes[i] = f = makeFlake(false);
        ctx.globalAlpha = f.alpha;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }
    function play() { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); }
    function pause() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }

    resize();
    var resizeTimer;
    window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(resize, 200); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); else play(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) play(); else pause();
      }).observe(canvas);
    }
    play();
  }

  /* ---------- Scroll reveal ---------- */
  function startReveal() {
    var items = $all('.reveal');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (el, i) {
      el.style.transitionDelay = (i % 3) * 80 + 'ms';
      io.observe(el);
    });
  }

  /* ---------- Wire up ---------- */
  function init() {
    var dev = $('[data-developer]');
    if (dev && SITE.developer) dev.textContent = SITE.developer;
    var map = $('[data-map]');
    if (map && SITE.mapUrl) map.setAttribute('href', SITE.mapUrl);
    var insta = $('[data-instagram]');
    if (insta && SITE.instagram) insta.setAttribute('href', SITE.instagram);

    $all('.lang button').forEach(function (btn) {
      btn.addEventListener('click', function () { applyLang(btn.getAttribute('data-lang')); });
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest) return;
      var stamp = e.target.closest('[data-stamp]');
      if (stamp) { toggleStamp(stamp); return; }
      var target = e.target.closest('[data-action]');
      if (!target) return;
      var action = target.getAttribute('data-action');
      if (action === 'calendar') downloadCalendar();
      else if (action === 'share') share();
      else if (action === 'santa') { wiggleSanta(); showHint(true); }
      else if (action === 'reset-stamps') resetStamps();
    });

    applyLang(initialLang());
    startCountdown();
    startSnow();
    startReveal();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
