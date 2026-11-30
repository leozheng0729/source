(() => {
  const preference = "replyping.website.language"
  const picker = document.querySelector("#language")
  const normalize = (locale) => /^zh(?:[-_]|$)/i.test(locale || "") ? "zh-CN" : "en"
  const supported = (locale) => locale === "en" || locale === "zh-CN"
  const requested = new URLSearchParams(location.search).get("lang")
  let stored
  try { stored = localStorage.getItem(preference) } catch { /* Private browsing or local files. */ }

  function render(locale) {
    const copy = window.replyPingWebsiteMessages[locale]
    document.documentElement.lang = locale
    picker.setAttribute("value", locale)
    for (const node of document.querySelectorAll("[data-copy]")) {
      node.textContent = copy[node.dataset.copy]
    }
    for (const node of document.querySelectorAll("[data-label]")) {
      node.setAttribute("aria-label", copy[node.dataset.label])
    }
    for (const node of document.querySelectorAll("[data-description]")) {
      node.setAttribute("content", copy[node.dataset.description])
    }
  }

  render(supported(requested) ? requested : supported(stored) ? stored : normalize(navigator.language))
  picker.addEventListener("language-select", (event) => {
    const locale = event.detail
    if (!supported(locale)) return
    try { localStorage.setItem(preference, locale) } catch { /* Still update the current tab. */ }
    const url = new URL(location.href)
    url.searchParams.set("lang", locale)
    try { history.replaceState(null, "", url.href) } catch { /* Local file preview may block history. */ }
    render(locale)
  })
})()
