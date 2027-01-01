(() => {
  "use strict";

  const scriptURL = document.currentScript.src;
  const localeURL = new URL("locales.json", scriptURL);
  const parameters = new URLSearchParams(location.search);
  const available = ["zh-Hans", "zh-Hant", "es", "hi", "ar", "pt-BR", "bn", "ru", "ja", "de", "fr", "ko", "id", "tr", "it", "vi", "ur", "pl", "nl", "th", "fa", "uk", "mr", "te", "ta"];
  const allLanguages = ["en", ...available];
  const requested = parameters.get("lang");
  const browserLanguage = navigator.language || "en";
  const matchLanguage = (value) => {
    if (allLanguages.includes(value)) return value;
    const lower = value.toLowerCase();
    const exact = allLanguages.find((item) => item.toLowerCase() === lower);
    if (exact) return exact;
    if (lower.startsWith("zh")) return /-(tw|hk|mo|hant)/i.test(value) ? "zh-Hant" : "zh-Hans";
    if (lower.startsWith("pt")) return "pt-BR";
    return available.find((item) => item.toLowerCase() === lower.split("-")[0]) || "en";
  };
  const language = requested && allLanguages.includes(requested) ? requested : matchLanguage(browserLanguage);

  const translations = new Map();
  const translate = (source) => translations.get(source) || source;
  window.siteTranslate = translate;
  fetch(localeURL)
    .then((response) => {
      if (!response.ok) throw new Error("Localization unavailable");
      return response.json();
    })
    .then((catalog) => {
      const index = catalog.languages.indexOf(language);
      if (index >= 0) {
        catalog.keys.forEach((key, i) => {
          const value = catalog.translations[language][i];
          if (value) translations.set(key, value);
        });
        for (const attribute of ["aria-label", "placeholder", "title", "alt"]) {
          document.querySelectorAll("[" + attribute + "]").forEach((element) => {
            element.setAttribute(attribute, translate(element.getAttribute(attribute)));
          });
        }
        document.querySelectorAll('meta[name="description"], meta[property="og:title"], meta[property="og:description"], meta[property="og:image:alt"]').forEach((element) => {
          element.content = translate(element.content);
        });
        const heading = document.querySelector("h1");
        const title = heading && heading.textContent.trim();
        document.title = translations.has(document.title) ? translate(document.title) :
          title && translations.has(title) ? document.title.replace(title, () => translate(title)) : document.title;
        // Markdown generates separate text nodes for app names, links and code.
        document.querySelectorAll("p, li").forEach((element) => {
          if (!element.querySelector("strong, a, code")) return;
          const source = element.textContent.trim();
          if (!translations.has(source)) return;
          let remaining = translate(source);
          const nodes = [];
          for (const child of element.children) {
            const label = child.textContent;
            const translated = child.tagName === "STRONG" && label.endsWith(":")
              ? remaining.match(/^[^:：]+[:：]/)?.[0] || translate(label)
              : translate(label);
            const offset = remaining.indexOf(translated);
            if (offset < 0) return;
            nodes.push(document.createTextNode(remaining.slice(0, offset)));
            const copy = child.cloneNode(false);
            copy.textContent = translated;
            nodes.push(copy);
            remaining = remaining.slice(offset + translated.length);
          }
          nodes.push(document.createTextNode(remaining));
          element.replaceChildren(...nodes);
        });
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const textNodes = [];
        while (walker.nextNode()) textNodes.push(walker.currentNode);
        for (const node of textNodes) {
          if (node.parentElement.closest("script, style, svg, [data-dynamic]")) continue;
          const source = node.nodeValue.trim();
          if (!source || !translations.has(source)) continue;
          node.nodeValue = node.nodeValue.replace(source, () => translate(source));
        }
      }

      document.documentElement.lang = language;
      document.documentElement.dir = ["ar", "ur", "fa"].includes(language) ? "rtl" : "ltr";

      document.dispatchEvent(new Event("site-language-ready"));
      const picker = document.createElement("label");
      picker.className = "site-language-picker";
      const languageLabel = translate("Language");
      picker.textContent = languageLabel;
      const select = document.createElement("select");
      select.setAttribute("aria-label", languageLabel);
      const labels = ["简体中文", "繁體中文", "Español", "हिन्दी", "العربية", "Português (Brasil)", "বাংলা", "Русский", "日本語", "Deutsch", "Français", "한국어", "Bahasa Indonesia", "Türkçe", "Italiano", "Tiếng Việt", "اردو", "Polski", "Nederlands", "ไทย", "فارسی", "Українська", "मराठी", "తెలుగు", "தமிழ்"];
      const english = document.createElement("option");
      english.value = "en";
      english.textContent = "English";
      english.selected = language === "en";
      select.append(english);
      available.forEach((code, optionIndex) => {
        const option = document.createElement("option");
        option.value = code;
        option.textContent = labels[optionIndex];
        option.selected = code === language;
        select.append(option);
      });
      select.addEventListener("change", () => {
        const url = new URL(location.href);
        url.searchParams.set("lang", select.value);
        location.assign(url.href);
      });
      picker.append(select);
      const main = document.querySelector("main");
      if (main && main.id !== "scene") main.before(picker);
      else document.body.prepend(picker);
      const style = document.createElement("style");
      style.textContent = "body{overflow-wrap:anywhere}.site-language-picker{margin-block:0 1rem;margin-inline:auto 0;max-width:100%;width:fit-content;flex-wrap:wrap;display:flex;align-items:center;gap:6px;padding:6px 8px;border:1px solid #888;border-radius:8px;background:Canvas;color:CanvasText;font:14px/1.2 system-ui,sans-serif}.site-language-picker select{min-width:0;max-width:min(12rem,100%);font:inherit;color:inherit;background:Canvas;border:1px solid #888;border-radius:4px;padding:4px}.site-language-picker:focus-within{outline:2px solid Highlight;outline-offset:2px}";
      document.head.append(style);
      if (language !== "en") {
        document.querySelectorAll("a[href]").forEach((anchor) => {
          const target = new URL(anchor.href, location.href);
          if (target.origin === location.origin && target.pathname !== location.pathname) {
            target.searchParams.set("lang", language);
            anchor.href = target.href;
          }
        });
      }
    })
    .catch(() => {});
})();
