'use strict';
/*
 * UC Christmas Market - Digital Wish Tree server.
 *   /wish   wish form for visitors' phones
 *   /tree   big-screen tree (1920x1080)
 *   /admin  moderation (password from ADMIN_PASSWORD)
 * Assets live under /wt/ and the API under /wt/api/, so the main static site can
 * forward just /wish, /tree, /admin and /wt/* here with Render rewrite rules.
 */
const crypto = require('node:crypto');
const path = require('node:path');
const express = require('express');
const QRCode = require('qrcode');
const db = require('./db');
const { flagFor, listVersion } = require('./filter');

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const IP_SALT = process.env.IP_SALT || 'local-dev-salt';
const WISH_URL = process.env.PUBLIC_WISH_URL || 'https://uc-christmas-market.onrender.com/wish';
const ALLOW_FRAMING = process.env.ALLOW_FRAMING === '1'; // local testing only

const COLORS = ['red', 'gold', 'green', 'silver', 'blue'];
const NAME_MAX = 20;
const WISH_MAX = 100;
const DEVICE_LIMIT = 3;    // wishes per phone per 5 minutes
const IP_LIMIT = 30;       // per network per 5 minutes (campus Wi-Fi is shared)
const WINDOW_MS = 5 * 60 * 1000;

const app = express();
app.set('trust proxy', true);
app.disable('x-powered-by');

