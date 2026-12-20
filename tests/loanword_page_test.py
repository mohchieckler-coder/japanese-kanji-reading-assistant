"""Exercise the page index, safe matching and updates without a provider or network."""
from difflib import unified_diff
from pathlib import Path
from playwright.sync_api import sync_playwright

DIST = Path(__file__).resolve().parents[1] / "dist"
FIXTURE = """
<!doctype html><meta charset="utf-8">
<style>h2 { font: 22px/2 sans-serif;width:140px;word-break:break-all }
#dark{background:#101116;color:#fff}</style>
<nav>メンバー</nav>
<article><h1>レゴ®の授業とキャリアデザイン</h1>
<p id="main">将来のキャリアを考える。赤いブロックを手に取る。パーツを選ぶ。</p>
<p id="mixed">通信キャリアの回線。経済ブロックを作る。2コマの授業。</p>
<p id="danish">デンマーク語で「ヒュッゲ（Hygge）」を知った。</p><p id="reuse">ヒュッゲを表す。</p>
<p id="brand">レゴ®︎シリアスプレイ®︎</p>
<p id="legacy">テレビでプロ選手とインフラを紹介。テック企業のコンサル業務。</p>
<p id="dots">ｱｸｾｽ･<b>ﾎﾟｲﾝﾄ</b>とソフトウェア<span>・</span>エンジニア。</p>
<p id="short">📷 ｽﾏ<strong>ﾎ</strong>でアプリ、スクショ。</p>
<p id="poly">技術スタックを選ぶ。雪で車がスタックした。</p>
<p id="term">パフォーマンス・チューニングとデータモデリング</p>
<p id="width">ｺﾝﾋﾟｭｰﾀｰ と ﾃﾞｰﾀﾍﾞｰｽ</p>
<p id="split">コンピュー<strong>ター</strong>とニュース</p>
<p id="block">コンピュー<br>ターとコンピュー<a href="#main">ター</a></p>
<p id="dynamic"><span>プロ</span><b></b></p>
<p id="dark">ワークショップとフガフガ</p>
<h2>私のグローバルキャリアデザインを考える</h2>
<p id="hidden" hidden>アドバイス</p>
<input id="search" value="ニュース"><textarea>ニュース</textarea><code>ニュース</code><p contenteditable>ニュース</p>
</article><footer>プログラム</footer>
"""
RUBY = "ruby[data-jp-loanword-origin]"


