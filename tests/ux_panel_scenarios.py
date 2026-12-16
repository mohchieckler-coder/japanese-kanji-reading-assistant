"""Replay ten options-page tasks against the existing dist/ with no network.

Run python tests/ux_panel_scenarios.py before or after. The two stages use
identical expectations. The before run records regressions without failing CI.
"""

import argparse
import json
from pathlib import Path

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
PANEL = (ROOT / "dist" / "options.html").as_uri()
SCENARIOS = ("C01", "C02", "C03", "C04", "C05", "C06", "C07", "E04", "K04", "K09")
LOCALES = {
    # UI language, saved target, draft target, localized saved and draft labels
    "C": ("zh-CN", "zh-CN", "zh-TW", "简体中文", "繁体中文"),
    "E": ("en", "en", "de", "English", "German"),
    "K": ("ko", "en", "ko", "영어", "한국어"),
}

# Model the same callback protocol used by tests/e2e_extension.py. Each
# scenario uses its own in-memory dashboard. Never log messages or key values.
MOCK = """
(({uiLanguage, targetLanguage}) => {
  const usage = {inputTokens: 12, outputTokens: 6, totalTokens: 18};
  const timestamp = '2026-08-20T03:00:00.000Z';
  const settings = {
    baseUrl: 'http://127.0.0.1:18900/v1', model: 'initial-model',
    uiLanguage, targetLanguage, hasApiKey: true, apiKeyHint: ''
  };
  const data = {
    settings,
    history: [
      {id: 'h1', sourceText: '天気', translatedText: 'Weather', pageTitle: 'Morning News',
       timestamp, targetLanguage: 'en', usage},
      {id: 'h2', sourceText: '桜', translatedText: '벚꽃', pageTitle: '春の花',
       timestamp, targetLanguage: 'ko', usage}
    ],
    usageRecords: [{id: 'u1', timestamp, operation: 'translation', usage}],
    summary: {requestCount: 1, ...usage}
  };
  window.panelFixture = {data, testTarget: null};
  window.confirm = () => true;
  const grant = (_, callback) => setTimeout(() => callback(true), 0);
  window.chrome = {
    permissions: {contains: grant, request: grant, remove: grant},
    runtime: {sendMessage(message, callback) {
      const reply = result => {
        const snapshot = structuredClone({ok: true, ...result});
        setTimeout(() => callback(snapshot), 0);
      };
      const patch = message.settings || {};
      switch (message.type) {
        case 'GET_TRANSLATION_DASHBOARD': break;
        case 'SAVE_TRANSLATION_SETTINGS':
          for (const field of ['baseUrl', 'model', 'uiLanguage', 'targetLanguage']) {
            if (field in patch) settings[field] = patch[field];
          }
          break;
        case 'TEST_TRANSLATION_CONNECTION': {
          const testTarget = patch.targetLanguage ?? settings.targetLanguage;
          window.panelFixture.testTarget = testTarget;
          const testUsage = {inputTokens: 2, outputTokens: 1, totalTokens: 3};
          data.usageRecords.unshift({id: 'u2', timestamp, operation: 'connection-test',
            targetLanguage: testTarget, usage: testUsage});
          data.summary.requestCount++;
          for (const [field, n] of Object.entries(testUsage)) data.summary[field] += n;
          return reply({translation: 'Hello', targetLanguage: testTarget,
            usage: testUsage, usageSaved: true, model: patch.model});
        }
        case 'DELETE_TRANSLATION_HISTORY_ITEM':
          data.history = data.history.filter(row => row.id !== message.id);
          break;
        case 'CLEAR_TRANSLATION_HISTORY':
          data.history = [];
          break;
        case 'CLEAR_TOKEN_USAGE':
          data.usageRecords = [];
          data.summary = {requestCount: 0, inputTokens: 0, outputTokens: 0, totalTokens: 0};
          break;
        default: return reply({ok: false, error: 'Unsupported mock operation'});
      }
      reply({...data, usageSummary: data.summary});
    }}
  };
})(__SETTINGS__);
"""


def visit(page, section):
    page.locator(f'[data-section="{section}"]').click(timeout=3000)
    page.locator(f"#section-{section}").wait_for(state="visible", timeout=3000)


