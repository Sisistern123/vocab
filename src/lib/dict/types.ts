export type Lang = 'zh' | 'ja'

export interface DictEntry {
  /** Preferred written form (zh: simplified; ja: usual spelling, kana if usually written in kana) */
  head: string
  /** Written forms (zh: [simplified, traditional]; ja: kanji spellings, may be empty) */
  forms: string[]
  /** Readings for display (zh: pinyin with tone marks; ja: kana) */
  readings: string[]
  /** One string per sense */
  defs: string[]
  /** Lower = more common / preferred */
  rank: number
  /** zh only: traditional form */
  trad?: string
}

export interface Segment {
  text: string
  entries: DictEntry[]
}

export interface CharInfo {
  char: string
  reading: string
  meaning: string
  extra?: string
}

export interface Dictionary {
  size: number
  lookup(word: string): DictEntry[]
  search(query: string, limit?: number): DictEntry[]
  segment(text: string): Segment[]
  charInfo(char: string): CharInfo | null
}

/** word → entries, each list sorted by rank once finished. */
export class WordIndex {
  private map = new Map<string, DictEntry[]>()
  add(key: string, e: DictEntry) {
    const list = this.map.get(key)
    if (!list) this.map.set(key, [e])
    else if (!list.includes(e)) list.push(e)
  }
  finish() {
    for (const list of this.map.values()) list.sort((a, b) => a.rank - b.rank)
  }
  get(key: string) {
    return this.map.get(key) ?? []
  }
  has(key: string) {
    return this.map.has(key)
  }
}

/** Greedy longest-match segmentation of text into dictionary words. */
export function greedySegment(text: string, index: WordIndex, isWordChar: (c: string) => boolean, maxLen = 10): Segment[] {
  const chars = Array.from(text)
  const out: Segment[] = []
  let i = 0
  while (i < chars.length) {
    if (!isWordChar(chars[i])) {
      let j = i
      while (j < chars.length && !isWordChar(chars[j])) j++
      out.push({ text: chars.slice(i, j).join(''), entries: [] })
      i = j
      continue
    }
    let len = Math.min(maxLen, chars.length - i)
    for (; len > 1; len--) if (index.has(chars.slice(i, i + len).join(''))) break
    const w = chars.slice(i, i + len).join('')
    out.push({ text: w, entries: index.get(w) })
    i += len
  }
  return out
}

/** Whole-word English search over definitions. Returns [entryIndex, score] pairs (lower score = better). */
export function englishMatches(query: string, entries: DictEntry[], defsLower: string[]): [number, number][] {
  const ql = query.trim().toLowerCase()
  if (!ql) return []
  const escaped = ql.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const wordRe = new RegExp(`(^|[^a-z])${escaped}($|[^a-z])`)
  const out: [number, number][] = []
  for (let i = 0; i < entries.length; i++) {
    const d = defsLower[i]
    if (!d.includes(ql) || !wordRe.test(d)) continue
    const e = entries[i]
    // Best when a gloss is exactly the query (ignoring "to "/"a "/parentheses), especially in the first sense
    let best = 3
    e.defs.forEach((def, si) => {
      for (const g of def.toLowerCase().split('; ')) {
        const gl = g.replace(/\(.*?\)/g, ' ').replace(/\s+/g, ' ').trim()
        if (gl === ql || gl === `to ${ql}` || gl === `a ${ql}` || gl === `the ${ql}`) best = Math.min(best, si === 0 ? 0 : 1)
      }
    })
    out.push([i, best + Array.from(e.head).length / 20 + d.length / 3000 + e.rank])
  }
  return out
}

/** Other spellings of an entry, besides the one shown. */
export function otherForms(entry: DictEntry, shown: string) {
  return entry.forms.filter((f) => f !== shown)
}
