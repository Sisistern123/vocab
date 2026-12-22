import type { Dictionary, Lang } from './dict/types'
import { looksLikePinyin, normalizePinyin } from './pinyin'
import { romajiToKana } from './romaji'
import { hasHan, hasJapanese, isKanaOnly, toHiragana } from './text'

export interface LangConfig {
  id: Lang
  name: string
  native: string
  /** BCP-47 tag: used for the HTML lang attribute (correct glyph shapes) and text-to-speech */
  tag: string
  readingName: string
  searchPlaceholder: string
  searchExamples: [label: string, examples: string][]
  dictName: string
  /** Does this text contain the language's script? */
  isWord: (s: string) => boolean
  /** Is this column a reading (pinyin / kana) rather than a meaning? */
  looksLikeReading: (s: string) => boolean
  /** Normalises a reading or a typed query for filtering the vocab list */
  readingKey: (s: string) => string
  load: () => Promise<Dictionary>
}

const base = import.meta.env.BASE_URL

async function fetchText(file: string) {
  const r = await fetch(`${base}dict/${file}`)
  if (!r.ok) throw new Error(`Could not download the dictionary (${r.status})`)
  return r.text()
}

export const LANGS: Record<Lang, LangConfig> = {
  zh: {
    id: 'zh',
    name: 'Chinese',
    native: '中文',
    tag: 'zh-CN',
    readingName: 'Pinyin',
    searchPlaceholder: 'English, pinyin or 汉字',
    searchExamples: [
      ['English', 'friend, to study'],
      ['Pinyin', 'pengyou, péngyou, peng2you5'],
      ['Chinese', '朋友, or a whole sentence to split it into words'],
    ],
    dictName: 'CC-CEDICT',
    isWord: hasHan,
    looksLikeReading: looksLikePinyin,
    readingKey: normalizePinyin,
    load: async () => (await import('./dict/zh')).buildChinese(await fetchText('zh.tsv')),
  },
  ja: {
    id: 'ja',
    name: 'Japanese',
    native: '日本語',
    tag: 'ja-JP',
    readingName: 'Reading',
    searchPlaceholder: 'English, romaji, かな or 漢字',
    searchExamples: [
      ['English', 'friend, to study'],
      ['Romaji', 'tomodachi, benkyou'],
      ['Japanese', '友達, ともだち, or a sentence to split it into words'],
    ],
    dictName: 'JMdict + KANJIDIC',
    isWord: hasJapanese,
    looksLikeReading: (s) => isKanaOnly(s.trim()),
    readingKey: (s) => toHiragana(romajiToKana(s) ?? s),
    load: async () => {
      const [{ buildJapanese }, words, kanji] = await Promise.all([
        import('./dict/ja'),
        fetchText('ja.tsv'),
        fetchText('kanji.tsv'),
      ])
      return buildJapanese(words, kanji)
    },
  },
}

const cache = new Map<Lang, Promise<Dictionary>>()

export function loadDictionary(lang: Lang): Promise<Dictionary> {
  let p = cache.get(lang)
  if (!p) {
    p = LANGS[lang].load()
    p.catch(() => cache.delete(lang))
    cache.set(lang, p)
  }
  return p
}
