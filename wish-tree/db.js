'use strict';
/*
 * Database layer.
 * - On Render: PostgreSQL, via the DATABASE_URL environment variable.
 * - On your computer (no DATABASE_URL): a local SQLite file (wish-tree.sqlite), using
 *   Node's built-in node:sqlite, so nothing extra has to be installed.
 * Both use the same SQL. Timestamps are stored as ISO text so they sort the same way.
 */

const isPg = Boolean(process.env.DATABASE_URL);
let run; // (sql, params) => Promise<rows>

if (isPg) {
  const { Pool } = require('pg');
  const url = process.env.DATABASE_URL;
  // Render's *internal* URL (used between Render services) needs no SSL;
  // the external one (host ends in render.com) does.
  const ssl = /\.render\.com/.test(url) ? { rejectUnauthorized: false } : false;
  const pool = new Pool({ connectionString: url, ssl, max: 5 });
  run = async (sql, params = []) => (await pool.query(sql, params)).rows;
} else {
  const { DatabaseSync } = require('node:sqlite');
  const path = require('node:path');
  const db = new DatabaseSync(process.env.SQLITE_FILE || path.join(__dirname, 'wish-tree.sqlite'));
  run = async (sql, params = []) => {
    const stmt = db.prepare(sql.replace(/\$\d+/g, '?'));
    const values = params.map((v) => (typeof v === 'boolean' ? Number(v) : v));
    if (/^\s*(select|with)\b/i.test(sql) || /\breturning\b/i.test(sql)) return stmt.all(...values);
    stmt.run(...values);
    return [];
  };
}

async function init() {
  const idCol = isPg ? 'id SERIAL PRIMARY KEY' : 'id INTEGER PRIMARY KEY AUTOINCREMENT';
  await run(`CREATE TABLE IF NOT EXISTS wishes (
    ${idCol},
    name TEXT,
    text TEXT NOT NULL,
    color TEXT NOT NULL,
    status TEXT NOT NULL,
    created_at TEXT NOT NULL,
    approved_at TEXT,
    ip_hash TEXT,
    device_hash TEXT,
    flag TEXT,
    slot INTEGER,
    is_test INTEGER NOT NULL DEFAULT 0
  )`);
  await run('CREATE INDEX IF NOT EXISTS wishes_status_idx ON wishes (status)');
  await run('CREATE INDEX IF NOT EXISTS wishes_created_idx ON wishes (created_at)');
  await run('CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
}

async function getSetting(key, fallback) {
  const rows = await run('SELECT value FROM settings WHERE key = $1', [key]);
  return rows.length ? rows[0].value : fallback;
}

async function setSetting(key, value) {
  await run(
    'INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
    [key, String(value)]
  );
}

/** Any change that the big screen should notice bumps this number. */
async function bumpVersion() {
  await setSetting('tree_version', Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
}

async function nextFreeSlot() {
  const rows = await run("SELECT slot FROM wishes WHERE status = 'approved' AND slot IS NOT NULL ORDER BY slot");
  let slot = 0;
  for (const r of rows) {
    if (Number(r.slot) === slot) slot += 1;
    else if (Number(r.slot) > slot) break;
  }
  return slot;
}

async function insertWish(w) {
  const now = new Date().toISOString();
  const approved = w.status === 'approved';
  const slot = approved ? await nextFreeSlot() : null;
  const rows = await run(
    `INSERT INTO wishes (name, text, color, status, created_at, approved_at, ip_hash, device_hash, flag, slot, is_test)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id`,
    [w.name || null, w.text, w.color, w.status, now, approved ? now : null,
     w.ipHash || null, w.deviceHash || null, w.flag || null, slot, w.isTest ? 1 : 0]
  );
  if (approved) await bumpVersion();
  return rows[0].id;
}

async function countRecent(column, hash, sinceIso) {
  if (column !== 'ip_hash' && column !== 'device_hash') throw new Error('bad column');
  const rows = await run(`SELECT COUNT(*) AS n FROM wishes WHERE ${column} = $1 AND created_at > $2`, [hash, sinceIso]);
  return Number(rows[0].n);
}

async function approvedForTree() {
  return run("SELECT id, name, text, color, slot FROM wishes WHERE status = 'approved' ORDER BY slot");
}

async function allForAdmin() {
  return run('SELECT id, name, text, color, status, created_at, approved_at, flag, is_test FROM wishes ORDER BY id DESC LIMIT 2000');
}

async function setStatus(id, status) {
  const rows = await run('SELECT status, approved_at FROM wishes WHERE id = $1', [id]);
  if (!rows.length) return false;
  if (status === 'approved') {
    if (rows[0].status === 'approved') return true;
    const slot = await nextFreeSlot();
    await run('UPDATE wishes SET status = $1, slot = $2, approved_at = $3 WHERE id = $4',
      ['approved', slot, rows[0].approved_at || new Date().toISOString(), id]);
  } else {
    await run('UPDATE wishes SET status = $1, slot = NULL WHERE id = $2', [status, id]);
  }
  await bumpVersion();
  return true;
}

/** Marks a wish with a filter flag (used when a newer word list catches an older wish). */
async function setFlag(id, flag) {
  await run('UPDATE wishes SET flag = $1 WHERE id = $2', [flag, id]);
}

async function deleteWish(id) {
  await run('DELETE FROM wishes WHERE id = $1', [id]);
  await bumpVersion();
}

async function deleteAll() {
  await run('DELETE FROM wishes');
  await bumpVersion();
}

async function exportAll() {
  return run('SELECT id, name, text, color, status, created_at, approved_at FROM wishes ORDER BY id');
}

module.exports = {
  isPg, init, getSetting, setSetting, bumpVersion, insertWish, countRecent,
  approvedForTree, allForAdmin, setStatus, setFlag, deleteWish, deleteAll, exportAll,
};
