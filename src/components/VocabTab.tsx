import { useDeferredValue, useMemo, useState } from 'react'
import { resolveWord, useLang } from '../lib/context'
import { removeVocab, toCsv, updateVocab, useVocab, type VocabItem } from '../lib/vocab'
import { SpeakButton } from './common'
import { WordDetail } from './WordDetail'

type Sort = 'new' | 'old' | 'reading'

export function VocabTab({ onGo }: { onGo: (tab: 'dict' | 'import') => void }) {
  const { lang, dict } = useLang()
  const items = useVocab(lang.id)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort>('new')
  const [openId, setOpenId] = useState<string | null>(null)
  const q = useDeferredValue(query.trim().toLowerCase())

  const rows = useMemo(() => {
    const list = items.map((v) => ({ v, r: resolveWord(dict, lang, v.word, v) }))
    const rq = q ? lang.readingKey(q) : ''
    const filtered = q
      ? list.filter(
          ({ v, r }) =>
            v.word.includes(q) ||
            r.meaning.toLowerCase().includes(q) ||
            (rq.length > 0 && lang.readingKey(r.reading || v.word).includes(rq)),
        )
      : list
    const key = (x: (typeof list)[number]) => lang.readingKey(x.r.reading || x.v.word)
    if (sort === 'old') filtered.sort((a, b) => a.v.addedAt - b.v.addedAt)
    else if (sort === 'reading') filtered.sort((a, b) => key(a).localeCompare(key(b), lang.tag))
    else filtered.sort((a, b) => b.v.addedAt - a.v.addedAt)
    return filtered
  }, [items, dict, lang, q, sort])

  function download() {
    const csv = toCsv(items.map((v) => ({ word: v.word, ...resolveWord(dict, lang, v.word, v) })))
    const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${lang.name.toLowerCase()}-vocab-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  if (!items.length)
    return (
      <div className="empty">
        <div className="empty-word">{lang.native}</div>
        <p>Your {lang.name} vocabulary list is empty.</p>
        <p className="muted">Look up words in the dictionary and tap ＋, or import a list.</p>
        <div className="row center">
          <button className="btn primary" onClick={() => onGo('dict')}>
            Dictionary
          </button>
          <button className="btn" onClick={() => onGo('import')}>
            Import
          </button>
        </div>
      </div>
    )

  return (
    <div>
      <div className="toolbar">
        <input
          className="search"
          type="search"
          placeholder={`Filter ${items.length} words`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoCorrect="off"
          autoCapitalize="off"
        />
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort">
          <option value="new">Newest</option>
          <option value="old">Oldest</option>
          <option value="reading">{lang.readingName}</option>
        </select>
      </div>
      <ul className="cards">
        {rows.map(({ v, r }) => (
          <VocabCard
            key={v.id}
            item={v}
            reading={r.reading}
            meaning={r.meaning}
            open={openId === v.id}
            onToggle={() => setOpenId(openId === v.id ? null : v.id)}
          />
        ))}
      </ul>
      {q && !rows.length && <p className="muted center">No matches.</p>}
      <div className="footer-actions">
        <button className="btn" onClick={download}>
          Export CSV
        </button>
      </div>
    </div>
  )
}

function VocabCard(props: { item: VocabItem; reading: string; meaning: string; open: boolean; onToggle: () => void }) {
  const { item, reading, meaning, open, onToggle } = props
  const { lang } = useLang()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState({ reading: item.reading ?? '', meaning: item.meaning ?? '' })

  return (
    <li className={`card ${open ? 'open' : ''}`}>
      <div className="card-main" onClick={onToggle}>
        <div className="word">{item.word}</div>
        <div className="card-text">
          {reading && <div className="reading">{reading}</div>}
          <div className="meaning">{meaning || <span className="muted">No translation found</span>}</div>
        </div>
        <SpeakButton text={item.word} />
      </div>
      {open && (
        <div className="card-more">
          {editing ? (
            <div className="edit">
              <label>
                {lang.readingName}
                <input value={draft.reading} onChange={(e) => setDraft({ ...draft, reading: e.target.value })} placeholder="from dictionary" />
              </label>
              <label>
                Meaning
                <textarea
                  value={draft.meaning}
                  onChange={(e) => setDraft({ ...draft, meaning: e.target.value })}
                  placeholder="from dictionary"
                  rows={3}
                />
              </label>
              <div className="row">
                <button
                  className="btn primary"
                  onClick={() => {
                    updateVocab(lang.id, item.id, {
                      reading: draft.reading.trim() || undefined,
                      meaning: draft.meaning.trim() || undefined,
                    })
                    setEditing(false)
                  }}
                >
                  Save
                </button>
                <button className="btn" onClick={() => setEditing(false)}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="row">
              <button className="btn" onClick={() => setEditing(true)}>
                Edit
              </button>
              <button
                className="btn danger"
                onClick={() => {
                  if (confirm(`Remove ${item.word} from your list?`)) removeVocab(lang.id, item.id)
                }}
              >
                Remove
              </button>
            </div>
          )}
          <h4>Dictionary</h4>
          <WordDetail word={item.word} />
        </div>
      )}
    </li>
  )
}
