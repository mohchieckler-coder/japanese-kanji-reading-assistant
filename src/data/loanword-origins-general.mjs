// Spelling pairs checked against each Japanese etymology on English
// Wiktionary (contributors, https://creativecommons.org/licenses/by-sa/4.0/).
// No definitions or examples are included. Use a revision link where available.
const word = (surface, origin, revision) => Object.freeze({
  surface, origin, language: "en", boundary: "whole",
  source: revision ? "https://en.wiktionary.org/w/index.php?oldid=" + revision + "#Japanese"
    : "https://en.wiktionary.org/wiki/" + encodeURIComponent(surface) + "#Japanese",
  negative: surface + "ズム"
});

export const GENERAL_WORDS = Object.freeze([
  word("カバー", "cover"),
  word("ブック", "book"),
  word("レンジ", "range"),
  word("ブランド", "brand", 85389747),
  word("アイテム", "item", 92274505),
  word("ハードル", "hurdle", 92274214),
  word("チケット", "ticket", 92435458),
  word("プロデューサー", "producer"),
  word("スムーズ", "smooth"),
  word("プレゼント", "present"),
  word("ブーム", "boom", 92198061),
  word("リアル", "real"),
  word("ボリューム", "volume", 92215214),
  word("ライフスタイル", "lifestyle", 91625707),
  word("コーディネート", "coordinate"),
  word("ヒント", "hint", 92456111),
  word("ショップ", "shop", 92159863),
  word("デザイナー", "designer", 92247754),
  word("スケッチ", "sketch"),
  word("チームワーク", "teamwork", 92233114),
  word("ケーキ", "cake"),
  word("エピソード", "episode"),
  word("ユニーク", "unique", 91396956),
  word("エンターテインメント", "entertainment"),
  word("プライベート", "private"),
  word("クリエイティブ", "creative", 92246702),
  word("カスタマー", "customer", 78206930),
  word("シングルス", "singles", 92264209),
  word("コンビニエンスストア", "convenience store"),
  word("タッチ", "touch"),
  word("ポテトチップス", "potato chips", 89942134),
  word("オリジナル", "original"),
  word("ターゲット", "target", 87676801),
  word("マネージャー", "manager", 92198098),
  word("マーケティング", "marketing", 85335435),
  word("グラフィック", "graphic", 92197840)
]);
