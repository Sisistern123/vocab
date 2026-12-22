import { useLang } from '../lib/context'
import { hasHan } from '../lib/text'
import { EntryView } from './common'

/** Everything the dictionary knows about a word: all entries, its parts and its characters. */
export function WordDetail({ word }: { word: string }) {
  const { dict, lang } = useLang()
  if (!dict) return <p className="muted">Loading dictionary…</p>
  const entries = dict.lookup(word)
  const parts = entries.length ? [] : dict.segment(word).filter((s) => s.entries.length)
  const chars = [...new Set(Array.from(word).filter(hasHan))]
  const info = chars.map((c) => dict.charInfo(c)).filter((x) => x !== null)

  return (
    <div className="detail">
      {entries.slice(0, 6).map((e, i) => (
        <EntryView key={i} entry={e} shown={word} />
      ))}
      {!entries.length && parts.length > 0 && (
        <>
          <p className="muted small">Not in the dictionary as one word. Its parts:</p>
          {parts.map((s, i) => (
            <div key={i} className="part">
              <span className="part-word">{s.text}</span>
              <EntryView entry={s.entries[0]} shown={s.text} />
            </div>
          ))}
        </>
      )}
      {!entries.length && !parts.length && <p className="muted small">Not found in {lang.dictName}.</p>}
      {(info.length > 1 || (lang.id === 'ja' && info.length > 0)) && (
        <div className="chars">
          <h4>{lang.id === 'ja' ? 'Kanji' : 'Characters'}</h4>
          {info.map((c) => (
            <div key={c.char} className="char-row">
              <span className="char">{c.char}</span>
              <div>
                <div className="reading">{c.reading}</div>
                <div className="char-def">{c.meaning}</div>
                {c.extra && <div className="muted small">{c.extra}</div>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
