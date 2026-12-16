// Complete forms only, checked against Japanese dictionaries, glossaries or
// bilingual institutional usage. The URLs point to the spelling evidence.
const kotobank = (slug) => "https://kotobank.jp/word/" + encodeURIComponent(slug);

function word(surface, origin, source, negative) {
  return Object.freeze({ surface, origin, language: "en", source, negative, boundary: "whole" });
}

export const COMMUNITY_WORDS = Object.freeze([
  // Education, public space and community planning.
  word("スタディツアー", "study tour", "https://www.waseda.jp/inst/wavoc/students/tour/?lng=en", "スタディツアープラン"),
  word("プロフェッショナルスクール", "professional school",
    "https://www.jstage.jst.go.jp/article/jaher/7/0/7_7/_pdf/-char/ja#page=7", "プロフェッショナルスクールガイド"),
  word("リサーチパーク", "research park", kotobank("りさーちぱーく-657585"), "リサーチパークビル"),
  word("サードプレイス", "third place", "https://mba.globis.ac.jp/about_mba/glossary/detail-20915.html", "サードプレイスカフェ"),
  word("パークマネジメント", "park management", "https://www.parkmanagement.jp/overview", "パークマネジメントセミナー"),
  word("ニュータウン", "new town", kotobank("にゆーたうん-3162483"), "ニュータウンセンター"),
  word("パブリック", "public", kotobank("ぱぶりつく-3216332"), "パブリックビューイング"),
  word("セクター", "sector", "https://kotobank.jp/ejword/sector", "セクターコード"),

  // Art and cultural activities.
  word("コンテンポラリーダンス", "contemporary dance", kotobank("こんてんぽらりーだんす-1710858"), "コンテンポラリーダンスフェス"),
  word("クリエイティブディレクター", "creative director", kotobank("くりえーていぶでいれくたー-486065"), "クリエイティブディレクターズ"),
  word("ナラティブ", "narrative", kotobank("ならていぶ-3162050"), "ナラティブセラピー"),
  word("アートイベント", "art event", "https://visipri.com/art-dictionary/0055-ArtEvents.php", "アートイベントマップ"),
  word("ギャラリースペース", "gallery space", "https://leiohana.jp/gallery-space/", "ギャラリースペースレンタル"),
  word("キャスト", "cast", "https://kotobank.jp/ejword/cast", "ミスキャスト"),

  // Everyday life.
  word("ポストカード", "postcard", kotobank("ぽすとかーど-3218706"), "ポストカードセット"),
  word("レター", "letter", kotobank("れたー-3220799"), "レターパック"),
  word("ノベルティ", "novelty", "https://www.jhs.ac.jp/guide/glossary/2908.php", "ノベルティグッズ"),
  word("クリスマスプレゼント", "Christmas present", "https://eikaiwa.dmm.com/uknow/questions/71655/", "クリスマスプレゼントキャンペーン"),
  word("シャッター", "shutter", kotobank("しやつたー-3154250"), "シャッターチャンス"),
  word("ブルワリー", "brewery", kotobank("ぶりゆわりー-3217902"), "ブルワリーツアー"),
  word("マイクロブルワリー", "microbrewery", "https://beer-cruise.net/beer/glossary.html", "マイクロブルワリーガイド"),
]);
