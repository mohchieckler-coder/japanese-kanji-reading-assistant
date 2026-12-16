"""Local Chromium replay of reading, selection and localized copy tasks.

Run python tests/ux_reading_scenarios.py before or after against an existing
dist/. Every request is served from a fixture or rejected by the route handler.
"""

import argparse
import json
import re
from pathlib import Path

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
ORIGIN = "http://127.0.0.1:18972/"
TASKS = ("E01", "E02", "E03", "E05", "E06", "E07", "E08", "E09", "E10",
         "C08", "C09", "C10", "K01", "K02", "K03", "K05", "K06", "K07", "K08", "K10")
SENTENCE = "明日、東京では桜が咲くでしょう。"
SAMPLES = {
    "E03": "春です。風が吹いています。",
    "C09": "日本語を勉強します。",
    "C10": "ひらがなとカタカナだけです。",
    "K02": "天気",
    "K07": "クーデター",
    "K08": "金大中、朴槿恵",
}
TRANSLATIONS = {
    "en": "Cherry blossoms are expected to bloom in Tokyo tomorrow.",
    "ko": "내일 도쿄에서는 벚꽃이 필 것으로 보입니다.",
    "fr": "Les cerisiers devraient fleurir demain à Tokyo.",
    "zh-CN": "我学习日语。",
}
HTML = """<!doctype html><html lang="ja"><meta charset="utf-8">
<title>日本語の読解</title><style>
body {margin:0; background:#f6f8fb; color:#1b3044; font:18px "Yu Gothic",sans-serif}
main {width:640px;margin:54px auto 0;text-align:center}
header {font:600 13px/24px "Yu Gothic",sans-serif;letter-spacing:.14em;
  color:#527187;border-bottom:1px solid #d0dce5;padding-bottom:17px}
#sample {margin:40px auto 0;font:600 26px/1.8 "Yu Mincho","Yu Gothic",serif;
  overflow-wrap:anywhere}
::selection {color:#173c6d;background:#d9eaff}
</style><body><main><header>にほんご　｜　よみもの</header><p id="sample"></p></main></body></html>"""

MOCK = """(({locale, target, translation, readings}) => {
  const fixture = window.fixture = {
    requests: [], listeners: [], opened: false,
    response: {ok: true, translation, targetLanguage: target,
      usage: {inputTokens: 12, outputTokens: 6, totalTokens: 18}}
  };
  const settings = {uiLanguage: locale, targetLanguage: target,
    hasApiKey: false, model: 'example-model', baseUrl: 'http://127.0.0.1:18900/v1'};
  window.__JP_UI_LANGUAGE__ = locale;
  window.__JP_LOANWORD_ONLY_BOOTSTRAP__ = !readings;
  window.chrome = {
    tabs: {query: async () => []},
    runtime: {
      getURL: path => location.origin + '/' + path,
      getManifest: () => ({version: '__VERSION__'}),
      onMessage: {addListener: listener => fixture.listeners.push(listener)},
      sendMessage: (message, callback) => {
        let result;
        if (message.type === 'TRANSLATE_TEXT') {
          fixture.requests.push(message.text);
          result = {...fixture.response, selectionType: message.selectionType};
          if (fixture.holdNext) {
            fixture.holdNext = false;
            fixture.release = () => callback(result);
            return;
          }
        } else if (message.type === 'OPEN_TRANSLATION_OPTIONS') {
          fixture.opened = true;
          result = {ok: true, opened: true};
        } else if (['GET_TRANSLATION_DASHBOARD', 'SAVE_TRANSLATION_SETTINGS'].includes(message.type)) {
          if (message.settings?.uiLanguage) settings.uiLanguage = message.settings.uiLanguage;
          result = {ok: true, settings: {...settings}, history: [], usageRecords: []};
        } else {
          result = {ok: false, error: 'Unexpected mock operation'};
        }
        if (!callback) return Promise.resolve(result);
        setTimeout(() => callback(result), 0);
      }
    }
  };
})(__CONFIG__);"""


