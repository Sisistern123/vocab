export const HAN_RE = /[\u3005\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u{20000}-\u{2ebef}]/u
export const KANA_RE = /[\u3041-\u30ff\uff66-\uff9f]/

export const hasHan = (s: string) => HAN_RE.test(s)
export const hasKana = (s: string) => KANA_RE.test(s)
export const hasJapanese = (s: string) => hasHan(s) || hasKana(s)
export const isKanaOnly = (s: string) => /^[\u3041-\u30ffー・\s]+$/.test(s)

/** カタカナ → ひらがな */
export function toHiragana(s: string): string {
  return s.replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
}