app.use((req, res, next) => {
  res.set({
    'Content-Security-Policy': [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' https://fonts.googleapis.com",
      "font-src https://fonts.gstatic.com",
      "img-src 'self' data:",
      // the admin page translates wishes straight from the browser (Google Translate, MyMemory as backup)
      "connect-src 'self' https://translate.googleapis.com https://api.mymemory.translated.net",
      "base-uri 'none'",
      "form-action 'self'",
      ALLOW_FRAMING ? "frame-ancestors 'self' http://127.0.0.1:*" : "frame-ancestors 'none'",
    ].join('; '),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  next();
});

app.use(express.json({ limit: '4kb' }));

/* ---------- helpers ---------- */
const hash = (value) => crypto.createHmac('sha256', IP_SALT).update(String(value)).digest('hex').slice(0, 32);
const codePoints = (s) => Array.from(s).length;

function clean(input, max) {
  if (typeof input !== 'string') return '';
  return input
    // Broken characters: half of an emoji (lone surrogate) or the "�" replacement mark.
    .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]|�/g, '')
    .normalize('NFC')
    .replace(new RegExp('[\u0000-\u0008\u000B-\u001F\u007F\u200B-\u200D\u2028\u2029\u202A-\u202E\u2066-\u2069]', 'g'), '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max * 4); // hard cap before counting
}

function bilingual(en, ko) { return { error: en, error_ko: ko }; }

/* ---------- admin session (signed cookie) ---------- */
const COOKIE = 'wt_admin';
const SESSION_MS = 12 * 60 * 60 * 1000;

function sign(value) {
  return crypto.createHmac('sha256', SESSION_SECRET).update(value).digest('base64url');
}
function makeToken() {
  const exp = String(Date.now() + SESSION_MS);
  return `${exp}.${sign(exp)}`;
}
function validToken(token) {
  if (!token || typeof token !== 'string') return false;
  const [exp, sig] = token.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const want = Buffer.from(sign(exp));
  const got = Buffer.from(sig);
  return want.length === got.length && crypto.timingSafeEqual(want, got);
}
function readCookie(req, name) {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}
function isHttps(req) {
  return req.secure || String(req.headers['x-forwarded-proto'] || '').startsWith('https');
}
function setSessionCookie(req, res, token, maxAgeMs) {
  const parts = [`${COOKIE}=${encodeURIComponent(token)}`, 'Path=/', 'HttpOnly', 'SameSite=Strict', `Max-Age=${Math.floor(maxAgeMs / 1000)}`];
  if (isHttps(req)) parts.push('Secure');
  res.set('Set-Cookie', parts.join('; '));
}
function requireAdmin(req, res, next) {
  if (!validToken(readCookie(req, COOKIE))) return res.status(401).json({ error: 'Please log in.' });
  // Every admin change must come from our own page (blocks cross-site form tricks).
  if (req.method !== 'GET' && req.get('X-WT') !== '1') return res.status(403).json({ error: 'Forbidden' });
  next();
}

/* ---------- pages ---------- */
const pageDir = path.join(__dirname, 'pages');
const sendPage = (file) => (req, res) => {
  res.set('Cache-Control', 'no-cache');
  res.sendFile(path.join(pageDir, file));
};
app.get('/', (req, res) => res.redirect(302, '/wish'));
app.get(['/wish', '/wish/'], sendPage('wish.html'));
app.get(['/tree', '/tree/'], sendPage('tree.html'));
app.get(['/admin', '/admin/'], sendPage('admin.html'));

app.use('/wt', express.static(path.join(__dirname, 'public'), { maxAge: '10m', index: false }));

let qrCache = null;
app.get('/wt/qr.svg', async (req, res, next) => {
  try {
    qrCache = qrCache || await QRCode.toString(WISH_URL, { type: 'svg', errorCorrectionLevel: 'H', margin: 2, color: { dark: '#184F30', light: '#FFFFFF' } });
    res.type('image/svg+xml').set('Cache-Control', 'public, max-age=3600').send(qrCache);
  } catch (e) { next(e); }
});

/* ---------- public API ---------- */
app.get('/wt/api/health', (req, res) => res.json({ ok: true, net: hash(req.ip || 'unknown').slice(0, 6) }));

app.post('/wt/api/wishes', async (req, res, next) => {
  try {
    const body = req.body || {};
    // Honeypot: real people never see this field. Pretend it worked so bots learn nothing.
    if (typeof body.website === 'string' && body.website.trim() !== '') return res.json({ ok: true, status: 'pending' });

    const name = clean(body.name, NAME_MAX);
    const text = clean(body.text, WISH_MAX);
    const color = COLORS.includes(body.color) ? body.color : null;

    if (!text) return res.status(400).json(bilingual('Please write your wish first.', '소원을 먼저 적어 주세요.'));
    if (codePoints(text) > WISH_MAX) return res.status(400).json(bilingual(`Your wish can be up to ${WISH_MAX} characters.`, `소원은 ${WISH_MAX}자까지 쓸 수 있어요.`));
    if (codePoints(name) > NAME_MAX) return res.status(400).json(bilingual(`Your name can be up to ${NAME_MAX} characters.`, `이름은 ${NAME_MAX}자까지 쓸 수 있어요.`));
    if (!color) return res.status(400).json(bilingual('Please choose an ornament colour.', '오너먼트 색깔을 골라 주세요.'));

    const since = new Date(Date.now() - WINDOW_MS).toISOString();
    const ipHash = hash(req.ip || 'unknown');
    const device = typeof body.device === 'string' && /^[a-z0-9-]{8,64}$/i.test(body.device) ? body.device : null;
    const deviceHash = device ? hash('device:' + device) : null;
    const tooMany =
      (deviceHash && await db.countRecent('device_hash', deviceHash, since) >= DEVICE_LIMIT) ||
      (!deviceHash && await db.countRecent('ip_hash', ipHash, since) >= DEVICE_LIMIT) ||
      await db.countRecent('ip_hash', ipHash, since) >= IP_LIMIT;
    if (tooMany) {
      return res.status(429).json(bilingual(
        'Wow, lots of wishes! Please wait a few minutes before making another one. 🎄',
        '소원이 많네요! 몇 분 후에 다시 빌어 주세요. 🎄'));
    }

    const flag = flagFor(name, text);
    const autoApprove = (await db.getSetting('auto_approve', '0')) === '1';
    const status = !flag && autoApprove ? 'approved' : 'pending';
    await db.insertWish({ name, text, color, status, ipHash, deviceHash, flag });
    res.json({ ok: true, status });
  } catch (e) { next(e); }
});

app.get('/wt/api/tree', async (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store');
    const version = await db.getSetting('tree_version', '0');
    if (req.query.v && req.query.v === version) return res.json({ v: version, same: true });
    const rows = await db.approvedForTree();
    res.json({
      v: version,
      wishes: rows.map((r) => ({ id: Number(r.id), name: r.name || '', text: r.text, color: r.color, slot: Number(r.slot) })),
    });
  } catch (e) { next(e); }
});

/* ---------- admin API ---------- */
const loginTries = new Map(); // ip -> { n, until }
app.post('/wt/api/admin/login', (req, res) => {
  if (!ADMIN_PASSWORD) return res.status(503).json({ error: 'ADMIN_PASSWORD is not set on the server yet.' });
  const key = hash(req.ip || 'unknown');
  const t = loginTries.get(key) || { n: 0, until: 0 };
  if (t.until > Date.now()) return res.status(429).json({ error: 'Too many tries. Wait 15 minutes.' });
  const given = crypto.createHash('sha256').update(String((req.body || {}).password || '')).digest();
  const want = crypto.createHash('sha256').update(ADMIN_PASSWORD).digest();
  if (!crypto.timingSafeEqual(given, want)) {
    t.n += 1;
    if (t.n >= 10) { t.n = 0; t.until = Date.now() + 15 * 60 * 1000; }
    loginTries.set(key, t);
    return res.status(401).json({ error: 'Wrong password.' });
  }
  loginTries.delete(key);
  setSessionCookie(req, res, makeToken(), SESSION_MS);
  res.json({ ok: true });
});

app.post('/wt/api/admin/logout', (req, res) => {
  setSessionCookie(req, res, '', 0);
  res.json({ ok: true });
});

