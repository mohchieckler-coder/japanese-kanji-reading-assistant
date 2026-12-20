"""Compute publication-neutral article metrics from the coverage replay files."""
import json

from loanword_coverage_audit import EVIDENCE, EXPECTED, PREVIOUS, ROOT
from loanword_web_audit import checksum, read

SAMPLES = ("validation", "holdout", "discovery", "blind", "outside", "fresh", "finalcheck", "nextnews", "nextsites", "frontier", "reserve")
GROUPS = ("education", "tech", "news", "community", "sports")
FIXTURES = ROOT / "tests" / "fixtures"


def measure(rows, expected, abbreviations):
    # Use all eligible occurrences, even when the same word appears often.
    # Count a wrong or incomplete span as a failed annotation, not as absent.
    targets = [r for r in rows if r["surface"] in expected]
    correct = [r for r in targets if r["outcome"] == "correct"]
    clips = [r for r in rows if abbreviations.get(r["surface"])]
    expanded = [r for r in clips if len(r["hits"]) == 1
                and r["hits"][0]["surface"] == r["surface"]
                and r["hits"][0]["start"] == r["offset"]
                and r["hits"][0]["end"] == r["offset"] + len(r["surface"])
                and r["hits"][0]["origin"].casefold() in abbreviations[r["surface"]].casefold().split("|")]
    marked = [r for r in rows if r["hits"] and r["outcome"] not in ("excluded_entity", "uncertain_marked")]
    # A repeated spelling succeeds only if every occurrence succeeds.
    distinct = {r["surface"] for r in targets}
    failed = {r["surface"] for r in targets if r["outcome"] != "correct"}
    return {
        "total": len(rows), "target": len(targets), "exact": len(correct),
        "unique": len(distinct), "all_exact": len(distinct - failed),
        "missing": sum(not r["hits"] for r in targets),
        "split": sum(r["outcome"] == "split_correct" for r in targets),
        "clips": len(clips), "expanded": len(expanded),
        "marked": len(marked), "marked_exact": len(correct) + len(expanded),
        "excluded_hits": sum(r["outcome"] == "excluded_marked" for r in rows),
        "undecided_hits": sum(r["outcome"] == "uncertain_marked" for r in rows),
        "proper_hits": sum(r["outcome"] == "excluded_entity" for r in rows)
    }


def summarize(sample, stage):
    fixture = read(FIXTURES / f"loanword_web_{sample}.json")
    clips = read(FIXTURES / "loanword_web_clippings.json").get(sample, {})
    assert set(clips).issubset(fixture["excluded"].get("clippings", []))
    report = read(EVIDENCE / sample / f"{stage}.json")
    assert checksum(fixture) == report["labels_sha256"]
    if stage == "baseline":
        assert report["bundle_sha256"] == EXPECTED
    if stage == "previous":
        assert report["bundle_sha256"] == PREVIOUS
    pages = {item["id"]: item for item in fixture["sources"]}
    rows = report["rows"]

    def score(items):
        return measure(items, fixture["expected"], clips)

    stats = score(rows)
    assert stats["target"] == report["total"]["eligible"]
    assert stats["exact"] == report["total"]["outcomes"]["correct"]
    return {
        "bundle": report["bundle_sha256"], "corpus": report["corpus_sha256"],
        "labels": report["labels_sha256"], "clips_sha256": checksum(clips),
        "total": stats,
        "groups": {g: score([r for r in rows if pages[r["page"]]["group"] == g]) for g in GROUPS},
        "pages": {key: {**item, **score([r for r in rows if r["page"] == key])}
                  for key, item in pages.items()}
    }


def main():
    result = {}
    current = set()
    for sample in SAMPLES:
        items = result[sample] = {s: summarize(sample, s) for s in ("baseline", "final")}
        if (EVIDENCE / sample / "previous.json").exists():
            items["previous"] = summarize(sample, "previous")
        # A first run is optional historical evidence preserved locally.
        if (EVIDENCE / sample / "first.json").exists():
            items["first"] = summarize(sample, "first")
        assert len({r["corpus"] for r in items.values()}) == 1
        current.add(items["final"]["bundle"])
        print(sample, items["final"]["total"])
    assert len(current) == 1, "Rebuild and replay every group with a single candidate"
    (EVIDENCE / "summary.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", "utf-8")


if __name__ == "__main__":
    main()
