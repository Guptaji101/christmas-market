(function () {
  'use strict';
  var COLORS = { red: '#C8102E', gold: '#F2B544', green: '#2E9E5B', silver: '#B8C1CA', blue: '#2F6FD6' };
  var $ = function (id) { return document.getElementById(id); };
  var tr = {}; // wish id -> { open, english, from, error, busy }  (kept across the 3-second refreshes)
  var LANGS = { ko: 'Korean', ne: 'Nepali', hi: 'Hindi', vi: 'Vietnamese', zh: 'Chinese', 'zh-CN': 'Chinese', ja: 'Japanese', ru: 'Russian', uz: 'Uzbek', mn: 'Mongolian', th: 'Thai', id: 'Indonesian', tl: 'Filipino', bn: 'Bengali', si: 'Sinhala', km: 'Khmer', my: 'Burmese', es: 'Spanish', fr: 'French', de: 'German', ar: 'Arabic', tr: 'Turkish' };
  var NEEDS_TR = /[^\u0000-\u024F\s\p{P}\p{S}\p{N}]/u; // any letter outside basic/accented Latin (Korean, Devanagari, ...)
  // Guess the language from the alphabet (only used by the backup translator, which needs it).
  function guessLang(t) {
    if (/\p{Script=Hangul}/u.test(t)) return 'ko';
    if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(t)) return 'ja';
    if (/\p{Script=Han}/u.test(t)) return 'zh-CN';
    if (/\p{Script=Devanagari}/u.test(t)) return 'ne';
    if (/\p{Script=Bengali}/u.test(t)) return 'bn';
    if (/\p{Script=Thai}/u.test(t)) return 'th';
    if (/\p{Script=Khmer}/u.test(t)) return 'km';
    if (/\p{Script=Myanmar}/u.test(t)) return 'my';
    if (/\p{Script=Sinhala}/u.test(t)) return 'si';
    if (/\p{Script=Cyrillic}/u.test(t)) return 'ru';
    if (/\p{Script=Arabic}/u.test(t)) return 'ar';
    return 'ko';
  }
  function withTimeout(ms) { var c = new AbortController(); setTimeout(function () { c.abort(); }, ms); return c.signal; }
  // 1) Google Translate, called straight from this browser
  function viaGoogle(text) {
    return fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=' + encodeURIComponent(text), { signal: withTimeout(7000) })
      .then(function (r) { if (!r.ok) throw new Error('google ' + r.status); return r.json(); })
      .then(function (j) {
        var en = (j[0] || []).map(function (p) { return p[0] || ''; }).join('').trim();
        if (!en) throw new Error('google empty');
        return { english: en, from: j[2] || '' };
      });
  }
  // 2) MyMemory, a second free translator
  function viaMyMemory(text) {
    var from = guessLang(text);
    return fetch('https://api.mymemory.translated.net/get?langpair=' + from + '|en&q=' + encodeURIComponent(text), { signal: withTimeout(8000) })
      .then(function (r) { if (!r.ok) throw new Error('mymemory ' + r.status); return r.json(); })
      .then(function (j) {
        var en = j && j.responseData && j.responseData.translatedText;
        if (!en || Number(j.responseStatus) !== 200) throw new Error('mymemory failed');
        return { english: String(en).trim(), from: from };
      });
  }
  // 3) our own server, last
  function viaServer(text) {
    return api('/wt/api/admin/translate', { method: 'POST', body: JSON.stringify({ text: text }) });
  }
  function translate(w) {
    var t = tr[w.id] || (tr[w.id] = {});
    if (t.english) { t.open = !t.open; render(); return Promise.resolve(); }
    t.open = true; t.busy = true; t.error = null; render();
    var text = (w.name ? w.name + ': ' : '') + w.text;
    return viaGoogle(text)
      .catch(function () { return viaMyMemory(text); })
      .catch(function () { return viaServer(text); })
      .then(function (j) { t.english = j.english; t.from = j.from; })
      .catch(function () { t.error = 'Could not translate right now. Tap Translate to try again.'; t.open = true; })
      .then(function () { t.busy = false; render(); });
  }
  var tab = 'pending', data = { wishes: [], autoApprove: false }, maxPendingId = null, timer = null, audio = null;
  // Tap-twice confirmation (no pop-up dialogs: some browsers block them). Kept outside the list,
  // because the list is rebuilt every 3 seconds.
  var CONFIRM_MS = 5000, armedId = null, armedUntil = 0, armTimer = null;
  function isArmed(id) { return armedId === id && Date.now() < armedUntil; }
  function arm(id) {
    armedId = id; armedUntil = Date.now() + CONFIRM_MS;
    clearTimeout(armTimer);
    armTimer = setTimeout(function () { armedId = null; render(); syncClear(); }, CONFIRM_MS);
  }
  function disarm() { armedId = null; clearTimeout(armTimer); }

  function api(path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({ 'X-WT': '1' }, opts.body ? { 'Content-Type': 'application/json' } : {}, opts.headers || {});
    opts.credentials = 'same-origin';
    opts.cache = 'no-store';
    return fetch(path, opts).then(function (r) {
      if (r.status === 401) { showLogin(); throw new Error('login'); }
      return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Error'); return j; });
    });
  }

  function showLogin() { clearInterval(timer); $('app').hidden = true; $('login').hidden = false; $('password').focus(); }
  function showApp() { $('login').hidden = true; $('app').hidden = false; refresh(); clearInterval(timer); timer = setInterval(refresh, 3000); }

  // A short "ding" and a vibration when a new wish arrives.
  function alertNew() {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      [880, 1320].forEach(function (f, i) {
        var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.16;
        o.frequency.value = f; o.connect(g); g.connect(audio.destination);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
        o.start(t); o.stop(t + 0.3);
      });
    } catch (e) { /* sound blocked */ }
    if (navigator.vibrate) navigator.vibrate([120, 60, 120]);
  }

  function fmt(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    return d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function button(cls, label, onClick) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'act ' + cls; b.textContent = label;
    b.addEventListener('click', function () { b.disabled = true; onClick().catch(function () {}).then(function () { b.disabled = false; }); });
    return b;
  }

  function act(id, action) { return api('/wt/api/admin/wishes/' + id + '/' + action, { method: 'POST' }).then(refresh); }
  function del(id) {
    if (!isArmed(id)) { arm(id); render(); return Promise.resolve(); }
    disarm();
    return api('/wt/api/admin/wishes/' + id, { method: 'DELETE' }).then(refresh);
  }

  function render(newIds) {
    var counts = { pending: 0, approved: 0, hidden: 0 };
    data.wishes.forEach(function (w) { counts[w.status] = (counts[w.status] || 0) + 1; });
    $('badge').textContent = counts.pending;
    $('badge').classList.toggle('zero', counts.pending === 0);
    $('n-approved').textContent = counts.approved;
    $('n-hidden').textContent = counts.hidden;
    document.title = (counts.pending ? '(' + counts.pending + ') ' : '') + 'Wish Tree admin';
    $('auto').checked = !!data.autoApprove;

    var list = $('list');
    list.textContent = '';
    var shown = data.wishes.filter(function (w) { return w.status === tab; });
    if (tab === 'pending') shown.reverse(); // oldest first, so you work through them in order
    shown.forEach(function (w) {
      var li = document.createElement('li');
      li.className = 'item' + (newIds && newIds.has(w.id) ? ' new' : '');
      li.style.setProperty('--c', COLORS[w.color] || COLORS.red);
      var meta = document.createElement('div'); meta.className = 'meta';
      var who = document.createElement('span'); who.className = 'who'; who.textContent = w.name || 'Anonymous';
      var col = document.createElement('span'); col.textContent = '● ' + w.color; col.style.color = COLORS[w.color] || '';
      var time = document.createElement('span'); time.textContent = fmt(w.createdAt);
      meta.append(who, col, time);
      if (NEEDS_TR.test(w.text + ' ' + (w.name || ''))) {
        var st = tr[w.id] || {};
        var tb = document.createElement('button'); tb.type = 'button'; tb.className = 'translate';
        tb.textContent = st.busy ? 'Translating…' : st.open && st.english ? 'Hide English' : 'Translate 🌐';
        tb.disabled = Boolean(st.busy);
        tb.addEventListener('click', function () { translate(w); });
        meta.append(tb);
      }
      if (w.flag) { var f = document.createElement('span'); f.className = 'flag'; f.textContent = { link: '⚠ link or contact info', spam: '⚠ looks like spam' }[w.flag] || '⚠ bad word'; meta.append(f); }
      if (w.isTest) { var tst = document.createElement('span'); tst.className = 'flag'; tst.textContent = 'test'; meta.append(tst); }
      var text = document.createElement('p'); text.className = 'text'; text.textContent = w.text;
      var trBox = null, ts = tr[w.id];
      if (ts && ts.open && !ts.busy && (ts.english || ts.error)) {
        trBox = document.createElement('p'); trBox.className = 'english' + (ts.error ? ' failed' : '');
        if (ts.error) {
          trBox.textContent = ts.error;
        } else {
          var lab = document.createElement('b'); lab.textContent = 'English' + (LANGS[ts.from] ? ' (from ' + LANGS[ts.from] + ')' : '') + ': ';
          trBox.append(lab, document.createTextNode(ts.english));
        }
      }
      var actions = document.createElement('div'); actions.className = 'actions';
      if (w.status !== 'approved') actions.append(button('act-approve', 'Approve ✅', function () { return act(w.id, 'approve'); }));
      if (w.status !== 'hidden') actions.append(button('act-hide', 'Hide 🙈', function () { return act(w.id, 'hide'); }));
      var armed = isArmed(w.id);
      actions.append(button('act-delete' + (armed ? ' armed' : ''), armed ? 'Tap again to delete' : 'Delete 🗑️', function () { return del(w.id); }));
      li.append(meta, text);
      if (trBox) li.append(trBox);
      li.append(actions);
      list.append(li);
    });
    $('empty').hidden = shown.length > 0;
  }

  function refresh() {
    return api('/wt/api/admin/wishes').then(function (j) {
      var pending = j.wishes.filter(function (w) { return w.status === 'pending'; });
      var top = pending.reduce(function (m, w) { return Math.max(m, w.id); }, 0);
      var newIds = new Set();
      if (maxPendingId !== null && top > maxPendingId) {
        pending.forEach(function (w) { if (w.id > maxPendingId) newIds.add(w.id); });
        alertNew();
      }
      maxPendingId = Math.max(maxPendingId || 0, top);
      data = j;
      render(newIds);
      $('status').textContent = 'Updated ' + new Date().toLocaleTimeString();
    }).catch(function (e) {
      if (e.message !== 'login') $('status').textContent = 'Connection problem, retrying…';
    });
  }

  $('login-form').addEventListener('submit', function (e) {
    e.preventDefault();
    $('login-error').hidden = true;
    // Unlock sound on this tap (browsers only allow audio after a tap).
    try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); } catch (err) { /* ignore */ }
    fetch('/wt/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-WT': '1' }, credentials: 'same-origin', body: JSON.stringify({ password: $('password').value }) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Login failed'); }); })
      .then(function () { $('password').value = ''; showApp(); })
      .catch(function (err) { $('login-error').textContent = err.message; $('login-error').hidden = false; });
  });

  $('logout').addEventListener('click', function () {
    api('/wt/api/admin/logout', { method: 'POST' }).catch(function () {}).then(showLogin);
  });

  $('auto').addEventListener('change', function () {
    var on = $('auto').checked;
    api('/wt/api/admin/settings', { method: 'POST', body: JSON.stringify({ autoApprove: on }) })
      .then(refresh).catch(function () { $('auto').checked = !on; });
  });

  var CLEAR_LABEL = $('clear').textContent;
  function syncClear() {
    var armed = isArmed('clear');
    $('clear').textContent = armed ? 'Tap again: delete ALL wishes' : CLEAR_LABEL;
    $('clear').classList.toggle('armed', armed);
  }
  $('clear').addEventListener('click', function () {
    if (!isArmed('clear')) { arm('clear'); render(); syncClear(); return; }
    disarm(); syncClear();
    $('clear').disabled = true;
    api('/wt/api/admin/clear', { method: 'POST' })
      .then(function () { maxPendingId = 0; return refresh(); })
      .catch(function () {})
      .then(function () { $('clear').disabled = false; });
  });

  document.querySelectorAll('[data-tab]').forEach(function (b) {
    b.addEventListener('click', function () {
      tab = b.getAttribute('data-tab');
      document.querySelectorAll('[data-tab]').forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
      render();
    });
  });

  // Try the saved session first; show the login form if it has expired.
  api('/wt/api/admin/wishes').then(function () { showApp(); }).catch(function () { if ($('app').hidden) showLogin(); });
})();
