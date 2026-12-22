import { useDeferredValue, useMemo, useState } from 'react'
import { otherForms, type DictEntry } from '../lib/dict/types'
import { useLang } from '../lib/context'
import { addVocab, useHasWord } from '../lib/vocab'
import { SpeakButton } from './common'
import { WordDetail } from './WordDetail'

export function DictionaryTab() {
  const { lang, dict, error } = useLang()
  const [query, setQuery] = useState('')
  const q = useDeferredValue(query.trim())
  const hasWord = useHasWord(lang.id)
  const [trad, setTrad] = useState(() => localStorage.getItem('zh.script') === 'trad')

  const results = useMemo(() => (dict && q ? dict.search(q) : []), [dict, q])
  // A sentence or compound that isn't one dictionary word: show the words in it
  const parts = useMemo(() => {
    if (!dict || !lang.isWord(q) || Array.from(q).length < 2 || dict.lookup(q).length) return []
    const segs = dict.segment(q).filter((s) => s.entries.length)
    return segs.length > 1 ? segs : []
  }, [dict, lang, q])

  function toggleScript() {
    localStorage.setItem('zh.script', trad ? 'simp' : 'trad')
    setTrad(!trad)
  }
  const shownForm = (e: DictEntry) => (lang.id === 'zh' && trad ? (e.trad ?? e.head) : e.head)

  return (
    <div>
      <div className="toolbar sticky">
        <input
          className="search"
          type="search"
          placeholder={lang.searchPlaceholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="search"
        />
        {lang.id === 'zh' && (
          <button className="btn script-btn" onClick={toggleScript} title="Simplified / traditional characters">
            {trad ? '繁' : '简'}
          </button>
        )}
      </div>

      {!dict && !error && <p className="muted center">Loading {lang.dictName}… (first time takes a moment)</p>}

      {dict && !q && (
        <div className="hint">
          <p>
            Search {lang.dictName} ({dict.size.toLocaleString()} entries):
          </p>
          <ul>
            {lang.searchExamples.map(([label, ex]) => (
              <li key={label}>
                <b>{label}:</b> {ex}
              </li>
            ))}
          </ul>
          <p>Tap a result for details, ＋ to save it to your vocab list.</p>
        </div>
      )}

      {parts.length > 0 && (
        <>
          <h4 className="section">Words in this text</h4>
          <ul className="results">
            {parts.map((s, i) => (
              <Result key={i} entry={s.entries[0]} word={s.text} saved={hasWord(s.text)} />
            ))}
          </ul>
          {results.length > 0 && <h4 className="section">Other matches</h4>}
        </>
      )}

      <ul className="results">
        {results.map((e, i) => {
          const word = shownForm(e)
          return <Result key={i} entry={e} word={word} saved={[word, ...e.forms].some(hasWord)} />
        })}
      </ul>
      {dict && q && !results.length && !parts.length && <p className="muted center">No results.</p>}
    </div>
  )
}

function Result({ entry, word, saved }: { entry: DictEntry; word: string; saved: boolean }) {
  const { lang } = useLang()
  const [open, setOpen] = useState(false)
  const others = otherForms(entry, word)
  const reading = entry.readings.filter((r) => r !== word).join('・')

  return (
    <li className={`result ${open ? 'open' : ''}`}>
      <div className="card-main" onClick={() => setOpen(!open)}>
        <div className="word-col">
          <span className="word">{word}</span>
          {others.length > 0 && <span className="variant">{others.slice(0, 2).join('、')}</span>}
        </div>
        <div className="card-text">
          {reading && <div className="reading">{reading}</div>}
          <div className="meaning">{entry.defs.join('; ')}</div>
        </div>
        <div className="result-actions">
          <SpeakButton text={word} />
          <button
            className={`icon-btn add ${saved ? 'saved' : ''}`}
            disabled={saved}
            aria-label={saved ? 'In your list' : `Add ${word} to your vocab list`}
            onClick={(ev) => {
              ev.stopPropagation()
              // Save this exact reading + meaning, since a word can have several entries
              addVocab(lang.id, [{ word, reading: entry.readings[0] === word ? undefined : entry.readings[0], meaning: entry.defs.join('; ') }])
            }}
          >
            {saved ? '✓' : '＋'}
          </button>
        </div>
      </div>
      {open && (
        <div className="card-more">
          <WordDetail word={word} />
        </div>
      )}
    </li>
  )
}
