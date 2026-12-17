const demo = document.querySelector("[data-demo]")
const player = demo?.querySelector(".player")
const board = demo?.querySelector("[data-demo-board]")
const toggle = demo?.querySelector("[data-toggle]")
const range = demo?.querySelector("[data-seek]")
const clock = demo?.querySelector("[data-clock]")
const caption = demo?.querySelector("[data-caption]")
const cards = [...(demo?.querySelectorAll("[data-frame]") ?? [])]
const reduced = matchMedia("(prefers-reduced-motion: reduce)")
const duration = 12000
let position = 0
let start = 0
let frame = 0
let playing = false

function render() {
  const step =
    position >= 9000 ? 3 : position >= 5000 ? 2 : position >= 3000 ? 1 : 0
  const stage =
    position >= duration
      ? 6
      : position >= 9000
        ? 5
        : position >= 7600
          ? 4
          : position >= 6300
            ? 3
            : position >= 5000
              ? 2
              : step
  board.dataset.stage = stage
  range.value = position
  clock.textContent = `00:${String(Math.floor(position / 1000)).padStart(2, "0")} / 00:12`
  caption.textContent = cards[step].querySelector(".d").textContent
  cards.forEach((card, i) => {
    card.dataset.active = i === step
  })
}

function syncControls() {
  toggle.setAttribute(
    "aria-label",
    playing ? toggle.dataset.pause : toggle.dataset.play
  )
  toggle.querySelector("[data-play-icon]").hidden = playing
  toggle.querySelector("[data-pause-icon]").hidden = !playing
}

function pause() {
  playing = false
  cancelAnimationFrame(frame)
  syncControls()
}

function tick(now) {
  position = Math.min(duration, now - start)
  render()
  if (position === duration) pause()
  else frame = requestAnimationFrame(tick)
}

function play() {
  if (playing || reduced.matches) return
  if (position === duration) position = 0
  start = performance.now() - position
  playing = true
  syncControls()
  frame = requestAnimationFrame(tick)
}

if (
  player &&
  board &&
  toggle &&
  range &&
  clock &&
  caption &&
  cards.length === 4
) {
  function motionChanged() {
    player.hidden = reduced.matches
    if (reduced.matches) pause()
  }
  motionChanged()
  render()
  reduced.addEventListener("change", motionChanged)
  toggle.addEventListener("click", () => (playing ? pause() : play()))
  demo.querySelector("[data-replay]").addEventListener("click", () => {
    pause()
    position = 0
    render()
    play()
  })
  range.addEventListener("input", () => {
    pause()
    position = Number(range.value)
    render()
  })
  document.querySelector("[data-watch]")?.addEventListener("click", () => {
    if (!reduced.matches) play()
  })
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && playing) pause()
  })
}
