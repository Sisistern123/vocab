import { createContext, useContext } from 'react'
import type { DictEntry, Dictionary } from './dict/types'
import type { LangConfig } from './languages'
import type { VocabItem } from './vocab'

export interface LangState {
  lang: LangConfig
  dict: Dictionary | null
  error: string | null
}

export const LangContext = createContext<LangState | null>(null)

export function useLang(): LangState {
  const s = useContext(LangContext)
  if (!s) throw new Error('useLang outside a language screen')
  return s
}

export interface Resolved {
  reading: string
  meaning: string
  entries: DictEntry[]
}

/** Combines the user's own reading/meaning with what the dictionary knows about the word. */
export function resolveWord(
  dict: Dictionary | null,
  lang: LangConfig,
  word: string,
  own?: Pick<VocabItem, 'reading' | 'meaning'>,
): Resolved {
  const entries = dict?.lookup(word) ?? []
  let reading = own?.reading ?? ''
  let meaning = own?.meaning ?? ''
  if (entries.length) {
    if (!reading) {
      if (lang.id === 'zh') {
        // e.g. 行 → "xíng / háng"
        const best = entries.filter((e) => e.rank === entries[0].rank)
        reading = [...new Set(best.map((e) => e.readings[0]))].slice(0, 3).join(' / ')
      } else if (!lang.looksLikeReading(word)) {
        reading = entries[0].readings[0]
      }
    }
    if (!meaning) meaning = entries[0].defs.join('; ')
  } else if (dict && (!reading || !meaning)) {
    // Not a dictionary word: build it from its parts
    const segs = dict.segment(word)
    if (!reading) reading = segs.map((s) => s.entries[0]?.readings[0] ?? s.text).join(lang.id === 'zh' ? ' ' : '')
    if (!meaning && segs.length > 1)
      meaning = segs
        .filter((s) => s.entries[0])
        .map((s) => `${s.text}: ${s.entries[0].defs[0]}`)
        .join(' · ')
  }
  if (reading === word) reading = ''
  return { reading, meaning, entries }
}