def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 430, "height": 750})
        errors = []
        page.set_default_timeout(4500)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.set_content(FIXTURE)
        page.evaluate("""() => {
          globalThis.__JP_LOANWORD_ONLY_BOOTSTRAP__=true;
          window.listeners=[];
          window.chrome=window.chrome||{};
          window.chrome.runtime={onMessage:{addListener:fn=>listeners.push(fn)}};
          window.send=msg=>new Promise(resolve=>{
            for (const listener of listeners) listener(msg,{},resolve);
            setTimeout(()=>resolve(null),1500);
          });
          window.clicks=0;
          document.querySelector('#split strong').onclick=()=>clicks++;
        }""")
        original = page.locator("article").inner_html()
        page.add_script_tag(path=str(DIST / "content.js"))

        def call(kind="GET_LOANWORD_DETAILS", **params):
            return page.evaluate("m=>send(m)", {"type": kind, **params})

        def origins(selector):
            return page.locator(f"{selector} {RUBY} rt").all_text_contents()

        status = call("ENABLE_LOANWORD_ORIGINS")
        assert status["enabled"], status
        assert origins("#main") == ["career", "block", "parts"], origins("#main")
        assert origins("#short") == ["smartphone", "application", "screenshot"]
        assert origins("#poly") == ["stack", "stuck"]
        assert origins("#term") == ["performance tuning", "data modeling"]
        short = [i for i in call()["items"] if i["kind"] == "abbreviation"]
        assert [i["expansion"] for i in short] == [
            "テレビジョン", "プロフェッショナル", "インフラストラクチャー",
            "テクノロジー", "コンサルティング", "スマートフォン",
            "アプリケーションソフト", "スクリーンショット"]
        assert origins("#legacy") == ["television", "professional", "infrastructure", "tech", "consulting"]
        assert origins("#dots") == ["access point", "software engineer"], origins("#dots")
        call("SET_LOANWORD_PREFERENCES", preferences={"abbreviations": False})
        assert origins("#legacy") == [] and origins("#dots") == ["access point", "software engineer"]
        assert origins("#short") == [] and origins("#poly") == ["stack", "stuck"]
        call("SET_LOANWORD_PREFERENCES", preferences={"abbreviations": True})
        assert origins("#short") == ["smartphone", "application", "screenshot"]
        assert origins("#legacy") == ["television", "professional", "infrastructure", "tech", "consulting"]
        assert origins("#width") == ["computer", "database"], origins("#width")
        assert not any(origins(sel) for sel in ["#block", "#mixed", "#danish", "#hidden",
                                                 "nav", "code", "textarea", "[contenteditable]"])
        assert origins("#reuse") == ["（丁）hygge"]
        assert origins("#brand") == ["LEGO", "SERIOUS PLAY"]
        # A sibling input is an atomic, non-annotatable element. Caret
        # styling must not replace the entire article or detach its toggles.
        stable = page.locator("#width ruby").first.element_handle()
        page.locator("#search").evaluate("e=>e.style.caretColor='transparent'")
        page.wait_for_timeout(220)
        assert stable.evaluate("e=>e.isConnected"), "input style replaced unrelated annotations"
        page.locator("#search").evaluate("e=>e.removeAttribute('style')")
        details = call()
        assert details["count"] == details["articleCount"] + details["outsideCount"]
        assert details["outsideCount"] == 1, details
        assert details["listOnlyCount"] > 0, details
        names = details["items"]
        assert any(i["surface"] == "コンピューター" and i["annotation"] == "computer" for i in names)
        unknown = next(i for i in names if i["surface"] == "フガフガ")
        assert unknown["kind"] == "unknown"
        assert call("LOCATE_LOANWORD", index=unknown["index"], revision=details["revision"])["ok"]
        assert not call("LOCATE_LOANWORD", index=-1, revision=details["revision"])["ok"]
        page.locator("#split strong").click()
        assert page.evaluate("clicks") == 1
        page.locator("#dynamic b").evaluate("e=>e.textContent='野球'")
        page.wait_for_function("()=>document.querySelector('#dynamic ruby')")
        assert origins("#dynamic") == ["professional"]
        page.locator("#dynamic b").evaluate("e=>e.textContent='トタイプ'")
        page.wait_for_function("()=>document.querySelector('#dynamic rt')?.textContent==='prototype'")
        page.locator("#hidden").evaluate("e=>e.hidden=false")
        page.wait_for_function("()=>document.querySelector('#hidden ruby')")
        assert origins("#hidden") == ["advice"]
        page.locator("#hidden").evaluate("e=>e.hidden=true")
        page.wait_for_timeout(250)
        assert not any(i["surface"] == "アドバイス" for i in call()["items"])
        assert not call("LOCATE_LOANWORD", index=unknown["index"], revision=details["revision"])["ok"]
        new = call("SET_LOANWORD_PREFERENCES", preferences={
            "large": True, "brands": False, "components": False
        })
        assert new["preferences"]["large"] and not origins("#brand")
        assert page.locator("#dark ruby rt").first.evaluate("e=>parseFloat(getComputedStyle(e).fontSize)") >= 11
        assert not any(i["kind"] in ("brand", "components") for i in new["items"])
        page.locator("#dynamic b").evaluate("e=>e.textContent=''")
        page.locator("#danish").evaluate("e=>e.textContent='別の説明'")
        page.wait_for_timeout(300)
        assert not origins("#reuse")
        page.locator("#danish").evaluate("e=>e.textContent='デンマーク語で「ヒュッゲ（Hygge）」を知った。'")
        page.wait_for_timeout(300)
        assert origins("#reuse") == ["（丁）hygge"]
        assert not page.locator("ruby ruby").count()
        call("REMOVE_LOANWORD_ORIGINS")
        restored = page.locator("article").inner_html()
        assert restored == original, "\n".join(unified_diff(original.splitlines(), restored.splitlines()))
        assert not call()["items"] and not errors, errors
        browser.close()
        print("Loanword page checks passed.")


if __name__ == "__main__":
    main()
