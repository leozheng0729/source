// Shared by the standalone site and the extension pages.
(() => {
  const tag = "rp-language-menu"
  if (customElements.get(tag)) return

  const labels = { en: "English", "zh-CN": "中文（中国）" }
  const globe = '<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3.5 12h17M12 3c2.2 2.5 3.3 5.5 3.3 9s-1.1 6.5-3.3 9c-2.2-2.5-3.3-5.5-3.3-9S9.8 5.5 12 3Z"/></svg>'
  const chevron = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>'
  const check = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></svg>'
  let nextId = 0

  class LanguageMenu extends HTMLElement {
    static observedAttributes = ["value", "aria-label"]

    reposition = () => this.position()

    connectedCallback() {
      if (this.trigger) return
      const id = `rp-languages-${++nextId}`
      this.innerHTML = `
        <button type="button" class="rp-lang-trigger" aria-haspopup="listbox"
          aria-controls="${id}" aria-expanded="false" popovertarget="${id}">
          ${globe}<span class="rp-lang-current"></span><span class="rp-lang-chevron">${chevron}</span>
        </button>
        <div id="${id}" class="rp-lang-panel" popover="auto">
          <div class="rp-lang-caption" aria-hidden="true"></div>
          <div role="listbox" class="rp-lang-list">
            ${Object.entries(labels).map(([locale, label]) => `
              <button type="button" role="option" lang="${locale}" data-locale="${locale}" tabindex="-1">
                <span>${label}</span>${check}
              </button>`).join("")}
          </div>
        </div>`
      this.trigger = this.querySelector(".rp-lang-trigger")
      this.current = this.querySelector(".rp-lang-current")
      this.panel = this.querySelector(".rp-lang-panel")
      this.caption = this.querySelector(".rp-lang-caption")
      this.list = this.querySelector(".rp-lang-list")
      this.options = [...this.querySelectorAll('[role="option"]')]

      this.panel.addEventListener("toggle", () => {
        const open = this.panel.matches(":popover-open")
        this.trigger.setAttribute("aria-expanded", String(open))
        if (open && this.isConnected) {
          this.position()
          window.addEventListener("scroll", this.reposition, { capture: true, passive: true })
          window.addEventListener("resize", this.reposition)
        } else this.stopPositioning()
      })
      this.trigger.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
        event.preventDefault()
        if (this.panel.matches(":popover-open")) this.selected().focus()
        else this.panel.showPopover()
      })
      this.panel.addEventListener("keydown", (event) => this.onKey(event))
      this.addEventListener("keydown", (event) => {
        if (event.key === "Tab" && this.panel.matches(":popover-open")) this.close()
      })
      for (const option of this.options) {
        option.addEventListener("click", () => {
          this.close()
          if (option.dataset.locale !== this.current.lang) {
            this.dispatchEvent(new CustomEvent("language-select", { detail: option.dataset.locale }))
          }
        })
      }
      // Tab can move past the picker without leaving the list open.
      this.panel.addEventListener("focusout", (event) => {
        if (!this.contains(event.relatedTarget) &&
            this.panel.matches(":popover-open")) this.panel.hidePopover()
      })
      this.sync()
    }

    disconnectedCallback() {
      this.stopPositioning()
    }

    stopPositioning() {
      window.removeEventListener("scroll", this.reposition, true)
      window.removeEventListener("resize", this.reposition)
    }

    attributeChangedCallback() {
      if (this.trigger) this.sync()
    }

    sync() {
      const value = this.getAttribute("value")
      const locale = value === "zh-CN" ? value : "en"
      const label = this.getAttribute("aria-label") || "Language"
      this.current.textContent = labels[locale]
      this.current.lang = locale
      this.caption.textContent = label
      this.list.setAttribute("aria-label", label)
      this.trigger.setAttribute("aria-label", `${label}: ${labels[locale]}`)
      for (const option of this.options) {
        const selected = option.dataset.locale === locale
        option.setAttribute("aria-selected", String(selected))
        option.toggleAttribute("autofocus", selected)
      }
    }

    selected() {
      return this.options.find((option) => option.getAttribute("aria-selected") === "true")
    }

    position() {
      const anchor = this.trigger.getBoundingClientRect()
      const { width, height } = this.panel.getBoundingClientRect()
      const gap = 7
      const edge = 10
      const left = Math.max(edge, Math.min(anchor.right - width, innerWidth - width - edge))
      const below = anchor.bottom + gap
      const above = anchor.top - gap - height
      const top = below + height <= innerHeight - edge
        ? below
        : Math.max(edge, Math.min(above, innerHeight - height - edge))
      this.panel.style.left = `${left}px`
      this.panel.style.top = `${top}px`
    }

    close() {
      this.panel.hidePopover()
      this.trigger.focus({ preventScroll: true })
    }

    onKey(event) {
      const index = this.options.indexOf(document.activeElement)
      let next
      if (event.key === "ArrowDown") next = (index + 1) % this.options.length
      else if (event.key === "ArrowUp") next = (index + this.options.length - 1) % this.options.length
      else if (event.key === "Home") next = 0
      else if (event.key === "End") next = this.options.length - 1
      else if (event.key === "Escape") {
        event.preventDefault()
        this.close()
        return
      } else return
      event.preventDefault()
      this.options[next].focus()
    }
  }

  customElements.define(tag, LanguageMenu)
})()
