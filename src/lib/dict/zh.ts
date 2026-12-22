import { normalizeNumbered, normalizePinyin, prettyPinyin } from '../pinyin'
import { hasHan } from '../text'
import { englishMatches, greedySegment, WordIndex, type DictEntry, type Dictionary } from './types'

/** Proper nouns (capitalised pinyin) and variant/surname entries go after common words. */
function rankOf(pinyin: string, firstDef: string): number {
  let r = 0
  if (/^[A-Z]/.test(pinyin)) r += 2
  if (/^(variant of|old variant of|surname |see |used in )/i.test(firstDef)) r += 1
  return r
}

const H = '[\\u3400-\\u9fff\\uf900-\\ufaff·，]+'
const REF_RE = new RegExp(`(?:${H}\\|)?(${H})\\[([a-zA-Z:1-5 ,]+)\\]`, 'g')

/** "CL:個|个[ge4],位[wei4]" → "CL:个 (gè), 位 (wèi)" */
function tidyDef(d: string): string {
  return d.replace(REF_RE, (_, simp: string, py: string) => `${simp} (${prettyPinyin(py)})`).replace(/\),(?=\S)/g, '), ')
}

/** Builds the Chinese dictionary from public/dict/zh.tsv (CC-CEDICT). */
export function buildChinese(text: string): Dictionary {
  const entries: DictEntry[] = []
  const raw: string[] = []
  const index = new WordIndex()

  for (const line of text.split('\n')) {
    const [trad, simp, pinyin, defs] = line.split('\t')
    if (!defs) continue
    const d = defs.split(' / ').map(tidyDef)
    const e: DictEntry = {
      head: simp,
      forms: trad === simp ? [simp] : [simp, trad],
      trad,
      readings: [prettyPinyin(pinyin)],
      defs: d,
      rank: rankOf(pinyin, d[0]),
    }
    entries.push(e)
    raw.push(pinyin)
    index.add(simp, e)
    index.add(trad, e)
  }
  index.finish()

  let plainKeys: string[] | null = null
  let numberedKeys: string[] | null = null
  let defsLower: string[] | null = null

  function search(input: string, limit = 60): DictEntry[] {
    const q = input.trim()
    if (!q) return []
    const scored = new Map<DictEntry, number>()
    const put = (e: DictEntry, s: number) => {
      const prev = scored.get(e)
      if (prev === undefined || s < prev) scored.set(e, s)
    }

    if (hasHan(q)) {
      for (const e of index.get(q)) put(e, e.rank / 10)
      for (const e of entries) {
        if (scored.has(e)) continue
        const pos = e.forms.reduce((p, f) => Math.max(p, f.indexOf(q)), -1)
        if (pos >= 0) put(e, (pos === 0 ? 1 : 2) + e.head.length / 100 + e.rank / 10)
      }
    } else {
      // Pinyin, with tone numbers ("peng2you5"), tone marks or none ("pengyou")
      const numbered = /[1-5]/.test(q)
      const key = numbered ? normalizeNumbered(q) : normalizePinyin(q)
      if (key) {
        const keys = numbered
          ? (numberedKeys ??= raw.map(normalizeNumbered))
          : (plainKeys ??= raw.map((p) => normalizePinyin(p.replace(/[1-5]/g, ''))))
        for (let i = 0; i < entries.length; i++) {
          const k = keys[i]
          if (k === key) put(entries[i], 0.2 + entries[i].rank / 10)
          else if (key.length >= 2 && k.startsWith(key)) put(entries[i], 1.5 + k.length / 100 + entries[i].rank / 10)
        }
      }
      // English
      if (!numbered) {
        defsLower ??= entries.map((e) => e.defs.join(' / ').toLowerCase())
        for (const [i, s] of englishMatches(q, entries, defsLower)) put(entries[i], s)
      }
    }
    return [...scored].sort((a, b) => a[1] - b[1]).slice(0, limit).map(([e]) => e)
  }

  return {
    size: entries.length,
    lookup: (w) => index.get(w.trim()),
    search,
    segment: (t) => greedySegment(t, index, hasHan, 8),
    charInfo(c) {
      const e = index.get(c)[0]
      return e ? { char: c, reading: e.readings[0], meaning: e.defs.slice(0, 3).join('; ') } : null
    },
  }
}
