// Minimal Hepburn / kunrei romaji → hiragana, for dictionary search.

const ROWS: Record<string, string> = {
  '': 'あいうえお', k: 'かきくけこ', s: 'さしすせそ', t: 'たちつてと', n: 'なにぬねの',
  h: 'はひふへほ', m: 'まみむめも', y: 'や_ゆ_よ', r: 'らりるれろ', w: 'わゐ_ゑを',
  g: 'がぎぐげご', z: 'ざじずぜぞ', d: 'だぢづでど', b: 'ばびぶべぼ', p: 'ぱぴぷぺぽ',
}
const VOWELS = 'aiueo'
const TABLE: Record<string, string> = {}
for (const [c, kana] of Object.entries(ROWS)) {
  for (let i = 0; i < 5; i++) if (kana[i] !== '_') TABLE[c + VOWELS[i]] = kana[i]
}
const SMALL: Record<string, string> = { a: 'ゃ', u: 'ゅ', o: 'ょ' }
for (const c of 'kgnhmrbpsztd') {
  for (const v of 'auo') TABLE[`${c}y${v}`] = ROWS[c][1] + SMALL[v]
}
for (const [c, base] of [['sh', 'し'], ['ch', 'ち'], ['j', 'じ']] as const) {
  for (const v of 'auo') TABLE[c + v] = base + SMALL[v]
  TABLE[`${c}e`] = `${base}ぇ`
}
Object.assign(TABLE, {
  shi: 'し', chi: 'ち', tsu: 'つ', fu: 'ふ', ji: 'じ', wo: 'を',
  fa: 'ふぁ', fi: 'ふぃ', fe: 'ふぇ', fo: 'ふぉ', '-': 'ー',
})

const isVowelOrY = (c: string | undefined) => !!c && 'aiueoy'.includes(c)

/** Returns hiragana, or null if the input isn't valid romaji. */
export function romajiToKana(input: string): string | null {
  const s = input
    .toLowerCase()
    .replace(/[āâ]/g, 'aa').replace(/[īî]/g, 'ii').replace(/[ūû]/g, 'uu')
    .replace(/[ēê]/g, 'ee').replace(/[ōô]/g, 'ou')
    .replace(/\s+/g, '')
  if (!s || !/^[a-z'-]+$/.test(s)) return null
  let out = ''
  let i = 0
  while (i < s.length) {
    const c = s[i]
    const next = s[i + 1]
    if (c === "'") {
      i++
      continue
    }
    if (c === 'n' && !isVowelOrY(next)) {
      // "n" before a consonant / end, "nn" (= ん) unless followed by a vowel ("konnichi")
      out += 'ん'
      i += next === 'n' && !isVowelOrY(s[i + 2]) ? 2 : 1
      continue
    }
    if ((c === next && !'aiueon-'.includes(c)) || (c === 't' && next === 'c')) {
      out += 'っ'
      i++
      continue
    }
    let matched = false
    for (const len of [3, 2, 1]) {
      const k = TABLE[s.slice(i, i + len)]
      if (k) {
        out += k
        i += len
        matched = true
        break
      }
    }
    if (!matched) return null
  }
  return out
}
