'use strict';
/*
 * Adds 10 multilingual test wishes (7 approved, 3 pending).
 *   npm run seed                 -> 10 test wishes
 *   node seed.js 300             -> 300 approved test wishes (to test a full tree)
 * Remove them all with "Clear test wishes" in /admin before the event.
 */
const db = require('./db');

const SAMPLES = [
  ['Mina', '행복한 크리스마스! 우리 가족 모두 건강하길 🎄', 'red', 'approved'],
  ['Sita', 'नयाँ वर्षको शुभकामना! सबैलाई खुसी मिलोस्', 'gold', 'approved'],
  ['Lan', 'Chúc mừng Giáng sinh! Mong mọi người luôn vui vẻ', 'green', 'approved'],
  ['', 'Merry Christmas 🎄 I wish for snow on Christmas Day!', 'silver', 'approved'],
  ['Jae', '시험 다 잘 보게 해주세요 🙏', 'blue', 'approved'],
  ['Ram', 'I want to visit my family in Nepal next year ❤️', 'red', 'approved'],
  ['Anh', 'Học tiếng Hàn thật giỏi 📚', 'gold', 'approved'],
  ['Tom', 'Peace and hot chocolate for everyone ☕', 'green', 'pending'],
  ['', '모두 메리 크리스마스! 새해 복 많이 받으세요', 'blue', 'pending'],
  ['Priya', 'More cookies at the market please 🍪', 'silver', 'pending'],
];
const COLORS = ['red', 'gold', 'green', 'silver', 'blue'];

(async () => {
  await db.init();
  const many = Number(process.argv[2]) || 0;
  if (many) {
    for (let i = 0; i < many; i++) {
      const s = SAMPLES[i % 7];
      await db.insertWish({ name: s[0], text: `${s[1]} (#${i + 1})`, color: COLORS[i % 5], status: 'approved', isTest: true });
    }
    console.log(`Added ${many} approved test wishes.`);
  } else {
    for (const [name, text, color, status] of SAMPLES) {
      await db.insertWish({ name, text, color, status, isTest: true });
    }
    console.log('Added 10 test wishes (7 approved, 3 pending).');
  }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
