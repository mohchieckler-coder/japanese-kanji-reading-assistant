// The DOM stays in the content script. The popup gets only the selected
// katakana spellings and their local annotations, never surrounding text.
const WORD = /[ァ-ヺーヽヾｦ-ﾟ・･－\u3099\u309a]/u;
const SKIP_TEXT = "script,style,template,noscript,rt,rp,svg,math,textarea,select,button,pre,code," +
  "[hidden],[aria-hidden=true],[contenteditable]:not([contenteditable=false])," +
  "[data-jp-translation-ui],[data-jp-translation-controller]";
export const HEADING = "h1,h2,h3,h4,h5,h6,[role=heading]";
const INLINE = new Set(["SPAN", "B", "I", "EM", "STRONG", "SMALL", "MARK", "U", "S", "ABBR"]);

export function plainReadingText(element, limit = 4096) {
  if (!element) return "";
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (node.nodeType === Node.TEXT_NODE) return NodeFilter.FILTER_ACCEPT;
      return node.matches(SKIP_TEXT) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
    }
  });
  let value = "";
  while (value.length < limit && walker.nextNode()) {
    value += walker.currentNode.data.slice(0, limit - value.length);
  }
  return value;
}

// Do not join across a link, a line break, a skipped element or a block.
function touches(left, right, boundary, skipped) {
  let item = left;
  for (let i = 0; item && item !== boundary && i < 32; i++) {
    if (!item.nextSibling) {
      item = item.parentElement;
      if (!item || (item !== boundary && !INLINE.has(item.tagName))) return false;
      continue;
    }
    item = item.nextSibling;
    while (item.nodeType === Node.ELEMENT_NODE) {
      if (!INLINE.has(item.tagName) || item.matches(skipped) ||
          !["inline", "contents"].includes(getComputedStyle(item).display)) return false;
      if (!item.firstChild) return false;
      item = item.firstChild;
    }
    if (item === right) return true;
    if (item.nodeType === Node.TEXT_NODE && item.length) return false;
  }
  return false;
}

export function groupAdjacentKana(nodes, boundaryFor, skipped) {
  const groups = [];
  for (const node of nodes) {
    const group = groups.at(-1);
    const previous = group?.nodes.at(-1);
    if (previous && WORD.test(previous.data.at(-1)) && WORD.test(node.data[0]) &&
        group.nodes.length < 32 && boundaryFor(previous) === boundaryFor(node) &&
        touches(previous, node, boundaryFor(node), skipped)) {
      group.nodes.push(node);
      group.text += node.data;
    } else {
      groups.push({ nodes: [node], text: node.data });
    }
  }
  return groups;
}

// Snapshot before creating ruby. Neither rt labels nor a neighbouring article
// are allowed to supply evidence for an interpretation.
export function articleFacts(article) {
  if (!article) return { title: "", hasDanishHygge: false };
  const title = plainReadingText(article.querySelector("h1, [role=heading][aria-level='1']"), 320);
  const hasDanishHygge = /デンマーク語[^。！？\n]{0,48}ヒュッゲ\s*[（(]\s*hygge\s*[)）]/iu.test(
    plainReadingText(article, 65536)
  );
  return { title, hasDanishHygge };
}

function crossesLine(node, start, end) {
  const range = document.createRange();
  range.setStart(node, start);
  range.setEnd(node, end);
  const rects = [...range.getClientRects()].filter(rect => rect.width);
  return rects.some(rect => Math.abs(rect.top - rects[0].top) > 3);
}

// Label the longest safe fragment once, without moving an inline element or
// cloning its listeners. Retain the full spelling in the index. Multi-line
// headings and very short fragments are explained in the list only.
export function projectOrigins(group, matches) {
  const { text, nodes } = group;
  let offset = 0;
  const parts = nodes.map(node => {
    const start = offset;
    offset += node.length;
    return { node, start, end: offset, entries: [] };
  });
  const entries = [...matches];
  let cursor = 0;
  for (const run of text.matchAll(/[ァ-ヺーヽヾｦ-ﾟ\u3099\u309a]{2,}/gu)) {
    while (cursor < matches.length && matches[cursor].end <= run.index) cursor++;
    if (matches[cursor]?.start < run.index + run[0].length || run[0].length > 96) continue;
    entries.push({ start: run.index, end: run.index + run[0].length, surface: run[0], kind: "unknown" });
  }
  for (const match of entries.sort((a, b) => a.start - b.start)) {
    let best;
    for (const part of parts) {
      const start = Math.max(match.start, part.start) - part.start;
      const end = Math.min(match.end, part.end) - part.start;
      if (end > start && (!best || end - start > best.end - best.start)) best = { part, start, end };
    }
    if (!best) continue;
    const { part, start, end } = best;
    const annotation = match.display || match.annotation || match.origin || "";
    const split = end - start !== match.end - match.start;
    const listOnly = !!annotation && (
      (split && (end - start < 2 || part.node.parentElement.closest(HEADING))) ||
      (part.node.parentElement.closest(HEADING) && crossesLine(part.node, start, end))
    );
    part.entries.push({ match, start, end, annotation, listOnly: Boolean(listOnly) });
  }
  return parts;
}