def local_resource(route, request):
    if request.url == ORIGIN:
        route.fulfill(status=200, content_type="text/html; charset=utf-8", body=HTML)
        return
    if request.url.startswith(ORIGIN):
        name = request.url[len(ORIGIN):]
        mime = {
            "options.html": "text/html", "popup.html": "text/html",
            "options.js": "text/javascript", "popup.js": "text/javascript",
            "content.js": "text/javascript", "options-i18n.js": "text/javascript",
            "popup.css": "text/css", "options.css": "text/css", "icons/icon-48.png": "image/png",
        }.get(name)
        if re.fullmatch(r"dict/[a-zA-Z0-9_.-]+\.gz", name):
            mime = "application/gzip"
        if mime and (DIST / name).is_file():
            route.fulfill(status=200, path=str(DIST / name), content_type=mime)
            return
    route.abort("blockedbyclient")


def check_copy(page, task):
    page.goto(ORIGIN + "options.html")
    page.locator("#section-api").wait_for(state="visible", timeout=3000)
    if task == "K01":
        page.locator("#ui-language").select_option("ko")
        toast = page.locator("#toast-region .toast").first.inner_text(timeout=3000)
        return {"natural_korean": True}, {"natural_korean": "한국어로" in toast and "(으)로" not in toast}, toast
    description = page.locator('[data-i18n="api.description"]').inner_text()
    expected = {"test_text_disclosed": True}
    actual = {"test_text_disclosed": "こんにちは" in description}
    if task == "E09":
        expected["token_cost_disclosed"] = True
        actual["token_cost_disclosed"] = "token" in description.lower()
    else:
        page.goto(ORIGIN + "popup.html")
        page.wait_for_function("!document.querySelector('#ui-language').disabled", timeout=3000)
        privacy = page.locator('[data-i18n="popup.privacy"]').inner_text()
        expected["popup_test_text_disclosed"] = True
        actual["popup_test_text_disclosed"] = "こんにちは" in privacy
        description += " / " + privacy
    return expected, actual, description


def select_text(page, replacement=None):
    page.evaluate("""replacement => {
      const node = document.getElementById('sample');
      if (replacement !== null) node.textContent = replacement;
      fixture.previous = ctrl.lastSelection;
      const range = document.createRange();
      range.selectNodeContents(node);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      node.dispatchEvent(new MouseEvent('mouseup', {bubbles: true}));
    }""", replacement)
    page.wait_for_function(
        "ctrl.lastSelection !== fixture.previous && !ctrl.actionButton.hidden", timeout=2500
    )
    return page.evaluate("ctrl.actionButton.textContent")


def card_state(page):
    page.wait_for_function(
        "!ctrl.card.hidden && (!ctrl.translation.hidden || ctrl.status.classList.contains('error'))",
        timeout=3000,
    )
    return page.evaluate("""() => ({
      target: ctrl.targetValue.textContent, copy: ctrl.copyButton.textContent,
      translated: ctrl.translation.hidden ? '' : ctrl.translation.textContent,
      usage: ctrl.usage.textContent, error: ctrl.status.hidden ? '' : ctrl.status.textContent,
      settings: ctrl.optionsButton.hidden ? '' : ctrl.optionsButton.textContent,
      retry: !ctrl.retryButton.hidden && !ctrl.retryButton.disabled,
      text: ctrl.card.innerText, requests: fixture.requests.length
    })""")


def translate(page, replacement=None):
    label = select_text(page, replacement)
    page.evaluate("ctrl.actionButton.click()")
    return label, card_state(page)


