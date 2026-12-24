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

    var onGallery = document.body.getAttribute('data-page') === 'gallery';
    document.title = t(onGallery ? galleryKey('metaTitle') : 'meta.title');
    var desc = $('meta[name="description"]');
    if (desc) desc.setAttribute('content', t(onGallery ? 'gallery.metaDescription' : 'meta.description'));

    $all('.lang button').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-lang') === current ? 'true' : 'false');
    });

    try { localStorage.setItem(STORAGE_KEY, current); } catch (e) { /* ignore */ }

    renderMenu();
    renderStampPrize();
    renderStampProgress();
    renderCountdownStatus();
    if (hintIndex >= 0) showHint(false);
    renderPastStrip();
    renderGallery();
    if (lightboxOpen) showLightboxPhoto();
  }

  /* ---------- Past markets: home-page strip + gallery page ---------- */
  var NEW_YEAR = 2026;         // photos from this year get their own button; older ones share the other
  var galleryAlbum = '';       // 'now' or 'past'
  var galleryFilter = 'all';
  var galleryShown = [];       // photos currently visible in the grid, in order
  var lightboxIndex = 0;
  var lightboxOpen = false;
  var lightboxReturnFocus = null;

  function galleryItems() { return (SITE.gallery || []).filter(function (p) { return p && p.file; }); }
  function albumItems(album) {
    return galleryItems().filter(function (p) { return (p.year >= NEW_YEAR) === (album === 'now'); });
  }
  // The 2026 texts live in gallery.now, the 2022 – 2025 ones directly in gallery.
  function galleryKey(name) { return galleryAlbum === 'now' ? 'gallery.now.' + name : 'gallery.' + name; }
  // gallery.html#santa opens this year's photos with Santa.
  function initialFilter() { return location.hash === '#santa' ? 'santa' : 'all'; }
  function initialAlbum() {
    if (location.hash === '#2026') return 'now';
    if (location.hash === '#past') return 'past';
    return albumItems('now').length ? 'now' : 'past';
  }
  function thumbSrc(p) { return 'gallery/thumbs/' + p.file + '.webp'; }
  function fullSrc(p) { return 'gallery/' + p.file + '.webp'; }

  // Photo rows on the home page: <ul data-strip="now"> or "past". Photos marked `featured` come first.
  function renderPastStrip() { $all('[data-strip]').forEach(renderStrip); }
  function renderStrip(strip) {
    var album = strip.getAttribute('data-strip');
    var items = albumItems(album);
    var picks = items.filter(function (p) { return p.featured; });
    if (picks.length < 6) picks = picks.concat(items.filter(function (p) { return !p.featured; }));
    picks = picks.slice(0, 6);
    strip.textContent = '';
    picks.forEach(function (p) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = album === 'now' ? 'gallery.html#2026' : 'gallery.html#past';
      var img = document.createElement('img');
      img.src = thumbSrc(p);
      img.alt = localName(p.alt) || localName(p.caption);
      img.loading = 'lazy';
      img.decoding = 'async';
      img.width = 480;
      img.height = 480;
      a.appendChild(img);
      li.appendChild(a);
      strip.appendChild(li);
    });
  }

  // Who took a photo (SITE.photographers); nobody while the name is still empty.
  function photographer(key) {
    var who = (SITE.photographers || {})[key];
    return who && who.name ? who : null;
  }
  function instaHandle(url) { return '@' + url.replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop(); }
  function renderPhotographers() {
    var box = $('[data-photographers]');
    if (!box) return;
    var list = $('[data-photographers-list]', box);
    var items = albumItems(galleryAlbum);
    list.textContent = '';
    Object.keys(SITE.photographers || {}).forEach(function (key) {
      var who = photographer(key);
      if (!who || !items.some(function (p) { return p.by === key; })) return;
      var li = document.createElement('li');
      var card = document.createElement(who.instagram ? 'a' : 'div');
      card.className = 'photographer';
      if (who.instagram) { card.href = who.instagram; card.target = '_blank'; card.rel = 'noopener'; }
      [['strong', who.name], ['span', t('gallery.device.' + who.device)], ['em', who.instagram ? instaHandle(who.instagram) : '']].forEach(function (part) {
        if (!part[1]) return;
        var el = document.createElement(part[0]);
        el.textContent = part[1];
        card.appendChild(el);
      });
      li.appendChild(card);
      list.appendChild(li);
    });
    box.hidden = !list.children.length;
  }

  function renderGallery() {
    var grid = $('[data-gallery]');
    if (!grid) return;
    ['kicker', 'title', 'intro'].forEach(function (name) {
      var el = $('[data-gallery-' + name + ']');
      if (el) { el.setAttribute('data-i18n', galleryKey(name)); el.textContent = t(galleryKey(name)); }
    });
    document.title = t(galleryKey('metaTitle'));
    renderPhotographers();
    $all('[data-album]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-album') === galleryAlbum ? 'true' : 'false');
    });
    galleryShown = albumItems(galleryAlbum).filter(function (p) { return galleryFilter === 'all' || p.category === galleryFilter; });
    grid.textContent = '';
    galleryShown.forEach(function (p, i) {
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'g-item';
      btn.setAttribute('data-photo', String(i));
      var img = document.createElement('img');
      img.src = thumbSrc(p);
      img.alt = localName(p.alt) || localName(p.caption);
      img.loading = 'lazy';
      img.decoding = 'async';
      img.width = 480;
      img.height = 360;
      btn.appendChild(img);
      li.appendChild(btn);
      grid.appendChild(li);
    });
    var empty = $('[data-gallery-empty]');
    if (empty) empty.hidden = galleryShown.length > 0;
    $all('[data-filter]').forEach(function (b) {
      var name = b.getAttribute('data-filter');
      // Only the Santa button disappears when a year has no such photos.
      if (name === 'santa') b.hidden = !albumItems(galleryAlbum).some(function (p) { return p.category === 'santa'; });
      b.setAttribute('aria-pressed', b.getAttribute('data-filter') === galleryFilter ? 'true' : 'false');
    });
  }

  function setAlbum(name) {
    galleryAlbum = name;
    galleryFilter = 'all';
    try { history.replaceState(null, '', name === 'now' ? '#2026' : '#past'); } catch (e) { /* ignore */ }
    renderGallery();
  }

  function setFilter(name) {
    galleryFilter = name;
    renderGallery();
  }

  /* Zoom with a mouse or touchpad: scroll to zoom, click to zoom in or out, drag to move.
     Phones keep their own pinch zoom, so touches are left alone. */
  var ZOOM_MAX = 5;
  var zoom = { s: 1, x: 0, y: 0, left: 0, top: 0, w: 0, h: 0 };
  function drawZoom() {
    var img = $('[data-lb-img]');
    if (!img) return;
    var on = zoom.s > 1;
    img.style.transform = on ? 'translate(' + zoom.x + 'px,' + zoom.y + 'px) scale(' + zoom.s + ')' : '';
    img.closest('[data-lightbox]').classList.toggle('is-zoomed', on);
  }
  function resetZoom() { zoom.s = 1; zoom.x = 0; zoom.y = 0; drawZoom(); }
  // Keeps a photo that is bigger than the screen covering it, and a smaller one fully visible.
  function clampZoom(pos, start, size, screen) {
    var a = -start, b = screen - start - size;
    return Math.min(Math.max(a, b), Math.max(Math.min(a, b), pos));
  }
  function moveZoom(x, y) {
    zoom.x = clampZoom(x, zoom.left, zoom.w * zoom.s, document.documentElement.clientWidth);
    zoom.y = clampZoom(y, zoom.top, zoom.h * zoom.s, window.innerHeight);
    drawZoom();
  }
  function zoomTo(scale, px, py) {
    scale = Math.min(ZOOM_MAX, Math.max(1, scale));
    if (scale < 1.02) { resetZoom(); return; }
    if (zoom.s === 1) {
      var r = $('[data-lb-img]').getBoundingClientRect();
      if (!r.width) return;
      zoom.left = r.left; zoom.top = r.top; zoom.w = r.width; zoom.h = r.height;
    }
    // the spot under the mouse stays where it is
    px = Math.min(zoom.left + zoom.x + zoom.w * zoom.s, Math.max(zoom.left + zoom.x, px));
    py = Math.min(zoom.top + zoom.y + zoom.h * zoom.s, Math.max(zoom.top + zoom.y, py));
    var k = scale / zoom.s;
    var x = px - zoom.left - (px - zoom.left - zoom.x) * k;
    var y = py - zoom.top - (py - zoom.top - zoom.y) * k;
    zoom.s = scale;
    moveZoom(x, y);
  }
  function initZoom(box) {
    var img = $('[data-lb-img]', box);
    var drag = null;
    box.addEventListener('wheel', function (e) {
      if (!lightboxOpen) return;
      e.preventDefault();
      var d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
      // a touchpad pinch arrives as small steps with ctrlKey set
      zoomTo(zoom.s * Math.exp(-Math.max(-150, Math.min(150, d)) * (e.ctrlKey ? .01 : .002)), e.clientX, e.clientY);
    }, { passive: false });
    img.addEventListener('dragstart', function (e) { e.preventDefault(); });
    img.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { px: e.clientX, py: e.clientY, x: zoom.x, y: zoom.y, moved: false };
      try { img.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    img.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.px, dy = e.clientY - drag.py;
      if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true;
      if (drag.moved && zoom.s > 1) { box.classList.add('is-dragging'); moveZoom(drag.x + dx, drag.y + dy); }
    });
    function end(e) {
      if (!drag) return;
      var click = !drag.moved && e.type === 'pointerup';
      drag = null;
      box.classList.remove('is-dragging');
      if (click) { if (zoom.s > 1) resetZoom(); else zoomTo(2.5, e.clientX, e.clientY); }
    }
    img.addEventListener('pointerup', end);
    img.addEventListener('pointercancel', end);
    window.addEventListener('resize', resetZoom);
  }

  function showLightboxPhoto() {
    var p = galleryShown[lightboxIndex];
    if (!p) return;
    resetZoom();
    var img = $('[data-lb-img]');
    img.src = fullSrc(p);
    img.alt = localName(p.alt) || localName(p.caption);
    $('[data-lb-caption]').textContent = localName(p.caption);
    $('[data-lb-count]').textContent = (lightboxIndex + 1) + ' / ' + galleryShown.length;
    var by = $('[data-lb-by]');
    if (by) {
      var who = photographer(p.by);
      by.hidden = !who;
      by.textContent = '';
      if (who) {
        by.appendChild(document.createTextNode('📷 ' + t('gallery.photoBy') + ' '));
        var name = document.createElement(who.instagram ? 'a' : 'strong');
        name.textContent = who.name;
        if (who.instagram) { name.href = who.instagram; name.target = '_blank'; name.rel = 'noopener'; }
        by.appendChild(name);
      }
    }
    var dl = $('[data-lb-download]');
    if (dl) { dl.href = fullSrc(p); dl.setAttribute('download', 'UC-Christmas-Market-' + p.file + '.webp'); }
    // warm up the neighbours so swiping feels instant
    [lightboxIndex - 1, lightboxIndex + 1].forEach(function (i) {
      var n = galleryShown[(i + galleryShown.length) % galleryShown.length];
      if (n) { var pre = new Image(); pre.src = fullSrc(n); }
    });
  }

  // Saves the open photo as a JPG, which every phone and app can open. If anything fails,
  // the link itself still downloads the original web file.
  function downloadPhoto(link) {
    var img = $('[data-lb-img]');
    var href = link.href;
    var webpName = link.getAttribute('download');
    var name = webpName.replace(/\.webp$/, '.jpg');
    function plain() {
      var a = document.createElement('a');
      a.href = href; a.download = webpName;
      document.body.appendChild(a); a.click(); a.remove();
    }
    function done() { link.removeAttribute('aria-busy'); }
    link.setAttribute('aria-busy', 'true');
    var ready = img.complete && img.naturalWidth ? Promise.resolve() : img.decode();
    ready.then(function () {
      var c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      c.getContext('2d').drawImage(img, 0, 0);
      return new Promise(function (ok, no) { c.toBlob(function (b) { if (b) ok(b); else no(new Error('no image')); }, 'image/jpeg', 0.92); });
    }).then(function (blob) {
      // iPhone and iPad: the share sheet has "Save Image", which puts it in Photos.
      var ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      var file = ios && window.File ? new File([blob], name, { type: 'image/jpeg' }) : null;
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file] }).catch(function (err) { if (err.name !== 'AbortError') plain(); });
      }
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
      toast(t('toast.photoSaved'));
    }).catch(plain).then(done);
  }

  function openLightbox(index, opener) {
    var box = $('[data-lightbox]');
    if (!box || !galleryShown.length) return;
    lightboxIndex = index;
    lightboxReturnFocus = opener || document.activeElement;
    lightboxOpen = true;
    box.hidden = false;
    document.documentElement.classList.add('lb-locked');
    showLightboxPhoto();
    $('.lb-close', box).focus();
  }

  function closeLightbox() {
    var box = $('[data-lightbox]');
    if (!box || !lightboxOpen) return;
    lightboxOpen = false;
    box.hidden = true;
    document.documentElement.classList.remove('lb-locked');
    if (lightboxReturnFocus && lightboxReturnFocus.focus) lightboxReturnFocus.focus();
  }

  function stepLightbox(delta) {
    if (!galleryShown.length) return;
    lightboxIndex = (lightboxIndex + delta + galleryShown.length) % galleryShown.length;
    showLightboxPhoto();
  }

  function initLightbox() {
    var box = $('[data-lightbox]');
    if (!box) return;
    document.addEventListener('keydown', function (e) {
      if (!lightboxOpen) return;
      if (e.key === 'Escape') { e.preventDefault(); closeLightbox(); }
      else if (e.key === '+' || e.key === '=') zoomTo(zoom.s * 1.4, window.innerWidth / 2, window.innerHeight / 2);
      else if (e.key === '-') zoomTo(zoom.s / 1.4, window.innerWidth / 2, window.innerHeight / 2);
      else if (e.key === 'ArrowLeft') { e.preventDefault(); stepLightbox(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); stepLightbox(1); }
      else if (e.key === 'Tab') {
        // keep focus inside the viewer
        var stops = $all('.lb-by a, .lb-download, .lb-btn', box);
        var first = stops[0], last = stops[stops.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        else if (stops.indexOf(document.activeElement) === -1) { e.preventDefault(); first.focus(); }
      }
    });
    initZoom(box);
    // swipe left/right on phones
    var startX = null, startY = null;
    box.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      startX = e.touches[0].clientX; startY = e.touches[0].clientY;
    }, { passive: true });
    box.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX, dy = e.changedTouches[0].clientY - startY;
      startX = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) stepLightbox(dx < 0 ? 1 : -1);
    });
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
    var sectioned = items.some(function (entry) { return entry && entry.items; });
    var groups = sectioned ? items : [{ items: items }];
    groups.forEach(function (group) {
      var section = document.createElement('div');
      section.className = 'menu-section';
      if (group.title) {
        var heading = document.createElement('h3');
        heading.className = 'menu-heading';
        heading.textContent = localName(group.title);
        section.appendChild(heading);
      }
      var ul = document.createElement('ul');
      ul.className = 'price-list';
      (group.items || []).forEach(function (item) {
        var li = document.createElement('li');
        if (item.featured) li.className = 'featured';
        var label = document.createElement('div');
        label.className = 'item-label';
        var name = document.createElement('span');
        name.className = 'item-name';
        name.textContent = localName(item.name);
        label.appendChild(name);
        if (item.desc) {
          var desc = document.createElement('span');
          desc.className = 'item-desc';
          desc.textContent = localName(item.desc);
          label.appendChild(desc);
        }
        var price = document.createElement('span');
        price.className = 'price';
        price.textContent = localName(item.price);
        li.appendChild(label);
        li.appendChild(price);
        ul.appendChild(li);
      });
      section.appendChild(ul);
      (group.notes || []).forEach(function (note) {
        var p = document.createElement('p');
        p.className = 'menu-note';
        p.textContent = localName(note);
        section.appendChild(p);
      });
      box.appendChild(section);
    });
    (SITE.menuFooter || []).forEach(function (line) {
      var p = document.createElement('p');
      p.className = 'menu-foot';
      p.textContent = localName(line);
      box.appendChild(p);
    });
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
    if (galleryItems().length) {
      $all('[data-needs-gallery]').forEach(function (el) { el.hidden = false; });
    }

    document.addEventListener('click', function (e) {
      if (!e.target.closest) return;
      var stamp = e.target.closest('[data-stamp]');
      if (stamp) { toggleStamp(stamp); return; }
      var photo = e.target.closest('[data-photo]');
      if (photo) { openLightbox(parseInt(photo.getAttribute('data-photo'), 10), photo); return; }
      var album = e.target.closest('[data-album]');
      if (album) { setAlbum(album.getAttribute('data-album')); return; }
      var filter = e.target.closest('[data-filter]');
      if (filter) { setFilter(filter.getAttribute('data-filter')); return; }
      if (e.target.closest('[data-lb-close]')) { closeLightbox(); return; }
      var dl = e.target.closest('[data-lb-download]');
      if (dl) { e.preventDefault(); downloadPhoto(dl); return; }
      if (e.target.closest('[data-lb-prev]')) { stepLightbox(-1); return; }
      if (e.target.closest('[data-lb-next]')) { stepLightbox(1); return; }
      var target = e.target.closest('[data-action]');
      if (!target) return;
      var action = target.getAttribute('data-action');
      if (action === 'calendar') downloadCalendar();
      else if (action === 'share') share();
      else if (action === 'santa') { wiggleSanta(); showHint(true); }
      else if (action === 'reset-stamps') resetStamps();
    });

    initLightbox();
    galleryAlbum = initialAlbum();
    galleryFilter = initialFilter();
    window.addEventListener('hashchange', function () { galleryAlbum = initialAlbum(); galleryFilter = initialFilter(); renderGallery(); });
    applyLang(initialLang());
    startCountdown();
    startSnow();
    startReveal();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
