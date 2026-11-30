/* دوال مساعدة | helpers */
const crypto = require('crypto');

const UNITS = { s: 1e3, m: 6e4, h: 36e5, d: 864e5, w: 6048e5 };
const MIN_MS = 10 * 1e3;          // أقل مدة: 10 ثواني
const MAX_MS = 30 * 864e5;        // أقصى مدة: 30 يوم

/** "30s" "10m" "2h" "1d" "1w" (ويقبل "1h30m") → ميلي ثانية، أو null لو غير صالح */
function parseDuration(input) {
  const s = String(input || '').toLowerCase().replace(/\s+/g, '');
  if (!/^(\d+[smhdw])+$/.test(s)) return null;
  let ms = 0;
  for (const [, n, u] of s.matchAll(/(\d+)([smhdw])/g)) ms += Number(n) * UNITS[u];
  return ms >= MIN_MS && ms <= MAX_MS ? ms : null;
}

/** ترتيب عشوائي آمن (Fisher-Yates) بدون تعديل المصفوفة الأصلية */
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const clamp = (v, d, min, max) => { const n = Number(v); return Number.isFinite(n) ? Math.min(Math.max(Math.trunc(n), min), max) : d; };
const mention = ids => ids.map(id => `<@${id}>`).join('، ');

module.exports = { parseDuration, shuffle, clamp, mention, MIN_MS, MAX_MS };
