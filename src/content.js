import kuromoji from "kuromoji";
import "./options-i18n.js";
import { buildAnnotationSegments, containsKanji } from "./core.mjs";
import {
  FOREIGN_PERSON_NAMES,
  VERIFIED_PERSON_NAMES,
  getVerifiedPersonNameParts,
  PERSON_COUNTRY_HINTS,
  PERSON_ROLE_HINTS
} from "./person-name-readings.mjs";
import { OriginIndex, HEADING, articleFacts, plainReadingText, groupAdjacentKana, projectOrigins } from "./loanword-page.mjs";
import { findLoanwordMatches } from "./loanword-origins.mjs";
import { findProperNameMatches } from "./proper-name-origins.mjs";

const CONTROLLER_KEY = "__japaneseFuriganaAiController__";
const RUBY_ATTRIBUTE = "data-jp-furigana";
const FOREIGN_PERSON_RUBY_ATTRIBUTE = "data-jp-foreign-person";
const VERIFIED_PERSON_RUBY_ATTRIBUTE = "data-jp-verified-person";
const LAYOUT_SAFE_RUBY_ATTRIBUTE = "data-jp-layout-safe";
const STYLE_ID = "jp-furigana-ai-style";
const TOAST_ID = "jp-furigana-ai-toast";
const TRANSLATION_CONTROLLER_KEY = "__japaneseSelectionTranslationController__";
const TRANSLATION_UI_ATTRIBUTE = "data-jp-translation-ui";
const TRANSLATION_CONTROLLER_ATTRIBUTE = "data-jp-translation-controller";
const LOANWORD_CONTROLLER_KEY = "__japaneseLoanwordOriginController__";
const LOANWORD_ATTRIBUTE = "data-jp-loanword-origin";
const PROPER_NAME_ORIGIN_ATTRIBUTE = "data-jp-proper-name-origin";
const LOANWORD_STYLE_ID = "jp-loanword-origin-style";
const LOANWORD_TOAST_ID = "jp-loanword-origin-toast";
const LOANWORD_POPOVER_ID = "jp-loanword-origin-popover";
const LOANWORD_COLLAPSE_CHARACTER_LIMIT = 12;
const CONTENT_BUILD_VERSION = "__EXTENSION_VERSION__";
const MAX_TRANSLATION_CHARACTERS = 12000;
// This script runs in the extension's isolated world. Never read settings or
// credentials here. The popup supplies one locale and the worker sends changes.
const i18n = globalThis.JP_TRANSLATION_I18N;
let locale = i18n.normalizeLocale(globalThis.__JP_UI_LANGUAGE__);
delete globalThis.__JP_UI_LANGUAGE__;
const t = (key, params) => i18n.translate(locale, key, params);
const number = value => value.toLocaleString(locale);
function localTarget(value) {
  const key = "target." + value;
  const label = t(key);
  return label === key ? value : label;
}
const SKIPPED_SELECTOR = [
  "script",
  "style",
  "noscript",
  "textarea",
  "input",
  "select",
  "option",
  "button",
  "code",
  "pre",
  "kbd",
  "samp",
  "ruby",
  "rt",
  "rp",
  "svg",
  "math",
  `[${TRANSLATION_UI_ATTRIBUTE}]`,
  "[hidden]",
  "[aria-hidden='true']",
  "[contenteditable]:not([contenteditable='false'])"
].join(",");
const LOANWORD_SKIPPED_SELECTOR = [
  SKIPPED_SELECTOR,
  `[${LOANWORD_ATTRIBUTE}]`,
  `[${TRANSLATION_CONTROLLER_ATTRIBUTE}]`
].join(",");
const ORIGIN_UI_SELECTOR = "[data-jp-translation-ui],[data-jp-translation-controller],#jp-furigana-ai-toast,#jp-loanword-origin-toast,#jp-loanword-origin-popover";
const KATAKANA_CANDIDATE_PATTERN = /[ｦ-ﾟ\u30A1-\u30FA\u30FD\u30FE\u30FC]/u;
const CONTEXT_CANDIDATE_PATTERN = /[日月火水木金土雨笑泣辛後立主人妊娠高血圧腎症博士課程本研究幹細胞頭頸部浸透初相転移平均場自治厨売時骨髄協働既読公録昨夏中巨非常]/u;
const CONTEXT_MUTATION_PATTERN = /[()（）0-9０-９日月火水木金土]/u;
const escapeRegularExpression = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const verifiedPersonNameCharacters = [...new Set(
  VERIFIED_PERSON_NAMES.flatMap((entry) => entry.surfaces.flatMap((surface) => Array.from(surface)))
)];
const verifiedPersonMutationTerms = [...new Set([
  ...VERIFIED_PERSON_NAMES.flatMap((entry) => [
    ...entry.surfaces,
    ...(entry.roleHints ?? []),
    ...(entry.blockedSuffixes ?? [])
  ]),
  ...Object.values(PERSON_COUNTRY_HINTS).flat(),
  ...PERSON_ROLE_HINTS
])].filter(Boolean).sort((left, right) => right.length - left.length);
const FOREIGN_PERSON_CONTEXT_PATTERN = new RegExp(
  verifiedPersonNameCharacters.map(escapeRegularExpression).join("|"),
  "u"
);
const FOREIGN_PERSON_MUTATION_PATTERN = new RegExp(
  verifiedPersonMutationTerms.map(escapeRegularExpression).join("|"),
  "u"
);
const FOREIGN_PERSON_SURFACE_PATTERN = new RegExp(
  VERIFIED_PERSON_NAMES.flatMap((entry) => entry.surfaces)
    .sort((left, right) => right.length - left.length)
    .map(escapeRegularExpression)
    .join("|"),
  "u"
);
const foreignPersonAnnotationSignatures = new Set(
  FOREIGN_PERSON_NAMES.flatMap((entry) => entry.surfaces.flatMap((surface) =>
    getVerifiedPersonNameParts(entry, surface).map((part) => `${part.surface}\u0000${part.reading}`)
  ))
);
const verifiedPersonAnnotationSignatures = new Set(
  VERIFIED_PERSON_NAMES.flatMap((entry) => entry.surfaces.flatMap((surface) =>
    getVerifiedPersonNameParts(entry, surface).map((part) => `${part.surface}\u0000${part.reading}`)
  ))
);
const CONTEXT_CHARACTER_LIMIT = 48;
const CONTEXT_NODE_LIMIT = 64;
const INLINE_DISPLAYS = new Set(["inline", "inline-block", "inline-flex", "inline-grid", "contents"]);
const SEMANTIC_INLINE_TAGS = new Set([
  "A",
  "ABBR",
  "B",
  "BDI",
  "BDO",
  "CITE",
  "EM",
  "I",
  "LABEL",
  "MARK",
  "Q",
  "S",
  "SMALL",
  "SPAN",
  "STRONG",
  "SUB",
  "SUP",
  "TIME",
  "U"
]);
const HARD_BOUNDARY_TAGS = new Set([
  "BR",
  "HR",
  "IMG",
  "PICTURE",
  "VIDEO",
  "AUDIO",
  "CANVAS",
  "IFRAME",
  "OBJECT",
  "EMBED"
]);
const TRANSLATION_BLOCK_TAGS = new Set([
  "ADDRESS",
  "ARTICLE",
  "ASIDE",
  "BLOCKQUOTE",
  "DD",
  "DIV",
  "DL",
  "DT",
  "FIGCAPTION",
  "FIGURE",
  "FOOTER",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "HEADER",
  "LI",
  "MAIN",
  "NAV",
  "OL",
  "P",
  "SECTION",
  "TABLE",
  "TD",
  "TH",
  "TR",
  "UL"
]);

// Page-level navigation is commonly a fixed-height flex/grid row. Replacing
// its direct text with normal ruby changes intrinsic item width and line-box
// height, which can move an entire news-site header. Furigana uses an overlay
// mode there, while the wider loanword/proper-name labels stay out of site
// chrome. Semantic headers nested inside main/article retain normal ruby flow.
function isPageChromeElement(element) {
  if (!(element instanceof Element)) {
    return false;
  }
  if (element.closest("main, article, [role='main']")) {
    return false;
  }
  return Boolean(element.closest("header, nav, [role='navigation']"));
}

function getFuriganaFontSize(surface, reading) {
  const baseUnits = Math.max(1, Array.from(surface).length);
  const readingUnits = Math.max(1, Array.from(reading).length);
  return Math.min(0.5, baseUnits / readingUnits);
}

function containsContextCandidate(value) {
  return CONTEXT_CANDIDATE_PATTERN.test(value) || FOREIGN_PERSON_CONTEXT_PATTERN.test(value);
}

function containsContextMutation(value) {
  return CONTEXT_MUTATION_PATTERN.test(value) || FOREIGN_PERSON_MUTATION_PATTERN.test(value);
}

function appendSelectionFragmentText(node, chunks) {
  if (node.nodeType === Node.TEXT_NODE) {
    chunks.push(node.nodeValue || "");
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    Array.from(node.childNodes || []).forEach((child) => appendSelectionFragmentText(child, chunks));
    return;
  }

  const element = node;
  if (
    element.matches(`rt, rp, [${TRANSLATION_UI_ATTRIBUTE}]`)
    || element.closest(`[${TRANSLATION_UI_ATTRIBUTE}]`)
  ) {
    return;
  }
  if (element.tagName === "BR") {
    chunks.push("\n");
    return;
  }

  Array.from(element.childNodes).forEach((child) => appendSelectionFragmentText(child, chunks));
  if (TRANSLATION_BLOCK_TAGS.has(element.tagName) && !chunks.at(-1)?.endsWith("\n")) {
    chunks.push("\n");
  }
}

function getSelectedSourceText(selection, range) {
  const fragment = range.cloneContents();
  if (!fragment.querySelector?.("rt, rp")) {
    return selection.toString().trim();
  }

  const chunks = [];
  Array.from(fragment.childNodes).forEach((node) => appendSelectionFragmentText(node, chunks));
  return chunks.join("").trim();
}

