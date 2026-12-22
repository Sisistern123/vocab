// Downloads the open dictionaries and writes compact TSV files to public/dict/.
//   zh.tsv     CC-CEDICT        trad \t simp \t pinyin(numbered) \t defs joined by " / "
//   ja.tsv     JMdict (English) kanji|forms \t kana|forms \t flags \t senses joined by " / " (glosses by "; ")
//                               flags: c = common, k = usually written in kana
//   kanji.tsv  KANJIDIC2        kanji \t on readings \t kun readings \t meanings \t grade \t jlpt \t strokes
// Run with --force to re-download.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { gunzipSync } from 'node:zlib'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT_DIR = fileURLToPath(new URL('../public/dict/', import.meta.url))
const force = process.argv.includes('--force')
mkdirSync(OUT_DIR, { recursive: true })
const out = (name) => join(OUT_DIR, name)
const need = (name) => force || !existsSync(out(name))

async function download(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'vocab-dict-builder' } })
  if (!res.ok) throw new Error(`Download failed (${res.status}): ${url}`)
  return Buffer.from(await res.arrayBuffer())
}

/** Downloads a .json.tgz release asset and returns the parsed JSON inside. */
async function downloadJsonTgz(url) {
  const dir = mkdtempSync(join(tmpdir(), 'dict-'))
  try {
    writeFileSync(join(dir, 'a.tgz'), await download(url))
    execFileSync('tar', ['-xzf', 'a.tgz'], { cwd: dir })
    const json = readdirSync(dir).find((f) => f.endsWith('.json'))
    return JSON.parse(readFileSync(join(dir, json), 'utf8'))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

const clean = (s) => s.replace(/[\t\n]/g, ' ').trim()

// ---------- Chinese: CC-CEDICT ----------
if (need('zh.tsv')) {
  console.log('Downloading CC-CEDICT…')
  const gz = await download('https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz')
  const text = gunzipSync(gz).toString('utf8')
  const rows = []
  const re = /^(\S+) (\S+) \[([^\]]*)\] \/(.*)\/\s*$/
  for (const line of text.split('\n')) {
    if (!line || line.startsWith('#')) continue
    const m = re.exec(line)
    if (!m) continue
    rows.push([m[1], m[2], m[3], m[4].split('/').filter(Boolean).map(clean).join(' / ')].join('\t'))
  }
  writeFileSync(out('zh.tsv'), rows.join('\n'))
  console.log(`  zh.tsv: ${rows.length} entries`)
}

// ---------- Japanese: JMdict + KANJIDIC2 (via jmdict-simplified) ----------
if (need('ja.tsv') || need('kanji.tsv')) {
  console.log('Finding latest jmdict-simplified release…')
  const rel = await (await fetch('https://api.github.com/repos/scriptin/jmdict-simplified/releases/latest')).json()
  const asset = (re) => rel.assets.find((a) => re.test(a.name))?.browser_download_url

  if (need('ja.tsv')) {
    console.log('Downloading JMdict…')
    const jm = await downloadJsonTgz(asset(/^jmdict-eng-\d.*\.json\.tgz$/))
    const rows = []
    for (const w of jm.words) {
      const kanji = w.kanji.map((k) => k.text)
      const kana = w.kana.map((k) => k.text)
      const common = w.kanji.some((k) => k.common) || w.kana.some((k) => k.common)
      const usuallyKana = w.sense[0]?.misc?.includes('uk')
      const senses = w.sense
        .map((s) => s.gloss.filter((g) => g.lang === 'eng').map((g) => clean(g.text)).join('; '))
        .filter(Boolean)
      if (!senses.length) continue
      rows.push([kanji.join('|'), kana.join('|'), (common ? 'c' : '') + (usuallyKana ? 'k' : ''), senses.join(' / ')].join('\t'))
    }
    writeFileSync(out('ja.tsv'), rows.join('\n'))
    console.log(`  ja.tsv: ${rows.length} entries`)
  }

  if (need('kanji.tsv')) {
    console.log('Downloading KANJIDIC2…')
    const kd = await downloadJsonTgz(asset(/^kanjidic2-en-.*\.json\.tgz$/))
    const rows = []
    for (const c of kd.characters) {
      const groups = c.readingMeaning?.groups ?? []
      const readings = groups.flatMap((g) => g.readings)
      const on = readings.filter((r) => r.type === 'ja_on').map((r) => r.value)
      const kun = readings.filter((r) => r.type === 'ja_kun').map((r) => r.value)
      const meanings = groups.flatMap((g) => g.meanings.filter((m) => m.lang === 'en').map((m) => clean(m.value)))
      if (!meanings.length && !on.length && !kun.length) continue
      rows.push(
        [c.literal, on.join(' '), kun.join(' '), meanings.join('; '), c.misc.grade ?? '', c.misc.jlptLevel ?? '', c.misc.strokeCounts?.[0] ?? ''].join('\t'),
      )
    }
    writeFileSync(out('kanji.tsv'), rows.join('\n'))
    console.log(`  kanji.tsv: ${rows.length} entries`)
  }
}
console.log('Dictionaries ready.')
