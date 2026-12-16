"""Live article regression. Run python tests/loanword_article_audit.py after building dist.

Only spelling/annotation counts are pinned. No article text, screenshots,
browser profile or response bodies are kept. JSON results go to stdout.
"""
import json
import shutil
import tempfile
from collections import Counter
from pathlib import Path

from playwright.sync_api import TimeoutError as PlaywrightTimeoutError
from playwright.sync_api import sync_playwright


DIST = Path(__file__).resolve().parents[1] / "dist"
URL = "https://socialcooperation.jissen.ac.jp/topics/10376/"
WIDTHS = (1365, 390)
EXPECTED = Counter({
    ("アドバイス", "advice"): 1,
    ("アプローチ", "approach"): 1,
    ("イメージ", "image"): 3,
    ("ウェルビーイング", "well-being"): 1,
    ("キャリア", "career"): 9,
    ("キャリアデザイン", "career · design"): 1,
    ("グループ", "group"): 5,
    ("グループワーク", "group work"): 1,
    ("グローバル", "global"): 2,
    ("グローバルキャリアデザイン", "global · career · design"): 3,
    ("ゲスト", "guest"): 1,
    ("コメント", "comment"): 2,
    ("シリアスプレイ", "SERIOUS PLAY"): 3,
    ("スタート", "start"): 1,
    ("ストーリー", "story"): 1,
    ("スライド", "slide"): 1,
    ("タイミング", "timing"): 1,
    ("タワー", "tower"): 1,
    ("チーム", "team"): 3,
    ("テーマ", "（独）Thema"): 4,
    ("パーツ", "parts"): 5,
    ("ヒュッゲ", "（丁）hygge"): 2,
    ("ファシリテーター", "facilitator"): 2,
    ("ブロック", "block"): 8,
    ("プロジェクト", "project"): 4,
    ("ポイント", "point"): 1,
    ("メタファー", "metaphor"): 1,
    ("メンバー", "member"): 1,
    ("モチーフ", "（仏）motif"): 1,
    ("レクチャー", "lecture"): 1,
    ("レゴ", "LEGO"): 5,
    ("レゴブロック", "LEGO · block"): 1,
    ("ワークショップ", "workshop"): 9,
})
# Two occurrences of hygge already have the original spelling on the page.
UNANNOTATED = Counter({"ヒュッゲ": 2, "コマ": 1, "デンマーク": 1})

# Compute the digest inside the tab. It includes punctuation, spaces and text
# boundaries between blocks but excludes the readings added above base text.
SNAPSHOT = r"""async () => {
  const article = document.querySelector('#post-10376');
  const blocks = [...article.querySelectorAll('h1,h2,h3,h4,p,li')]
    .filter(e => !e.closest('li') || e.tagName === 'LI');
  function plain(node) {
    if (node.nodeType === Node.TEXT_NODE) return node.data;
    if (node.nodeType !== Node.ELEMENT_NODE ||
        node.matches('rt,rp,script,style,noscript,svg,[hidden]') ||
        getComputedStyle(node).display === 'none') return '';
    return [...node.childNodes].map(plain).join('');
  }
  const texts = blocks.map(plain);
  const marks = [...article.querySelectorAll('ruby[data-jp-loanword-origin]')];
  const result = {
    runs: texts.reduce((n, s) => n + (s.match(/[ァ-ヺーｦ-ﾟ]{2,}/gu) || []).length, 0),
    inline: marks.map(r => [r.dataset.jpFullSurface || r.dataset.jpOriginal,
                            r.querySelector('rt')?.textContent]),
    hidden: marks.filter(r => {
      const rt = r.querySelector('rt');
      const rect = rt?.getBoundingClientRect();
      return !rect?.width || !rect.height || getComputedStyle(rt).visibility === 'hidden';
    }).length,
    nested: article.querySelectorAll('ruby ruby').length,
    readings: article.querySelectorAll('ruby[data-jp-furigana]').length,
    residual: document.querySelectorAll('ruby[data-jp-furigana],ruby[data-jp-loanword-origin]').length
  };
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(texts)));
  result.digest = [...new Uint8Array(digest)];
  return result;
}"""


def inject(worker):
    return worker.evaluate("""async url => {
      const [tab] = await chrome.tabs.query({url});
      const target = {tabId: tab.id};
      await chrome.scripting.executeScript({target, func: () => {
        globalThis.__JP_UI_LANGUAGE__ = 'ja';
      }});
      await chrome.scripting.executeScript({target, files: ['content.js']});
      return tab.id;
    }""", URL)


