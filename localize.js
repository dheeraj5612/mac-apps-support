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
    if (lower.startsWith("zh")) return /-(tw|hk|mo)/i.test(value) ? "zh-Hant" : "zh-Hans";
    if (lower.startsWith("pt")) return "pt-BR";
    return available.find((item) => item.toLowerCase() === lower.split("-")[0]) || "en";
  };
  const language = requested && allLanguages.includes(requested) ? requested : matchLanguage(browserLanguage);

  fetch(localeURL)
    .then((response) => {
      if (!response.ok) throw new Error("Localization unavailable");
      return response.json();
    })
    .then((catalog) => {
      const index = catalog.languages.indexOf(language);
      if (index >= 0) {
        const translations = new Map(catalog.keys.map((key, keyIndex) => [key, catalog.translations[language][keyIndex]]));
        for (const attribute of ["aria-label", "placeholder", "title"]) {
          document.querySelectorAll(`[${attribute}]`).forEach((element) => {
            const value = element.getAttribute(attribute);
            if (translations.has(value)) element.setAttribute(attribute, translations.get(value));
          });
        }
        if (translations.has("Privacy Policy")) document.title = document.title.replaceAll("Privacy Policy", translations.get("Privacy Policy"));
        for (const key of ["Support", "Privacy", "Help"]) {
          if (translations.has(key)) document.title = document.title.replaceAll(key, translations.get(key));
        }
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const textNodes = [];
        while (walker.nextNode()) textNodes.push(walker.currentNode);
        for (const node of textNodes) {
          const source = node.nodeValue.trim();
          if (!source || !translations.has(source)) continue;
          const leading = node.nodeValue.match(/^\s*/)[0];
          const trailing = node.nodeValue.match(/\s*$/)[0];
          node.nodeValue = `${leading}${translations.get(source)}${trailing}`;
        }
      }

      document.documentElement.lang = language;
      document.documentElement.dir = ["ar", "ur", "fa"].includes(language) ? "rtl" : "ltr";

      const picker = document.createElement("label");
      picker.className = "site-language-picker";
      const languageLabel = index >= 0 ? catalog.translations[language][0] : "Language";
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
      document.body.append(picker);
      const style = document.createElement("style");
      style.textContent = ".site-language-picker{position:fixed;z-index:10000;inset-block-start:8px;inset-inline-end:8px;display:flex;align-items:center;gap:6px;padding:6px 8px;border:1px solid #888;border-radius:8px;background:Canvas;color:CanvasText;font:14px/1.2 system-ui,sans-serif}.site-language-picker select{max-width:12rem;font:inherit;color:inherit;background:Canvas;border:1px solid #888;border-radius:4px;padding:4px}.site-language-picker:focus-within{outline:2px solid Highlight;outline-offset:2px}";
      document.head.append(style);
      document.addEventListener("click", (event) => {
        const anchor = event.target.closest("a[href]");
        if (!anchor || anchor.target || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const target = new URL(anchor.href, location.href);
        if (target.origin === location.origin) target.searchParams.set("lang", language), anchor.href = target.href;
      }, true);
    })
    .catch(() => {});
})();
