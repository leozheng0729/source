const icons = {
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="m5 12 4 4L19 6"/>'
}

function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg")
  svg.setAttribute("viewBox", "0 0 24 24")
  svg.setAttribute("aria-hidden", "true")
  svg.setAttribute("fill", "none")
  svg.setAttribute("stroke", "currentColor")
  svg.setAttribute("stroke-width", "1.7")
  svg.setAttribute("stroke-linecap", "round")
  svg.setAttribute("stroke-linejoin", "round")
  svg.classList.add("locale-" + name)
  svg.innerHTML = icons[name]
  return svg
}

let pickerId = 0

// Keep the native select as the source of labels, values and change events.
export function mountLanguagePicker(select) {
  const root = select.parentElement
  if (!root || typeof HTMLElement.prototype.showPopover !== "function") return

  const trigger = document.createElement("button")
  trigger.type = "button"
  trigger.className = "locale-trigger"
  trigger.setAttribute("aria-haspopup", "menu")
  trigger.setAttribute("aria-expanded", "false")
  const label = document.createElement("span")
  trigger.append(icon("globe"), label, icon("chevron"))

  const menu = document.createElement("div")
  menu.id = `btd-language-menu-${++pickerId}`
  menu.className = "locale-menu"
  menu.setAttribute("popover", "auto")
  menu.setAttribute("role", "menu")
  trigger.setAttribute("aria-controls", menu.id)
  const entries = Array.from(select.options, (option) => {
    const button = document.createElement("button")
    button.type = "button"
    button.tabIndex = -1
    button.setAttribute("role", "menuitemradio")
    if (option.lang) button.lang = option.lang
    const text = document.createElement("span")
    button.append(text, icon("check"))
    button.addEventListener("click", () => {
      close(true)
      if (select.value === option.value) return
      select.value = option.value
      select.dispatchEvent(new Event("change", { bubbles: true }))
    })
    menu.append(button)
    return { button, text, option }
  })

  const isOpen = () => menu.matches(":popover-open")
  const sync = () => {
    const chosen = select.selectedOptions[0]
    const name = select.getAttribute("aria-label") || ""
    label.textContent = chosen?.dataset.short || chosen?.textContent || ""
    trigger.setAttribute("aria-label", `${name}: ${chosen?.textContent || ""}`)
    menu.setAttribute("aria-label", name)
    for (const { button, text, option } of entries) {
      button.setAttribute("aria-checked", String(option.selected))
      text.textContent = option.textContent
    }
  }
  const position = () => {
    if (!isOpen()) return
    const edge = 8
    const gap = 6
    const anchor = trigger.getBoundingClientRect()
    const viewport = document.documentElement
    const below = viewport.clientHeight - anchor.bottom - gap - edge
    const above = anchor.top - gap - edge
    const preferAbove = below < menu.scrollHeight && above > below
    menu.style.setProperty("--picker-space", `${Math.max(0, preferAbove ? above : below)}px`)
    const width = menu.offsetWidth
    menu.style.left = `${Math.max(edge, Math.min(anchor.right - width, viewport.clientWidth - width - edge))}px`
    menu.style.top = `${preferAbove ? anchor.top - gap - menu.offsetHeight : anchor.bottom + gap}px`
  }
  const focusEntry = (index) => {
    const button = entries[index]?.button
    if (!button) return
    button.focus({ preventScroll: true })
    const item = button.getBoundingClientRect()
    const bounds = menu.getBoundingClientRect()
    if (item.top < bounds.top) menu.scrollTop += item.top - bounds.top
    else if (item.bottom > bounds.bottom) menu.scrollTop += item.bottom - bounds.bottom
  }
  const open = (index = select.selectedIndex) => {
    menu.showPopover()
    trigger.setAttribute("aria-expanded", "true")
    position()
    focusEntry(Math.max(0, index))
  }
  function close(restoreFocus = false) {
    if (!isOpen()) return
    menu.hidePopover()
    trigger.setAttribute("aria-expanded", "false")
    if (restoreFocus) trigger.focus({ preventScroll: true })
  }
  trigger.addEventListener("click", () => isOpen() ? close() : open())
  trigger.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
    event.preventDefault()
    if (!isOpen()) open(event.key === "ArrowUp" ? entries.length - 1 : select.selectedIndex)
  })
  menu.addEventListener("keydown", (event) => {
    const index = entries.findIndex(({ button }) => button === event.target)
    if (event.key === "Escape") {
      event.preventDefault()
      close(true)
      return
    }
    const next = event.key === "Home" ? 0 : event.key === "End" ? entries.length - 1
      : event.key === "ArrowDown" ? (index + 1) % entries.length
      : event.key === "ArrowUp" ? (index + entries.length - 1) % entries.length : -1
    if (next < 0) return
    event.preventDefault()
    focusEntry(next)
  })
  root.addEventListener("focusout", onFocusOut)
  function onFocusOut(event) {
    if (event.relatedTarget && !root.contains(event.relatedTarget)) close()
  }
  menu.addEventListener("toggle", () => trigger.setAttribute("aria-expanded", String(isOpen())))
  const onScroll = (event) => { if (!(event.target instanceof Node && menu.contains(event.target))) position() }
  window.addEventListener("scroll", onScroll, { capture: true, passive: true })
  window.addEventListener("resize", position)
  select.addEventListener("change", sync)
  sync()
  select.after(trigger, menu)
  select.hidden = true

  return {
    sync,
    destroy() {
      window.removeEventListener("scroll", onScroll, true)
      window.removeEventListener("resize", position)
      select.removeEventListener("change", sync)
      root.removeEventListener("focusout", onFocusOut)
      close()
      trigger.remove()
      menu.remove()
      select.hidden = false
    }
  }
}
