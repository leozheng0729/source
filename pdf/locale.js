import { messages } from "./locale-data.js"

const storageKey = "pdf-preflight-language"
const locales = { en: "en", zh_CN: "zh-CN" }
const listeners = new Set()

function explicit(value) {
  return value === "en"
    ? "en"
    : /^(?:zh-CN|zh_CN)$/i.test(value ?? "")
      ? "zh_CN"
      : undefined
}

function initialLanguage() {
  const url = globalThis.location && new URL(globalThis.location.href)
  const requested = explicit(url?.searchParams.get("lang"))
  if (requested) return requested
  try {
    const saved = explicit(globalThis.localStorage?.getItem(storageKey))
    if (saved) return saved
  } catch {
    // Browser privacy settings may disable local storage.
  }
  const browser = globalThis.navigator
  const preferences = [
    globalThis.chrome?.i18n?.getUILanguage?.(),
    ...(browser?.languages ?? []),
    browser?.language
  ]
  for (const preference of preferences) {
    if (/^zh(?:[-_]|$)/i.test(preference ?? "")) return "zh_CN"
    if (/^en(?:[-_]|$)/i.test(preference ?? "")) return "en"
  }
  return "en"
}

let language = initialLanguage()
export const getLanguage = () => language
export const getLocale = () => locales[language]

export function subscribeLanguage(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function setLanguage(value) {
  const next = explicit(value)
  if (!next) return
  try {
    globalThis.localStorage?.setItem(storageKey, next)
  } catch {
    // The page still switches for this session.
  }
  if (globalThis.location && globalThis.history) {
    const url = new URL(location.href)
    // Keep an explicit shared URL in sync without changing extension tab URLs.
    if (url.searchParams.has("lang")) {
      url.searchParams.set("lang", locales[next])
      history.replaceState(history.state, "", url)
    }
  }
  if (next === language) return
  language = next
  for (const listener of listeners) listener()
}

export function t(key, ...values) {
  const text = messages[language][key] ?? messages.en[key]
  return (text ?? key).replace(/\{(\d+)\}/g, (part, index) =>
    index < values.length ? String(values[index] ?? "") : part
  )
}

export function list(values) {
  return values.join(language === "zh_CN" ? "、" : ", ")
}
