"""Frozen loanword regression on Japanese article paragraphs, separate from live_site_audit.

    python tests/loanword_web_audit.py collect
    python tests/loanword_web_audit.py replay --stage baseline
    python tests/loanword_web_audit.py replay --stage final

Use --sample validation before the subcommand for the separate 20-page set.
The public fixtures contain provenance and word-level judgements only. Article
text stays under artifacts/release-2.8.0/. Collection pins clean
paragraphs by hash. Replay requires the frozen local corpus and makes no HTTP
requests. A page changing in the future must not silently change this benchmark.
Baseline replay uses the original 2.7.0 archive on disk or in Git history.
Only the initial evaluation was blind. Keep its report separate from reruns.
"""

import argparse
import hashlib
import json
import re
import subprocess
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request, urlopen
from zipfile import ZipFile

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
LOCAL = ROOT / "artifacts" / "release-2.8.0" / "holdout"
FIXTURE = ROOT / "tests" / "fixtures" / "loanword_web_holdout.json"
BASELINE_COMMIT = "dc131854872acc3d43cec00679405b7acae1e6ad"
BASELINE_SHA256 = "a1008a0282d1f5de14328b111a7f48e2868bcb7190207edf959eff03180a3d92"
LIMIT = 48  # per article, systematic midpoints in document order
RUN = re.compile(r"[ァ-ヺー]{2,}(?:・[ァ-ヺー]{2,})*")
SELECTORS = {
    "www.waseda.jp": ".post-body",
    "ai.watch.impress.co.jp": ".main-contents",
    "k-tai.watch.impress.co.jp": ".main-contents",
    "car.watch.impress.co.jp": ".main-contents",
    "developers.cyberagent.co.jp": ".entry-content",
    "blog.hatenablog.com": ".entry-content",
    "colocal.jp": ".p-post__richtext",
    "www.japanbasketball.jp": ".main-text,#main-text",
    "www.parasapo.tokyo": ".single-content",
}
# Parse in an inert document. Neither page scripts nor ads run in the test.
EXTRACT = r"""([html, selector]) => {
    const doc = new DOMParser().parseFromString(html, "text/html");
    doc.querySelectorAll(
      'script,style,noscript,svg,iframe,button,form,aside,nav,footer,pre,code,rt,rp,' +
      '[hidden],[aria-hidden=true],.wp-caption-text,.p-post__prof-info,.table-of-contents'
    ).forEach(n => n.remove());
    doc.querySelectorAll("br").forEach(n => n.replaceWith("\n"));
    return [...doc.querySelectorAll(selector)].flatMap(body =>
      [...body.querySelectorAll("p")].map(p => p.textContent.replace(/\s+/g, " ").trim()));
}"""


def read(path):
    return json.loads(path.read_text("utf-8"))