def perform(page, task, expected, actual):
    locale, saved, draft, active_label, pending_label = LOCALES[task[0]]
    settings = {"uiLanguage": locale, "targetLanguage": saved}
    page.add_init_script(MOCK.replace("__SETTINGS__", json.dumps(settings)))
    page.goto(PANEL, timeout=5000)
    page.locator("#section-api").wait_for(state="visible", timeout=3000)
    expected["interface"] = locale
    actual["interface"] = page.locator("html").get_attribute("lang")

    if task in ("C06", "C07"):
        visit(page, "history")
        rows = page.locator("#history-list .history-item")
        if task == "C06":
            expected["matched_titles"] = ["Morning News"]
            page.locator("#history-search").fill("mOrNinG NeWs")
            actual["matched_titles"] = rows.locator(".history-meta > :first-child").all_inner_texts()
        else:
            expected["localized_targets"] = ["英语", "韩语"]
            actual["localized_targets"] = [
                name if name in row else None
                for name, row in zip(expected["localized_targets"], rows.all_inner_texts())
            ]
        return

    visit(page, "language")
    page.locator("#target-language").select_option(draft)
    expected.update(saved=saved, selected=draft, active=active_label, pending=pending_label)
    visit(page, "api")
    page.locator("#base-url").fill("http://127.0.0.1:18901/v1")
    page.locator("#model").fill("draft-model")
    page.locator("#api-key").fill("local-fixture-only")
    save_api = task in ("C01", "E04", "K04")
    if save_api:
        expected["model_saved"] = True
        action = "#save-api"
    elif task in ("C02", "K09"):
        expected["test_target"] = saved
        action = "#test-connection"
    elif task in ("C03", "C04"):
        visit(page, "history")
        expected["history_remaining"] = 1 if task == "C03" else 0
        action = "[data-history-id='h1']" if task == "C03" else "#clear-history"
    else:
        visit(page, "usage")
        action = "#clear-usage"

    page.locator(action).click(timeout=3000)
    page.locator("#toast-region .toast").first.wait_for(state="visible", timeout=3000)
    expected["operation_ok"] = True
    actual["operation_ok"] = page.locator("#toast-region .is-error").count() == 0
    if task in ("C03", "C04"):
        actual["history_remaining"] = page.locator("#history-list .history-item").count()
    if task in ("C05", "K09"):
        visit(page, "usage")
        expected.update(requests="2" if task == "K09" else "0", tokens="21" if task == "K09" else "0")
        actual.update(requests=page.locator("#metric-requests").inner_text(),
                      tokens=page.locator("#metric-total").inner_text())
    if task in ("C02", "K09"):
        actual["test_target"] = page.evaluate("window.panelFixture.testTarget")
    if save_api:
        actual["model_saved"] = page.evaluate("panelFixture.data.settings.model === 'draft-model'")
    else:
        visit(page, "api")
        expected.update(url_draft=True, model_draft=True, secret_draft_retained=True)
        actual.update(
            url_draft=page.locator("#base-url").input_value() == "http://127.0.0.1:18901/v1",
            model_draft=page.locator("#model").input_value() == "draft-model",
            secret_draft_retained=page.evaluate(
                "document.querySelector('#api-key').value === 'local-fixture-only'"
            ),
        )

    visit(page, "language")
    actual.update(
        saved=page.evaluate("panelFixture.data.settings.targetLanguage"),
        selected=page.locator("#target-language").input_value(),
        active=page.locator("#language-preview-value").inner_text(),
        pending=page.locator("#language-pending-value").inner_text()
        if page.locator("#language-pending").is_visible() else None,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage", choices=("before", "after"))
    stage = parser.parse_args().stage
    output = ROOT / "artifacts" / "ux-review" / stage / "panel.json"
    results = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        for task in SCENARIOS:
            expected, actual = {}, {}
            context = browser.new_context(viewport={"width": 1440, "height": 960})
            try:
                context.route("http*://**", lambda route: route.abort("blockedbyclient"))
                perform(context.new_page(), task, expected, actual)
            except Exception as exc:
                # A browser call log may contain form input. Only report its class.
                actual["error"] = type(exc).__name__
            finally:
                context.close()
            passed = actual == expected
            print(task, "PASS" if passed else "FAIL", flush=True)
            results.append(dict(id=task, passed=passed, expected=expected, actual=actual))
        browser.close()
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{sum(item['passed'] for item in results)}/{len(results)} passed. {output}")
    if stage == "after" and not all(item["passed"] for item in results):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
