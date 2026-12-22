const TONE_MARKS: Record<string, string[]> = {
  a: ['a', 'ā', 'á', 'ǎ', 'à'],
  e: ['e', 'ē', 'é', 'ě', 'è'],
  i: ['i', 'ī', 'í', 'ǐ', 'ì'],
  o: ['o', 'ō', 'ó', 'ǒ', 'ò'],
  u: ['u', 'ū', 'ú', 'ǔ', 'ù'],
  ü: ['ü', 'ǖ', 'ǘ', 'ǚ', 'ǜ'],
}

/** Converts one numbered syllable (e.g. "xue2", "lu:4", "ma5") to tone-mark form. */
function convertSyllable(syl: string): string {
  const m = /^([a-zü:]+)([1-5])$/i.exec(syl)
  if (!m) return syl.replace(/u:/gi, (s) => (s[0] === 'U' ? 'Ü' : 'ü'))
  const tone = Number(m[2])
  const body = m[1].replace(/u:/g, 'ü').replace(/U:/g, 'Ü')
  if (tone === 5) return body
  const lower = body.toLowerCase()
  let idx: number
  if (lower.includes('a')) idx = lower.indexOf('a')
  else if (lower.includes('e')) idx = lower.indexOf('e')
  else if (lower.includes('ou')) idx = lower.indexOf('o')
  else {
    idx = -1
    for (let i = lower.length - 1; i >= 0; i--) {
      if ('iouü'.includes(lower[i])) {
        idx = i
        break
      }
    }
  }
  if (idx < 0) return body
  const ch = body[idx]
  const marked = TONE_MARKS[ch.toLowerCase()]?.[tone] ?? ch
  return body.slice(0, idx) + (ch === ch.toUpperCase() ? marked.toUpperCase() : marked) + body.slice(idx + 1)
}

/** "xue2 xi2" -> "xuéxí"; proper nouns keep word breaks: "Bei3 jing1 Da4 xue2" -> "Běijīng Dàxué" */
export function prettyPinyin(numbered: string): string {
  let out = ''
  for (const syl of numbered.split(' ')) {
    const p = convertSyllable(syl)
    if (out && (/^[A-ZÜĀÁǍÀĒÉĚÈŌÓǑÒ]/.test(p) || /^[,·]$/.test(p) || /[,·]$/.test(out))) out += /^[,·]$/.test(p) ? p : ' ' + p
    else out += p
  }
  return out
}

/** Turns pinyin with tone marks or numbers into plain letters for searching: "xué xí" / "xue2 xi2" -> "xuexi" */
export function normalizePinyin(s: string): string {
  return s
    .toLowerCase()
    .replace(/u:/g, 'v')
    .replace(/ü/g, 'v')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z]/g, '')
}

/** Like normalizePinyin but keeps tone digits: "xue2 xi2" -> "xue2xi2" */
export function normalizeNumbered(s: string): string {
  return s.toLowerCase().replace(/u:/g, 'v').replace(/ü/g, 'v').replace(/[^a-z1-5]/g, '')
}

export function looksLikePinyin(s: string): boolean {
  const t = s.trim()
  if (!t || t.length > 60) return false
  if (/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/i.test(t)) return true
  // numbered pinyin such as "xue2 xi2" or "ni3hao3"
  return /^([a-zü:]+[1-5]\s*)+$/i.test(t)
}
