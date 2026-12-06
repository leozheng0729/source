import {
  getLanguage,
  getLocale,
  setLanguage,
  subscribeLanguage,
  t
} from "./locale.js"

const INCLUDED = "included"
const COMPARE_ROWS = [
  ["process_pdfs_locally_without_changing_the", INCLUDED, INCLUDED],
  ["select_text_or_draw_an_area_2", INCLUDED, INCLUDED],
  ["black_white_blur", INCLUDED, INCLUDED],
  ["search_by_type_or_keyword", INCLUDED, INCLUDED],
  ["potential_sensitive_review", INCLUDED, INCLUDED],
  ["optional_hidden_cleanup", INCLUDED, INCLUDED],
  ["output_review_and_reports", INCLUDED, INCLUDED],
  ["text_watermark", "centered", "centered_and_tiled_densities"],
  ["local_ai_pro_comparison", null, INCLUDED],
  ["custom_text_on_a_black_cover", null, INCLUDED],
  ["keep_the_last_4_digits_of", null, INCLUDED],
  ["replace_matching_values_with_the_same", null, INCLUDED],
  ["single_delivery_version", "single_version", "multiple_versions"],
  ["compare_the_original_with_the_output", null, INCLUDED]
]

const POLICY_TITLES = {
  privacy: "privacy_policy",
  refund: "refund_policy",
  terms: "terms_of_use",
  support: "contact_support"
}
const SUPPORT = "mailto:wp569359120@gmail.com?subject=PDF%20Preflight%20Pro"

function renderCompare(tbody) {
  if (!tbody) return
  const doc = tbody.ownerDocument
  tbody.replaceChildren(
    ...COMPARE_ROWS.map((columns) => {
      const row = doc.createElement("tr")
      for (const key of columns) {
        const cell = row.insertCell()
        cell.textContent = key ? t(key) : "—"
        if (!key) cell.className = "dash"
      }
      return row
    })
  )
}

const translatedAttrs = ["title", "aria-label", "alt", "placeholder", "content"]
function bindTranslations(root) {
  const bindings = []
  for (const element of root.querySelectorAll("[data-l10n]")) {
    // Direct text segments leave inline icons, emphasis, links and controls intact.
    const segments = Array.from(element.childNodes).filter(
      (node) => node.nodeType === 3 && node.textContent.trim()
    )
    for (const slot of element.dataset.l10n.split(" ")) {
      const [index, key] = slot.split(":")
      const node = segments[index]
      if (!node) continue
      const [, before, after] = node.textContent.match(/^(\s*)[\s\S]*?(\s*)$/)
      bindings.push(() => {
        node.textContent = before + t(key) + after
      })
    }
  }
  for (const attr of translatedAttrs) {
    for (const element of root.querySelectorAll(`[data-l10n-${attr}]`)) {
      const key = element.getAttribute(`data-l10n-${attr}`)
      bindings.push(() => element.setAttribute(attr, t(key)))
    }
  }
  return () => bindings.forEach((apply) => apply())
}

function initLanguageMenu(root, options, onOpen) {
  const trigger = root.querySelector("#siteLanguage")
  const menu = root.querySelector("#siteLanguageMenu")
  if (!trigger || !menu) return () => {}
  const items = Array.from(menu.querySelectorAll("[data-language]"))
  const switcher = trigger.parentElement
  const name = trigger.querySelector(".lp-language-name")
  const shortName = trigger.querySelector(".lp-language-short")
  const doc = trigger.ownerDocument

  function render() {
    for (const item of items) {
      const selected = item.dataset.language === getLanguage()
      item.setAttribute("aria-checked", String(selected))
      if (!selected) continue
      const label = item.querySelector("[lang]")
      name.textContent = label.textContent
      name.lang = shortName.lang = label.lang
      shortName.textContent = item.dataset.shortLabel
      const colon = getLanguage() === "zh_CN" ? "：" : ": "
      trigger.setAttribute(
        "aria-label",
        t("language") + colon + label.textContent
      )
    }
  }

  function close(restoreFocus = false) {
    if (menu.hidden) return
    trigger.setAttribute("aria-expanded", "false")
    if (restoreFocus) trigger.focus({ preventScroll: true })
    menu.hidden = true
  }
  function open(item = menu.querySelector('[aria-checked="true"]')) {
    onOpen()
    menu.hidden = false
    trigger.setAttribute("aria-expanded", "true")
    item?.focus({ preventScroll: true })
  }

  trigger.addEventListener(
    "click",
    () => {
      if (menu.hidden) open()
      else close(true)
    },
    options
  )
  trigger.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
      event.preventDefault()
      open(event.key === "ArrowDown" ? items[0] : items.at(-1))
    },
    options
  )
  menu.addEventListener(
    "click",
    (event) => {
      const item = event.target.closest("[data-language]")
      if (!item) return
      setLanguage(item.dataset.language)
      close(true)
    },
    options
  )
  menu.addEventListener(
    "keydown",
    (event) => {
      const index = items.indexOf(doc.activeElement)
      let next
      switch (event.key) {
        case "ArrowDown":
          next = (index + 1) % items.length
          break
        case "ArrowUp":
          next = (index - 1 + items.length) % items.length
          break
        case "Home":
          next = 0
          break
        case "End":
          next = items.length - 1
          break
        case "Escape":
          event.preventDefault()
          event.stopPropagation()
          close(true)
          return
        case "Tab":
          close(true)
          return
        default:
          return
      }
      event.preventDefault()
      items[next]?.focus({ preventScroll: true })
    },
    options
  )
  doc.addEventListener(
    "pointerdown",
    (event) => {
      if (!switcher.contains(event.target)) close()
    },
    options
  )
  switcher.addEventListener(
    "focusout",
    (event) => {
      if (!switcher.contains(event.relatedTarget)) close()
    },
    options
  )
  return render
}

