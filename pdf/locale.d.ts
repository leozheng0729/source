export type Language = "en" | "zh_CN"
export function getLanguage(): Language
export function getLocale(): "en" | "zh-CN"
export function subscribeLanguage(listener: () => void): () => void
export function setLanguage(value: string): void
export function t(key: string, ...values: unknown[]): string
export function list(values: readonly (string | number)[]): string
