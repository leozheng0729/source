(() => {
  "use strict";
  const { copy, content } = window.TIDYTUBE_PAGES;
  const select = document.querySelector("#site-language");
  const language = document.querySelector(".lp-language");
  const trigger = document.querySelector("#language-trigger");
  const menu = document.querySelector("#language-menu");
  const currentLanguage = document.querySelector("#language-current");
  const query = new URLSearchParams(location.search);
  const storageKey = "tidytube-website-language";
  function resolve(value) {
    const tag = String(value || "")
      .replaceAll("_", "-")
      .toLowerCase();
    if (tag === "zh" || tag.startsWith("zh-"))
      return /hant|tw|hk|mo/.test(tag) ? "zh_TW" : "zh_CN";
    return tag.split("-")[0];
  }
  let saved;
  try {
    saved = localStorage.getItem(storageKey);
  } catch {
    /* Storage may be disabled. */
  }
  let locale =
    [
      query.get("lang"),
      saved,
      ...(navigator.languages || [navigator.language]),
      "en",
    ]
      .map(resolve)
      .find((value) => copy[value]) || "en";
  const text = (source) => copy[locale]?.[source] || source;
  const rows = content.comparison.map(([label, free]) => {
    const row = document.createElement("tr");
    const head = document.createElement("th");
    head.scope = "row";
    head.textContent = label;
    row.append(head);
    for (const included of [free, true]) {
      const cell = document.createElement("td");
      cell.textContent = included ? "✓" : "—";
      cell.className = included ? "yes" : "no";
      cell.dataset.included = included ? "true" : "false";
      row.append(cell);
    }
    document.querySelector("#compare-body").append(row);
    return row;
  });
  // Keep the English source of each text node, so repeated language switches
  // never translate already-translated text or replace DOM structure.
  const nodes = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (
      node.parentElement.closest(
        "script,style,.lp-language,#policy-title,#policy-copy",
      )
    )
      continue;
    const source = node.textContent.trim().replace(/\s+/g, " ");
    if (copy.en[source])
      nodes.push({
        node,
        source,
        leading: node.textContent.match(/^\s*/)[0],
        trailing: node.textContent.match(/\s*$/)[0],
      });
  }
  const pro = document.querySelector("#pro-modal"),
    policy = document.querySelector("#policy-dialog");
  const options = Array.from(select.options, (option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.role = "option";
    button.tabIndex = -1;
    button.dataset.locale = option.value;
    button.lang = option.value.replace("_", "-");
    button.textContent = option.textContent;
    menu.append(button);
    button.addEventListener("click", () => {
      select.value = option.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      closeLanguages(true);
    });
    return button;
  });
  function closeLanguages(restoreFocus = false) {
    menu.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    if (restoreFocus) trigger.focus({ preventScroll: true });
  }
  function openLanguages(
    index = options.findIndex((option) => option.dataset.locale === locale),
  ) {
    menu.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    const option = options[Math.max(0, index)];
    option.focus({ preventScroll: true });
    option.scrollIntoView?.({ block: "nearest" });
  }
  trigger.addEventListener("click", () => {
    if (menu.hidden) openLanguages();
    else closeLanguages();
  });
  trigger.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openLanguages();
    }
  });
  menu.addEventListener("keydown", (event) => {
    const index = options.indexOf(document.activeElement);
    let next;
    if (event.key === "ArrowDown") next = (index + 1) % options.length;
    if (event.key === "ArrowUp")
      next = (index - 1 + options.length) % options.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = options.length - 1;
    if (next !== undefined) {
      event.preventDefault();
      options[next].focus();
    }
    if (event.key === "Escape") {
      event.preventDefault();
      closeLanguages(true);
    }
    if (event.key === "Tab") closeLanguages();
  });
  document.addEventListener("pointerdown", (event) => {
    if (!language.contains(event.target)) closeLanguages();
  });
  language.addEventListener("focusout", (event) => {
    if (!language.contains(event.relatedTarget)) closeLanguages();
  });
  let policyKind = null;
  function translate() {
    document.documentElement.lang = locale.replace("_", "-");
    select.value = locale;
    currentLanguage.textContent = select.selectedOptions[0].textContent;
    trigger.setAttribute(
      "aria-label",
      `${text("Language")}: ${currentLanguage.textContent}`,
    );
    menu.setAttribute("aria-label", text("Language"));
    for (const option of options)
      option.setAttribute(
        "aria-selected",
        String(option.dataset.locale === locale),
      );
    for (const { node, source, leading, trailing } of nodes)
      node.textContent = leading + text(source) + trailing;
    for (const cell of document.querySelectorAll("[data-included]"))
      cell.setAttribute(
        "aria-label",
        text(cell.dataset.included === "true" ? "Included" : "Not included"),
      );
    for (const button of document.querySelectorAll("[data-close-modal]"))
      button.setAttribute("aria-label", text("Close"));
    select.setAttribute("aria-label", text("Language"));
    for (const img of document.querySelectorAll('img[src*="ui-layout"]'))
      img.alt = text("Card Layout");
    for (const img of document.querySelectorAll('img[src*="ui-themes"]'))
      img.alt = text("Themes & appearance");
    document.title =
      "TidyTube - YouTube Video Filter, Hide Shorts & Custom Layout";
    document.querySelector('meta[name="description"]').content = text(
      "Hide Shorts and filter by video duration. With Pro, organize further by keywords, channels, upload date and view count — and customize card layouts for Subscriptions and channel videos.",
    );
    if (policyKind) renderPolicy(policyKind);
  }
  function renderPolicy(kind) {
    const [title, description] = content.policies[kind];
    document.querySelector("#policy-title").textContent = text(title);
    document.querySelector("#policy-copy").textContent = text(description);
  }
  function openDialog(dialog) {
    dialog.showModal();
    // Start reading at the title, without auto-highlighting the close button.
    dialog.querySelector("h2").focus({ preventScroll: true });
    document.documentElement.classList.add("dialog-open");
  }
  function openPolicy(kind) {
    if (!content.policies[kind]) return;
    policyKind = kind;
    renderPolicy(kind);
    openDialog(policy);
  }
  select.addEventListener("change", () => {
    if (!copy[select.value]) return;
    locale = select.value;
    const url = new URL(location.href);
    url.searchParams.set("lang", locale);
    history.replaceState(null, "", url);
    try {
      localStorage.setItem(storageKey, locale);
    } catch {
      /* Optional preference. */
    }
    translate();
  });
  document
    .querySelectorAll("[data-open-pro]")
    .forEach((button) =>
      button.addEventListener("click", () => openDialog(pro)),
    );
  document
    .querySelectorAll("[data-policy]")
    .forEach((button) =>
      button.addEventListener("click", () => openPolicy(button.dataset.policy)),
    );
  document.querySelectorAll("dialog").forEach((dialog) => {
    dialog
      .querySelector("[data-close-modal]")
      .addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
      const rect = dialog.getBoundingClientRect();
      if (
        event.target === dialog &&
        (event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom)
      )
        dialog.close();
    });
    dialog.addEventListener("close", () =>
      document.documentElement.classList.remove("dialog-open"),
    );
  });
  translate();
  select.hidden = true;
  trigger.hidden = false;
  if (query.has("policy")) openPolicy(query.get("policy"));
})();
