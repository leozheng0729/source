import { browserLocale, isLocale, LANGUAGE_KEY, languageTag } from "./locale.mjs"
import { mountLanguagePicker } from "./language-picker.mjs"

const root = document.documentElement.dataset.root === "yes"
const current = document.documentElement.dataset.locale
const language = document.querySelector("[data-language]")
const localeURL = (locale) => new URL(`${root ? "./" : "../"}${languageTag(locale).toLowerCase()}/${location.hash}`, location.href)
let preference
try { preference = localStorage.getItem(LANGUAGE_KEY) } catch { /* Locale selection still works. */ }
if (root) {
  const chosen = isLocale(preference) ? preference : browserLocale()
  if (chosen !== current) location.replace(localeURL(chosen))
}
if (language && !isLocale(preference) && browserLocale() === current) language.value = "auto"
language?.addEventListener("change", () => {
  const chosen = isLocale(language.value) ? language.value : browserLocale()
  try { localStorage.setItem(LANGUAGE_KEY, language.value) } catch { /* Continue to the selected page. */ }
  if (chosen !== current) location.assign(localeURL(chosen))
})
if (language) mountLanguagePicker(language)

const demo = document.querySelector("[data-demo]")
if (demo) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)")
  const controls = demo.querySelector("[data-controls]")
  const play = demo.querySelector("[data-play]")
  const replay = demo.querySelector("[data-replay]")
  const staticToggle = demo.querySelector("[data-static]")
  const scenes = [...demo.querySelectorAll("[data-scene]")]
  const meter = demo.querySelector(".demo-meter span")
  const duration = 18000
  let elapsed = 0
  let started = 0
  let frame
  let active
  let playing = false

  const paint = () => {
    const scene = elapsed < 4000 ? 1 : elapsed < 8000 ? 2 : elapsed < 12000 ? 3 : 4
    if (active !== scene) {
      active = scene
      for (const node of scenes) node.classList.toggle("current", Number(node.dataset.scene) === scene)
    }
    meter.style.transform = `scaleX(${elapsed / duration})`
  }
  const syncPlay = () => { play.textContent = playing ? `Ⅱ ${play.dataset.labelPause}` : `▶ ${play.dataset.labelPlay}` }
  const pause = () => {
    if (!playing) return
    playing = false
    cancelAnimationFrame(frame)
    syncPlay()
  }
  const step = (now) => {
    if (!playing) return
    elapsed = Math.min(duration, now - started)
    paint()
    if (elapsed >= duration) pause()
    else frame = requestAnimationFrame(step)
  }
  const setStatic = (enabled) => {
    if (enabled) pause()
    demo.classList.toggle("static", enabled)
    staticToggle.setAttribute("aria-pressed", String(enabled))
  }
  const start = (reset = false) => {
    pause()
    setStatic(false)
    if (reset || elapsed >= duration) elapsed = 0
    started = performance.now() - elapsed
    playing = true
    syncPlay()
    paint()
    frame = requestAnimationFrame(step)
  }
  play.addEventListener("click", () => playing ? pause() : start())
  replay.addEventListener("click", () => start(true))
  staticToggle.addEventListener("click", () => setStatic(!demo.classList.contains("static")))
  reduce.addEventListener("change", (event) => setStatic(event.matches))
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause() })
  setStatic(reduce.matches)
  controls.hidden = false
}
