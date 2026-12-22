# Vocab: Chinese & Japanese

A small React + TypeScript web app for keeping Chinese and Japanese vocabulary lists on your
iPhone. It works offline and installs to the home screen as a PWA.

- **Home:** pick 中文 Chinese or 日本語 Japanese. Each language has its own word list.
- **Vocab:** your saved words with reading and meaning. Tap a word for the full dictionary entry
  and a per-character breakdown (kanji with on/kun readings, JLPT level, strokes), or to edit or remove it.
  You can filter and sort the list, export it as CSV, and hear words read aloud (🔊).
- **Dictionary:** search in English, pinyin/romaji, or characters/kana, then tap ＋ to save a word.
  Paste a whole sentence to split it into words.
- **Import:** upload a `.txt`/`.csv` file or paste words. Use one word per line, optionally followed by
  a reading and/or meaning separated by tab, comma or semicolon. Anything missing is filled in from the dictionary:

  ```
  学习
  老师, teacher
  朋友	péngyou	friend
  电脑 手机 咖啡
  ```

Your words are stored in the browser's `localStorage` on the device. Use *Export CSV* as a backup.
You can re-import that CSV later.

## Dictionaries

`npm run dicts` (also run automatically before `dev`/`build`) downloads and converts:

| File | Source | License |
| --- | --- | --- |
| `public/dict/zh.tsv` | [CC-CEDICT](https://cc-cedict.org/wiki/) via MDBG | CC BY-SA 4.0 |
| `public/dict/ja.tsv` | [JMdict](https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project) via [jmdict-simplified](https://github.com/scriptin/jmdict-simplified) | CC BY-SA 4.0 (EDRDG) |
| `public/dict/kanji.tsv` | [KANJIDIC2](https://www.edrdg.org/wiki/index.php/KANJIDIC_Project) via jmdict-simplified | CC BY-SA 4.0 (EDRDG) |

The generated files are not committed. Use `npm run dicts -- --force` to refresh them. The app downloads
each dictionary the first time you open that language (about 4 MB for Chinese, 7 MB for Japanese,
gzipped). The service worker then keeps it for offline use.

## Develop

```sh
npm install
npm run dev        # http://localhost:5173, also reachable from your phone on the same Wi-Fi
npm run build      # production build in dist/
npm run lint
```

## On the iPhone

The workflow in `.github/workflows/deploy.yml` builds the app (dictionaries included) and deploys it to
GitHub Pages on every push to `main`. Because the repository is called `vocab`, it is served at
**https://selin-tuerkoglu.com/vocab/**, next to my website; nothing has to be copied by hand. Open it in Safari, then
**Share → Add to Home Screen**. The app then opens full-screen and works offline.

For quick testing without deploying, run `npm run dev` on your Mac. Then open the "Network" URL it prints
in Safari on your phone (same Wi-Fi). Offline mode and the service worker only work in the deployed (HTTPS) version.
