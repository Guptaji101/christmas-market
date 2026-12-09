'use strict';
/* Bad-word, link/contact and spam checks. A flagged wish always waits in "Pending" and never
   reaches the tree until an admin approves it (even when auto-approve is on).

   How words are matched (list in badwords.txt):
   - Korean, Chinese, Japanese, Thai, Cyrillic words and emoji: found anywhere in the text, after removing
     spaces, dots, digits and symbols ("시 발", "시1발", "씨~발" all match).
   - Latin and Devanagari words (English, Vietnamese, Nepali, Hindi, Spanish, ...): matched as whole words,
     so "assessment", "lồng đèn" or "Sussex" are fine. Also caught: leet ("sh1t", "f@ck"),
     spaced-out letters ("f u c k", "s.h.i.t") and stretched letters ("fuuuck"). */
const fs = require('node:fs');
const path = require('node:path');

const LEET = { '@': 'a', '4': 'a', '0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e', '$': 's', '5': 's', '7': 't', '+': 't' };
const SEP = "[\\s.\\-_*~'\"`·,+/\\\\|]+";
const SUBSTRING_SCRIPT = /[\p{Script=Hangul}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Cyrillic}\p{Extended_Pictographic}]/u;

const norm = (s) => String(s).normalize('NFKC').toLowerCase();
const leet = (s) => s.replace(/[@4013!|$57+]/g, (c) => LEET[c] || c);
const collapse = (s) => s.replace(/(\p{L})\1+/gu, '$1');               // "fuuuck" -> "fuck"
const lettersOnly = (s) => s.replace(/[^\p{L}\p{M}\p{Extended_Pictographic}]/gu, '');
const noSep = (s) => s.replace(/[^\p{L}\p{M}\p{N}\p{Extended_Pictographic}]/gu, '');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const B1 = '(?<![\\p{L}\\p{M}\\p{N}])', B2 = '(?![\\p{L}\\p{M}\\p{N}])';

let entries = [];
function load() {
  const file = path.join(__dirname, 'badwords.txt');
  entries = fs.readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .map((raw) => {
      const w = norm(raw);
      if (SUBSTRING_SCRIPT.test(w)) {
        // Words with digits ("18놈") keep their digits; others also match with digits/symbols removed ("시1발").
        if (/\p{N}/u.test(w)) return { sub: true, keep: noSep(w) };
        return { sub: true, plain: lettersOnly(w), leet: lettersOnly(leet(w)) };
      }
      const L = leet(w), parts = L.split(/\s+/);
      const res = [
        new RegExp(B1 + parts.map(esc).join('\\s+') + B2, 'iu'),                     // whole word / phrase
        new RegExp(B1 + parts.map((p) => esc(collapse(p))).join('\\s+') + B2, 'iu'), // stretched letters
      ];
      const letters = Array.from(L.replace(/\s+/g, ''));
      if (letters.length >= 3) {
        res.push(new RegExp(B1 + letters.map(esc).join(SEP) + B2, 'iu'));                          // f u c k
        res.push(new RegExp(B1 + letters.map((c, i) => (i === 0 ? esc(c) : '(?:' + esc(c) + '|[*#%])')).join('') + B2, 'iu')); // f*ck, f**k
      }
      return { sub: false, res };
    });
}
load();

/** Returns 'word' if the text contains a listed word, otherwise null. */
function badWord(text) {
  const n = norm(text);
  const variants = [n, leet(n)];
  variants.push(collapse(variants[1]));
  const plain = lettersOnly(n), plainLeet = lettersOnly(leet(n)), kept = noSep(n);
  for (const e of entries) {
    if (e.sub) {
      if (e.keep) { if (kept.includes(e.keep)) return 'word'; continue; }
      if ((e.plain && (plain.includes(e.plain) || plainLeet.includes(e.plain))) ||
          (e.leet && plainLeet.includes(e.leet))) return 'word';
    } else if (e.res.some((re) => variants.some((v) => re.test(v)))) {
      return 'word';
    }
  }
  return null;
}

// Links, social handles and contact details (ads / sharing personal info).
const LINK_RE = new RegExp([
  'https?:\\/\\/', 'www\\.',
  '[a-z0-9-]+(\\.|\\s+dot\\s+)(com|net|org|kr|io|ly|me|co|xyz|gg|app|link|site|info|biz|tv|to|be|vn|np|cn|jp|ru|uz|mn|in|id|ph|th|shop|store|top|click)\\b',
  '@[a-z0-9_.]{3,}',
  '(instagram|insta|telegram|discord|whatsapp|wechat|onlyfans|kakao\\s*id|line\\s*id|open\\.kakao|t\\.me)',
  '(카톡|카카오톡|오픈채팅|텔레그램|인스타그램|인스타\\s*아이디)',
  '(\\d[\\s.-]?){10,}',                                   // phone numbers
].join('|'), 'iu');

function hasLink(text) {
  return LINK_RE.test(norm(text));
}

// Spam: the same letter or digit 10+ times in a row ("aaaaaaaaaa"). Korean laughter/crying (ㅋㅎㅠㅜ) is fine.
function looksLikeSpam(text) {
  const m = String(text).toLowerCase().match(/([\p{L}\p{N}])\1{9,}/u);   // no NFKC here: it changes ㅋ
  return Boolean(m && !/[ㅋㅎㅠㅜㄱㅇ]/.test(m[1]));
}

/** Returns a short reason ('word' | 'link' | 'spam') when a wish needs a human check. */
function flagFor(name, text) {
  const all = `${name || ''} \n ${text}`;
  return badWord(all) || (hasLink(all) ? 'link' : null) || (looksLikeSpam(all) ? 'spam' : null);
}

module.exports = { flagFor, badWord, hasLink, looksLikeSpam, load };
