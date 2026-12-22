import { useEffect, useState } from 'react'
import type { Dictionary, Lang } from './lib/dict/types'
import { LANGS, loadDictionary } from './lib/languages'
import { LangContext } from './lib/context'
import { useVocab } from './lib/vocab'
import { VocabTab } from './components/VocabTab'
import { DictionaryTab } from './components/DictionaryTab'
import { ImportTab } from './components/ImportTab'

type Tab = 'vocab' | 'dict' | 'import'
type Route = { lang: Lang; tab: Tab } | null

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'vocab', label: 'Vocab', icon: '📚' },
  { id: 'dict', label: 'Dictionary', icon: '🔍' },
  { id: 'import', label: 'Import', icon: '📥' },
]

// The current screen lives in the URL hash (#/zh/dict), so a reload keeps your place
function parseHash(): Route {
  const [, lang, tab] = location.hash.split('/')
  if (lang !== 'zh' && lang !== 'ja') return null
  return { lang, tab: TABS.some((t) => t.id === tab) ? (tab as Tab) : 'vocab' }
}

function go(route: Route) {
  location.hash = route ? `/${route.lang}/${route.tab}` : ''
}

export default function App() {
  const [route, setRoute] = useState<Route>(parseHash)
  useEffect(() => {
    const onHash = () => setRoute(parseHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  return route ? <LangScreen key={route.lang} lang={route.lang} tab={route.tab} /> : <Home />
}

function Home() {
  const zh = useVocab('zh').length
  const ja = useVocab('ja').length
  const counts: Record<Lang, number> = { zh, ja }

  return (
    <div className="app home">
      <header className="home-header">
        <h1>Vocab</h1>
        <p className="muted">Your Chinese and Japanese word lists</p>
      </header>
      <main className="lang-cards">
        {(Object.keys(LANGS) as Lang[]).map((id) => (
          <button key={id} className={`lang-card ${id}`} onClick={() => go({ lang: id, tab: 'vocab' })}>
            <span className="lang-native" lang={LANGS[id].tag}>
              {LANGS[id].native}
            </span>
            <span className="lang-name">{LANGS[id].name}</span>
            <span className="lang-count">
              {counts[id]} word{counts[id] === 1 ? '' : 's'}
            </span>
          </button>
        ))}
      </main>
      <footer className="credits">
        Dictionaries:{' '}
        <a href="https://cc-cedict.org/wiki/" target="_blank" rel="noreferrer">
          CC-CEDICT
        </a>
        ,{' '}
        <a href="https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project" target="_blank" rel="noreferrer">
          JMdict
        </a>{' '}
        and{' '}
        <a href="https://www.edrdg.org/wiki/index.php/KANJIDIC_Project" target="_blank" rel="noreferrer">
          KANJIDIC
        </a>{' '}
        (CC BY-SA 4.0, MDBG / EDRDG). Your words are stored on this device only.
      </footer>
    </div>
  )
}

function LangScreen({ lang: id, tab }: { lang: Lang; tab: Tab }) {
  const lang = LANGS[id]
  const [dict, setDict] = useState<Dictionary | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    loadDictionary(id).then(
      (d) => alive && setDict(d),
      (e: Error) => alive && setError(e.message),
    )
    return () => {
      alive = false
    }
  }, [id, attempt])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [tab])

  const setTab = (t: Tab) => go({ lang: id, tab: t })

  return (
    <LangContext.Provider value={{ lang, dict, error }}>
      <div className="app" lang={lang.tag}>
        <header className="topbar">
          <button className="back" onClick={() => go(null)} aria-label="Back to home">
            ‹ Home
          </button>
          <h1>
            {lang.native} <span className="muted">{lang.name}</span>
          </h1>
          <span className="topbar-spacer" />
        </header>
        <main className="content">
          {error && (
            <div className="error-banner">
              {error}{' '}
              <button
                className="btn"
                onClick={() => {
                  setError(null)
                  setAttempt(attempt + 1)
                }}
              >
                Retry
              </button>
            </div>
          )}
          {tab === 'vocab' && <VocabTab onGo={setTab} />}
          {tab === 'dict' && <DictionaryTab />}
          {tab === 'import' && <ImportTab onDone={() => setTab('vocab')} />}
        </main>
        <nav className="tabbar">
          {TABS.map((t) => (
            <button key={t.id} className={t.id === tab ? 'active' : ''} onClick={() => setTab(t.id)}>
              <span className="tab-icon">{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </LangContext.Provider>
  )
}
