"""Exercise the built popup with an isolated, in-memory tab and no network."""
import json
from pathlib import Path

from playwright.sync_api import sync_playwright


DIST = Path(__file__).resolve().parents[1] / "dist"
MOCK = """
window.fixture = {
  enabled: false, revision: 0, preferences: {large: false, brands: true, components: true, abbreviations: true},
  items: [
    {surface: "スマホ", annotation: "smartphone", expansion: "スマートフォン", kind: "abbreviation", inArticle: false},
    {surface: "キャリア", annotation: "career", kind: "contextual"},
    {surface: "ワークショップ", annotation: "workshop".repeat(9), kind: "lexical", folded: true},
    {surface: "レゴ", annotation: "LEGO", kind: "brand"},
    {surface: "キャリアデザイン", annotation: "career + design", kind: "components", listOnly: true},
    {surface: "<mark>フガフガ</mark>", annotation: "", kind: "unknown"}
  ]
};
function snapshot() {
  const {enabled, preferences, revision} = fixture;
  const items = fixture.items.filter(i => (preferences.brands || i.kind !== "brand") &&
    (preferences.components || i.kind !== "components") &&
    (preferences.abbreviations || i.kind !== "abbreviation")).map((i, index) => ({inArticle: true, ...i, index}));
  const shown = items.filter(i => i.annotation && !i.listOnly);
  const article = shown.filter(i => i.inArticle);
  return structuredClone({enabled, preferences, revision, items, count: shown.length,
    articleCount: article.length, uniqueCount: new Set(article.map(i => i.surface)).size,
    outsideCount: shown.length - article.length, foldedCount: shown.filter(i => i.folded).length,
    listOnlyCount: items.filter(i => i.listOnly).length});
}
window.chrome = {
  runtime: {
    getManifest: () => ({version: "__VERSION__"}),
    sendMessage: async m => ({ok: true, settings: {uiLanguage: m.settings?.uiLanguage || "zh-CN"}})
  },
  tabs: {
    query: async () => [{id: 7, url: "https://example.test/"}],
    sendMessage: async (id, m) => {
      if (id !== 7) throw new Error("Wrong tab");
      switch (m.type) {
        case "GET_FURIGANA_STATUS": return {phase: "enabled", count: 84};
        case "TOGGLE_LOANWORD_ORIGINS":
          fixture.enabled = !fixture.enabled;
          fixture.revision++;
          break;
        case "GET_LOANWORD_ORIGIN_STATUS": break;
        case "GET_LOANWORD_DETAILS": return snapshot();
        case "SET_LOANWORD_PREFERENCES":
          fixture.preferences = structuredClone(m.preferences);
          fixture.revision++;
          return snapshot();
        case "LOCATE_LOANWORD":
          if (fixture.invalidateNext) { fixture.invalidateNext = false; fixture.revision++; }
          if (fixture.revision !== m.revision || !snapshot().items[m.index]) return {ok: false};
          fixture.located = m.index;
          return {ok: true};
        default: throw new Error(m.type);
      }
      return {phase: fixture.enabled ? "enabled" : "idle", enabled: fixture.enabled,
              count: fixture.enabled ? snapshot().count : 0, revision: fixture.revision};
    }
  }
};
"""


def main():
    version = json.loads((DIST / "manifest.json").read_text(encoding="utf-8"))["version"]
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 330, "height": 600})
        page.set_default_timeout(5500)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        page.route("**/*", lambda route: route.continue_() if route.request.url.startswith("file:") else route.abort())
        page.add_init_script(MOCK.replace("__VERSION__", version))
        page.goto((DIST / "popup.html").as_uri())
        panel = page.locator("#loanword-details")
        rows = page.locator("#loanword-list button")
        toggle = page.locator("#toggle-loanword-origins")
        assert panel.is_hidden()
        toggle.click()
        panel.wait_for()
        assert rows.count() == 6 and rows.first.get_attribute("data-index") == "1"
        assert rows.nth(1).locator("span").nth(1).inner_text() == "workshop" * 9
        assert not page.locator("#loanword-list mark").count()
        for locale, title in [("zh-CN", "本页词表"), ("ko", "이 페이지의 단어"),
                              ("ja", "このページの語句"), ("en", "Words on this page")]:
            page.locator("#ui-language").select_option(locale)
            page.wait_for_function("() => !document.querySelector('#ui-language').disabled")
            assert panel.locator("summary").inner_text() == title
            hint = rows.filter(has_text="スマホ").locator("small").inner_text()
            assert "スマートフォン" in hint and "{full}" not in hint
            assert page.locator("#loanword-abbreviations").is_checked()
            assert [s.split()[-1] for s in panel.locator("[data-metric]").all_text_contents()] == [
                "3", "3", "1", "1", "1"
            ]
            assert page.evaluate("""() => [...document.querySelectorAll(
              'body, main, #loanword-details, #loanword-list, .word-navigation, #loanword-list button'
            )].every(el => el.scrollWidth <= el.clientWidth + 1)"""), locale

        def locate(selector, index):
            page.locator(selector).click()
            assert page.evaluate("fixture.located") == index
            assert panel.locator('[aria-current="location"]').get_attribute("data-index") == str(index)

        locate("#loanword-next", 1)
        locate("#loanword-prev", 0)
        locate('#loanword-list button[data-index="2"]', 2)
        page.locator("#loanword-unknown-only").check()
        assert rows.count() == 1 and rows.first.get_attribute("data-kind") == "unknown"
        locate("#loanword-next", 5)
        page.locator("#loanword-unknown-only").uncheck()
        for control in ["large", "brands", "components", "abbreviations"]:
            page.locator("#loanword-" + control).click()
        assert page.evaluate("fixture.preferences") == {"large": True, "brands": False, "components": False, "abbreviations": False}
        assert rows.count() == 3
        assert rows.filter(has_text="スマホ").count() == 0
        page.locator("#loanword-abbreviations").check()
        assert rows.count() == 4
        page.evaluate("fixture.items.push({...fixture.items[1]}); fixture.revision++")
        page.wait_for_function("() => document.querySelectorAll('#loanword-list button').length === 5")
        assert panel.locator('[data-metric="article"]').inner_text().endswith("3")
        assert panel.locator('[data-metric="unique"]').inner_text().endswith("2")
        page.evaluate("fixture.invalidateNext = true")
        page.locator("#loanword-next").click()
        page.locator("#loanword-feedback").wait_for()
        locate("#loanword-next", 1)
        assert page.locator("#loanword-feedback").is_hidden()
        toggle.click()
        assert panel.is_hidden() and rows.count() == 0
        assert not errors, errors
        browser.close()
        print("Loanword popup checks passed (4 languages).")


if __name__ == "__main__":
    main()
