+(() => {
  const ATTRS = ["aria-label","aria-roledescription","title","alt","placeholder"];
  const TEXT_EN = new Map();
  const originals = new WeakMap();
  const attrOriginals = new WeakMap();
  const months = [
    ["enero","January"],["febrero","February"],["marzo","March"],["abril","April"],
    ["mayo","May"],["junio","June"],["julio","July"],["agosto","August"],
    ["septiembre","September"],["octubre","October"],["noviembre","November"],["diciembre","December"],
    ["ene","JAN"],["feb","FEB"],["mar","MAR"],["abr","APR"],["may","MAY"],["jun","JUN"],
    ["jul","JUL"],["ago","AUG"],["sep","SEP"],["oct","OCT"],["nov","NOV"],["dic","DEC"]
  ];
  const normalise = value => String(value).replace(/\s+/g," ").trim();
  let currentLanguage = "es";
  let explicitPreference = false;
  function readCookie() {
    const match = document.cookie.match(/(?:^|;\s*)lcd-language=(en|es)(?:;|$)/);
    return match ? match[1] : "";
  }
  function browserFallback() {
    const languages = navigator.languages?.length ? navigator.languages : [navigator.language || ""];
    const prefersSpanish = languages.some(value => /^es(?:-|$)/i.test(value));
    return prefersSpanish ? "es" : "en";
  }
  function initialLanguage() {
    const cookie = readCookie();
    if (cookie) { explicitPreference = true; return cookie; }
    try {
      const saved = localStorage.getItem("lcd-language");
      if (saved === "en" || saved === "es") { explicitPreference = true; return saved; }
    } catch (_) {}
    return browserFallback();
  }
  function translateString(value, language = currentLanguage) {
    if (language !== "en") return value;
    const key = normalise(value);
    if (TEXT_EN.has(key)) return TEXT_EN.get(key);
    let translated = key;
    for (const [es,en] of months) translated = translated.replace(new RegExp("\\b"+es+"\\b","gi"),en);
    return translated;
  }
  function keepWhitespace(original, replacement) {
    const leading = original.match(/^\s*/)?.[0] || "";
    const trailing = original.match(/\s*$/)?.[0] || "";
    return leading + replacement + trailing;
  }
  function translateTree(root = document.body) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (parent && parent.closest("script,style")) continue;
      if (!originals.has(node)) originals.set(node,node.nodeValue);
      const original = originals.get(node);
      const key = normalise(original);
      if (!key) continue;
      node.nodeValue = currentLanguage === "en"
        ? keepWhitespace(original,translateString(original,"en"))
        : original;
    }
    const elements = [];
    if (root.nodeType === Node.ELEMENT_NODE) elements.push(root);
    if (root.querySelectorAll) elements.push(...root.querySelectorAll("*"));
    for (const element of elements) {
      let saved = attrOriginals.get(element);
      if (!saved) { saved = {}; attrOriginals.set(element,saved); }
      for (const attribute of ATTRS) {
        if (!element.hasAttribute(attribute)) continue;
        if (!(attribute in saved)) saved[attribute] = element.getAttribute(attribute);
        const original = saved[attribute];
        element.setAttribute(attribute,currentLanguage === "en" ? translateString(original,"en") : original);
      }
    }
  }
  function updateButton() {
    const button = document.getElementById("language-toggle");
    if (!button) return;
    const target = currentLanguage === "es" ? "en" : "es";
    const code = button.querySelector(".language-code");
    if (code) code.textContent = target.toUpperCase();
    button.setAttribute("aria-label",currentLanguage === "es" ? "Cambiar a inglés" : "Switch to Spanish");
    button.title = currentLanguage === "es" ? "English" : "Spanish";
  }
  function setLanguage(next,persist = false) {
    currentLanguage = next === "en" ? "en" : "es";
    document.documentElement.lang = currentLanguage;
    document.title = translateString("Wrapped 2026 · Laboratorio de Ciencia de Datos · FPS");
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = translateString("El año del Laboratorio de Ciencia de Datos de la Fundación Progreso y Salud: proyectos, aplicaciones clínicas, nueve publicaciones, tres pósteres aceptados y formación en Andalucía.");
    translateTree(document.body);
    document.querySelectorAll("template").forEach(template => translateTree(template.content));
    updateButton();
    if (persist) {
      explicitPreference = true;
      document.cookie = "lcd-language="+currentLanguage+"; max-age=31536000; path=/; SameSite=Lax";
      try { localStorage.setItem("lcd-language",currentLanguage); } catch (_) {}
    }
    window.dispatchEvent(new CustomEvent("lcd-language-change",{detail:{language:currentLanguage}}));
  }
  async function detectCountry() {
    if (explicitPreference) return;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(),1800);
      const response = await fetch("https://ipapi.co/json/",{credentials:"omit",signal:controller.signal});
      clearTimeout(timer);
      if (!response.ok) return;
      const data = await response.json();
      if (!data || !data.country_code) return;
      const languages = navigator.languages?.length ? navigator.languages : [navigator.language || ""];
      const browserSpanish = languages.some(value => /^es(?:-|$)/i.test(value));
      setLanguage(data.country_code === "ES" && browserSpanish ? "es" : "en");
    } catch (_) {}
  }
  window.LCDLanguage = {
    get language() { return currentLanguage; },
    text(value) { return translateString(value,currentLanguage); },
    addTranslations(entries) { for (const [es,en] of entries) TEXT_EN.set(normalise(es),en); },
    translateTree,
    setLanguage
  };
  currentLanguage = initialLanguage();
  const button = document.getElementById("language-toggle");
  if (button) button.addEventListener("click",() => setLanguage(currentLanguage === "es" ? "en" : "es",true));
  setLanguage(currentLanguage,false);
  detectCountry();
})();