function classifySelection(text) {
  const sentenceEndCount = (text.match(/(?:。|[！？!?]+)/gu) || []).length;
  if (/\r|\n/u.test(text) || sentenceEndCount >= 2 || text.length >= 180) {
    return "paragraph";
  }
  if (sentenceEndCount === 1 || /\s/u.test(text) || text.length >= 24) {
    return "sentence";
  }
  return "word";
}

function getUsableRangeRect(range) {
  const rects = Array.from(range.getClientRects());
  const rect = [...rects].reverse().find((item) => item.width > 0 || item.height > 0)
    || range.getBoundingClientRect();
  if (!rect || (!rect.width && !rect.height)) {
    return null;
  }
  return {
    top: rect.top,
    right: rect.right,
    bottom: rect.bottom,
    left: rect.left,
    width: rect.width,
    height: rect.height
  };
}

function sendRuntimeMessage(message) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (callback, value) => {
      if (settled) {
        return;
      }
      settled = true;
      callback(value);
    };
    try {
      const possiblePromise = chrome.runtime.sendMessage(message, (response) => {
        const runtimeError = chrome.runtime.lastError;
        if (runtimeError) {
          finish(reject, new Error(runtimeError.message));
          return;
        }
        finish(resolve, response);
      });
      if (possiblePromise?.then) {
        possiblePromise.then(
          (response) => finish(resolve, response),
          (error) => finish(reject, error)
        );
      }
    } catch (error) {
      finish(reject, error);
    }
  });
}

function normalizeTokenUsage(payload) {
  const usage = payload?.usage || payload?.tokenUsage || payload?.tokens || {};
  const inputTokens = Number(usage.inputTokens ?? usage.input_tokens ?? usage.promptTokens ?? usage.prompt_tokens);
  const outputTokens = Number(usage.outputTokens ?? usage.output_tokens ?? usage.completionTokens ?? usage.completion_tokens);
  const explicitTotal = Number(usage.totalTokens ?? usage.total_tokens ?? usage.total);
  const hasInput = Number.isFinite(inputTokens);
  const hasOutput = Number.isFinite(outputTokens);
  const totalTokens = Number.isFinite(explicitTotal)
    ? explicitTotal
    : hasInput || hasOutput
      ? (hasInput ? inputTokens : 0) + (hasOutput ? outputTokens : 0)
      : null;
  return {
    inputTokens: hasInput ? inputTokens : null,
    outputTokens: hasOutput ? outputTokens : null,
    totalTokens
  };
}

function getTranslationPayload(response) {
  const payload = response?.data || response?.result || response;
  const responseErrorCode = response?.error?.code || response?.code || payload?.error?.code || payload?.code;
  if (
    !response
    || response.ok === false
    || response.success === false
    || payload?.ok === false
    || response?.error
    || /CONFIG_REQUIRED|HOST_PERMISSION_REQUIRED/u.test(String(responseErrorCode || "").toUpperCase())
  ) {
    const errorValue = response?.error || payload?.error || response;
    const error = new Error(
      typeof errorValue === "string"
        ? errorValue
        : errorValue?.message || response?.message || t("selection.failed")
    );
    error.code = errorValue?.code || response?.code || payload?.code || "TRANSLATION_FAILED";
    throw error;
  }

  const translation = payload?.translation
    ?? payload?.translatedText
    ?? payload?.translated_text
    ?? payload?.text
    ?? payload?.content;
  if (typeof translation !== "string" || !translation.trim()) {
    const error = new Error(t("selection.failed"));
    error.code = "EMPTY_TRANSLATION";
    throw error;
  }
  return {
    translation: translation.trim(),
    targetLanguage: payload?.targetLanguage
      ?? payload?.target_language
      ?? payload?.target
      ?? response?.targetLanguage
      ?? "",
    historySaved: payload?.historySaved,
    usageSaved: payload?.usageSaved,
    selectionType: payload?.selectionType,
    usage: normalizeTokenUsage(payload)
  };
}

// Return catalog keys, never raw service responses or credentials.
function describeTranslationError(error) {
  const code = String(error?.code || "").toUpperCase();
  const hint = code + " " + String(error?.message || "").slice(0, 240).toUpperCase();
  if (/CONFIG_REQUIRED|API_KEY_MISSING|API_KEY_(?:NOT_)?CONFIGURED|NOT_CONFIGURED/u.test(hint)) {
    return { key: "selection.missing", showOptions: true };
  }
  if (/HOST_PERMISSION|PERMISSION_DENIED/u.test(hint)) {
    return { key: "error.HOST_PERMISSION_REQUIRED", showOptions: true };
  }
  if (/AUTHENTICATION_FAILED|UNAUTHORIZED|HTTP_401|\b401\b/u.test(hint)) {
    return { key: "selection.auth", showOptions: true };
  }
  if (/API_ACCESS_DENIED|FORBIDDEN|HTTP_403|\b403\b/u.test(hint)) {
    return { key: "error.API_ACCESS_DENIED", showOptions: true };
  }
  if (/EXTENSION CONTEXT INVALIDATED|RECEIVING END DOES NOT EXIST/u.test(hint)) {
    return { key: "selection.refresh", retry: false };
  }
  if (/RATE_LIMITED|HTTP_429|\b429\b/u.test(hint)) return { key: "error.RATE_LIMITED" };
  const key = "error." + code;
  return { key: t(key) === key ? "selection.failed" : key };
}

class SelectionTranslationController {
  constructor() {
    this.buildVersion = CONTENT_BUILD_VERSION;
    this.host = null;
    this.shadowRoot = null;
    this.actionButton = null;
    this.card = null;
    this.cardTitle = null;
    this.typeBadge = null;
    this.status = null;
    this.targetRow = null;
    this.targetValue = null;
    this.translation = null;
    this.usage = null;
    this.copyButton = null;
    this.retryButton = null;
    this.optionsButton = null;
    this.lastSelection = null;
    this.lastRequest = null;
    this.lastTranslation = "";
    this.anchorRect = null;
    this.selectionTimer = null;
    this.requestId = 0;
    this.install();
  }

