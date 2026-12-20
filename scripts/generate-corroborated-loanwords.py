"""Build an *exact-only* loanword index. No network, gloss translation or phonetic guessing.

Inputs in order: UniDic-CWJ 2025.12 zip, pinned English JMdict JSON,
Kaikki Japanese JSONL (English Wiktionary). See THIRD_PARTY_NOTICES.md.
The build reads lexical features only, not the executable dictionary trie.
"""
import argparse
from collections import defaultdict
import hashlib
import json
from pathlib import Path
import re
import struct
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DIGESTS = (
    "d94216b589d15d05c408ed59abc5259086703ebbac14e225b5314e4cd106c4db",
    "445073563cccdb85c47d1e014385beef858c3efc3fdd2f75019db33699a07de6",
    "e3bc38b07d48eb9dae34dc201cc032bacc799295fdf4146617b7c9cd972b57dc",
)
# Two-kana stems are evidence inside verified words, never standalone matches.
SURFACE = re.compile(r"[ァ-ヺー]{2,32}")
ENGLISH = re.compile(r"[a-z]{2,}(?:[- ][a-z]{2,}){0,3}")
# Never let a dictionary gloss license a clipped form, place name, trademark,
# loan-translation or an attestation of one reading of a polysemous word.
REJECT = {"abbr", "sl", "vulg", "rare", "obs", "arch", "derog", "uk", "on-mim",
          "joc", "dated", "company", "product", "work", "organization", "person",
          "place", "station", "fict", "surname", "given", "brand", "obsc", "col"}
RESERVED = set("""
カーライフ アイサイト ネオシュガー スクリーントーン パトロン カタストロフ パティオ バザール ヴァイス ギャラクシー コミティア ジエン グッドデザイン ミニバス カーキー サンバー シチズン オラクル ナショナル スカイライン キヨスク ミニオン セックル
サラリーマン コンセント オフィスレディー ベビーカー ガソリンスタンド フリーライブ
スキンシップ マイペース ストーブ サイダー ホーム チャレンジャー フリーター
マンスリー アパート マンション バイキング タレント クレーム ホッチキス
パーティーゲーム マジックテープ ペットボトル マイカー チアガール ドライバーズシート
""".split())


def features(archive):
    result = defaultdict(set)
    with zipfile.ZipFile(archive) as z:
        with z.open("sys.dic") as f:
            header = struct.unpack("<10I32s", f.read(72))
            assert header[1] == 102 and header[-1].rstrip(b"\0").lower() == b"utf-8"
            f.seek(72 + header[6] + header[7])
            tail = b""
            while chunk := f.read(2**20):
                *lines, tail = (tail + chunk).split(b"\0")
                for line in lines:
                    fields = line.decode("utf8").split(",", 13)
                    if len(fields) != 14 or not SURFACE.fullmatch(fields[8]):
                        continue
                    lemma, _, spelling = fields[7].partition("-")
                    ok = fields[12] == "外" and fields[1] in ("普通名詞", "一般")
                    result[fields[8]].add(spelling if ok else None)
    return result


def jmdict(path):
    index = defaultdict(list)
    for word in json.loads(path.read_bytes())["words"]:
        entries = [k for k in word["kana"] if SURFACE.fullmatch(k["text"])]
        if not entries:
            continue
        senses = word["sense"]
        reject = bool(word["kanji"]) or any(
            REJECT.intersection(s["misc"]) or s["languageSource"] for s in senses)
        # Only trim explicit gloss qualifiers. Accept no synonym rewriting.
        gloss = {re.sub(r"^\([^()]+\) |\s+\([^()]+\)$", "", g["text"])
                 for s in senses for g in s["gloss"]}
        for variant in entries:
            item = None if reject or variant["tags"] else (word["id"], gloss)
            index[variant["text"]].append(item)
    return index


def etymologies(path):
    result = defaultdict(set)
    with path.open("rb") as f:
        for line in f:
            if b'"etymology_' not in line:
                continue
            word = json.loads(line)
            if word.get("lang_code") != "ja" or not SURFACE.fullmatch(word["word"]):
                continue
            text = word.get("etymology_text", "")
            if not text:
                continue
            # A contrary source, multiple etymologies, named derivation or a
            # Japanese coinage vetoes an English-only assignment.
            # Keep the explicit immediate donor even when a separate
            # sentence documents its first date, doublet or deeper origin.
            text = re.split(r"(?<=\.)(?:\s+)(?=First (?:attested|cited)|Doublet of |By surface analysis, |Compare )", text, maxsplit=1)[0]
            text = re.sub(r"^(From|Borrowed from) English ([a-z]+), (?:ultimately )?from [^.]+\.$", r"\1 English \2.", text)
            direct = re.fullmatch(r"(?:From|Borrowed from) English ([a-z]+(?:[- ][a-z]+)*)\.(?:\[\d+\])*", text)
            result[word["word"]].add(direct[1] if direct else None)
    return result


def derive(uni, entries, wiki):
    accepted = {}
    for surface, records in entries.items():
        if len(surface) < 3 or surface in RESERVED or len(records) != 1 or not records[0]:
            continue
        seq, gloss = records[0]
        spellings = uni.get(surface, set())
        corroboration = wiki.get(surface, set())
        if len(spellings) > 1 or len(corroboration) > 1:
            continue
        sources = spellings | corroboration
        # A lexeme with no Latin spelling supplies no positive evidence.
        if spellings == {""} and len(corroboration) == 1:
            spellings = set()
            sources = corroboration
        if len(sources) != 1:
            continue
        origin = next(iter(sources))
        if not origin or not ENGLISH.fullmatch(origin):
            continue
        # Dictionaries may list a Japanese verbal noun under its English
        # verbal noun gloss. Only accept the base when BOTH independently
        # give the identical English etymon. Never synthesize that spelling.
        if origin not in gloss and not (
                spellings and corroboration and len(origin) >= 4 and
                gloss.intersection({origin + "ing", origin + "ation", origin + "ment"})):
            continue
        if len(surface) == 3 and len(origin) <= 3 and not corroboration:
            continue
        if " " in origin and not corroboration:
            continue
        if re.fullmatch(r"(.{1,3})\1", surface):
            continue
        source = "B" if spellings and corroboration else ("U" if spellings else "W")
        accepted[surface] = (origin, seq, source)

    return accepted | attested_compounds(uni, entries, wiki, accepted)


