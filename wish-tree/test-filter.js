'use strict';
/* Quick check of the word filter: node test-filter.js
   "catch" lines must be sent to Pending; "pass" lines must go through. */
const { flagFor } = require('./filter');

const mustCatch = [
  // Korean and the usual dodges
  '시발', '씨 발', '시1발', '씨~발', 'ㅅㅂ', 'ㅆ1ㅂ', 'c발 진짜', 'tlqkf', '병신아', 'ㅂㅅ', '개새끼야', '존나 좋다',
  '좆같네', '지랄하네', '꺼져', '닥쳐라', '니애미', '느금마', '미친놈', '씹새끼', '뒤져라', '짱깨', '한남충', '섹스', '몸캠 할 사람',
  // English
  'fuck you', 'f u c k', 'fuuuck', 'sh1t', 'f*ck', 'b1tch', 'motherfucking santa', 'stfu', 'kys', 'kill myself',
  'fuсk (Cyrillic с)', 'f\u200Buck (invisible space)', 'ｆｕｃｋ (fullwidth)', 'n1gga',
  // Nepali / Hindi / Bengali / Sinhala
  'muji', 'machikne', 'मुजी', 'randi', 'bsdk', 'madarchod', 'चूतिया', 'bhenchod', 'khanki', 'huththa',
  // Vietnamese / Chinese / Japanese / Thai / others
  'địt mẹ mày', 'vcl', 'dm', 'đồ ngu', '傻逼', '卧槽', '他妈的', '死ね', 'くそ', 'ばかやろう', 'เหี้ย', 'มึง',
  'сука', 'бля', 'pizda', 'tangina', 'putangina mo', 'anjing', 'puta', 'orospu', 'hurensohn', '🖕', '🍆',
  // links / contact / spam
  'add me on instagram', 'my kakao id is abc', '010-1234-5678', 'www.test.com', 'aaaaaaaaaaaa',
];

const mustPass = [
  'Merry Christmas everyone! 🎄', '행복한 크리스마스!', '가족 모두 건강하게 해 주세요', '새해 복 많이 받으세요',
  '시바견 키우고 싶어요', '아기 고양이랑 같이 살고 싶어요', '보지 마세요 깜짝 선물이에요', '자지 말고 산타를 기다려요',
  '마약김밥 먹고 싶다', '야스오 장인 되게 해 주세요', '튀김 많이 먹고 싶어요', '분석 잘 하고 싶다 assessment pass', 'Sussex',
  'I wish my mom gets better', 'peace on earth', 'lol so fun', 'Happy holidays 😂😂', 'ㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋㅋ',
  'नयाँ वर्षको शुभकामना', 'Chúc mừng Giáng sinh', '祝你妈妈身体健康', '圣诞快乐', 'メリークリスマス', 'カステラが好き',
  'स्वस्थ रहूँ', 'I want a cat', 'café con leche', 'Shut up and dance 🎶', 'Good luck on my exams',
  'C언어 시험 합격', 'ᄒᄒ', 'Thank you Santa Jeff',
];

let bad = 0;
for (const t of mustCatch) if (!flagFor('', t)) { bad++; console.log('MISSED  ', t); }
for (const t of mustPass) { const f = flagFor('', t); if (f) { bad++; console.log('BLOCKED ', `(${f})`, t); } }
console.log(bad ? `\n${bad} problem(s)` : `All ${mustCatch.length + mustPass.length} checks passed.`);
process.exitCode = bad ? 1 : 0;