def local_reading(page, task):
    if task == "K07":
        page.evaluate("""() => new Promise((resolve, reject) => {
          setTimeout(() => reject(new Error('No loanword response')), 5000);
          for (const handle of fixture.listeners) {
            handle({type:'ENABLE_LOANWORD_ORIGINS'}, {}, resolve);
          }
        })""")
        toggle = page.locator("#sample [data-jp-loanword-toggle]")
        toggle.wait_for(state="visible", timeout=3000)
        toggle.focus()
        toggle.press("Enter")
        label = toggle.get_attribute("aria-label")
        expanded = toggle.get_attribute("aria-expanded") == "true"
        visible = page.locator("#jp-loanword-origin-popover").is_visible()
        toggle.press("Escape")
        expected = dict(visible=True, expanded=True, closed=True, korean_label=True)
        actual = dict(visible=visible, expanded=expanded, closed=toggle.get_attribute("aria-expanded") == "false",
                      korean_label="원어" in label)
        return expected, actual, label
    ruby = page.eval_on_selector_all("#sample ruby[data-jp-furigana]",
        "nodes => nodes.map(r => [r.dataset.jpOriginal, r.querySelector('rt').textContent])")
    if task == "C10":
        msg = page.locator("#jp-furigana-ai-toast").inner_text(timeout=1500)
        return {"count": 0, "empty_notice": True}, {"count": len(ruby), "empty_notice": "暂未发现" in msg}, msg
    if task == "C09":
        translate(page)
        return ({"ruby": True, "source": SAMPLES[task]},
                {"ruby": bool(ruby), "source": page.evaluate("fixture.requests[0]")}, "")
    return {"readings": [["金大中", "キム・デジュン"], ["朴槿恵", "パク・クネ"]]}, {"readings": ruby}, ""


def check_errors(page, task):
    code = {"E06": "AUTHENTICATION_FAILED", "E07": "RATE_LIMITED"}.get(task, "API_KEY_MISSING")
    page.evaluate("code => {fixture.response = {ok:false, code, error:'Mock failure'}}", code)
    _, card = translate(page)
    msg = card["error"]
    # Even the original Chinese messages contain the Latin words "API Key".
    english_hint = "api key" in msg.lower() and not re.search("[一-鿿가-힣ぁ-ヿ]", msg)
    if task == "E07":
        expected_msg = page.evaluate("JP_TRANSLATION_I18N.translate('en','error.RATE_LIMITED')")
        return {"rate_limit_message": True}, {"rate_limit_message": expected_msg in msg}, msg
    if task == "E06":
        if card["retry"]:
            page.evaluate("""() => {
              fixture.response = {ok:true, translation:'Retried', targetLanguage:'en'};
              ctrl.retryButton.click();
            }""")
        retry = card_state(page)
        return (dict(english_key_hint=True, recovered=True, requests=2),
                dict(english_key_hint=english_hint, recovered=retry["translated"] == "Retried",
                     requests=retry["requests"]), msg)
    if card["settings"]:
        page.evaluate("ctrl.optionsButton.click()")
    korean = task == "K05"
    expected = dict(message=True, action="번역 설정 열기" if korean else "Open settings", opened=True)
    matching = bool("API" in msg and re.search("[가-힣]", msg)) if korean else english_hint
    actual = dict(message=matching, action=card["settings"], opened=page.evaluate("fixture.opened"))
    return expected, actual, msg


