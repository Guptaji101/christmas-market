'use strict';
/* Bad-word and link checks. A flagged wish always waits in "Pending". */
const fs = require('node:fs');
const path = require('node:path');

const LEET = { '@': 'a', '4': 'a', '0': 'o', '1': 'i', '!': 'i', '3': 'e', '$': 's', '5': 's', '7': 't' };

function squash(s) {
  return s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[@40!1357$3]/g, (c) => LEET[c] || c)
    .replace(/[\s.\-_*~'"`·,]+/g, '');
}

let words = [];
function load() {
  const file = path.join(__dirname, 'badwords.txt');
  words = fs.readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .map((w) => ({ raw: w.toLowerCase(), squashed: squash(w), latin: /^[a-z\s]+$/i.test(w) }));
}
load();

/** Returns 'word' if the text contains a listed word, otherwise null. */
function badWord(text) {
  const lower = text.normalize('NFKC').toLowerCase();
  const squashed = squash(text);
  for (const w of words) {
    if (w.latin) {
      // English: match whole words (so "assessment" is fine), plus a squashed check for "f u c k".
      const re = new RegExp('(^|[^a-z])' + w.raw.replace(/\s+/g, '\\s+') + '($|[^a-z])', 'i');
      if (re.test(lower)) return 'word';
      if (w.squashed.length >= 4 && squashed.includes(w.squashed)) return 'word';
    } else if (w.squashed && squashed.includes(w.squashed)) {
      return 'word';
    }
  }
  return null;
}

const LINK_RE = /(https?:\/\/|www\.|[a-z0-9-]+\.(com|net|org|kr|io|ly|me|co|xyz|gg|app|link|site|info|biz|tv|to|be)\b|@[a-z0-9_]{3,})/i;

function hasLink(text) {
  return LINK_RE.test(text.normalize('NFKC'));
}

/** Returns a short reason ('word' | 'link') when a wish needs a human check. */
function flagFor(name, text) {
  const all = `${name || ''} ${text}`;
  return badWord(all) || (hasLink(all) ? 'link' : null);
}

module.exports = { flagFor, badWord, hasLink, load };