export function initCommon(root = document, { titleKey } = {}) {
  const find = (id) => root.querySelector(`#${id}`)
  const controller = new AbortController()
  const options = { signal: controller.signal }
  const modal = find("policyModal")
  const close = find("modalClose")
  const header = find("siteHeader")
  const toggle = find("navToggle")
  const translate = bindTranslations(root)
  const pageLinks = root.querySelectorAll(
    'a[href^="./index.html"], a[href^="./pro.html"], a[href^="./privacy.html"]'
  )
  let returnFocus, selectedPolicy

  function renderPolicy() {
    if (!selectedPolicy) return
    find("modalTitle").textContent = t(POLICY_TITLES[selectedPolicy])
    find("modalSub").textContent = t(`policy_${selectedPolicy}_subtitle`)
    // This HTML comes only from bundled policy copy.
    find("modalBody").innerHTML = t(`policy_${selectedPolicy}_body`, SUPPORT)
  }
  function labelNav() {
    if (!toggle) return
    const open = header.classList.contains("nav-open")
    toggle.setAttribute("aria-expanded", String(open))
    toggle.setAttribute(
      "aria-label",
      t(open ? "close_navigation" : "open_navigation")
    )
  }
  const renderLanguageMenu = initLanguageMenu(root, options, () => {
    header?.classList.remove("nav-open")
    labelNav()
  })
  function render() {
    document.documentElement.lang = getLocale()
    translate()
    if (titleKey) document.title = t(titleKey)
    renderLanguageMenu()
    for (const link of pageLinks) {
      const url = new URL(link.href)
      if (url.protocol === "https:" || url.protocol === "http:") {
        url.searchParams.set("lang", getLocale())
        link.search = url.search
      }
    }
    labelNav()
    renderCompare(find("compareBodyHome"))
    renderCompare(find("compareBodyPro"))
    if (modal?.open) renderPolicy()
  }
  render()
  const unsubscribe = subscribeLanguage(render)

  root.addEventListener(
    "click",
    (event) => {
      const target = event.target.closest?.("[data-policy]")
      const policy = target?.dataset.policy
      if (modal && policy && Object.hasOwn(POLICY_TITLES, policy)) {
        event.preventDefault()
        if (!modal.open) returnFocus = target
        selectedPolicy = policy
        renderPolicy()
        if (!modal.open) modal.showModal()
        close?.focus()
      } else if (
        modal?.open &&
        (event.target === modal || event.target.closest?.("#modalClose"))
      ) {
        modal.close()
      }
    },
    options
  )
  modal?.addEventListener("close", () => returnFocus?.focus(), options)
  toggle?.addEventListener(
    "click",
    () => {
      header.classList.toggle("nav-open")
      labelNav()
    },
    options
  )
  find("mainNav")?.addEventListener(
    "click",
    (event) => {
      if (!event.target.closest("a")) return
      header.classList.remove("nav-open")
      labelNav()
    },
    options
  )

  return () => {
    controller.abort()
    unsubscribe()
  }
}