app.get('/wt/api/admin/wishes', requireAdmin, async (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store');
    const rows = await db.allForAdmin();
    res.json({
      autoApprove: (await db.getSetting('auto_approve', '0')) === '1',
      wishes: rows.map((r) => ({
        id: Number(r.id), name: r.name || '', text: r.text, color: r.color, status: r.status,
        createdAt: r.created_at, approvedAt: r.approved_at, flag: r.flag || null, isTest: Boolean(Number(r.is_test)),
      })),
    });
  } catch (e) { next(e); }
});

app.post('/wt/api/admin/wishes/:id/:action', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const status = { approve: 'approved', hide: 'hidden', pending: 'pending' }[req.params.action];
    if (!Number.isInteger(id) || !status) return res.status(400).json({ error: 'Bad request' });
    const ok = await db.setStatus(id, status);
    res.status(ok ? 200 : 404).json({ ok });
  } catch (e) { next(e); }
});

/* Translate a wish into English for the admin page (Google Translate's free web endpoint, no key needed).
   Results are kept in memory, so each wish is only sent once. */
const translations = new Map();
app.post('/wt/api/admin/translate', requireAdmin, async (req, res, next) => {
  try {
    const text = clean((req.body || {}).text, WISH_MAX + NAME_MAX + 10);
    if (!text) return res.status(400).json({ error: 'Nothing to translate' });
    if (translations.has(text)) return res.json(translations.get(text));
    const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=' + encodeURIComponent(text);
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return res.status(502).json({ error: 'Translation is not available right now.' });
    const j = await r.json();
    const out = { english: (j[0] || []).map((part) => part[0] || '').join('').trim(), from: j[2] || '' };
    if (!out.english) return res.status(502).json({ error: 'Translation is not available right now.' });
    if (translations.size > 2000) translations.clear();
    translations.set(text, out);
    res.json(out);
  } catch (e) {
    if (e && (e.name === 'TimeoutError' || e.name === 'AbortError' || e.name === 'TypeError')) {
      return res.status(502).json({ error: 'Translation is not available right now.' });
    }
    next(e);
  }
});

app.delete('/wt/api/admin/wishes/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Bad request' });
    await db.deleteWish(id);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

app.post('/wt/api/admin/settings', requireAdmin, async (req, res, next) => {
  try {
    await db.setSetting('auto_approve', (req.body || {}).autoApprove ? '1' : '0');
    res.json({ ok: true });
  } catch (e) { next(e); }
});

app.post('/wt/api/admin/clear', requireAdmin, async (req, res, next) => {
  try {
    await db.deleteAll();
    res.json({ ok: true });
  } catch (e) { next(e); }
});

function csvCell(value) {
  let s = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // stop spreadsheet formula injection
  return '"' + s.replace(/"/g, '""') + '"';
}

app.get('/wt/api/admin/export.csv', requireAdmin, async (req, res, next) => {
  try {
    const rows = await db.exportAll();
    const lines = [['id', 'name', 'wish', 'colour', 'time', 'status', 'approved_at'].map(csvCell).join(',')];
    for (const r of rows) {
      lines.push([r.id, r.name, r.text, r.color, r.created_at, r.status, r.approved_at].map(csvCell).join(','));
    }
    const day = new Date().toISOString().slice(0, 10);
    res.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="wish-tree-${day}.csv"`,
      'Cache-Control': 'no-store',
    });
    res.send('﻿' + lines.join('\r\n')); // BOM so Excel shows Korean correctly
  } catch (e) { next(e); }
});

/* ---------- errors ---------- */
app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, _next) => {
  if (err && err.type === 'entity.too.large') return res.status(413).json(bilingual('That is too long.', '내용이 너무 길어요.'));
  console.error(err);
  res.status(500).json(bilingual('Something went wrong. Please try again.', '문제가 생겼어요. 다시 시도해 주세요.'));
});

/* When badwords.txt changes, re-check wishes already on the tree: any that the new list catches
   go back to "Pending" (off the public tree) so you can look at them again in /admin.
   Runs once per word-list version, so wishes you re-approve afterwards stay approved. */
async function recheckTree() {
  const v = listVersion();
  if ((await db.getSetting('filter_version', '')) === v) return;
  let moved = 0;
  for (const w of await db.approvedForTree()) {
    const flag = flagFor(w.name, w.text);
    if (flag) { await db.setStatus(Number(w.id), 'pending'); await db.setFlag(Number(w.id), flag); moved++; }
  }
  await db.setSetting('filter_version', v);
  console.log(`Word filter ${v}: ${moved} wish(es) on the tree moved back to Pending.`);
}

db.init().then(recheckTree).then(() => {
  app.listen(PORT, () => console.log(`Wish Tree on http://localhost:${PORT} (${db.isPg ? 'PostgreSQL' : 'SQLite'})`));
}).catch((e) => { console.error('Database setup failed:', e); process.exit(1); });