export class OriginIndex {
  constructor() {
    this.preferences = { large: false, brands: true, components: true, abbreviations: true };
    this.revision = 0;
    this.rows = new WeakMap();
    this.targets = [];
  }

  invalidate() {
    this.revision++;
    this.targets = [];
  }

  remember(node, entry, offset) {
    const { match, annotation, listOnly, start, end } = entry;
    const data = {
      surface: match.surface, annotation, listOnly,
      ...(match.expansion ? { expansion: match.expansion } : {}),
      folded: node.dataset?.jpLoanwordCollapsible === "true",
      kind: match.entityKind ? "proper" : (match.kind || "lexical")
    };
    if (!this.rows.has(node)) this.rows.set(node, []);
    this.rows.get(node).push({ data, offset, length: end - start });
  }

  render({ node, entries }, createRuby) {
    this.rows.delete(node);
    if (!entries.length || !node.isConnected) return;
    const fragment = document.createDocumentFragment();
    let cursor = 0;
    const deferred = [];
    const plain = end => {
      if (end === cursor) return;
      const text = document.createTextNode(node.data.slice(cursor, end));
      for (const item of deferred) this.remember(text, item, item.start - cursor);
      deferred.length = 0;
      fragment.append(text);
    };
    for (const entry of entries) {
      if (!entry.annotation || entry.listOnly) {
        deferred.push(entry);
        continue;
      }
      plain(entry.start);
      const surface = node.data.slice(entry.start, entry.end);
      const ruby = createRuby(surface, entry.annotation, entry.match);
      if (surface !== entry.match.surface) ruby.dataset.jpFullSurface = entry.match.surface;
      ruby.dataset.jpOriginKind = entry.match.entityKind ? "proper" : (entry.match.kind || "lexical");
      this.remember(ruby, entry, 0);
      fragment.append(ruby);
      cursor = entry.end;
    }
    if (!cursor) {
      for (const item of deferred) this.remember(node, item, item.start);
      return;
    }
    plain(node.length);
    node.replaceWith(fragment);
  }

  snapshot(root, enabled, isHidden) {
    const items = [];
    const targets = [];
    const area = document.querySelector("article") ? "article" :
      (document.querySelector("main,[role=main]") ? "main,[role=main]" : null);
    if (enabled) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const records = this.rows.get(node);
        if (!records) continue;
        const parent = node.parentElement;
        if (!parent || isHidden(parent)) continue;
        const inArticle = !area || Boolean(parent.closest(area));
        for (const { data, offset, length } of records) {
          items.push({ ...data, index: items.length, inArticle });
          targets.push({ node, offset, length });
        }
      }
    }
    this.targets = targets;
    const shown = items.filter(i => i.annotation && !i.listOnly);
    const article = shown.filter(i => i.inArticle);
    return {
      enabled, count: shown.length, revision: this.revision,
      articleCount: article.length, outsideCount: shown.length - article.length,
      uniqueCount: new Set(article.map(i => i.surface)).size,
      foldedCount: shown.filter(i => i.folded).length,
      listOnlyCount: items.filter(i => i.listOnly).length,
      preferences: { ...this.preferences }, items
    };
  }

  locate(index, revision) {
    if (revision !== this.revision || !Number.isSafeInteger(index)) return false;
    const target = this.targets[index];
    if (!target?.node.isConnected) return false;
    const { node, offset, length } = target;
    const element = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
    const range = document.createRange();
    if (node.nodeType === Node.TEXT_NODE) {
      if (offset + length > node.length) return false;
      range.setStart(node, offset);
      range.setEnd(node, offset + length);
    } else {
      range.selectNode(node);
    }
    const box = range.getBoundingClientRect();
    if (!box.height) return false;
    element.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    const rect = range.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > innerHeight) window.scrollBy(0, rect.top - innerHeight / 2);
    if (globalThis.CSS?.highlights && typeof Highlight === "function") {
      const mark = new Highlight(range);
      CSS.highlights.set("jp-origin-focus", mark);
      setTimeout(() => {
        if (CSS.highlights.get("jp-origin-focus") === mark) CSS.highlights.delete("jp-origin-focus");
      }, 2600);
    } else {
      element.animate([{ backgroundColor: "#ffdc77" }, { backgroundColor: "transparent" }], 2300);
    }
    return true;
  }
}
