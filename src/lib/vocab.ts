import { useCallback, useSyncExternalStore } from 'react'
import type { Lang } from './dict/types'
import type { LangConfig } from './languages'

export interface VocabItem {
  id: string
  word: string
  /** Reading supplied by the user or chosen in the dictionary (pinyin / kana) */
  reading?: string
  /** Meaning supplied by the user or chosen in the dictionary */
  meaning?: string
  addedAt: number
}

export type NewVocab = Pick<VocabItem, 'word' | 'reading' | 'meaning'>

// ---------- storage: one list per language, in localStorage ----------

const key = (lang: Lang) => `vocab.${lang}.v1`
const lists = new Map<Lang, VocabItem[]>()
const listeners = new Set<() => void>()

function get(lang: Lang): VocabItem[] {
  let l = lists.get(lang)
  if (!l) {
    try {
      l = JSON.parse(localStorage.getItem(key(lang)) ?? '[]') as VocabItem[]
    } catch {
      l = []
    }
    lists.set(lang, l)
  }
  return l
}

function commit(lang: Lang, next: VocabItem[]) {
  lists.set(lang, next)
  localStorage.setItem(key(lang), JSON.stringify(next))
  listeners.forEach((l) => l())
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

export function useVocab(lang: Lang): VocabItem[] {
  return useSyncExternalStore(subscribe, () => get(lang))
}

export function useHasWord(lang: Lang) {
  const items = useVocab(lang)
  return useCallback((w: string) => items.some((v) => v.word === w), [items])
}

/** Adds items to the list, skipping words already in it. Returns how many were added. */
export function addVocab(lang: Lang, items: NewVocab[]): number {
  const current = get(lang)
  const existing = new Set(current.map((v) => v.word))
  const now = Date.now()
  const fresh: VocabItem[] = []
  for (const it of items) {
    const word = it.word.trim()
    if (!word || existing.has(word)) continue
    existing.add(word)
    fresh.push({
      id: crypto.randomUUID(),
      word,
      reading: it.reading?.trim() || undefined,
      meaning: it.meaning?.trim() || undefined,
      addedAt: now + fresh.length,
    })
  }
  if (fresh.length) commit(lang, [...current, ...fresh])
  return fresh.length
}

export function updateVocab(lang: Lang, id: string, patch: Partial<NewVocab>) {
  commit(lang, get(lang).map((v) => (v.id === id ? { ...v, ...patch } : v)))
}

export function removeVocab(lang: Lang, id: string) {
  commit(lang, get(lang).filter((v) => v.id !== id))
}

export function vocabCount(lang: Lang) {
  return get(lang).length
}

// ---------- import / export ----------

/** Splits a line on tabs, or else on , ; ， ； (respecting "quoted, cells"). */
function splitColumns(line: string): string[] {
  if (line.includes('\t')) return line.split('\t').map((c) => c.trim())
  const cols: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cell += '"'
        i++
      } else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"' && !cell.trim()) quoted = true
    else if (',;，；'.includes(ch)) {
      cols.push(cell.trim())
      cell = ''
    } else cell += ch
  }
  cols.push(cell.trim())
  return cols
}

/**
 * Parses uploaded or pasted vocabulary. One word per line, optionally followed by
 * a reading and/or a meaning, separated by tab, comma or semicolon:
 *   学习
 *   学习, to study
 *   学习	xuéxí	to study          (Pleco / Anki-style export)
 *   勉強, べんきょう, study
 * A line with several words separated by spaces ("学习 老师 朋友") adds each of them.
 */
export function parseVocabText(text: string, lang: LangConfig): NewVocab[] {
  const out: NewVocab[] = []
  for (let line of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    line = line.trim()
    if (!line || line.startsWith('#') || line.startsWith('//')) continue

    let cols = splitColumns(line)
    if (cols.length === 1) {
      const parts = line.split(/\s+/)
      if (parts.length > 1 && parts.every(lang.isWord)) {
        for (const p of parts) out.push({ word: p })
        continue
      }
      // "学习 to study"
      const m = /^(\S+)\s+(.+)$/.exec(line)
      if (m && lang.isWord(m[1]) && !lang.isWord(m[2])) cols = [m[1], m[2]]
    }

    // Skips header rows such as "word,reading,meaning"
    if (!lang.isWord(cols[0])) continue

    // Pleco-style "學習[学习]" → simplified form
    const word = cols[0].replace(/^(\S+)\[(\S+)\]$/, '$2')
    const rest = cols.slice(1).filter(Boolean)
    let reading: string | undefined
    let meaning: string | undefined
    if (rest.length && lang.looksLikeReading(rest[0])) {
      reading = rest[0]
      meaning = rest.slice(1).join('; ') || undefined
    } else if (rest.length) {
      meaning = rest.join('; ')
    }
    out.push({ word, reading, meaning })
  }
  // Keep the first occurrence of each word
  const seen = new Set<string>()
  return out.filter((v) => !seen.has(v.word) && !!seen.add(v.word))
}

function csvCell(s = '') {
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCsv(rows: { word: string; reading: string; meaning: string }[]) {
  return ['word,reading,meaning', ...rows.map((r) => [r.word, r.reading, r.meaning].map(csvCell).join(','))].join('\n')
}
