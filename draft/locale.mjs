// Language order, native labels and locale rules follow ext-video/assets/locales.
export const LANGUAGES = Object.freeze({
  de: "Deutsch", en: "English", nl: "Nederlands", es: "español", fr: "français", it: "italiano",
  pl: "polski", ru: "русский", zh_CN: "中文（中国）", zh_TW: "中文（台灣）", ja: "日本語", ko: "한국어"
})
export const LOCALES = Object.keys(LANGUAGES)
export const LANGUAGE_KEY = "back-to-draft.language"
export const languageTag = (locale) => locale.replace("_", "-")
export const isLocale = (value) => typeof value === "string" && Object.hasOwn(LANGUAGES, value)

export function resolveLocale(candidates = []) {
  for (const candidate of candidates) {
    if (typeof candidate !== "string") continue
    const parts = candidate.trim().toLowerCase().split(/[-_]/)
    if (parts[0] === "zh") {
      if (parts.includes("hant")) return "zh_TW"
      if (parts.includes("hans")) return "zh_CN"
      return parts.slice(1).some((part) => ["tw", "hk", "mo"].includes(part)) ? "zh_TW" : "zh_CN"
    }
    if (isLocale(parts[0])) return parts[0]
  }
  return "en"
}

export function browserLocale(chromeLanguage) {
  return resolveLocale([
    chromeLanguage,
    ...(globalThis.navigator?.languages || []),
    globalThis.navigator?.language,
    Intl.DateTimeFormat().resolvedOptions().locale
  ])
}
