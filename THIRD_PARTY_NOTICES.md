# Third-Party Notices

The browser extension distribution includes third-party software and data
bundled into the generated JavaScript and local dictionary assets. npm package
versions are resolved by `package-lock.json`; the JMdict conversion is pinned by
the generated data metadata and its reproducible generator.

This notice does not select or grant a license for this project's original
source code. It only identifies the licenses that apply to the listed
third-party components.

| Component | Version | Relationship | License and notice files |
| --- | ---: | --- | --- |
| kuromoji | 0.1.2 | Direct runtime dependency; tokenizer code and dictionary assets are distributed | [Apache-2.0 license](third_party_licenses/kuromoji/LICENSE-2.0.txt), [upstream notice](third_party_licenses/kuromoji/NOTICE.md) |
| async | 2.6.4 | Runtime dependency of kuromoji; bundled into the content script | [MIT license](third_party_licenses/async/LICENSE) |
| lodash | 4.18.1 | Runtime dependency of async; bundled into the content script | [MIT license](third_party_licenses/lodash/LICENSE) |
| doublearray | 0.0.2 | Runtime dependency of kuromoji; bundled into the content script | [MIT license](third_party_licenses/doublearray/LICENSE.txt) |
| zlibjs | 0.3.1 | Runtime dependency of kuromoji; bundled into the content script | [MIT license](third_party_licenses/zlibjs/LICENSE) |
| JMdict English data | 2026-08-17 via jmdict-simplified 3.6.2+20260817122448 | A filtered table of complete, explicitly sourced, non-wasei katakana loanword origins is bundled locally | [JMdict notice](third_party_licenses/jmdict/JMdict-NOTICE.md), [EDRDG General Dictionary Licence](third_party_licenses/jmdict/EDRDG-GENERAL-DICTIONARY-LICENCE.txt), [CC BY-SA 4.0 legal code](third_party_licenses/jmdict/CC-BY-SA-4.0.txt) |
| 国立国語研究所「外来語」言い換え提案 | 第1回～第4回総集編 | Reference source for 78 independently reviewed lexical origin facts; explanatory prose and the source table are not redistributed verbatim | [NINJAL source page](https://www2.ninjal.ac.jp/gairaigo/Teian1_4/iikaego.html) |
| English Wiktionary contributors | Japanese entries consulted in December 2026 | Selected spelling pairs and immediate source languages, with new contextual rules and test examples | [Wiktionary](https://en.wiktionary.org/), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), [entry references](https://github.com/mohchieckler-coder/japanese-kanji-reading-assistant/tree/main/src/data) |
| Additional dictionaries and institutional publications | December 2026 | Reference sources for the spelling and use of individual loanwords. Dictionary definitions and articles are not reproduced. | [Kotobank](https://kotobank.jp/), [IT Dictionary e-Words](https://e-words.jp/), [individual source links](https://github.com/mohchieckler-coder/japanese-kanji-reading-assistant/blob/main/src/data/loanword-origins-reviewed-2026-12.mjs) |
| UniDic-CWJ | [2025.12, NINJAL](https://clrd.ninjal.ac.jp/unidic_archive/2512/unidic-cwj-202512.zip) | Selected foreign-origin lexeme spellings, intersected with the pinned JMdict data. The compiled dictionary, analyzer and model are not distributed. | [BSD license and copyright](#unidic-bsd-license) |
| English Wiktionary contributors via [Kaikki.org](https://kaikki.org/dictionary/Japanese/) | Japanese entries, December 2026 retrieval | Selected immediate donor spellings and disambiguation checks. The source for a term is its Japanese section on English Wiktionary. | [CC BY-SA 4.0](third_party_licenses/jmdict/CC-BY-SA-4.0.txt) |

The additional generated dictionary in src/data/loanword-corroborated.mjs is
distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
It includes spelling pairs with JMdict entry numbers, derived using filtering,
evidence comparison and whole-word checks. U denotes UniDic, W English
Wiktionary, B both, and C a JMdict compound checked against its components.
Dotted variants are included only when the same JMdict record lists the
undotted spelling. Component evidence alone does not authorize a new entry.
Exact input hashes are pinned in scripts/generate-corroborated-loanwords.py.
To view the history of an individual Wiktionary entry, open
https://en.wiktionary.org/wiki/ followed by the UTF-8 encoded Japanese spelling
and select its history. Kaikki data was extracted with Wiktextract by Tatu
Ylonen and contributors.

The npm files under `third_party_licenses/` are verbatim copies shipped by the
corresponding packages. JMdict attribution and licence files accompany the
generated subset. The NINJAL reference layer stores only independently reviewed
term/origin facts plus a source identifier. Before each published update,
refresh third-party copies and regenerate the JMdict table from a current pinned
release.

## UniDic BSD license

```text
Copyright (c) 2023 National Institute for Japanese Language and Linguistics

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are
met:

 * Redistributions of source code must retain the above copyright
   notice, this list of conditions and the following disclaimer.

 * Redistributions in binary form must reproduce the above copyright
   notice, this list of conditions and the following disclaimer in the
   documentation and/or other materials provided with the
   distribution.

 * Neither the name of the UniDic Consortium nor the names of its
   contributors may be used to endorse or promote products derived
   from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
"AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR
A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT
OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE,
DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY
THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```