def write(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def checksum(data):
    return hashlib.sha256(json.dumps(data, ensure_ascii=False, sort_keys=True).encode()).hexdigest()


def fetch(source):
    request = Request(source["url"], headers={"User-Agent": "Mozilla/5.0 (compatible; LoanwordAudit/2.8)"})
    with urlopen(request, timeout=25) as response:
        return response.read(3_500_000).decode("utf-8")


def sample(paragraphs):
    matches = [(i, m.start(), m.group()) for i, p in enumerate(paragraphs)
               for m in RUN.finditer(p) if re.search(r"[ァ-ヺ]", m.group())]
    count = min(LIMIT, len(matches))
    return [matches[(2 * k + 1) * len(matches) // (2 * count)] for k in range(count)]


def clean(page, source, html):
    selector = SELECTORS[urlparse(source["url"]).hostname]
    lines = page.evaluate(EXTRACT, [html, selector])
    paragraphs = [p for p in dict.fromkeys(lines) if len(p) >= 20
                  and re.search("[ぁ-ん]", p) and not re.search(r"@|https?://|\[email|〒", p)]
    if not paragraphs or not sample(paragraphs):
        raise ValueError(f'{source["id"]} has no usable Japanese paragraphs')
    return paragraphs


def validate_corpus(sources, corpus):
    assert len(sources) == len(corpus) == len({s["url"] for s in sources}) >= 20
    for s in sources:
        if checksum(corpus[s["id"]]) != s["sha256"]:
            raise ValueError(f'{s["id"]} article changed. Retain the original local corpus.')
    assert sum(len(sample(ps)) for ps in corpus.values()) >= 500


def collect(sources):
    path = LOCAL / "corpus.json"
    if path.exists():
        validate_corpus(sources, read(path))
        print("Retained the verified corpus. No request made.")
        return
    corpus = {}
    with sync_playwright() as pw, ThreadPoolExecutor(max_workers=4) as pool:
        browser = pw.chromium.launch()
        page = browser.new_page()
        page.route("**/*", lambda r: r.abort())
        for s, html in zip(sources, pool.map(fetch, sources)):
            corpus[s["id"]] = clean(page, s, html)
        browser.close()
    validate_corpus(sources, corpus)
    write(path, corpus)
    print("Frozen article count", len(corpus))


def baseline_archive(name):
    for folder in (ROOT / "releases", ROOT / "docs" / "downloads"):
        path = folder / f"{name}.zip"
        if path.is_file():
            return ZipFile(path)
    # The download page keeps only the latest release. Leave the worktree alone.
    revision = f"{BASELINE_COMMIT}:docs/downloads/{name}.zip"
    try:
        raw = subprocess.check_output(["git", "show", revision], cwd=ROOT, stderr=subprocess.PIPE)
    except (FileNotFoundError, subprocess.CalledProcessError) as exc:
        raise FileNotFoundError(
            f"Baseline replay needs releases/{name}.zip or Git history including {BASELINE_COMMIT}."
        ) from exc
    return ZipFile(BytesIO(raw))


def load_bundle(stage):
    if stage == "baseline":
        name = "japanese-furigana-ai-2.7.0"
        with baseline_archive(name) as archive:
            version = json.loads(archive.read(f"{name}/manifest.json"))["version"]
            bundle = archive.read(f"{name}/content.js")
        if version != "2.7.0" or hashlib.sha256(bundle).hexdigest() != BASELINE_SHA256:
            raise ValueError("Baseline ZIP does not contain the original 2.7.0 bundle")
        return version, bundle
    return read(ROOT / "dist" / "manifest.json")["version"], (ROOT / "dist" / "content.js").read_bytes()


# Use the same offline, one-text-node-per-paragraph input for both versions.
# The extra DOM in the original articles, responsive layout, headings, furigana
# and matches visible only in an index are intentionally outside this metric.
PREPARE = """paragraphs => {
    window.__JP_LOANWORD_ONLY_BOOTSTRAP__ = true;
    window.chrome = window.chrome || {};
    window.chrome.runtime = {onMessage: {addListener() {}}};
    document.documentElement.lang = 'ja';
    const article = document.createElement('article');
    for (const text of paragraphs) {
        const p = document.createElement('p');
        p.textContent = text;
        article.append(p);
    }
    document.body.append(article);
}"""

ANNOTATIONS = """async paragraphs => {
    const controller = window.__japaneseLoanwordOriginController__;
    const result = await controller.enable();
    if (!result.enabled) throw Error('Loanword mode did not enable');
    const nodes = [...document.querySelectorAll('article > p')];
    function verify() {
        if (nodes.length !== paragraphs.length) throw Error('Paragraph count changed');
        return nodes.map((p, i) => {
            let plain = '', position = 0;
            const labels = [];
            function visit(n) {
                if (n.nodeType === Node.TEXT_NODE) {
                    plain += n.data;
                    position += Array.from(n.data).length;
                    return;
                }
                if (n.matches('rt,rp')) return;
                const start = position;
                n.childNodes.forEach(visit);
                if (n.matches('ruby[data-jp-loanword-origin]')) {
                    const origin = n.querySelector('rt')?.textContent;
                    if (!origin || n.querySelector('ruby') ||
                        Array.from(plain).slice(start).join('') !== n.dataset.jpOriginal) {
                        throw Error('Invalid or nested annotation');
                    }
                    labels.push({start, end: position, origin,
                        surface: n.dataset.jpOriginal, proper: !!n.dataset.jpEntityKind});
                }
            }
            visit(p);
            if (plain !== paragraphs[i]) throw Error('Article text changed');
            return labels;
        });
    }
    const labels = verify();
    controller.disable();
    if (verify().some(row => row.length)) throw Error('Stale annotations after removal');
    return labels;
}"""


def classify(labels, offset, surface, expected, excluded):
    """Score whole surfaces. Do not count a subword as the requested word."""
    end = offset + len(surface)
    hits = [h for h in labels if h["start"] < end and h["end"] > offset]
    if surface in excluded:
        outcome = "excluded"
        if hits:
            outcome += "_entity" if all(h["proper"] for h in hits) else "_marked"
    elif surface not in expected:
        outcome = "uncertain_marked" if hits else "uncertain"
    elif not hits:
        outcome = "missing"
    elif hits[0]["start"] < offset or hits[-1]["end"] > end:
        outcome = "cross_boundary"
    elif "".join(h["surface"] for h in hits) != surface:
        outcome = "partial"
    else:
        candidates = expected[surface].casefold().split("|")
        text = " ".join(h["origin"] for h in hits).casefold()
        outcome = "correct" if text in candidates else "disagreement"
        if len(hits) > 1:
            outcome = "split_" + outcome
    return {"surface": surface, "outcome": outcome, "hits": hits}


def counts(rows):
    c = Counter(row["outcome"] for row in rows)
    eligible = sum(n for k, n in c.items() if not k.startswith(("excluded", "uncertain")))
    return {
        "total": len(rows),
        "eligible": eligible,
        "unique_eligible": len({row["surface"] for row in rows
                                if not row["outcome"].startswith(("excluded", "uncertain"))}),
        "unique_correct": len({row["surface"] for row in rows if row["outcome"] == "correct"}),
        "excluded_total": sum(n for k, n in c.items() if k.startswith("excluded")),
        "uncertain_total": c["uncertain"] + c["uncertain_marked"],
        "strict_recall_pct": round(100 * c["correct"] / eligible, 2) if eligible else None,
        "outcomes": dict(sorted(c.items())),
    }


def replay(fixture, stage):
    sources = fixture["sources"]
    corpus = read(LOCAL / "corpus.json")
    validate_corpus(sources, corpus)
    expected = fixture["expected"]
    excluded = {w: k for k, words in fixture["excluded"].items() for w in words}
    # A homograph can have a different donor in different articles.
    # Overrides may only narrow the reference set. Never add a new target.
    contextual = fixture.get("contextual_expected", {})
    assert contextual.keys() <= corpus.keys()
    for sid, overrides in contextual.items():
        assert overrides.keys() <= {w for _, _, w in sample(corpus[sid])}
        for term, value in overrides.items():
            assert value and set(value.split("|")) <= set(expected[term].split("|"))
    vocabulary = [*expected, *excluded, *fixture["uncertain"]]
    observed = {w for ps in corpus.values() for _, _, w in sample(ps)}
    assert len(vocabulary) == len(observed) and set(vocabulary) == observed
    version, bundle = load_bundle(stage)
    by_group = defaultdict(list)
    rows, pages = [], {}
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for source in sources:
            sid = source["id"]
            ps = corpus[sid]
            page = browser.new_page(viewport={"width": 1280, "height": 800})
            page.route("**/*", lambda r: r.abort())
            errors = []
            page.on("pageerror", lambda e: errors.append(type(e).__name__))
            page.evaluate(PREPARE, ps)
            page.add_script_tag(content=bundle.decode("utf-8"))
            labels = page.evaluate(ANNOTATIONS, ps)
            page.close()
            if errors:
                raise RuntimeError(f"{sid} page errors: {errors}")
            results = []
            references = expected | contextual.get(sid, {})
            for i, start, word in sample(ps):
                row = classify(labels[i], start, word, references, excluded)
                results.append({"page": sid, "paragraph": i, "offset": start, **row})
            pages[sid] = counts(results)
            by_group[source["group"]].extend(results)
            rows.extend(results)
        browser.close()
    report = {
        "version": version, "stage": stage, "bundle_sha256": hashlib.sha256(bundle).hexdigest(),
        "corpus_sha256": checksum(corpus), "labels_sha256": checksum(fixture),
        "pages": pages, "groups": {k: counts(v) for k, v in by_group.items()},
        "total": counts(rows), "rows": rows,
    }
    print(version, json.dumps(report["total"], ensure_ascii=False))
    for group, stats in report["groups"].items():
        print(group, stats["eligible"], stats["strict_recall_pct"])
    write(LOCAL / f"{stage}.json", report)
    if stage == "final":
        baseline = LOCAL / "baseline.json"
        if baseline.exists():
            previous = read(baseline)
            assert previous["corpus_sha256"] == report["corpus_sha256"]
            assert previous["labels_sha256"] == report["labels_sha256"]
            for old, new in zip(previous["rows"], rows, strict=True):
                for key in ("page", "paragraph", "offset", "surface"):
                    assert old[key] == new[key]
                if old["outcome"] == "correct":
                    assert new["outcome"] == "correct", (old, new)
            print("All strict baseline hits retained.")


def main():
    global LOCAL, FIXTURE
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sample", choices=["holdout", "validation"], default="holdout")
    subcommands = parser.add_subparsers(dest="action", required=True)
    subcommands.add_parser("collect")
    run = subcommands.add_parser("replay")
    run.add_argument("--stage", choices=["baseline", "final"], required=True)
    args = parser.parse_args()
    if args.sample == "validation":
        LOCAL = LOCAL.with_name("validation")
        FIXTURE = FIXTURE.with_name("loanword_web_validation.json")
    fixture = read(FIXTURE)
    LOCAL.mkdir(parents=True, exist_ok=True)
    if args.action == "collect":
        collect(fixture["sources"])
    else:
        replay(fixture, args.stage)


if __name__ == "__main__":
    main()
