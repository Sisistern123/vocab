const voices = new Map<string, SpeechSynthesisVoice | null>()

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

export function speak(text: string, lang: string) {
  if (!canSpeak) return
  if (!voices.get(lang)) {
    const all = speechSynthesis.getVoices()
    const prefix = lang.split('-')[0]
    voices.set(lang, all.find((v) => v.lang === lang) ?? all.find((v) => v.lang.startsWith(prefix)) ?? null)
  }
  const voice = voices.get(lang)
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = voice?.lang ?? lang
  if (voice) u.voice = voice
  u.rate = 0.8
  speechSynthesis.speak(u)
}
