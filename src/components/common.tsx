import type { DictEntry } from '../lib/dict/types'
import { useLang } from '../lib/context'
import { canSpeak, speak } from '../lib/speech'
import { otherForms } from '../lib/dict/types'

export function SpeakButton({ text }: { text: string }) {
  const { lang } = useLang()
  if (!canSpeak) return null
  return (
    <button
      className="icon-btn"
      aria-label={`Pronounce ${text}`}
      onClick={(e) => {
        e.stopPropagation()
        speak(text, lang.tag)
      }}
    >
      🔊
    </button>
  )
}

/** One dictionary entry: reading, other spellings and numbered senses. */
export function EntryView({ entry, shown }: { entry: DictEntry; shown: string }) {
  const others = otherForms(entry, shown)
  const readings = entry.readings.filter((r) => r !== shown)
  return (
    <div className="entry">
      <div className="entry-head">
        {readings.length > 0 && <span className="reading">{readings.join('・')}</span>}
        {others.length > 0 && <span className="variant">also {others.join('、')}</span>}
      </div>
      <ol className="defs">
        {entry.defs.map((d, i) => (
          <li key={i}>{d}</li>
        ))}
      </ol>
    </div>
  )
}