def attested_compounds(uni, entries, wiki, accepted):
    """Join only to verify the spelling of a *separately recorded* headword.

    Stems are offline evidence. A stem may be ambiguous, but the independently
    attested full spelling must select its meaning and word boundaries. Never
    export a synthetic compound, an ambiguous spelling, or a free-standing stem.
    """
    stems = defaultdict(set)
    for key, choices in uni.items():
        if key in RESERVED:
            continue
        for text in choices:
            if text and re.fullmatch("[a-z]{2,}", text) and (key not in wiki or
                                                            text in wiki[key]):
                stems[key].add(text)
    for key, records in wiki.items():
        if key not in RESERVED:
            stems[key].update(x for x in records if x and re.fullmatch("[a-z]{2,}", x))
    for key, (origin, _, _) in accepted.items():
        if " " not in origin:
            stems[key].add(origin)
    # A single spelling can have independent American and British forms.
    for variants in stems.values():
        for us, gb in (("center", "centre"), ("color", "colour"), ("meter", "metre"),
                       ("analyzer", "analyser"), ("liter", "litre"), ("fiber", "fibre"),
                       ("disk", "disc"), ("catalog", "catalogue"), ("gray", "grey")):
            if us in variants or gb in variants:
                variants.update((us, gb))

    def supports(surface, spelling):
        # Match letters at complete stem boundaries, preserving the source
        # dictionary's own spaces and hyphens, including closed compounds.
        words = re.split(r"[- ]", spelling)
        letters = "".join(words)
        breaks = {sum(map(len, words[:i])) for i in range(1, len(words))}

        def aligns(start, pos, depth):
            if start == len(surface):
                return pos == len(letters) and depth >= 2
            if depth == 4 or pos == len(letters):
                return False
            for end in range(start + 2, min(start + 17, len(surface) + 1)):
                for stem in stems.get(surface[start:end], ()):
                    stop = pos + len(stem)
                    if any(pos < b < stop for b in breaks):
                        continue
                    if letters.startswith(stem, pos) and aligns(end, stop, depth + 1):
                        return True
            return False

        return aligns(0, 0, 0)

    # Retain explicitly hyphenated stems with a verified headword. For
    # example, a lookup of "check-in counter" must retain check-in's dash.
    def hyphenated(surface, spelling):
        parts = spelling.split()
        return len(parts) == 2 and "-" in spelling and any(
            parts[0] in stems.get(surface[:i], ()) and parts[1] in stems.get(surface[i:], ())
            for i in range(2, len(surface) - 1))

    compounds = {}
    for key, records in entries.items():
        if key in accepted or key in RESERVED or len(key) < 5 or len(records) != 1 or not records[0]:
            continue
        seq, glosses = records[0]
        # Require agreement with any *whole-word* etymology, too.
        whole = (uni.get(key, set()) - {""}) | wiki.get(key, set())
        candidates = {gloss for gloss in glosses
                      if ENGLISH.fullmatch(gloss) and (not whole or whole == {gloss})
                      and (supports(key, gloss) or hyphenated(key, gloss))}
        if len(candidates) == 1:
            compounds[key] = (candidates.pop(), seq, "C")
    return compounds


def dotted_variants(path, accepted):
    # A middle dot is not disposable punctuation: require a second actual
    # spelling under the same JMdict record. Do not infer any variants.
    result = {}
    seen = set()
    for entry in json.loads(path.read_bytes())["words"]:
        for k in entry["kana"]:
            name = k["text"]
            if "・" not in name or not re.fullmatch(r"[ァ-ヺー]{2,}(?:・[ァ-ヺー]{2,}){1,3}", name):
                continue
            if name in seen:
                result.pop(name, None)
                continue
            seen.add(name)
            row = accepted.get(name.replace("・", ""))
            if row and row[1] == entry["id"] and not k["tags"] and len(name) <= 32:
                result[name] = row
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("unidic", "jmdict", "kaikki"):
        parser.add_argument(arg, type=Path)
    parser.add_argument("--output", type=Path, default=ROOT / "src/data/loanword-corroborated.mjs")
    args = parser.parse_args()
    for path, expected in zip((args.unidic, args.jmdict, args.kaikki), DIGESTS):
        with path.open("rb") as f:
            if hashlib.file_digest(f, "sha256").hexdigest() != expected:
                raise ValueError("Unexpected input digest for " + path.name)
    data = derive(features(args.unidic), jmdict(args.jmdict), etymologies(args.kaikki))
    data.update(dotted_variants(args.jmdict, data))
    header = """// Generated by scripts/generate-corroborated-loanwords.py. Do not edit.
// JMdict sequence + U UniDic / W English Wiktionary / B both / C verified compound.
// Attribution and license terms in THIRD_PARTY_NOTICES.md.
export const CORROBORATED = """
    rows = "\n".join(f"{k}\t{origin}\t{seq}\t{source}" for k, (origin, seq, source) in sorted(data.items()))
    args.output.write_bytes((header + chr(96) + rows + chr(96) + ";\n").encode())
    print(f"Corroborated whole spellings before runtime overrides: {len(data)}")


if __name__ == "__main__":
    main()