def exercise(page, task, out):
    locale = {"E": "en", "C": "zh-CN", "K": "ko"}[task[0]]
    target = "fr" if task == "E05" else locale
    readings = task in ("C09", "C10", "K08")
    config = dict(locale="en" if task in ("K01", "K02") else locale, target=target,
                  translation=TRANSLATIONS[target], readings=readings)
    version = json.loads((DIST / "manifest.json").read_text(encoding="utf-8"))["version"]
    page.add_init_script(MOCK.replace("__VERSION__", version).replace("__CONFIG__", json.dumps(config)))
    if task in ("C08", "E09", "K01"):
        return check_copy(page, task)

    page.goto(ORIGIN)
    page.evaluate("s => {document.getElementById('sample').textContent = s}", SAMPLES.get(task, SENTENCE))
    page.add_script_tag(url=ORIGIN + "content.js")
    page.evaluate("window.ctrl = window.__japaneseSelectionTranslationController__; void 0")
    if readings:
        page.wait_for_function("__japaneseFuriganaAiController__.phase !== 'loading'", timeout=20000)
        if page.evaluate("__japaneseFuriganaAiController__.phase") != "enabled":
            raise RuntimeError("Local reading engine did not start")
    if readings or task == "K07":
        return local_reading(page, task)
    if task in ("E01", "K05", "E06", "E07"):
        if task == "E07":
            page.add_script_tag(url=ORIGIN + "options-i18n.js")
        return check_errors(page, task)
    if task == "K02":
        page.evaluate("""() => {
          for (const handle of fixture.listeners)
            handle({type:'SET_UI_LANGUAGE', uiLanguage:'ko'}, {}, () => {});
        }""")
        return {"action": "단어 번역"}, {"action": select_text(page)}, ""
    if task == "E03":
        page.evaluate("fixture.holdNext = true")
        label = select_text(page)
        page.evaluate("ctrl.actionButton.click()")
        page.wait_for_function("Boolean(fixture.release)", timeout=2000)
        page.evaluate("fixture.response.translation = 'Latest result'")
        translate(page, "新しい文章です。")
        page.evaluate("fixture.release()")
        card = card_state(page)
        return (dict(action="Translate paragraph", translated="Latest result", requests=2),
                dict(action=label, translated=card["translated"], requests=card["requests"]), "")
    if task in ("E08", "K03"):
        expected, actual = {}, {}
        if task == "E08":
            _, limit = translate(page, "あ" * 12000)
            expected["at_limit"] = True
            actual["at_limit"] = limit["requests"] == 1 and bool(limit["translated"])
        _, over = translate(page, "あ" * 12001)
        msg = over["error"]
        expected.update(requests=1 if task == "E08" else 0, retry=False, shows_limit=True)
        actual.update(requests=over["requests"], retry=over["retry"], shows_limit="12,000" in msg)
        if task == "K03":
            expected["korean"] = True
            actual["korean"] = bool(re.search("[가-힣]", msg))
        return expected, actual, msg
    if task == "K10":
        page.evaluate("() => {fixture.response.historySaved = false; fixture.response.usageSaved = false}")
    label, card = translate(page)
    if task == "K10":
        return (dict(translation_kept=True, warning=True),
                dict(translation_kept=card["translated"] == TRANSLATIONS["ko"], warning="저장" in card["text"]),
                card["text"])
    if task == "E05":
        return {"target": "French"}, {"target": card["target"]}, ""
    if task == "E10":
        page.keyboard.press("Escape")
        return {"closed": True}, {"closed": page.evaluate("ctrl.card.hidden")}, ""

    page.screenshot(path=str(out / f"{task.lower()}.png"))
    korean = task == "K06"
    expected = dict(target="한국어" if korean else "English",
                    copy="번역문 복사" if korean else "Copy translation", total=True, translated=True)
    actual = dict(target=card["target"], copy=card["copy"], total=("합계 18" if korean else "Total 18") in card["usage"],
                  translated=card["translated"] == TRANSLATIONS[target])
    if not korean:
        expected["action"] = "Translate sentence"
        actual["action"] = label
    return expected, actual, card["usage"]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage", choices=("before", "after"))
    stage = parser.parse_args().stage
    out = ROOT / "artifacts" / "ux-review" / stage
    out.mkdir(parents=True, exist_ok=True)
    rows = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        for task in TASKS:
            context = browser.new_context(viewport={"width": 800, "height": 530}, locale="en-US")
            try:
                context.route("**/*", local_resource)
                expected, actual, evidence = exercise(context.new_page(), task, out)
            except Exception as exc:
                expected, actual, evidence = {"completed": True}, {"error": type(exc).__name__}, ""
                print(task, str(exc)[:240].encode("ascii", "backslashreplace").decode())
            finally:
                context.close()
            passed = expected == actual
            if evidence:
                actual["observed_text"] = evidence
            rows.append(dict(id=task, passed=passed, expected=expected, actual=actual))
            print(task, "PASS" if passed else "FAIL", flush=True)
        browser.close()
    (out / "reading.json").write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{sum(row['passed'] for row in rows)}/{len(rows)} passed. {out}")
    if stage == "after" and not all(row["passed"] for row in rows):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
