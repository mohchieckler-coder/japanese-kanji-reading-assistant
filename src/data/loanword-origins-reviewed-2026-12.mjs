import { COMMUNITY_WORDS } from "./loanword-origins-community.mjs";
import { GENERAL_WORDS } from "./loanword-origins-general.mjs";
import { SPORTS_STUDY_WORDS } from "./loanword-origins-sports-study.mjs";
import { TECHNOLOGY_WORDS } from "./loanword-origins-technology.mjs";

// Source spellings only. No dictionary definitions or example passages are
// copied. Each review includes a counterexample for the executable tests.
const reviewedAt = "2026-12-16";
const kotobank = (slug) => "https://kotobank.jp/word/" + encodeURIComponent(slug);
const eWords = (term) => "https://e-words.jp/w/" + encodeURIComponent(term) + ".html";
const careerCourse = "https://class.admin.tus.ac.jp/slResult/2025/japanese/syllabusHtml/SyllabusHtml.2025.994631A.html";
const lego = "https://www.lego.com/ja-jp/product/starter-kit-2000414";

function review(id, surface, origin, url, negative, {
  language = "en", kind = "lexical", boundary = "whole"
} = {}) {
  return Object.freeze({
    id: "review-" + id, sourceId: "review-" + id, reviewedAt,
    surface, language, origin, url, negative, kind, boundary
  });
}

// Entries with different donors or senses need evidence adjacent to the match.
const contextual = (surface, origin, negative, language = "en", source) =>
  review("cue-" + surface, surface, origin,
    source || "https://en.wiktionary.org/wiki/" + encodeURIComponent(surface) + "#Japanese",
    negative, { language, kind: "contextual", boundary: "local" });

const additional = [...COMMUNITY_WORDS, ...GENERAL_WORDS, ...SPORTS_STUDY_WORDS, ...TECHNOLOGY_WORDS].map(row =>
  review("word-" + row.surface, row.surface, row.origin, row.source, row.negative, {
    language: row.language,
    boundary: row.boundary,
    kind: row.boundary === "whole" ? "lexical" : "contextual"
  }));

// These are whole spellings, not productive prefixes, suffixes or guessed
// expansions of clippings.
export const REVIEWED_WHOLE_WORDS = Object.freeze([
  ...additional.filter(row => row.boundary === "whole"),
  review("parts", "パーツ", "parts", kotobank("ぱーつ-3215808"), "スポーツパーツ"),
  review("facilitator", "ファシリテーター", "facilitator", kotobank("ふあしりてーたー-3217297"), "ファシリテータ"),
  review("tower", "タワー", "tower", kotobank("たわー-3213806"), "スーパータワーリング"),
  review("guest", "ゲスト", "guest", kotobank("げすと-3180468"), "映画のゲスト", { boundary: "guest" }),
  review("advice", "アドバイス", "advice", kotobank("あどばいす-3206628"), "アドバイザー"),
  review("approach", "アプローチ", "approach", kotobank("あぷろーち-3177390"), "アプローチング"),
  review("lecture", "レクチャー", "lecture", kotobank("れくちやー-3220744"), "レクチャラー"),
  review("group-work", "グループワーク", "group work", kotobank("ぐるーぷわーく-3150836"), "グループワーカー"),
  review("slide", "スライド", "slide", kotobank("すらいど-3156773"), "スライダー"),
  review("timing", "タイミング", "timing", kotobank("たいみんぐ-3213599"), "タイム"),
  review("motif", "モチーフ", "motif", kotobank("もちーふ-3173264"), "ライトモチーフ", { language: "fr" }),
  review("well-being", "ウェルビーイング", "well-being", "https://www.aist.go.jp/aist_j/magazine/20250226.html", "ウェルビー"),

  // Web, study and software usage. ソース alone may instead refer to sauce.
  review("logout", "ログアウト", "logout", eWords("ログアウト"), "ログアウトレット"),
  review("data-source", "データソース", "data source", eWords("データソース"), "ソース"),
  review("communication", "コミュニケーション", "communication", kotobank("こみゆにけーしよん-3151944"), "コミュニケ"),
  review("guide", "ガイド", "guide", kotobank("がいど-3209115"), "ガイドライン"),
  review("check", "チェック", "check", kotobank("ちえつく-1561696"), "メディカルチェック"),
  review("resource", "リソース", "resource", kotobank("りそーす-3220442"), "リソースフル"),
  review("screenshot", "スクリーンショット", "screenshot", kotobank("すくりーんしよつと-3212615"), "スクショ"),
  review("mailing-list", "メーリングリスト", "mailing list", kotobank("めーりんぐりすと-3189456"), "リスト"),
  review("site-map", "サイトマップ", "site map", kotobank("さいとまつぷ-3211222"), "マップ"),
  review("privacy-policy", "プライバシーポリシー", "privacy policy", eWords("プライバシーポリシー"), "ポリシー")
]);

// Kept out of the unconditional lookup and the compound segmentation index.
// Component labels describe the parts, never an official course/product name.
export const REVIEWED_CONTEXT_WORDS = Object.freeze([
  ...additional.filter(row => row.boundary !== "whole"),
  contextual("リスト", "list", "作曲家のリスト"),
  contextual("ベース", "base", "バンドでベースを弾く"),
  contextual("パン", "pão", "カメラをパンする", "pt"),
  contextual("リード", "lead", "犬用のリード", "en", kotobank("りーど-1607878")),
  contextual("グローブ", "glove", "グローブ座で観劇"),
  contextual("ロール", "roll", "システム利用者のロール"),
  contextual("ベスト", "best", "ベストを着る"),
  contextual("タイム", "time", "料理にタイムを入れる"),
  contextual("メイン", "main", "米国のメイン州"),
  contextual("ニーズ", "needs", "アジアニーズ諸国"),
  contextual("リスク", "risk", "リスク氏"),
  contextual("パート", "part", "パートの時給"),
  contextual("ライン", "line", "ライン川流域"),
  contextual("レート", "rate", "レート氏"),
  contextual("ミニ", "mini", "ミニに試乗"),
  contextual("トレーナー", "trainer", "トレーナーを着る"),
  review("career", "キャリア", "career", kotobank("きやりあ-3179768"), "携帯キャリアの回線", {
    kind: "contextual", boundary: "career"
  }),
  review("career-design", "キャリアデザイン", "career · design", careerCourse, "通信キャリアデザイン", {
    kind: "components", boundary: "career"
  }),
  review("global-career-design", "グローバルキャリアデザイン", "global · career · design", careerCourse,
    "航空グローバルキャリアデザイン", { kind: "components", boundary: "career" }),
  review("brick", "ブロック", "block", kotobank("ぶろつく-1588534"), "経済ブロックを作る", {
    kind: "contextual", boundary: "toy"
  }),
  review("tool", "ツール", "tool", eWords("ツール"), "ツール・ド・フランス", {
    kind: "contextual", boundary: "software"
  }),
  review("lego", "レゴ", "LEGO", lego, "レゴリス", { kind: "brand", boundary: "lego" }),
  review("serious-play", "シリアスプレイ", "SERIOUS PLAY", lego, "シリアスプレイ", {
    kind: "brand", boundary: "serious-play"
  }),
  review("lego-block", "レゴブロック", "LEGO · block", lego, "レゴブロック氏", {
    kind: "components", boundary: "lego-block"
  }),
  review("hygge", "ヒュッゲ", "hygge", "https://denmark.dk/people-and-culture/hygge",
    "ヒュッゲ（Hygge）", { language: "da", kind: "cited", boundary: "hygge" })
]);