  install() {
    this.ensureUi();
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && (!this.actionButton.hidden || !this.card.hidden)) {
        this.hideAll();
      }
    }, true);
    document.addEventListener("mouseup", (event) => this.handleSelectionEvent(event), true);
    document.addEventListener("keyup", (event) => this.handleSelectionEvent(event), true);
    window.addEventListener("resize", () => this.keepUiInViewport(), { passive: true });
  }

  ensureUi() {
    if (!this.host) {
      this.createUi();
    }
    if (!this.host.isConnected) {
      (document.documentElement || document).append(this.host);
    }
    document.querySelectorAll(
      `[${TRANSLATION_UI_ATTRIBUTE}][aria-live="polite"]:not([role])`
    ).forEach((element) => {
      if (element !== this.host) {
        element.remove();
      }
    });
  }

  createUi() {
    const host = document.createElement("div");
    host.setAttribute(TRANSLATION_UI_ATTRIBUTE, "");
    host.setAttribute(TRANSLATION_CONTROLLER_ATTRIBUTE, "active");
    host.setAttribute("aria-live", "polite");
    for (const [property, value] of Object.entries({
      all: "initial",
      position: "fixed",
      inset: "0 auto auto 0",
      width: "0",
      height: "0",
      overflow: "visible",
      pointerEvents: "none",
      zIndex: "2147483647"
    })) {
      host.style.setProperty(property.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`), value, "important");
    }

    const shadowRoot = host.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent = `
      :host { all: initial !important; }
      *, *::before, *::after { box-sizing: border-box; }
      button { font: inherit; }
      [hidden] { display: none !important; }
      .action {
        position: fixed;
        z-index: 2147483647;
        min-height: 36px;
        padding: 8px 13px;
        border: 1px solid rgba(255,255,255,.28);
        border-radius: 999px;
        color: #fff;
        background: #175cd3;
        box-shadow: 0 8px 24px rgba(16,24,40,.28);
        cursor: pointer;
        pointer-events: auto;
        font: 600 13px/1.2 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        white-space: nowrap;
      }
      .action:hover { background: #1849a9; }
      .action:focus-visible, .control:focus-visible {
        outline: 3px solid rgba(83,177,253,.55);
        outline-offset: 2px;
      }
      .card {
        position: fixed;
        z-index: 2147483647;
        width: min(390px, calc(100vw - 16px));
        max-height: min(520px, calc(100vh - 16px));
        overflow: auto;
        padding: 15px;
        border: 1px solid #d0d5dd;
        border-radius: 14px;
        color: #101828;
        background: #fff;
        box-shadow: 0 16px 48px rgba(16,24,40,.28);
        pointer-events: auto;
        font: 14px/1.55 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        text-align: left;
        word-break: break-word;
      }
      .header { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
      .title { flex: 1; margin: 0; color: #101828; font-size: 15px; line-height: 1.3; font-weight: 700; }
      .badge {
        padding: 2px 8px;
        border-radius: 999px;
        color: #1849a9;
        background: #eff8ff;
        font-size: 12px;
        font-weight: 600;
      }
      .close {
        width: 30px;
        height: 30px;
        padding: 0;
        border: 0;
        border-radius: 8px;
        color: #475467;
        background: transparent;
        cursor: pointer;
        font-size: 20px;
        line-height: 1;
      }
      .close:hover { background: #f2f4f7; }
      .status { margin: 0; color: #475467; }
      .status.error { color: #b42318; }
      .status.warning { color: #854a0e; margin-bottom: 8px; }
      .target { display: flex; gap: 6px; margin-bottom: 8px; color: #667085; font-size: 12px; }
      .target strong { color: #344054; font-weight: 600; }
      .translation {
        min-height: 44px;
        max-height: 300px;
        overflow: auto;
        padding: 12px;
        border-radius: 10px;
        color: #101828;
        background: #f9fafb;
        white-space: pre-wrap;
        user-select: text;
      }
      .usage { margin-top: 8px; color: #667085; font-size: 12px; }
      .controls { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 13px; }
      .control {
        min-height: 34px;
        padding: 7px 11px;
        border: 1px solid #d0d5dd;
        border-radius: 8px;
        color: #344054;
        background: #fff;
        cursor: pointer;
        font-size: 13px;
        font-weight: 600;
      }
      .control:hover { background: #f9fafb; }
      .control.primary { border-color: #175cd3; color: #fff; background: #175cd3; }
      .control.primary:hover { background: #1849a9; }
      .control:disabled { opacity: .5; cursor: default; }
      .spinner::before {
        content: "";
        display: inline-block;
        width: 12px;
        height: 12px;
        margin-right: 7px;
        border: 2px solid #b2ccff;
        border-top-color: #175cd3;
        border-radius: 50%;
        vertical-align: -2px;
        animation: spin .8s linear infinite;
      }
      @keyframes spin { to { transform: rotate(360deg); } }
    `;

    const actionButton = document.createElement("button");
    actionButton.type = "button";
    actionButton.className = "action";
    actionButton.hidden = true;
    actionButton.addEventListener("click", () => void this.translateLastSelection());

    const card = document.createElement("section");
    card.className = "card";
    card.hidden = true;
    card.setAttribute("role", "dialog");

    const header = document.createElement("div");
    header.className = "header";
    const cardTitle = document.createElement("h2");
    cardTitle.className = "title";
    const typeBadge = document.createElement("span");
    typeBadge.className = "badge";
    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "close";
    closeButton.textContent = "×";
    closeButton.addEventListener("click", () => this.hideAll());
    header.append(cardTitle, typeBadge, closeButton);

    const status = document.createElement("p");
    status.className = "status";
    status.hidden = true;

    const targetRow = document.createElement("div");
    targetRow.className = "target";
    targetRow.hidden = true;
    const targetLabel = document.createElement("span");
    const targetValue = document.createElement("strong");
    targetRow.append(targetLabel, targetValue);

    const translation = document.createElement("div");
    translation.className = "translation";
    translation.hidden = true;
    translation.setAttribute("role", "document");

    const usage = document.createElement("div");
    usage.className = "usage";
    usage.hidden = true;

    const controls = document.createElement("div");
    controls.className = "controls";
    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.className = "control primary";
    copyButton.hidden = true;
    copyButton.addEventListener("click", () => void this.copyTranslation());
    const retryButton = document.createElement("button");
    retryButton.type = "button";
    retryButton.className = "control";
    retryButton.hidden = true;
    retryButton.addEventListener("click", () => void this.retry());
    const optionsButton = document.createElement("button");
    optionsButton.type = "button";
    optionsButton.className = "control";
    optionsButton.hidden = true;
    optionsButton.addEventListener("click", () => void this.openOptions());
    controls.append(copyButton, retryButton, optionsButton);
    card.append(header, status, targetRow, translation, usage, controls);

    const protectUiInteraction = (event) => {
      event.stopPropagation();
      if (event.type === "mousedown") {
        event.preventDefault();
      }
    };
    ["pointerdown", "mousedown", "mouseup", "click", "dblclick", "keydown", "keyup"].forEach((type) => {
      shadowRoot.addEventListener(type, protectUiInteraction);
    });

    shadowRoot.append(style, actionButton, card);
    this.host = host;
    this.shadowRoot = shadowRoot;
    this.actionButton = actionButton;
    this.card = card;
    this.cardTitle = cardTitle;
    this.typeBadge = typeBadge;
    this.status = status;
    this.targetRow = targetRow;
    this.targetValue = targetValue;
    this.translation = translation;
    this.usage = usage;
    this.copyButton = copyButton;
    this.retryButton = retryButton;
    this.optionsButton = optionsButton;
    this.closeButton = closeButton;
    this.targetLabel = targetLabel;
    this.renderLabels();
  }

  renderLabels() {
    this.host.lang = locale;
    this.cardTitle.textContent = t("selection.title");
    this.card.setAttribute("aria-label", t("selection.title"));
    this.closeButton.setAttribute("aria-label", t("selection.close"));
    this.targetLabel.textContent = t("selection.target");
    this.copyButton.textContent = t("selection.copy");
    this.retryButton.textContent = t("popup.button.retry");
    this.optionsButton.textContent = t("selection.open");
    if (this.lastSelection) {
      this.actionButton.textContent = t("selection.action." + this.lastSelection.selectionType);
      this.typeBadge.textContent = t("selection." + this.lastSelection.selectionType);
    }
    if (!this.card.hidden) {
      if (this.result) this.showResult(this.result);
      else if (this.failure) this.showError(this.failure);
      else this.showLoading();
    }
    this.keepUiInViewport();
  }

  isUiEvent(event) {
    return event.composedPath?.().includes(this.host) || event.target === this.host;
  }

  handleSelectionEvent(event) {
    if (this.isUiEvent(event)) {
      return;
    }
    if (event.type === "keyup" && ["Shift", "Control", "Alt", "Meta", "Escape"].includes(event.key)) {
      return;
    }
    clearTimeout(this.selectionTimer);
    // A short delay lets a controller left behind by an extension reload run first;
    // ensureUi() then removes its stale, API-invalid Shadow DOM host.
    this.selectionTimer = setTimeout(() => this.updateSelection(), 16);
  }

  updateSelection() {
    this.ensureUi();
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      this.actionButton.hidden = true;
      return;
    }

    const range = selection.getRangeAt(0);
    const ancestor = range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
      ? range.commonAncestorContainer
      : range.commonAncestorContainer.parentElement;
    if (ancestor?.closest?.(`[${TRANSLATION_UI_ATTRIBUTE}]`)) {
      return;
    }

    const text = getSelectedSourceText(selection, range);
    if (!text) {
      this.actionButton.hidden = true;
      return;
    }
    const anchorRect = getUsableRangeRect(range);
    if (!anchorRect) {
      this.actionButton.hidden = true;
      return;
    }

    const selectionType = classifySelection(text);
    this.requestId += 1;
    this.lastSelection = { text, selectionType };
    this.anchorRect = anchorRect;
    this.actionButton.textContent = t("selection.action." + selectionType);
    this.card.hidden = true;
    this.actionButton.hidden = false;
    this.positionElement(this.actionButton, anchorRect);
  }

  positionElement(element, anchorRect = this.anchorRect) {
    if (!anchorRect || element.hidden) {
      return;
    }
    element.style.visibility = "hidden";
    element.style.left = "8px";
    element.style.top = "8px";
    const measured = element.getBoundingClientRect();
    const width = measured.width || (element === this.card ? Math.min(390, window.innerWidth - 16) : 110);
    const height = measured.height || (element === this.card ? 180 : 36);
    const margin = 8;
    const centeredLeft = anchorRect.left + (anchorRect.width / 2) - (width / 2);
    const left = Math.max(margin, Math.min(centeredLeft, window.innerWidth - width - margin));
    const roomBelow = window.innerHeight - anchorRect.bottom;
    const preferredTop = roomBelow >= height + 12
      ? anchorRect.bottom + 8
      : anchorRect.top - height - 8;
    const top = Math.max(margin, Math.min(preferredTop, window.innerHeight - height - margin));
    element.style.left = `${Math.round(left)}px`;
    element.style.top = `${Math.round(top)}px`;
    element.style.visibility = "visible";
  }

  keepUiInViewport() {
    if (!this.actionButton?.hidden) {
      this.positionElement(this.actionButton);
    }
    if (!this.card?.hidden) {
      this.positionElement(this.card);
    }
  }

  async translateLastSelection() {
    const selected = this.lastSelection;
    if (!selected?.text.trim()) {
      return;
    }
    this.actionButton.hidden = true;
    this.lastRequest = {
      type: "TRANSLATE_TEXT",
      text: selected.text,
      selectionType: selected.selectionType,
      pageUrl: location.href,
      pageTitle: document.title
    };
    this.typeBadge.textContent = t("selection." + selected.selectionType);
    this.card.hidden = false;
    this.positionElement(this.card);

    if (selected.text.length > MAX_TRANSLATION_CHARACTERS) {
      this.requestId += 1;
      this.lastRequest = null;
      this.showError({ key: "selection.limit", retry: false });
      return;
    }
    await this.runTranslation(this.lastRequest);
  }

  async runTranslation(request) {
    const currentRequestId = ++this.requestId;
    this.showLoading();
    try {
      const response = await sendRuntimeMessage(request);
      if (currentRequestId !== this.requestId) {
        return;
      }
      const result = getTranslationPayload(response);
      this.showResult(result);
    } catch (error) {
      if (currentRequestId !== this.requestId) {
        return;
      }
      this.showError(describeTranslationError(error));
    }
  }

  showLoading() {
    this.failure = null;
    this.result = null;
    this.lastTranslation = "";
    this.status.hidden = false;
    this.status.className = "status spinner";
    this.status.textContent = t("selection.loading");
    this.targetRow.hidden = true;
    this.translation.hidden = true;
    this.translation.textContent = "";
    this.usage.hidden = true;
    this.usage.textContent = "";
    this.copyButton.hidden = true;
    this.retryButton.hidden = true;
    this.optionsButton.hidden = true;
    this.positionElement(this.card);
  }

  showResult(result) {
    this.result = result;
    this.failure = null;
    this.lastTranslation = result.translation;
    const warnings = [];
    if (result.historySaved === false) warnings.push(t("selection.historyLost"));
    if (result.usageSaved === false) warnings.push(t("selection.usageLost"));
    this.status.hidden = warnings.length === 0;
    this.status.className = "status warning";
    this.status.textContent = warnings.join(" ");
    this.targetValue.textContent = localTarget(result.targetLanguage);
    this.targetRow.hidden = !result.targetLanguage;
    this.translation.lang = result.targetLanguage;
    this.translation.textContent = result.translation;
    this.translation.hidden = false;

    const usageParts = [];
    if (result.usage.inputTokens !== null) {
      usageParts.push(t("selection.input", { count: number(result.usage.inputTokens) }));
    }
    if (result.usage.outputTokens !== null) {
      usageParts.push(t("selection.output", { count: number(result.usage.outputTokens) }));
    }
    if (result.usage.totalTokens !== null) {
      usageParts.push(t("selection.total", { count: number(result.usage.totalTokens) }));
    }
    this.usage.textContent = usageParts.length
      ? [t("selection.tokens"), ...usageParts].join(" · ")
      : t("selection.noUsage");
    this.usage.hidden = false;
    this.copyButton.hidden = false;
    this.copyButton.disabled = false;
    this.copyButton.textContent = t("selection.copy");
    this.retryButton.hidden = false;
    this.optionsButton.hidden = true;
    this.positionElement(this.card);
  }

  showError(failure) {
    this.result = null;
    this.failure = failure;
    this.lastTranslation = "";
    this.status.hidden = false;
    this.status.className = "status error";
    this.status.textContent = t(failure.key, {
      count: number(this.lastSelection.text.length), total: number(MAX_TRANSLATION_CHARACTERS)
    });
    this.targetRow.hidden = true;
    this.translation.hidden = true;
    this.translation.textContent = "";
    this.usage.hidden = true;
    this.copyButton.hidden = true;
    this.retryButton.hidden = failure.retry === false;
    this.optionsButton.hidden = !failure.showOptions;
    this.optionsButton.textContent = t("selection.open");
    this.positionElement(this.card);
  }

  async retry() {
    if (!this.lastRequest || this.lastRequest.text.length > MAX_TRANSLATION_CHARACTERS) {
      return;
    }
    await this.runTranslation(this.lastRequest);
  }

  async copyTranslation() {
    if (!this.lastTranslation) {
      return;
    }
    let copied = false;
    try {
      await navigator.clipboard.writeText(this.lastTranslation);
      copied = true;
    } catch (_error) {
      const fallback = document.createElement("textarea");
      fallback.value = this.lastTranslation;
      fallback.setAttribute("aria-hidden", "true");
      Object.assign(fallback.style, {
        position: "fixed",
        left: "-9999px",
        width: "1px",
        height: "1px",
        opacity: "0"
      });
      this.shadowRoot.append(fallback);
      fallback.select();
      try {
        copied = document.execCommand("copy");
      } finally {
        fallback.remove();
      }
    }

    if (copied) {
      this.copyButton.textContent = t("selection.copied");
      setTimeout(() => {
        if (this.copyButton) {
          this.copyButton.textContent = t("selection.copy");
        }
      }, 1600);
    } else {
      this.copyButton.textContent = t("selection.copyFailed");
    }
  }

  async openOptions() {
    const requestId = this.requestId;
    this.optionsButton.disabled = true;
    this.optionsButton.textContent = t("popup.button.opening");
    try {
      const response = await sendRuntimeMessage({ type: "OPEN_TRANSLATION_OPTIONS" });
      if (requestId !== this.requestId) return;
      if (!response?.ok || !response.opened) {
        this.showError({ key: "selection.openFailed", showOptions: true });
        return;
      }
      this.optionsButton.textContent = t("selection.opened");
    } catch (error) {
      if (requestId !== this.requestId) return;
      const failure = describeTranslationError(error);
      this.showError(failure.key === "selection.refresh"
        ? failure : { key: "selection.openFailed", showOptions: true });
    } finally {
      this.optionsButton.disabled = false;
    }
  }

  hideAll() {
    clearTimeout(this.selectionTimer);
    this.requestId += 1;
    this.actionButton.hidden = true;
    this.card.hidden = true;
  }
}

function getDisplay(element, displayCache) {
  if (!displayCache.has(element)) {
    displayCache.set(element, getComputedStyle(element).display);
  }
  return displayCache.get(element);
}

function findInlineContextBoundaryFromElement(element, displayCache) {
  let current = element;
  let boundary = current;
  while (current && current !== document.body && current !== document.documentElement) {
    boundary = current;
    if (
      !SEMANTIC_INLINE_TAGS.has(current.tagName)
      && !INLINE_DISPLAYS.has(getDisplay(current, displayCache))
    ) {
      break;
    }
    current = current.parentElement;
  }
  return boundary;
}

function findInlineContextBoundary(node, displayCache) {
  return findInlineContextBoundaryFromElement(node.parentElement, displayCache);
}

function getContextRefreshRoot(target, displayCache) {
  let element = target.nodeType === Node.TEXT_NODE ? target.parentElement : target;
  if (!(element instanceof Element)) {
    return null;
  }
  const pluginRuby = element.closest(`ruby[${RUBY_ATTRIBUTE}]`);
  if (pluginRuby) {
    pluginRuby.dataset.jpOriginal = pluginRuby.firstChild?.textContent || pluginRuby.dataset.jpOriginal || "";
    element = pluginRuby.parentElement;
  }
  const boundary = findInlineContextBoundaryFromElement(element, displayCache);
  if (
    !boundary
    || ["HTML", "BODY", "MAIN", "ARTICLE", "SECTION", "UL", "OL", "TABLE"].includes(boundary.tagName)
    || (boundary.textContent?.length || 0) > 512
  ) {
    return null;
  }
  return boundary;
}

function collectMutationSourceText(node, limit = 512) {
  if (!node || limit <= 0) {
    return "";
  }
  if (node.nodeType === Node.TEXT_NODE) {
    return (node.nodeValue || "").slice(0, limit);
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return "";
  }
  if (node.matches(`ruby[${RUBY_ATTRIBUTE}]`)) {
    return (node.dataset.jpOriginal || node.firstChild?.textContent || "").slice(0, limit);
  }
  if (node.matches("rt, rp")) {
    return "";
  }
  let result = "";
  for (const child of node.childNodes) {
    result += collectMutationSourceText(child, limit - result.length);
    if (result.length >= limit) {
      break;
    }
  }
  return result;
}

function mutationNodesContainContext(nodeList) {
  return Array.from(nodeList).some((node) =>
    containsContextMutation(collectMutationSourceText(node))
  );
}

function mutationNodesContainForeignNameCharacter(nodeList) {
  return Array.from(nodeList).some((node) =>
    FOREIGN_PERSON_CONTEXT_PATTERN.test(collectMutationSourceText(node))
  );
}

function contextualRootContainsForeignPerson(root) {
  return FOREIGN_PERSON_SURFACE_PATTERN.test(collectMutationSourceText(root));
}

function getElementDisposition(element, boundary, displayCache) {
  if (element.matches(`ruby[${RUBY_ATTRIBUTE}], ruby[${LOANWORD_ATTRIBUTE}]`)) {
    return "plugin-ruby";
  }
  if (element.matches(SKIPPED_SELECTOR) || HARD_BOUNDARY_TAGS.has(element.tagName)) {
    return "barrier";
  }
  if (
    element === boundary
    || SEMANTIC_INLINE_TAGS.has(element.tagName)
    || INLINE_DISPLAYS.has(getDisplay(element, displayCache))
  ) {
    return "inline";
  }
  return "barrier";
}

function normalizeAdjacentText(value) {
  return value.replace(/[\r\n\f]+/g, " ");
}

function nextNodeAfter(node, boundary) {
  let current = node;
  while (current && current !== boundary) {
    if (current.nextSibling) {
      return current.nextSibling;
    }
    current = current.parentNode;
  }
  return null;
}

function previousNodeBefore(node, boundary) {
  let current = node;
  while (current && current !== boundary) {
    if (current.previousSibling) {
      return current.previousSibling;
    }
    current = current.parentNode;
  }
  return null;
}

function collectFollowingContext(node, boundary, displayCache) {
  let current = nextNodeAfter(node, boundary);
  let result = "";
  let visitedNodes = 0;

  while (current && visitedNodes < CONTEXT_NODE_LIMIT && result.length < CONTEXT_CHARACTER_LIMIT) {
    visitedNodes += 1;
    if (current.nodeType === Node.TEXT_NODE) {
      result += normalizeAdjacentText(current.nodeValue || "");
      current = nextNodeAfter(current, boundary);
      continue;
    }
    if (current.nodeType !== Node.ELEMENT_NODE) {
      current = nextNodeAfter(current, boundary);
      continue;
    }

    const disposition = getElementDisposition(current, boundary, displayCache);
    if (disposition === "barrier") {
      break;
    }
    if (disposition === "plugin-ruby") {
      result += normalizeAdjacentText(current.dataset.jpOriginal || "");
      current = nextNodeAfter(current, boundary);
      continue;
    }
    current = current.firstChild || nextNodeAfter(current, boundary);
  }

  return result.slice(0, CONTEXT_CHARACTER_LIMIT);
}

function collectPrecedingContext(node, boundary, displayCache) {
  let current = previousNodeBefore(node, boundary);
  let result = "";
  let visitedNodes = 0;

  while (current && visitedNodes < CONTEXT_NODE_LIMIT && result.length < CONTEXT_CHARACTER_LIMIT) {
    visitedNodes += 1;
    if (current.nodeType === Node.TEXT_NODE) {
      result = `${normalizeAdjacentText(current.nodeValue || "")}${result}`;
      current = previousNodeBefore(current, boundary);
      continue;
    }
    if (current.nodeType !== Node.ELEMENT_NODE) {
      current = previousNodeBefore(current, boundary);
      continue;
    }

    const disposition = getElementDisposition(current, boundary, displayCache);
    if (disposition === "barrier") {
      break;
    }
    if (disposition === "plugin-ruby") {
      result = `${normalizeAdjacentText(current.dataset.jpOriginal || "")}${result}`;
      current = previousNodeBefore(current, boundary);
      continue;
    }
    current = current.lastChild || previousNodeBefore(current, boundary);
  }

  return result.slice(-CONTEXT_CHARACTER_LIMIT);
}

function collectAdjacentInlineContext(node, displayCache) {
  if (!containsContextCandidate(node.nodeValue || "")) {
    return { prefix: "", suffix: "" };
  }
  const boundary = findInlineContextBoundary(node, displayCache);
  if (!boundary) {
    return { prefix: "", suffix: "" };
  }
  return {
    prefix: collectPrecedingContext(node, boundary, displayCache),
    suffix: collectFollowingContext(node, boundary, displayCache)
  };
}

function isLoanwordElementHidden(element) {
  for (let current = element; current instanceof Element; current = current.parentElement) {
    if (current.hidden || current.getAttribute("aria-hidden") === "true") {
      return true;
    }
    const style = getComputedStyle(current);
    if (
      style.display === "none"
      || style.visibility === "hidden"
      || style.visibility === "collapse"
      || style.contentVisibility === "hidden"
    ) {
      return true;
    }
  }
  return false;
}

function shouldCollapseLoanwordAnnotation(surface, annotation) {
  const annotationLength = Array.from(annotation).length;
  const surfaceLength = Math.max(1, Array.from(surface).length);
  return annotationLength >= LOANWORD_COLLAPSE_CHARACTER_LIMIT
    || (annotationLength >= 8 && annotationLength > surfaceLength * 3);
}

function mergeOriginAnnotationMatches(properNameMatches, loanwordMatches) {
  const candidates = [
    ...properNameMatches.map((match) => ({ match, priority: 0 })),
    ...loanwordMatches.map((match) => ({ match, priority: 1 }))
  ].sort((left, right) =>
    left.match.start - right.match.start
    || left.priority - right.priority
    || right.match.end - left.match.end
  );

  const matches = [];
  let offset = 0;
  for (const { match } of candidates) {
    if (match.start < offset) {
      continue;
    }
    matches.push(match);
    offset = match.end;
  }
  return matches;
}

function collectLoanwordAdjacentContext(node, displayCache) {
  const boundary = findInlineContextBoundary(node, displayCache);
  if (!boundary) {
    return { prefix: "", suffix: "" };
  }
  return {
    prefix: collectPrecedingContext(node, boundary, displayCache),
    suffix: collectFollowingContext(node, boundary, displayCache)
  };
}

class LoanwordOriginController {
  constructor() {
    this.buildVersion = CONTENT_BUILD_VERSION;
    this.phase = "idle";
    this.count = 0;
    this.errorMessage = "";
    this.observer = null;
    this.pendingRoots = new Set();
    this.flushTimer = null;
    this.runId = 0;
    this.index = new OriginIndex();
    this.onResize = () => {
      clearTimeout(this.resizeTimer);
      this.resizeTimer = setTimeout(() => {
        if (this.phase !== "enabled") return;
        for (const heading of document.querySelectorAll(HEADING)) this.pendingRoots.add(heading);
        this.scheduleFlush();
      }, 200);
    };
    this.activeLoanwordToggle = null;
    this.loanwordPopover = null;
    this.handlePopoverPointerDown = (event) => {
      const target = event.target;
      if (
        !(target instanceof Node)
        || this.activeLoanwordToggle?.contains(target)
        || this.loanwordPopover?.contains(target)
      ) {
        return;
      }
      this.activeLoanwordToggle?.__jpSetLoanwordExpanded?.(false);
    };
    this.handlePopoverKeyDown = (event) => {
      if (event.key === "Escape") {
        this.activeLoanwordToggle?.__jpSetLoanwordExpanded?.(false);
        this.activeLoanwordToggle?.focus();
      }
    };
    this.handlePopoverViewportChange = () => {
      if (this.activeLoanwordToggle && this.loanwordPopover && !this.loanwordPopover.hidden) {
        this.positionLoanwordPopover(this.activeLoanwordToggle, this.loanwordPopover);
      }
    };
  }

  getStatus() {
    if (this.phase === "enabled") {
      this.syncCount();
    }
    return {
      ...(this.phase === "enabled" ? { revision: this.index.revision } : {}),
      phase: this.phase,
      enabled: this.phase === "enabled",
      count: this.count,
      message: this.errorMessage
    };
  }

  async toggle() {
    if (this.phase === "enabled" || this.phase === "loading") {
      this.disable();
      return this.getStatus();
    }
    return this.enable();
  }

  async enable() {
    if (this.phase === "enabled" || this.phase === "loading") {
      return this.getStatus();
    }

    const currentRun = ++this.runId;
    this.phase = "loading";
    this.errorMessage = "";
    this.installStyle();

    try {
      this.count = 0;
      this.processRoot(document.body || document.documentElement);
      if (currentRun !== this.runId) {
        return this.getStatus();
      }
      this.syncCount();
      this.index.invalidate();
      this.startObserver();
      this.phase = "enabled";
      this.showToast(t(this.count ? "popup.loanword.status.enabled" : "popup.loanword.status.enabledEmpty",
        { count: number(this.count) }), "success");
    } catch (error) {
      if (currentRun !== this.runId) {
        return this.getStatus();
      }
      this.phase = "error";
      this.errorMessage = error instanceof Error ? error.message : String(error);
      this.restore(document);
      this.removeStyle();
      this.showToast(t("popup.loanword.status.error", { message: t("error.generic") }), "error", 6000);
      console.error("[日语汉字 AI 读音助手：外来语原词]", error);
    }
    return this.getStatus();
  }

  disable() {
    this.runId += 1;
    this.observer?.disconnect();
    this.observer = null;
    this.pendingRoots.clear();
    if (this.flushTimer !== null) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    this.activeLoanwordToggle?.__jpSetLoanwordExpanded?.(false);
    this.loanwordPopover?.remove();
    this.loanwordPopover = null;

    window.removeEventListener("resize", this.onResize);
    clearTimeout(this.resizeTimer);
    globalThis.CSS?.highlights?.delete("jp-origin-focus");
    this.restore(document);
    this.index.invalidate();
    this.index.rows = new WeakMap();
    this.removeStyle();
    this.count = 0;
    this.phase = "idle";
    this.errorMessage = "";
    this.showToast(t("popup.loanword.status.idle"), "success");
    return this.getStatus();
  }

  restore(root) {
    const parents = new Set();
    for (const ruby of root.querySelectorAll("ruby[data-jp-loanword-origin]")) {
      if (!this.index.rows.has(ruby)) continue;
      if (ruby.contains(this.activeLoanwordToggle)) this.activeLoanwordToggle.__jpSetLoanwordExpanded(false);
      parents.add(ruby.parentElement);
      ruby.replaceWith(document.createTextNode(ruby.firstChild?.textContent ?? ruby.dataset.jpOriginal ?? ""));
    }
    for (const parent of parents) parent.normalize();
  }

  getDetails() {
    return this.index.snapshot(document.body || document.documentElement, this.phase === "enabled",
      element => element.closest(LOANWORD_SKIPPED_SELECTOR) || isLoanwordElementHidden(element));
  }

  applyPreferences(preferences) {
    if (this.phase === "enabled" && preferences) {
      let changed = false;
      for (const key of Object.keys(this.index.preferences)) {
        if (typeof preferences[key] === "boolean" && preferences[key] !== this.index.preferences[key]) {
          this.index.preferences[key] = preferences[key];
          changed = true;
        }
      }
      if (changed) this.refresh([document.body || document.documentElement]);
    }
    return this.getDetails();
  }

  processRoot(root) {
    if (!root?.isConnected || !(root instanceof Element) || root.closest(LOANWORD_SKIPPED_SELECTOR)) return;
    const nodes = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const parent = node.parentElement;
      this.index.rows.delete(node);
      // An inline element can contain only the separator or voicing
      // mark. Include it in adjacency checks, but never bridge links.
      if ((KATAKANA_CANDIDATE_PATTERN.test(node.data) || /^[・･－\u3099\u309a]$/u.test(node.data))
          && !isPageChromeElement(parent) &&
          !parent.closest(LOANWORD_SKIPPED_SELECTOR) && !isLoanwordElementHidden(parent)) nodes.push(node);
    }
    const displays = new WeakMap();
    const paragraphs = new WeakMap();
    const articles = new WeakMap();
    const groups = groupAdjacentKana(nodes, node => findInlineContextBoundary(node, displays),
      LOANWORD_SKIPPED_SELECTOR);
    const plans = [];
    for (const group of groups) {
      const first = group.nodes[0];
      const last = group.nodes.at(-1);
      const parent = first.parentElement;
      const article = parent.closest("article") || parent.closest("main, [role=main]");
      const block = parent.closest("p,h1,h2,h3,h4,h5,h6,li,figcaption,blockquote,td,th") ||
        findInlineContextBoundary(first, displays);
      if (article && !articles.has(article)) articles.set(article, articleFacts(article));
      if (!paragraphs.has(block)) paragraphs.set(block, plainReadingText(block));
      const context = {
        ...this.index.preferences,
        ...articles.get(article),
        paragraph: paragraphs.get(block),
        prefix: collectLoanwordAdjacentContext(first, displays).prefix,
        suffix: collectLoanwordAdjacentContext(last, displays).suffix
      };
      const matches = mergeOriginAnnotationMatches(
        context.brands ? findProperNameMatches(group.text, context) : [],
        findLoanwordMatches(group.text, context)
      );
      plans.push(...projectOrigins(group, matches));
    }
    for (const plan of plans) {
      this.index.render(plan, (surface, annotation, match) => this.createAnnotation(surface, annotation, match));
    }
  }

  createAnnotation(surface, annotation, match) {
    const ruby = document.createElement("ruby");
    ruby.setAttribute(LOANWORD_ATTRIBUTE, "");
    if (this.index.preferences.large) ruby.dataset.jpLarge = "true";
    ruby.dataset.jpOriginal = surface;
    if (match.entityKind) {
      ruby.setAttribute(PROPER_NAME_ORIGIN_ATTRIBUTE, "");
      ruby.dataset.jpProperNameId = String(match.id || "");
      ruby.dataset.jpEntityKind = String(match.entityKind);
      ruby.dataset.jpCountryMark = String(match.countryMark || "");
      ruby.dataset.jpSourceIds = Array.isArray(match.sourceIds) ? match.sourceIds.join(",") : "";
    } else if (match.id) {
      ruby.dataset.jpLoanwordId = String(match.id);
    }
    if (match.languageCode || match.language) {
      ruby.dataset.jpLoanwordLanguage = String(match.languageCode || match.language);
    }
    ruby.append(document.createTextNode(surface));
    ruby.style.setProperty(
      "--jp-loanword-base-inline-size",
      `${Math.max(2, Array.from(surface).length * 2)}ch`
    );

    const rt = document.createElement("rt");
    if (!shouldCollapseLoanwordAnnotation(surface, annotation)) {
      rt.textContent = annotation;
      ruby.append(rt);
      return ruby;
    }

    ruby.dataset.jpLoanwordCollapsible = "true";
    const toggle = document.createElement("span");
    toggle.setAttribute("data-jp-loanword-toggle", "");
    toggle.setAttribute("role", "button");
    toggle.setAttribute("tabindex", "0");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", LOANWORD_POPOVER_ID);
    const refreshLabel = () => {
      const verb = toggle.getAttribute("aria-expanded") === "true" ? "hide" : "show";
      const label = t("selection." + verb + (match.entityKind ? "Name" : "Origin"));
      toggle.setAttribute("aria-label", label + " · " + annotation);
      toggle.title = label + " · " + annotation;
    };
    toggle.__jpRefreshLabel = refreshLabel;
    refreshLabel();
    toggle.textContent = annotation;

    const setExpanded = (expanded) => {
      toggle.setAttribute("aria-expanded", String(expanded));
      refreshLabel();
      if (expanded) {
        this.showLoanwordPopover(toggle, annotation);
      } else {
        this.hideLoanwordPopover(toggle);
      }
    };
    toggle.__jpSetLoanwordExpanded = setExpanded;
    toggle.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      setExpanded(toggle.getAttribute("aria-expanded") !== "true");
    });
    toggle.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      setExpanded(toggle.getAttribute("aria-expanded") !== "true");
    });

    rt.append(toggle);
    ruby.append(rt);
    return ruby;
  }

  ensureLoanwordPopover() {
    if (this.loanwordPopover?.isConnected) {
      return this.loanwordPopover;
    }
    const popover = document.createElement("div");
    popover.id = LOANWORD_POPOVER_ID;
    popover.setAttribute(TRANSLATION_UI_ATTRIBUTE, "");
    popover.setAttribute("role", "tooltip");
    popover.hidden = true;
    (document.body || document.documentElement).append(popover);
    this.loanwordPopover = popover;
    return popover;
  }

  showLoanwordPopover(toggle, annotation) {
    if (this.activeLoanwordToggle && this.activeLoanwordToggle !== toggle) {
      this.activeLoanwordToggle.__jpSetLoanwordExpanded?.(false);
    }

    const popover = this.ensureLoanwordPopover();
    this.activeLoanwordToggle = toggle;
    popover.textContent = annotation;
    popover.hidden = false;
    toggle.setAttribute("aria-describedby", LOANWORD_POPOVER_ID);

    this.positionLoanwordPopover(toggle, popover);

    document.addEventListener("pointerdown", this.handlePopoverPointerDown, true);
    document.addEventListener("keydown", this.handlePopoverKeyDown, true);
    window.addEventListener("scroll", this.handlePopoverViewportChange, true);
    window.addEventListener("resize", this.handlePopoverViewportChange, true);
  }

  positionLoanwordPopover(toggle, popover) {
    const anchorRect = toggle.getBoundingClientRect();
    const popoverRect = popover.getBoundingClientRect();
    const viewportPadding = 8;
    const left = Math.min(
      Math.max(viewportPadding, anchorRect.left + anchorRect.width / 2 - popoverRect.width / 2),
      Math.max(viewportPadding, window.innerWidth - popoverRect.width - viewportPadding)
    );
    const preferredTop = anchorRect.top - popoverRect.height - viewportPadding;
    const top = preferredTop >= viewportPadding
      ? preferredTop
      : Math.min(
        anchorRect.bottom + viewportPadding,
        Math.max(viewportPadding, window.innerHeight - popoverRect.height - viewportPadding)
    );
    popover.style.setProperty("left", `${Math.round(left)}px`, "important");
    popover.style.setProperty("top", `${Math.round(top)}px`, "important");
  }

  hideLoanwordPopover(toggle = null) {
    if (toggle && this.activeLoanwordToggle !== toggle) {
      return;
    }
    const activeToggle = this.activeLoanwordToggle;
    activeToggle?.removeAttribute("aria-describedby");
    if (this.loanwordPopover) {
      this.loanwordPopover.hidden = true;
      this.loanwordPopover.textContent = "";
    }
    this.activeLoanwordToggle = null;
    document.removeEventListener("pointerdown", this.handlePopoverPointerDown, true);
    document.removeEventListener("keydown", this.handlePopoverKeyDown, true);
    window.removeEventListener("scroll", this.handlePopoverViewportChange, true);
    window.removeEventListener("resize", this.handlePopoverViewportChange, true);
  }

  syncCount() {
    this.count = document.querySelectorAll(`ruby[${LOANWORD_ATTRIBUTE}]`).length;
  }

  observeDocumentChanges() {
    this.observer?.observe(document.body || document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
      characterDataOldValue: true,
      attributes: true,
      attributeFilter: ["class", "style", "hidden", "aria-hidden"]
    });
  }

  startObserver() {
    this.observer?.disconnect();
    this.observer = new MutationObserver(mutations => {
      const cache = new WeakMap();
      for (const mutation of mutations) {
        const target = mutation.target;
        let owner = target instanceof Element ? target : target.parentElement;
        if (!owner?.isConnected || owner.closest(ORIGIN_UI_SELECTOR)) continue;
        if (owner.closest("ruby[data-jp-loanword-origin]")) {
          if (mutation.type === "attributes" || owner.closest("rt")) continue;
          owner = owner.closest("ruby").parentElement;
        }
        // A void input has no text to annotate. Its caret/style changes
        // must not reprocess the surrounding article and detach open toggles.
        if (owner.closest("script,style,input,textarea,select,code,pre,svg,math,[contenteditable=true]")) continue;
        const added = Array.from(mutation.addedNodes);
        const changed = [...added, ...mutation.removedNodes];
        if (changed.length && changed.every(node => node.nodeType === Node.ELEMENT_NODE &&
            node.matches(ORIGIN_UI_SELECTOR))) continue;

        const region = owner.closest("article,main,[role=main]");
        if (region && (owner.closest("h1") ||
            (mutation.type === "characterData" && /ヒュッゲ|Hygge|デンマーク/i.test(target.data + mutation.oldValue)) ||
            changed.some(n => n.nodeName === "H1" ||
              /ヒュッゲ|Hygge|デンマーク/i.test(n.textContent?.slice(0, 2048) || "")))) {
          this.pendingRoots.add(region);
          continue;
        }
        // A new paragraph in an infinite feed must not invalidate the entire feed.
        if (mutation.type === "childList" && changed.every(node => node.nodeType === Node.ELEMENT_NODE &&
            (TRANSLATION_BLOCK_TAGS.has(node.tagName) || node.matches(ORIGIN_UI_SELECTOR)))) {
          for (const node of added) {
            if (!node.matches(ORIGIN_UI_SELECTOR)) this.pendingRoots.add(node);
          }
          if (mutation.removedNodes.length) this.index.invalidate();
          continue;
        }
        const boundary = findInlineContextBoundaryFromElement(owner, cache);
        if (boundary) this.pendingRoots.add(boundary);
      }
      if (this.pendingRoots.size) this.scheduleFlush();
      else this.syncCount();
    });
    this.observeDocumentChanges();
    window.addEventListener("resize", this.onResize);
  }

  refresh(roots) {
    const furigana = globalThis[CONTROLLER_KEY];
    if (furigana?.withoutOriginMutations) {
      return furigana.withoutOriginMutations(() => this.refreshAnnotations(roots));
    }
    this.refreshAnnotations(roots);
  }

  refreshAnnotations(roots) {
    this.observer?.disconnect();
    const active = new Set(roots.filter(root => root?.isConnected));
    try {
      for (const root of active) {
        let parent = root.parentElement;
        while (parent && !active.has(parent)) parent = parent.parentElement;
        if (parent) continue;
        this.restore(root);
        this.processRoot(root);
      }
      this.syncCount();
      this.index.invalidate();
    } finally {
      if (this.phase === "enabled") this.observeDocumentChanges();
    }
  }

  scheduleFlush() {
    if (this.flushTimer !== null || this.phase !== "enabled") return;
    this.flushTimer = setTimeout(() => {
      this.flushTimer = null;
      const roots = [...this.pendingRoots];
      this.pendingRoots.clear();
      this.refresh(roots);
    }, 80);
  }

  installStyle() {
    if (document.getElementById(LOANWORD_STYLE_ID)) {
      return;
    }
    const style = document.createElement("style");
    style.id = LOANWORD_STYLE_ID;
    style.textContent = `
      ruby[${LOANWORD_ATTRIBUTE}] {
        display: ruby !important;
        position: static !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 0 !important;
        background: transparent !important;
        white-space: nowrap !important;
        ruby-position: over !important;
        ruby-align: center !important;
        /* Latin/source-language labels must participate in line fitting. Auto
           overhang can leak an rt fragment beyond a narrow article column. */
        ruby-overhang: none !important;
      }
      ruby[${LOANWORD_ATTRIBUTE}] > rt {
        display: ruby-text !important;
        position: static !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 0 !important;
        background: transparent !important;
        opacity: 1 !important;
        transform: none !important;
        font-family: system-ui, -apple-system, "Segoe UI", sans-serif !important;
        font-size: 0.52em !important;
        font-style: normal !important;
        font-weight: 650 !important;
        line-height: 1 !important;
        color: #175cd3 !important;
        text-shadow: 0 0 2px white, 0 0 1px white !important;
        letter-spacing: normal !important;
        word-spacing: normal !important;
        text-align: center !important;
        text-decoration: none !important;
        text-indent: 0 !important;
        text-transform: none !important;
        white-space: nowrap !important;
        user-select: text !important;
      }
      ::highlight(jp-origin-focus) {
        background-color: #ffdf78;
        color: #151c24;
      }
      ruby[${LOANWORD_ATTRIBUTE}][data-jp-large] > rt {
        font-size: max(14px, 0.68em) !important;
        background: #f1f7ff !important;
        color: #103f88 !important;
      }
      ruby[${LOANWORD_ATTRIBUTE}][data-jp-large] [data-jp-loanword-toggle] {
        max-inline-size: min(10ch, var(--jp-loanword-base-inline-size, 10ch)) !important;
      }
      ruby[${LOANWORD_ATTRIBUTE}] [data-jp-loanword-toggle] {
        all: unset !important;
        box-sizing: border-box !important;
        display: inline-block !important;
        max-inline-size: min(12ch, var(--jp-loanword-base-inline-size, 12ch)) !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
        color: inherit !important;
        border-block-end: 1px dotted currentColor !important;
        cursor: pointer !important;
        user-select: none !important;
      }
      ruby[${LOANWORD_ATTRIBUTE}] [data-jp-loanword-toggle][aria-expanded="true"] {
        background: #eff8ff !important;
        border-block-end-style: solid !important;
      }
      ruby[${LOANWORD_ATTRIBUTE}] [data-jp-loanword-toggle]:focus-visible {
        outline: 2px solid #1570ef !important;
        outline-offset: 2px !important;
        border-radius: 2px !important;
      }
      #${LOANWORD_POPOVER_ID} {
        all: initial !important;
        box-sizing: border-box !important;
        position: fixed !important;
        z-index: 2147483647 !important;
        display: block !important;
        inline-size: max-content !important;
        max-inline-size: min(22rem, calc(100vw - 16px)) !important;
        padding: 8px 10px !important;
        border: 1px solid #b2ccff !important;
        border-radius: 8px !important;
        background: #ffffff !important;
        box-shadow: 0 8px 24px rgba(16, 24, 40, .22) !important;
        color: #1849a9 !important;
        font: 650 13px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif !important;
        letter-spacing: normal !important;
        text-align: start !important;
        white-space: normal !important;
        overflow-wrap: anywhere !important;
        user-select: text !important;
      }
      #${LOANWORD_POPOVER_ID}[hidden] {
        display: none !important;
      }
    `;
    (document.head || document.documentElement).append(style);
  }

  removeStyle() {
    document.getElementById(LOANWORD_STYLE_ID)?.remove();
  }

  showToast(message, kind = "success", duration = 2600) {
    let toast = document.getElementById(LOANWORD_TOAST_ID);
    if (!toast) {
      toast = document.createElement("div");
      toast.id = LOANWORD_TOAST_ID;
      toast.setAttribute(TRANSLATION_UI_ATTRIBUTE, "");
      toast.setAttribute("role", "status");
      Object.assign(toast.style, {
        position: "fixed",
        zIndex: "2147483647",
        top: "70px",
        right: "18px",
        maxWidth: "360px",
        padding: "12px 16px",
        borderRadius: "10px",
        color: "#fff",
        font: "600 14px/1.45 system-ui, sans-serif",
        boxShadow: "0 8px 28px rgba(0, 0, 0, .24)",
        transition: "opacity .2s ease",
        pointerEvents: "none"
      });
      document.documentElement.append(toast);
    }
    toast.style.background = kind === "error" ? "#b42318" : "#175cd3";
    toast.style.opacity = "1";
    toast.lang = locale;
    toast.textContent = message;

    clearTimeout(toast.__jpLoanwordTimer);
    if (duration > 0) {
      toast.__jpLoanwordTimer = setTimeout(() => {
        toast.style.opacity = "0";
        setTimeout(() => toast.remove(), 220);
      }, duration);
    }
  }
}

class FuriganaController {
  constructor() {
    this.buildVersion = CONTENT_BUILD_VERSION;
    this.phase = "idle";
    this.count = 0;
    this.errorMessage = "";
    this.tokenizer = null;
    this.tokenizerPromise = null;
    this.observer = null;
    this.pendingRoots = new Set();
    this.pendingContextRefreshRoots = new Set();
    this.flushTimer = null;
    this.runId = 0;
  }

  getStatus() {
    if (this.phase === "enabled") {
      this.syncCount();
    }
    return {
      phase: this.phase,
      enabled: this.phase === "enabled",
      count: this.count,
      message: this.errorMessage
    };
  }

  async toggle() {
    if (this.phase === "enabled" || this.phase === "loading") {
      this.disable();
      return this.getStatus();
    }

    await this.enable();
    return this.getStatus();
  }

  async enable() {
    if (this.phase === "enabled" || this.phase === "loading") {
      return;
    }

    const currentRun = ++this.runId;
    this.phase = "loading";
    this.errorMessage = "";
    this.showToast(t("popup.status.loading"), "loading", 0);
    this.installStyle();

    try {
      const tokenizer = await this.getTokenizer();
      if (currentRun !== this.runId) {
        return;
      }

      this.count = 0;
      this.processRoot(document.body || document.documentElement, tokenizer);
      this.startObserver();
      this.phase = "enabled";
      this.showToast(t(this.count ? "popup.status.enabled" : "popup.status.enabledEmpty",
        { count: number(this.count) }), "success");
    } catch (error) {
      if (currentRun !== this.runId) {
        return;
      }
      this.phase = "error";
      this.tokenizerPromise = null;
      this.errorMessage = error instanceof Error ? error.message : String(error);
      this.removeStyle();
      this.showToast(t("popup.status.error", { message: t("error.generic") }), "error", 6000);
      console.error("[日语汉字 AI 读音助手]", error);
    }
  }

  disable() {
    this.runId += 1;
    this.observer?.disconnect();
    this.observer = null;
    this.pendingRoots.clear();
    this.pendingContextRefreshRoots.clear();
    if (this.flushTimer !== null) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }

    const changedParents = new Set();
    document.querySelectorAll(`ruby[${RUBY_ATTRIBUTE}]`).forEach((ruby) => {
      if (ruby.parentNode) {
        changedParents.add(ruby.parentNode);
      }
      ruby.replaceWith(document.createTextNode(ruby.dataset.jpOriginal || ruby.firstChild?.textContent || ""));
    });
    changedParents.forEach((parent) => parent.normalize());
    this.removeStyle();
    this.count = 0;
    this.phase = "idle";
    this.errorMessage = "";
    this.showToast(t("popup.status.idle"), "success");
  }

  getTokenizer() {
    if (this.tokenizer) {
      return Promise.resolve(this.tokenizer);
    }

    if (!this.tokenizerPromise) {
      const dictionaryPath = chrome.runtime.getURL("dict/");
      this.tokenizerPromise = new Promise((resolve, reject) => {
        kuromoji.builder({ dicPath: dictionaryPath }).build((error, tokenizer) => {
          if (error) {
            reject(error);
            return;
          }
          this.tokenizer = tokenizer;
          resolve(tokenizer);
        });
      });
    }

    return this.tokenizerPromise;
  }

  processRoot(root, tokenizer = this.tokenizer) {
    if (!root || !tokenizer) {
      return;
    }

    if (root.nodeType === Node.TEXT_NODE) {
      if (!this.isEligibleTextNode(root)) {
        return;
      }
      this.processTextNode(root, tokenizer, collectAdjacentInlineContext(root, new WeakMap()));
      return;
    }

    if (!(root instanceof Element || root instanceof Document || root instanceof DocumentFragment)) {
      return;
    }

    if (root instanceof Element && root.matches(SKIPPED_SELECTOR)) {
      return;
    }

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => this.isEligibleTextNode(node)
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_REJECT
    });
    const nodes = [];
    while (walker.nextNode()) {
      nodes.push(walker.currentNode);
    }
    const displayCache = new WeakMap();
    const jobs = nodes.map((node) => ({
      node,
      context: collectAdjacentInlineContext(node, displayCache)
    }));
    jobs.forEach(({ node, context }) => this.processTextNode(node, tokenizer, context));
  }

  isEligibleTextNode(node) {
    if (!node.nodeValue || !containsKanji(node.nodeValue)) {
      return false;
    }
    const parent = node.parentElement;
    return Boolean(
      parent
      && !parent.closest(SKIPPED_SELECTOR)
    );
  }

  processTextNode(node, tokenizer, context = {}) {
    if (!node.isConnected || !this.isEligibleTextNode(node)) {
      return;
    }

    const originalText = node.nodeValue;
    const segments = buildAnnotationSegments(originalText, tokenizer, context);
    if (!segments.some((segment) => segment.reading)) {
      return;
    }

    const useLayoutSafeRuby = isPageChromeElement(node.parentElement);
    const fragment = document.createDocumentFragment();
    let pendingPlainText = "";
    const flushPlainText = () => {
      if (!pendingPlainText) {
        return;
      }
      fragment.append(document.createTextNode(pendingPlainText));
      pendingPlainText = "";
    };
    for (const segment of segments) {
      if (!segment.reading) {
        pendingPlainText += segment.text;
        continue;
      }

      flushPlainText();
      const ruby = document.createElement("ruby");
      ruby.setAttribute(RUBY_ATTRIBUTE, "");
      if (useLayoutSafeRuby) {
        ruby.setAttribute(LAYOUT_SAFE_RUBY_ATTRIBUTE, "");
      }
      ruby.style.setProperty(
        "--jp-furigana-font-size",
        `${getFuriganaFontSize(segment.text, segment.reading).toFixed(4)}em`
      );
      if (verifiedPersonAnnotationSignatures.has(`${segment.text}\u0000${segment.reading}`)) {
        ruby.setAttribute(VERIFIED_PERSON_RUBY_ATTRIBUTE, "");
      }
      if (foreignPersonAnnotationSignatures.has(`${segment.text}\u0000${segment.reading}`)) {
        ruby.setAttribute(FOREIGN_PERSON_RUBY_ATTRIBUTE, "");
      }
      ruby.dataset.jpOriginal = segment.text;
      ruby.append(document.createTextNode(segment.text));
      const rt = document.createElement("rt");
      rt.textContent = segment.reading;
      ruby.append(rt);
      fragment.append(ruby);
      this.count += 1;
    }
    flushPlainText();
    node.replaceWith(fragment);
  }

  syncCount() {
    this.count = document.querySelectorAll(`ruby[${RUBY_ATTRIBUTE}]`).length;
  }

  refreshContextualRoot(root, tokenizer = this.tokenizer) {
    if (!root?.isConnected || !tokenizer || !(root instanceof Element)) {
      return;
    }

    const changedParents = new Set();
    root.querySelectorAll(`ruby[${RUBY_ATTRIBUTE}]`).forEach((ruby) => {
      const original = ruby.dataset.jpOriginal || ruby.firstChild?.textContent || "";
      if (!containsContextCandidate(original)) {
        return;
      }
      if (ruby.parentNode) {
        changedParents.add(ruby.parentNode);
      }
      ruby.replaceWith(document.createTextNode(original));
    });
    if (changedParents.size === 0) {
      return;
    }
    changedParents.forEach((parent) => parent.normalize());
    this.processRoot(root, tokenizer);
  }

  observeDocumentChanges() {
    this.observer?.observe(document.body || document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
      characterDataOldValue: true
    });
  }

  startObserver() {
    this.observer?.disconnect();
    this.onMutations = (mutations) => {
      const displayCache = new WeakMap();
      for (const mutation of mutations) {
        if (mutation.type === "characterData") {
          this.pendingRoots.add(mutation.target);
          const currentValue = mutation.target.nodeValue || "";
          const oldValue = mutation.oldValue || "";
          const directContextChange = containsContextMutation(currentValue)
            || containsContextMutation(oldValue);
          const personCharacterChange = FOREIGN_PERSON_CONTEXT_PATTERN.test(currentValue)
            || FOREIGN_PERSON_CONTEXT_PATTERN.test(oldValue);
          if (directContextChange || personCharacterChange) {
            const refreshRoot = getContextRefreshRoot(mutation.target, displayCache);
            if (
              refreshRoot
              && (
                directContextChange
                || contextualRootContainsForeignPerson(refreshRoot)
                || (FOREIGN_PERSON_CONTEXT_PATTERN.test(oldValue)
                  && Boolean(refreshRoot.querySelector(
                    `ruby[${RUBY_ATTRIBUTE}][${VERIFIED_PERSON_RUBY_ATTRIBUTE}]`
                  )))
              )
            ) {
              this.pendingContextRefreshRoots.add(refreshRoot);
            }
          }
          continue;
        }

        mutation.addedNodes.forEach((node) => this.pendingRoots.add(node));
        const directContextChange = mutationNodesContainContext(mutation.addedNodes)
          || mutationNodesContainContext(mutation.removedNodes);
        const personCharacterChange = mutationNodesContainForeignNameCharacter(mutation.addedNodes)
          || mutationNodesContainForeignNameCharacter(mutation.removedNodes);
        if (directContextChange || personCharacterChange) {
          const refreshRoot = getContextRefreshRoot(mutation.target, displayCache);
          if (
            refreshRoot
            && (
              directContextChange
              || contextualRootContainsForeignPerson(refreshRoot)
              || (mutationNodesContainForeignNameCharacter(mutation.removedNodes)
                && Boolean(refreshRoot.querySelector(
                  `ruby[${RUBY_ATTRIBUTE}][${VERIFIED_PERSON_RUBY_ATTRIBUTE}]`
                )))
            )
          ) {
            this.pendingContextRefreshRoots.add(refreshRoot);
          }
        }
      }
      this.scheduleFlush();
    };
    this.observer = new MutationObserver(this.onMutations);
    this.observeDocumentChanges();
  }

  // The other annotator can split and coalesce date/name text while replacing
  // ruby. Preserve queued site edits, then ignore just its synchronous writes.
  withoutOriginMutations(operation) {
    if (!this.observer || this.phase !== "enabled") return operation();
    const pending = this.observer.takeRecords();
    if (pending.length) this.onMutations(pending);
    this.observer.disconnect();
    try {
      return operation();
    } finally {
      this.observeDocumentChanges();
    }
  }

  scheduleFlush() {
    if (this.flushTimer !== null || this.phase !== "enabled") {
      return;
    }
    this.flushTimer = setTimeout(() => {
      this.flushTimer = null;
      const roots = Array.from(this.pendingRoots);
      const refreshRoots = Array.from(this.pendingContextRefreshRoots);
      this.pendingRoots.clear();
      this.pendingContextRefreshRoots.clear();
      this.observer?.disconnect();
      try {
        refreshRoots.forEach((root) => this.refreshContextualRoot(root));
        roots.forEach((root) => this.processRoot(root));
        this.syncCount();
      } finally {
        if (this.phase === "enabled") {
          this.observeDocumentChanges();
        }
      }
    }, 60);
  }

  installStyle() {
    if (document.getElementById(STYLE_ID)) {
      return;
    }
    const style = document.createElement("style");
    style.id = STYLE_ID;
    // Center wider readings as one annotation instead of distributing their
    // extra width between the base kanji (the default ruby-align behavior).
    style.textContent = `
      ruby[${RUBY_ATTRIBUTE}] {
        display: ruby !important;
        position: static !important;
        vertical-align: baseline !important;
        line-height: inherit !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 0 !important;
        background: transparent !important;
        font-family: inherit !important;
        font-size: inherit !important;
        font-style: inherit !important;
        font-weight: inherit !important;
        letter-spacing: inherit !important;
        word-spacing: inherit !important;
        white-space: normal !important;
        ruby-position: over !important;
        ruby-align: center !important;
        ruby-overhang: auto !important;
      }
      ruby[${RUBY_ATTRIBUTE}] > rt {
        display: ruby-text !important;
        position: static !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 0 !important;
        background: transparent !important;
        opacity: 1 !important;
        transform: none !important;
        font-size: var(--jp-furigana-font-size, 0.5em) !important;
        line-height: 1 !important;
        color: #b42318 !important;
        font-weight: 600 !important;
        letter-spacing: normal !important;
        word-spacing: normal !important;
        text-align: center !important;
        text-indent: 0 !important;
        white-space: nowrap !important;
        user-select: none !important;
      }
      ruby[${RUBY_ATTRIBUTE}][${LAYOUT_SAFE_RUBY_ATTRIBUTE}] {
        display: inline-block !important;
        position: relative !important;
        vertical-align: baseline !important;
        line-height: inherit !important;
        white-space: nowrap !important;
      }
      ruby[${RUBY_ATTRIBUTE}][${LAYOUT_SAFE_RUBY_ATTRIBUTE}] > rt {
        display: block !important;
        position: absolute !important;
        inset: auto auto calc(100% - 0.08em) 50% !important;
        inline-size: max-content !important;
        max-inline-size: none !important;
        transform: translateX(-50%) !important;
        pointer-events: none !important;
      }
    `;
    (document.head || document.documentElement).append(style);
  }

  removeStyle() {
    document.getElementById(STYLE_ID)?.remove();
  }

  showToast(message, kind = "success", duration = 2600) {
    let toast = document.getElementById(TOAST_ID);
    if (!toast) {
      toast = document.createElement("div");
      toast.id = TOAST_ID;
      toast.setAttribute(TRANSLATION_UI_ATTRIBUTE, "");
      toast.setAttribute("role", "status");
      Object.assign(toast.style, {
        position: "fixed",
        zIndex: "2147483647",
        top: "18px",
        right: "18px",
        maxWidth: "340px",
        padding: "12px 16px",
        borderRadius: "10px",
        color: "#fff",
        font: "600 14px/1.45 system-ui, sans-serif",
        boxShadow: "0 8px 28px rgba(0, 0, 0, .24)",
        transition: "opacity .2s ease",
        pointerEvents: "none"
      });
      document.documentElement.append(toast);
    }
    toast.style.background = kind === "error" ? "#b42318" : kind === "loading" ? "#344054" : "#067647";
    toast.style.opacity = "1";
    toast.lang = locale;
    toast.textContent = message;

    clearTimeout(toast.__jpFuriganaTimer);
    if (duration > 0) {
      toast.__jpFuriganaTimer = setTimeout(() => {
        toast.style.opacity = "0";
        setTimeout(() => toast.remove(), 220);
      }, duration);
    }
  }
}

if (globalThis[TRANSLATION_CONTROLLER_KEY]?.buildVersion !== CONTENT_BUILD_VERSION) {
  const selection = new SelectionTranslationController();
  globalThis[TRANSLATION_CONTROLLER_KEY] = selection;
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== "SET_UI_LANGUAGE") return false;
    locale = i18n.normalizeLocale(message.uiLanguage);
    selection.renderLabels();
    document.querySelectorAll("[data-jp-loanword-toggle]").forEach(toggle => {
      toggle.__jpRefreshLabel?.();
    });
    sendResponse({ ok: true });
    return false;
  });
}

if (globalThis[LOANWORD_CONTROLLER_KEY]?.buildVersion !== CONTENT_BUILD_VERSION) {
  const loanwordController = new LoanwordOriginController();
  globalThis[LOANWORD_CONTROLLER_KEY] = loanwordController;

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === "GET_LOANWORD_ORIGIN_STATUS") {
      sendResponse(loanwordController.getStatus());
      return false;
    }
    if (message?.type === "GET_LOANWORD_DETAILS") {
      sendResponse(loanwordController.getDetails());
      return false;
    }
    if (message?.type === "LOCATE_LOANWORD") {
      sendResponse({ ok: loanwordController.index.locate(message.index, message.revision) });
      return false;
    }
    if (message?.type === "SET_LOANWORD_PREFERENCES") {
      sendResponse(loanwordController.applyPreferences(message.preferences));
      return false;
    }
    if (message?.type === "TOGGLE_LOANWORD_ORIGINS") {
      loanwordController.toggle().then(sendResponse);
      return true;
    }
    if (message?.type === "ENABLE_LOANWORD_ORIGINS") {
      loanwordController.enable().then(sendResponse);
      return true;
    }
    if (message?.type === "REMOVE_LOANWORD_ORIGINS") {
      sendResponse(loanwordController.disable());
      return false;
    }
    return false;
  });
}

const loanwordOnlyBootstrap = globalThis.__JP_LOANWORD_ONLY_BOOTSTRAP__ === true;
delete globalThis.__JP_LOANWORD_ONLY_BOOTSTRAP__;

if (globalThis[CONTROLLER_KEY]?.buildVersion !== CONTENT_BUILD_VERSION) {
  const controller = new FuriganaController();
  globalThis[CONTROLLER_KEY] = controller;

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === "GET_FURIGANA_STATUS") {
      sendResponse(controller.getStatus());
      return false;
    }
    if (message?.type === "TOGGLE_FURIGANA") {
      controller.toggle().then(sendResponse);
      return true;
    }
    return false;
  });

  if (!loanwordOnlyBootstrap) {
    void controller.enable();
  }
}
