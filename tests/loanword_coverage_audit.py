"""Compare released 2.8.0 with the current build, without overwriting earlier evidence.

  python tests/loanword_coverage_audit.py validation --stage baseline
  python tests/loanword_coverage_audit.py validation --stage final

Only the frozen fixture files contain the expected words. Fetching the
source paragraphs is optional. Changed pages fail the original hash check.
"""
import argparse
import hashlib
import subprocess
from pathlib import Path
from zipfile import ZipFile
from io import BytesIO

import loanword_web_audit as audit


ROOT = audit.ROOT
EVIDENCE = ROOT / "artifacts" / "coverage-next"
PREVIOUS = "2d56019d30ffb7ceee1959f49fce202397ebf234c052b84f8b5350973744c08d"
REVISION = "2d396d1a7082f6e993a103e522773f162214a723"
EXPECTED = "0b926a929c3c79492785a1e0272548f7585a9cb465854ea3ff9fc99c5248b909"
NAME = "japanese-furigana-ai-2.8.0"


def load_bundle(stage):
    if stage == "previous":
        script = (EVIDENCE / "previous.js").read_bytes()
        assert hashlib.sha256(script).hexdigest() == PREVIOUS
        return "2.8.0-preview1", script
    if stage == "final":
        return audit.read(ROOT / "dist/manifest.json")["version"], (ROOT / "dist/content.js").read_bytes()
    path = ROOT / "docs/downloads" / f"{NAME}.zip"
    data = path.read_bytes() if path.exists() else subprocess.check_output(
        ["git", "show", f"{REVISION}:docs/downloads/{NAME}.zip"], cwd=ROOT)
    with ZipFile(BytesIO(data)) as archive:
        script = archive.read(f"{NAME}/content.js")
        assert hashlib.sha256(script).hexdigest() == EXPECTED
        return "2.8.0", script


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sample", choices=["validation", "holdout", "discovery", "blind", "outside", "fresh", "finalcheck", "nextnews", "nextsites", "frontier", "reserve"])
    parser.add_argument("--stage", required=True, choices=["collect", "baseline", "previous", "final"])
    parser.add_argument("--previous-zip", type=Path, help="Pinned local preview ZIP for --stage previous")
    args = parser.parse_args()
    if args.previous_zip:
        with ZipFile(args.previous_zip) as archive:
            bundle = archive.read(f"{NAME}-loanword-preview/content.js")
        assert hashlib.sha256(bundle).hexdigest() == PREVIOUS
        EVIDENCE.mkdir(exist_ok=True, parents=True)
        (EVIDENCE / "previous.js").write_bytes(bundle)
    audit.LOCAL = EVIDENCE / args.sample
    audit.LOCAL.mkdir(parents=True, exist_ok=True)
    fixture = ROOT / "tests" / "fixtures" / f"loanword_web_{args.sample}.json"
    labels = audit.read(fixture)
    selectors = fixture.with_suffix(".selectors.json")
    if selectors.exists():
        audit.SELECTORS.update(audit.read(selectors))
    trims = fixture.with_suffix(".trims.json")
    if trims.exists():
        offsets = audit.read(trims)
        extract = audit.clean

        def trimmed(page, source, html):
            lines = extract(page, source, html)
            skip = offsets.get(source["id"], {})
            return lines[skip.get("head", 0):len(lines) - skip.get("tail", 0)]

        audit.clean = trimmed
    corpus = audit.LOCAL / "corpus.json"
    previous = ROOT / "artifacts" / "coverage-28" / args.sample / "corpus.json"
    if not previous.exists():
        previous = ROOT / "artifacts" / "release-2.8.0" / args.sample / "corpus.json"
    if not corpus.exists() and previous.exists():
        audit.validate_corpus(labels["sources"], audit.read(previous))
        corpus.write_bytes(previous.read_bytes())
    if args.stage == "collect":
        audit.collect(labels["sources"])
        return
    audit.load_bundle = load_bundle
    baseline = audit.LOCAL / "baseline.json"
    if args.stage == "final":
        assert audit.read(baseline)["bundle_sha256"] == EXPECTED
    audit.replay(labels, args.stage)
    if args.stage == "final":
        before = audit.read(baseline)
        after = audit.read(audit.LOCAL / "final.json")
        transitions = {}
        for old, new in zip(before["rows"], after["rows"], strict=True):
            key = (old["outcome"], new["outcome"])
            transitions[key] = transitions.get(key, 0) + 1
        print("Changed outcomes", {k: v for k, v in transitions.items() if k[0] != k[1]})


if __name__ == "__main__":
    run()
