const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBnNumber(val: number | string): string {
  return String(val).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

const DEVANAGARI_TO_BENGALI_MAP: Record<string, string> = {
  '\u0901': '\u0981', // chandrabindu
  '\u0902': '\u0982', // anusvara
  '\u0903': '\u0983', // visarga
  '\u0905': '\u0985', // अ -> অ
  '\u0906': '\u0986', // आ -> আ
  '\u0907': '\u0987', // इ -> ই
  '\u0908': '\u0988', // ई -> ঈ
  '\u0909': '\u0989', // उ -> উ
  '\u090A': '\u098A', // ऊ -> ঊ
  '\u090B': '\u098B', // ऋ -> ঋ
  '\u090C': '\u098C', // ऌ -> ঌ
  '\u090F': '\u098F', // ए -> এ
  '\u0910': '\u0990', // ऐ -> ঐ
  '\u0913': '\u0993', // ओ -> ও
  '\u0914': '\u0994', // औ -> ঔ
  '\u0915': '\u0995', // क -> ক
  '\u0916': '\u0996', // ख -> খ
  '\u0917': '\u0997', // ग -> গ
  '\u0918': '\u0998', // घ -> ঘ
  '\u0919': '\u0999', // ङ -> ঙ
  '\u091A': '\u099A', // च -> চ
  '\u091B': '\u099B', // छ -> ছ
  '\u091C': '\u099C', // ज -> জ
  '\u091D': '\u099D', // झ -> ঝ
  '\u091E': '\u099E', // ञ -> ঞ
  '\u091F': '\u099F', // ट -> ট
  '\u0920': '\u09A0', // ठ -> ঠ
  '\u0921': '\u09A1', // ड -> ড
  '\u0922': '\u09A2', // ढ -> ঢ
  '\u0923': '\u09A3', // ण -> ণ
  '\u0924': '\u09A4', // त -> ত
  '\u0925': '\u09A5', // थ -> থ
  '\u0926': '\u09A6', // द -> দ
  '\u0927': '\u09A7', // ध -> ধ
  '\u0928': '\u09A8', // न -> ন
  '\u092A': '\u09AA', // प -> প
  '\u092B': '\u09AB', // फ -> ফ
  '\u092C': '\u09AC', // ब -> ব
  '\u092D': '\u09AD', // भ -> ভ
  '\u092E': '\u09AE', // म -> ম
  '\u092F': '\u09AF', // य -> য
  '\u0930': '\u09B0', // र -> র
  '\u0932': '\u09B2', // ल -> ল
  '\u0935': '\u09AC', // व -> ব
  '\u0936': '\u09B6', // श -> শ
  '\u0937': '\u09B7', // ष -> ষ
  '\u0938': '\u09B8', // स -> স
  '\u0939': '\u09B9', // ह -> হ
  '\u093C': '\u09BC', // nukta
  '\u093D': '\u09BD', // avagraha
  '\u093E': '\u09BE', // ा -> া
  '\u093F': '\u09BF', // ि -> ি
  '\u0940': '\u09C0', // ी -> ী
  '\u0941': '\u09C1', // ु -> ু
  '\u0942': '\u09C2', // ू -> ূ
  '\u0943': '\u09C3', // ृ -> ৃ
  '\u0947': '\u09C7', // े -> ে
  '\u0948': '\u09C8', // ै -> ৈ
  '\u094B': '\u09CB', // ो -> ো
  '\u094C': '\u09CC', // ौ -> ৌ
  '\u094D': '\u09CD', // ् -> ্
  '\u0958': '\u0995\u09BC', // क़ -> ক়
  '\u0959': '\u0996\u09BC', // ख़ -> খ়
  '\u095A': '\u0997\u09BC', // ग़ -> গ়
  '\u095B': '\u099C\u09BC', // ज़ -> জ়
  '\u095C': '\u09DC', // ड़ -> ড়
  '\u095D': '\u09DD', // ढ़ -> ঢ়
  '\u095E': '\u09AB\u09BC', // फ़ -> ফ়
  '\u095F': '\u09DF', // य़ -> য়
  '\u0960': '\u09E0', // ॠ -> ৠ
  '\u0961': '\u09E1', // ॡ -> ৡ
  '\u0966': '\u09E6', // ० -> ০
  '\u0967': '\u09E7', // १ -> ১
  '\u0968': '\u09E8', // २ -> ২
  '\u0969': '\u09E9', // ३ -> ৩
  '\u096A': '\u09EA', // ४ -> ৪
  '\u096B': '\u09EB', // ५ -> ৫
  '\u096C': '\u09EC', // ६ -> ৬
  '\u096D': '\u09ED', // ७ -> ৭
  '\u096E': '\u09EE', // ८ -> ৮
  '\u096F': '\u09EF', // ९ -> ৯
};

const BN_COMBINING = '[\u0981-\u0983\u09BC\u09BE-\u09CC\u09CD\u09D7]';
const DEV_COMBINING = '[\u0900-\u0903\u093A-\u093C\u093E-\u094F\u0951-\u0957\u0962-\u0963]';

export function sanitizeBengaliPronunciation(text: string): string {
  if (!text) return '';
  let out = text.normalize('NFC').replace(/[\u25CC\u200B\uFEFF]/g, '');

  // Convert stray Devanagari characters (except danda/double danda) to Bengali equivalents
  out = out.replace(/[\u0900-\u0963\u0966-\u097F]/g, (ch) => DEVANAGARI_TO_BENGALI_MAP[ch] ?? '');

  // Remove orphaned Bengali combining marks at start or after whitespace/punctuation
  out = out.replace(new RegExp(`(^|[\\s.,!?;:"'()\\[\\]{}\\-–—।])${BN_COMBINING}+`, 'g'), '$1');

  // Fix invalid halant + vowel sign
  out = out.replace(/\u09CD([\u09BE-\u09CC])/g, '$1');

  // Collapse duplicate halants, matras, anusvara, visarga
  out = out.replace(/\u09CD{2,}/g, '\u09CD');
  out = out.replace(/([\u09BE-\u09CC])\1+/g, '$1');
  out = out.replace(/\u0982{2,}/g, '\u0982');
  out = out.replace(/\u0983{2,}/g, '\u0983');

  return out.replace(/\s{2,}/g, ' ').trim();
}

export function sanitizeBengaliText(text: string): string {
  if (!text) return '';
  let out = text.normalize('NFC').replace(/[\u25CC\u200B\uFEFF]/g, '');

  // Convert Devanagari combining marks attached directly to Bengali characters
  out = out.replace(
    new RegExp(`([\u0985-\u09B9\u09CE\u09DC-\u09DF])(${DEV_COMBINING}+)`, 'g'),
    (_m, base: string, marks: string) =>
      base +
      Array.from(marks)
        .map((c) => DEVANAGARI_TO_BENGALI_MAP[c] ?? '')
        .join(''),
  );

  // Strip Bengali combining marks mistakenly attached to Devanagari letters
  out = out.replace(new RegExp(`([\u0904-\u0939\u0958-\u0961])(${BN_COMBINING}+)`, 'g'), '$1');

  // Remove orphaned combining marks after start/whitespace/punctuation
  out = out.replace(
    new RegExp(`(^|[\\s.,!?;:"'()\\[\\]{}\\-–—।])(?:${BN_COMBINING}|${DEV_COMBINING})+`, 'g'),
    '$1',
  );

  // Fix halant + vowel sign in Bengali
  out = out.replace(/\u09CD([\u09BE-\u09CC])/g, '$1');
  out = out.replace(/\u09CD{2,}/g, '\u09CD');

  return out;
}

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getTodayKey(d);
}

export function getLast7DayKeys(): string[] {
  const keys: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    keys.push(getTodayKey(d));
  }
  return keys;
}

export function formatShortBnDate(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  return `${toBnNumber(Number(parts[2]))}/${toBnNumber(Number(parts[1]))}`;
}