def inspect_width(page, send, width, initial):
    page.set_viewport_size({"width": width, "height": 900})
    page.wait_for_timeout(1000)
    revision = send("GET_LOANWORD_ORIGIN_STATUS")["revision"]
    page.wait_for_timeout(1000)
    delta = send("GET_LOANWORD_ORIGIN_STATUS")["revision"] - revision
    state = page.evaluate(SNAPSHOT)
    details = send("GET_LOANWORD_DETAILS")
    rows = [item for item in details["items"] if item["inArticle"]]
    unknown = Counter(row["surface"] for row in rows if not row["annotation"])
    visible = Counter(map(tuple, state["inline"]))
    indexed = Counter((row["surface"], row["annotation"]) for row in rows
                      if row["annotation"] and not row["listOnly"])
    deferred = Counter((row["surface"], row["annotation"]) for row in rows
                       if row["annotation"] and row["listOnly"])
    checks = {
        "runs": initial["runs"] == state["runs"] == len(rows) == 90,
        "unchanged": state["digest"] == initial["digest"],
        "coverage": visible + deferred == EXPECTED,
        "reserved": unknown == UNANNOTATED,
        "index": visible == indexed and len(state["inline"]) == details["articleCount"],
        "display": state["hidden"] == state["nested"] == 0,
        "readings": state["readings"] > 0 and send("GET_FURIGANA_STATUS")["phase"] == "enabled",
        "stable": 0 <= delta <= 5,
    }
    return {
        "width": width, "runs": state["runs"], "inline": len(state["inline"]),
        "listOnly": sum(deferred.values()), "covered": sum((visible + deferred).values()),
        "unannotated": sum(unknown.values()), "readings": state["readings"],
        "revisionDelta1s": delta, "failed": [k for k, ok in checks.items() if not ok],
    }


def audit(context):
    worker = context.service_workers[0] if context.service_workers else context.wait_for_event("serviceworker")
    page = context.new_page()
    response = page.goto(URL, wait_until="domcontentloaded", timeout=55000)
    if not response or not response.ok:
        raise RuntimeError(f"Article unavailable (HTTP {response.status if response else 'unknown'})")
    page.wait_for_selector("#post-10376 h1")
    try:
        page.wait_for_load_state("networkidle", timeout=12000)
    except PlaywrightTimeoutError:
        pass  # Third-party requests can outlive article rendering.
    page.evaluate("document.fonts.ready")
    initial = page.evaluate(SNAPSHOT)
    tab = inject(worker)

    def send(action):
        return worker.evaluate("([id,type]) => chrome.tabs.sendMessage(id, {type})", [tab, action])

    for _ in range(150):
        if send("GET_FURIGANA_STATUS")["phase"] != "loading":
            break
        page.wait_for_timeout(200)
    send("ENABLE_LOANWORD_ORIGINS")
    results = [inspect_width(page, send, width, initial) for width in WIDTHS]
    send("REMOVE_LOANWORD_ORIGINS")
    if send("GET_FURIGANA_STATUS")["phase"] == "enabled":
        send("TOGGLE_FURIGANA")
    page.wait_for_timeout(600)
    restored = page.evaluate(SNAPSHOT)
    cleared = (
        restored["digest"] == initial["digest"] and restored["residual"] == 0
        and not send("GET_LOANWORD_DETAILS")["items"]
    )
    return {"version": worker.evaluate("chrome.runtime.getManifest().version"),
            "http": response.status, "results": results, "restored": cleared,
            "passed": cleared and not any(row["failed"] for row in results)}


def main():
    with tempfile.TemporaryDirectory() as temp, sync_playwright() as pw:
        # Grant active-tab access to this host only, in a disposable copy.
        extension = Path(temp) / "extension"
        shutil.copytree(DIST, extension)
        path = extension / "manifest.json"
        manifest = json.loads(path.read_text("utf-8"))
        manifest["host_permissions"] = ["https://socialcooperation.jissen.ac.jp/*"]
        path.write_text(json.dumps(manifest, ensure_ascii=False), "utf-8")
        context = pw.chromium.launch_persistent_context(
            str(Path(temp) / "profile"), channel="chromium", headless=True,
            locale="ja-JP", viewport={"width": WIDTHS[0], "height": 900},
            args=[f"--disable-extensions-except={extension}", f"--load-extension={extension}"],
        )
        try:
            result = audit(context)
        finally:
            context.close()
    print(json.dumps(result, indent=2))
    return 0 if result["passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
