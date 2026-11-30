/**
 * Builds dataset items from compact rows. Sender metadata (message counts,
 * activity span) is generated from a PRNG seeded by the case id only, so it is
 * statistically independent of the label. The legacy datasets had newsletters
 * with 84-180 day spans and every other class under 75, which let a model
 * score on newsletters without reading any subject.
 */
function hash32(text) {
  let h = 2166136261;
  for (const ch of String(text)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const slug = (name) => String(name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * row = [language, expected, difficulty, senderName, subjects]
 * difficulty: standard | hard | mixed | ambiguous | adversarial
 */
export function buildCases(prefix, rows) {
  const seen = new Set();
  return Object.freeze(rows.map(([language, expected, difficulty, senderName, subjects], index) => {
    const id = `${prefix}-${String(index + 1).padStart(3, '0')}`;
    const rand = mulberry32(hash32(id));
    let domain = `${slug(senderName)}.example`;
    if (seen.has(domain)) domain = `${slug(senderName)}-${index + 1}.example`;
    seen.add(domain);
    const emailCount = Math.max(subjects.length, 1 + Math.floor(Math.pow(rand(), 2.2) * 60));
    const recentCount = Math.min(emailCount, Math.floor(rand() * 11));
    const activitySpanDays = 3 + Math.floor(rand() * 400);
    return Object.freeze({ id, language, expected, difficulty, domain, senderName, emailCount, recentCount, activitySpanDays, subjects: Object.freeze([...subjects]) });
  }));
}
