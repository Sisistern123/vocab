import { useMemo, useState } from 'react'
import { resolveWord, useLang } from '../lib/context'
import { addVocab, parseVocabText, useHasWord } from '../lib/vocab'

const EXAMPLES = {
  zh: '学习\n老师, teacher\n朋友\tpéngyou\tfriend\n电脑 手机 咖啡',
  ja: '勉強\n先生, teacher\n友達\tともだち\tfriend\n猫 犬 コーヒー',
}

export function ImportTab({ onDone }: { onDone: () => void }) {
  const { lang, dict } = useLang()
  const hasWord = useHasWord(lang.id)
  const [text, setText] = useState('')
  const [message, setMessage] = useState<string | null>(null)

  const parsed = useMemo(() => parseVocabText(text, lang), [text, lang])
  const fresh = parsed.filter((p) => !hasWord(p.word))

  async function onFile(file: File | undefined) {
    if (!file) return
    setMessage(null)
    setText(await file.text())
  }

  function doImport() {
    const n = addVocab(lang.id, fresh)
    setText('')
    setMessage(`Added ${n} word${n === 1 ? '' : 's'}.`)
    if (n) setTimeout(onDone, 700)
  }

  return (
    <div className="import">
      <p>
        Upload a <b>.txt</b> or <b>.csv</b> file, or paste words below: one word per line, optionally followed by{' '}
        {lang.readingName.toLowerCase()} and/or meaning (separated by tab, comma or semicolon). Anything you leave out is filled in from the
        dictionary.
      </p>

      <label className="btn primary file-btn">
        Choose file…
        <input type="file" accept=".txt,.csv,.tsv,text/plain,text/csv,text/tab-separated-values" onChange={(e) => onFile(e.target.files?.[0])} />
      </label>

      <textarea
        className="paste"
        rows={7}
        value={text}
        onChange={(e) => {
          setMessage(null)
          setText(e.target.value)
        }}
        placeholder={EXAMPLES[lang.id]}
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
      />

      {message && <p className="success">{message}</p>}

      {parsed.length > 0 && (
        <>
          <div className="row spread">
            <span className="muted">
              {parsed.length} found · {fresh.length} new
            </span>
            <button className="btn primary" disabled={!fresh.length} onClick={doImport}>
              Add {fresh.length} word{fresh.length === 1 ? '' : 's'}
            </button>
          </div>
          <ul className="preview">
            {parsed.map((p, i) => {
              const r = resolveWord(dict, lang, p.word, p)
              const dup = hasWord(p.word)
              return (
                <li key={i} className={dup ? 'dup' : ''}>
                  <span className="word">{p.word}</span>
                  <span className="reading">{r.reading}</span>
                  <span className="meaning">
                    {dup ? 'already in your list' : r.meaning || (dict ? 'not in dictionary' : '…')}
                  </span>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}
