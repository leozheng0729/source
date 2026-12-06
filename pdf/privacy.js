import { initCommon } from "./common.js"
import { subscribeLanguage, t } from "./locale.js"

initCommon()

const copy = document.getElementById("privacyCopy")
const contact = "mailto:wp569359120@gmail.com"

function renderPolicy() {
  // The policy text comes from the bundled translations shared with the extension.
  copy.innerHTML = t("policy_privacy_body", contact)
    .replaceAll("<h4>", "<h2>")
    .replaceAll("</h4>", "</h2>")
}

renderPolicy()
subscribeLanguage(renderPolicy)
