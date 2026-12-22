import { romajiToKana } from '../romaji'
import { hasJapanese, toHiragana } from '../text'
import { englishMatches, greedySegment, WordIndex, type CharInfo, type DictEntry, type Dictionary } from './types'

/** Builds the Japanese dictionary from public/dict/ja.tsv (JMdict) and kanji.tsv (KANJIDIC2). */
export function buildJapanese(text: string, kanjiText: string): Dictionary {
  const entries: DictEntry[] = []
  const index = new WordIndex()
  /** hiragana-normalised readings, per entry, for kana/romaji search */
  const kanaKeys: string[][] = []

  for (const line of text.split('\n')) {
    const [kanji, kana, flags, senses] = line.split('\t')
    if (!senses) continue
    const forms = kanji ? kanji.split('|') : []
    const readings = kana.split('|')
    const usuallyKana = flags.includes('k')
    const e: DictEntry = {
      head: usuallyKana || !forms.length ? readings[0] : forms[0],
      forms,
      readings,
      defs: senses.split(' / '),
      rank: flags.includes('c') ? 0 : 1,
    }
    entries.push(e)
    for (const f of forms) index.add(f, e)
    const keys = readings.map(toHiragana)
    kanaKeys.push(keys)
    readings.forEach((r) => index.add(r, e))
    keys.forEach((k) => index.add(k, e))
  }
  index.finish()

  const kanji = new Map<string, CharInfo>()
  for (const line of kanjiText.split('\n')) {
    const [char, on, kun, meanings, grade, jlpt, strokes] = line.split('\t')
    if (!char) continue
    const extra = [jlpt && `JLPT N${jlpt}`, grade && `grade ${grade}`, strokes && `${strokes} strokes`].filter(Boolean).join(' · ')
    kanji.set(char, { char, reading: [on, kun].filter(Boolean).join('  ·  '), meaning: meanings, extra })
  }

  let defsLower: string[] | null = null

  function search(input: string, limit = 60): DictEntry[] {
    const q = input.trim()
    if (!q) return []
    const scored = new Map<DictEntry, number>()
    const put = (e: DictEntry, s: number) => {
      const prev = scored.get(e)
      if (prev === undefined || s < prev) scored.set(e, s)
    }
    const searchKana = (kana: string, base: number) => {
      for (const e of index.get(kana)) put(e, base + e.rank / 2)
      if (Array.from(kana).length < 2) return
      for (let i = 0; i < entries.length; i++) {
        if (kanaKeys[i].some((k) => k.startsWith(kana) && k !== kana))
          put(entries[i], base + 1.5 + kanaKeys[i][0].length / 50 + entries[i].rank)
      }
    }

    if (hasJapanese(q)) {
      const hira = toHiragana(q)
      for (const e of index.get(q)) put(e, e.rank / 2)
      if (/^[\u3041-\u309fー]+$/.test(hira)) searchKana(hira, 0)
      else
        for (const e of entries) {
          if (scored.has(e)) continue
          const pos = e.forms.reduce((p, f) => Math.max(p, f.indexOf(q)), -1)
          if (pos >= 0) put(e, (pos === 0 ? 1 : 2) + e.head.length / 50 + e.rank)
        }
    } else {
      // Romaji ("sensei", "benkyou") and English ("study") at the same time
      const kana = romajiToKana(q)
      if (kana) searchKana(kana, 0.2)
      defsLower ??= entries.map((e) => e.defs.join(' / ').toLowerCase())
      for (const [i, s] of englishMatches(q, entries, defsLower)) put(entries[i], s)
    }
    return [...scored].sort((a, b) => a[1] - b[1]).slice(0, limit).map(([e]) => e)
  }

  return {
    size: entries.length,
    lookup: (w) => index.get(w.trim()),
    search,
    segment: (t) => greedySegment(t, index, hasJapanese, 10),
    charInfo: (c) => kanji.get(c) ?? null,
  }
}
