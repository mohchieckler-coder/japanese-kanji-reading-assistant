import {
  JMDICT_LOANWORD_ORIGINS,
  JMDICT_LOANWORD_ORIGIN_METADATA
} from "./data/loanword-origins-jmdict.mjs";
import {
  REVIEWED_CORE_LOANWORD_DEFINITIONS
} from "./data/loanword-origins-reviewed-core.mjs";
import {
  NINJAL_LOANWORD_SOURCE,
  NINJAL_REVIEWED_LOANWORD_DEFINITIONS
} from "./data/loanword-origins-ninjal-reviewed.mjs";
import {
  REVIEWED_CONTEXT_WORDS,
  REVIEWED_WHOLE_WORDS
} from "./data/loanword-origins-reviewed-2026-12.mjs";

export { JMDICT_LOANWORD_ORIGIN_METADATA, NINJAL_LOANWORD_SOURCE };

// Curated origins for established katakana loanwords.
//
// This catalog is deliberately conservative. It records only words whose
// source language and source form are well established; proper names,
// onomatopoeia, and speculative wasei-eigo expansions do not belong here.
// `language` identifies the immediate donor language normally cited by
// Japanese dictionaries, while `countryMark` uses the conventional Japanese
// one-kanji country abbreviation requested by the UI.

const REVIEWED_AT = "2026-08-22";

export const LOANWORD_LANGUAGE_MARKS = Object.freeze({
  en: null,
  fr: "仏",
  de: "独",
  es: "西",
  it: "伊",
  nl: "蘭",
  pt: "葡",
  ru: "露",
  zh: "中",
  ko: "韓",
  no: "諾",
  fi: "芬",
  tr: "土",
  la: "羅",
  el: "希",
  vi: "越",
  sa: "梵",
  th: "泰",
  hi: "印",
  sv: "瑞",
  mn: "蒙",
  hu: "洪",
  ms: "馬",
  da: "丁",
  cs: "捷"
});

const LEGACY_CURATED_LOANWORD_DEFINITIONS = Object.freeze([
  // English. English origins intentionally have no country mark.
  ["en-account", "en", "account", ["アカウント"]],
  ["en-access", "en", "access", ["アクセス"]],
  ["en-update", "en", "update", ["アップデート"]],
  ["en-algorithm", "en", "algorithm", ["アルゴリズム"]],
  ["en-animation", "en", "animation", ["アニメーション"]],
  ["en-event", "en", "event", ["イベント"]],
  ["en-interview", "en", "interview", ["インタビュー"]],
  ["en-web", "en", "web", ["ウェブ"]],
  ["en-engine", "en", "engine", ["エンジン"]],
  ["en-online", "en", "online", ["オンライン"]],
  ["en-offline", "en", "offline", ["オフライン"]],
  ["en-camera", "en", "camera", ["カメラ"]],
  ["en-cloud", "en", "cloud", ["クラウド"]],
  ["en-click", "en", "click", ["クリック"]],
  ["en-game", "en", "game", ["ゲーム"]],
  ["en-content", "en", "content", ["コンテンツ"]],
  ["en-computer", "en", "computer", ["コンピューター", "コンピュータ"]],
  ["en-server", "en", "server", ["サーバー", "サーバ"]],
  ["en-site", "en", "site", ["サイト"]],
  ["en-system", "en", "system", ["システム"]],
  ["en-sports", "en", "sports", ["スポーツ"]],
  ["en-smartphone", "en", "smartphone", ["スマートフォン"]],
  ["en-security", "en", "security", ["セキュリティ"]],
  ["en-software", "en", "software", ["ソフトウェア"]],
  ["en-download", "en", "download", ["ダウンロード"]],
  ["en-data", "en", "data", ["データ"]],
  ["en-database", "en", "database", ["データベース", "データ・ベース"]],
  ["en-digital", "en", "digital", ["デジタル"]],
  ["en-television", "en", "television", ["テレビ"]],
  ["en-network", "en", "network", ["ネットワーク"]],
  ["en-news", "en", "news", ["ニュース"]],
  ["en-hardware", "en", "hardware", ["ハードウェア"]],
  ["en-file", "en", "file", ["ファイル"]],
  ["en-browser", "en", "browser", ["ブラウザー", "ブラウザ"]],
  ["en-privacy", "en", "privacy", ["プライバシー"]],
  ["en-program", "en", "program", ["プログラム"]],
  ["en-page", "en", "page", ["ページ"]],
  ["en-mail", "en", "mail", ["メール"]],
  ["en-model", "en", "model", ["モデル"]],
  ["en-link", "en", "link", ["リンク"]],
  ["en-login", "en", "login", ["ログイン"]],
  ["en-report", "en", "report", ["レポート"]],
  ["en-hotel", "en", "hotel", ["ホテル"]],
  ["en-taxi", "en", "taxi", ["タクシー"]],
  ["en-sandwich", "en", "sandwich", ["サンドイッチ"]],

  // French.
  ["fr-coup-etat", "fr", "coup d'État", ["クーデター"]],
  ["fr-enquete", "fr", "enquête", ["アンケート"]],
  ["fr-atelier", "fr", "atelier", ["アトリエ"]],
  ["fr-a-la-carte", "fr", "à la carte", ["アラカルト", "ア・ラ・カルト"]],
  ["fr-hors-doeuvre", "fr", "hors-d'œuvre", ["オードブル"]],
  ["fr-gourmet", "fr", "gourmet", ["グルメ"]],
  ["fr-concours", "fr", "concours", ["コンクール"]],
  ["fr-conte", "fr", "conte", ["コント"]],
  ["fr-genre", "fr", "genre", ["ジャンル"]],
  ["fr-dessin", "fr", "dessin", ["デッサン"]],
  ["fr-debut", "fr", "début", ["デビュー"]],
  ["fr-ballet", "fr", "ballet", ["バレエ"]],
  ["fr-boutique", "fr", "boutique", ["ブティック"]],
  ["fr-mayonnaise", "fr", "mayonnaise", ["マヨネーズ"]],
  ["fr-reportage", "fr", "reportage", ["ルポルタージュ"]],
  ["fr-silhouette", "fr", "silhouette", ["シルエット"]],
  ["fr-crayon", "fr", "crayon", ["クレヨン"]],
  ["fr-restaurant", "fr", "restaurant", ["レストラン"]],
  ["fr-etiquette", "fr", "étiquette", ["エチケット"]],
  ["fr-cabaret", "fr", "cabaret", ["キャバレー"]],
  ["fr-parfait", "fr", "parfait", ["パフェ"]],
  ["fr-potage", "fr", "potage", ["ポタージュ"]],
  ["fr-croissant", "fr", "croissant", ["クロワッサン"]],
  ["fr-chanson", "fr", "chanson", ["シャンソン"]],

  // German.
  ["de-arbeit", "de", "Arbeit", ["アルバイト"]],
  ["de-allergie", "de", "Allergie", ["アレルギー"]],
  ["de-energie", "de", "Energie", ["エネルギー"]],
  ["de-gips", "de", "Gips", ["ギプス"]],
  ["de-karte", "de", "Karte", ["カルテ"]],
  ["de-neurose", "de", "Neurose", ["ノイローゼ"]],
  ["de-maerchen", "de", "Märchen", ["メルヘン"]],
  ["de-gelaende", "de", "Gelände", ["ゲレンデ"]],
  ["de-rucksack", "de", "Rucksack", ["リュックサック"]],
  ["de-seminar", "de", "Seminar", ["ゼミナール"]],
  ["de-thema", "de", "Thema", ["テーマ"]],
  ["de-vakzin", "de", "Vakzin", ["ワクチン"]],
  ["de-natrium", "de", "Natrium", ["ナトリウム"]],
  ["de-kalium", "de", "Kalium", ["カリウム"]],

  // Spanish.
  ["es-guerrilla", "es", "guerrilla", ["ゲリラ"]],
  ["es-tortilla", "es", "tortilla", ["トルティーヤ"]],
  ["es-salsa", "es", "salsa", ["サルサ"]],
  ["es-paella", "es", "paella", ["パエリア"]],
  ["es-flamenco", "es", "flamenco", ["フラメンコ"]],
  ["es-siesta", "es", "siesta", ["シエスタ"]],
  ["es-macho", "es", "macho", ["マッチョ"]],
  ["es-el-nino", "es", "El Niño", ["エルニーニョ"]],
  ["es-armadillo", "es", "armadillo", ["アルマジロ"]],

  // Italian.
  ["it-opera", "it", "opera", ["オペラ"]],
  ["it-sonata", "it", "sonata", ["ソナタ"]],
  ["it-tempo", "it", "tempo", ["テンポ"]],
  ["it-piano", "it", "piano", ["ピアノ"]],
  ["it-forte", "it", "forte", ["フォルテ"]],
  ["it-soprano", "it", "soprano", ["ソプラノ"]],
  ["it-aria", "it", "aria", ["アリア"]],
  ["it-ballerina", "it", "ballerina", ["バレリーナ"]],
  ["it-carpaccio", "it", "carpaccio", ["カルパッチョ"]],
  ["it-tiramisu", "it", "tiramisù", ["ティラミス"]],
  ["it-pasta", "it", "pasta", ["パスタ"]],
  ["it-pizza", "it", "pizza", ["ピザ"]],
  ["it-risotto", "it", "risotto", ["リゾット"]],
  ["it-gelato", "it", "gelato", ["ジェラート"]],
  ["it-espresso", "it", "espresso", ["エスプレッソ"]],
  ["it-cappuccino", "it", "cappuccino", ["カプチーノ"]],

  // Dutch (historical direct loans into Japanese).
  ["nl-glas", "nl", "glas", ["ガラス"]],
  ["nl-koffie", "nl", "koffie", ["コーヒー"]],
  ["nl-bier", "nl", "bier", ["ビール"]],
  ["nl-ransel", "nl", "ransel", ["ランドセル"]],
  ["nl-gom", "nl", "gom", ["ゴム"]],
  ["nl-blik", "nl", "blik", ["ブリキ"]],
  ["nl-pincet", "nl", "pincet", ["ピンセット"]],
  ["nl-orgel", "nl", "orgel", ["オルゴール"]],
  ["nl-lens", "nl", "lens", ["レンズ"]],

  // Portuguese (historical direct loans into Japanese).
  ["pt-sabao", "pt", "sabão", ["シャボン"]],
  ["pt-vidro", "pt", "vidro", ["ビードロ"]],
  ["pt-confeito", "pt", "confeito", ["コンペイトウ", "コンペイトー"]],
  ["pt-tabaco", "pt", "tabaco", ["タバコ"]],
  ["pt-jorro", "pt", "jorro", ["ジョウロ"]],
  ["pt-carta", "pt", "carta", ["カルタ"]],
  ["pt-cristao", "pt", "cristão", ["キリシタン"]],

  // Russian.
  ["ru-ikra", "ru", "икра", ["イクラ"]],
  ["ru-norma", "ru", "норма", ["ノルマ"]],
  ["ru-kombinat", "ru", "комбинат", ["コンビナート"]],
  ["ru-troika", "ru", "тройка", ["トロイカ"]],
  ["ru-pechka", "ru", "печка", ["ペチカ"]],
  ["ru-pirozhki", "ru", "пирожки", ["ピロシキ"]],
  ["ru-borshch", "ru", "борщ", ["ボルシチ"]],
  ["ru-vodka", "ru", "водка", ["ウォッカ"]],

  // Other high-confidence direct loans.
  ["zh-jiaozi", "zh", "餃子", ["ギョーザ", "ギョウザ"]],
  ["zh-shaomai", "zh", "燒賣", ["シューマイ"]],
  ["zh-chaofan", "zh", "炒飯", ["チャーハン"]],
  ["zh-majiang", "zh", "麻將", ["マージャン"]],
  ["zh-wulong", "zh", "烏龍", ["ウーロン"]],
  ["ko-gimchi", "ko", "김치", ["キムチ"]],
  ["ko-bibimbap", "ko", "비빔밥", ["ビビンバ", "ピビンパ"]],
  ["ko-namul", "ko", "나물", ["ナムル"]],
  ["ko-makgeolli", "ko", "막걸리", ["マッコリ"]],
  ["ko-jjigae", "ko", "찌개", ["チゲ"]],
  ["ko-tteokbokki", "ko", "떡볶이", ["トッポッキ"]],
  ["no-ski", "no", "ski", ["スキー"]],
  ["fi-sauna", "fi", "sauna", ["サウナ"]]
]);

function reviewedDefinition(review) {
  return [review.id, review.language, review.origin, [review.surface], review];
}

const CURATED_LOANWORD_DEFINITIONS = Object.freeze([
  ...LEGACY_CURATED_LOANWORD_DEFINITIONS,
  ...REVIEWED_CORE_LOANWORD_DEFINITIONS,
  ...NINJAL_REVIEWED_LOANWORD_DEFINITIONS,
  ...REVIEWED_WHOLE_WORDS.map(reviewedDefinition)
]);

const JMDICT_LANGUAGE_CODES = Object.freeze({
  eng: "en",
  fre: "fr",
  ger: "de",
  spa: "es",
  ita: "it",
  dut: "nl",
  por: "pt",
  rus: "ru",
  chi: "zh",
  kor: "ko",
  nor: "no",
  fin: "fi",
  tur: "tr",
  lat: "la",
  gre: "el",
  vie: "vi",
  san: "sa",
  tha: "th",
  hin: "hi",
  swe: "sv",
  mon: "mn",
  hun: "hu",
  may: "ms",
  dan: "da",
  cze: "cs"
});

const CURATED_SURFACES = new Set(
  CURATED_LOANWORD_DEFINITIONS.flatMap(([, , , surfaces]) => surfaces)
);

// JMdict records the historical source forms of some foreign place names.
// They are useful dictionary facts, but this feature labels lexical
// loanwords, not people or places. Keep the high-frequency geographic forms
// that appear in news copy out of the automatic layer so pages do not show
// distracting annotations such as ロシア -> （露）Rossiya.
const GENERATED_SURFACE_BLOCKLIST = new Set([
  // Common homographs whose source form or immediate donor language cannot be
  // selected safely from spelling alone.
  "ウイルス",
  "ウィルス",
  "アル",
  "イオン",
  "イス",
  "カテゴリー",
  "カテゴリ",
  "ガス",
  "クラブ",
  "スイス",
  "スプリント",
  "タイム",
  "チップ",
  "ドン",
  "トランプ",
  "フレーズ",
  "ブロック",
  "バス",
  "パン",
  "ボタン",
  "マラソン",
  "メジャー",
  "リスク",
  "リスト",
  "カッパ",
  "メス",
  "ヨーグルト",
  "ロコ",
  "ロン",

  // Foreign place names are dictionary facts rather than lexical loanwords.
  "イギリス",
  "イタリア",
  "ウィーン",
  "オランダ",
  "ギリシャ",
  "サイゴン",
  "トルコ",
  "ドイツ",
  "パレスチナ",
  "プラハ",
  "ミュンヘン",
  "モスクワ",
  "ヨーロッパ",
  "ロシア"
]);

// JMdict supplies the broad, pinned dictionary layer. Curated entries win on
// duplicate spellings so reviewed modern forms and donor languages remain
// stable across future dictionary regeneration.
const GENERATED_LOANWORD_DEFINITIONS = JMDICT_LOANWORD_ORIGINS
  .filter(([surface]) =>
    !CURATED_SURFACES.has(surface) && !GENERATED_SURFACE_BLOCKLIST.has(surface)
  )
  .map(([surface, rawLanguage, origin], index) => {
    const language = JMDICT_LANGUAGE_CODES[rawLanguage];
    if (!language) {
      throw new Error(`Unknown JMdict loanword language: ${rawLanguage}`);
    }
    return Object.freeze([
      `jmdict-${rawLanguage}-${String(index).padStart(4, "0")}`,
      language,
      origin,
      Object.freeze([surface])
    ]);
  });

function defineLoanword([id, language, origin, rawSurfaces, evidence = null], source = "curated") {
  const countryMark = LOANWORD_LANGUAGE_MARKS[language];
  if (countryMark === undefined) {
    throw new Error(`Unknown loanword language: ${language}`);
  }
  const surfaces = Object.freeze([...rawSurfaces]);
  return Object.freeze({
    id,
    languageCode: language,
    languageLabel: countryMark,
    language,
    countryMark,
    origin,
    surfaces,
    kind: evidence?.kind ?? (id === "en-professional" ? "contextual" : "lexical"),
    boundary: evidence?.boundary ?? null,
    confidence: source === "curated" ? "high" : "dictionary",
    reviewedAt: source === "curated"
      ? evidence?.reviewedAt ?? REVIEWED_AT
      : JMDICT_LOANWORD_ORIGIN_METADATA.dictionaryDate,
    source,
    sourceId: typeof evidence?.sourceId === "string" ? evidence.sourceId : null
  });
}

export const LOANWORD_ORIGINS = Object.freeze(
  [
    ...CURATED_LOANWORD_DEFINITIONS.map((definition) => defineLoanword(definition)),
    ...GENERATED_LOANWORD_DEFINITIONS.map((definition) => defineLoanword(definition, "jmdict"))
  ]
);

const SURFACE_INDEX = new Map();
const CONTEXT_INDEX = new Map(REVIEWED_CONTEXT_WORDS.map((review) => [
  review.surface, defineLoanword(reviewedDefinition(review))
]));
for (const entry of LOANWORD_ORIGINS) {
  for (const surface of entry.surfaces) {
    if (SURFACE_INDEX.has(surface)) {
      throw new Error(`Duplicate loanword surface: ${surface}`);
    }
    SURFACE_INDEX.set(surface, entry);
  }
}

const MATCH_CANDIDATES_BY_FIRST_CHARACTER = new Map();
for (const [surface, entry] of SURFACE_INDEX) {
  const firstCharacter = surface[0];
  const candidates = MATCH_CANDIDATES_BY_FIRST_CHARACTER.get(firstCharacter) ?? [];
  candidates.push(Object.freeze({ surface, entry }));
  MATCH_CANDIDATES_BY_FIRST_CHARACTER.set(firstCharacter, candidates);
}
for (const [firstCharacter, candidates] of MATCH_CANDIDATES_BY_FIRST_CHARACTER) {
  candidates.sort((left, right) =>
    right.surface.length - left.surface.length || left.surface.localeCompare(right.surface, "ja")
  );
  MATCH_CANDIDATES_BY_FIRST_CHARACTER.set(firstCharacter, Object.freeze(candidates));
}

// The middle dot is punctuation and therefore a safe separator between two
// independently annotatable katakana words. It remains allowed *inside* an
// explicitly cataloged surface such as ア・ラ・カルト.
const KATAKANA_WORD_CHARACTER = /^[\p{Script=Katakana}ーｰ\u3099\u309a\uff9e\uff9f]$/u;

function isKatakanaWordCharacter(character) {
  return Boolean(character) && KATAKANA_WORD_CHARACTER.test(character);
}

function hasSafeKatakanaBoundaries(text, start, end, context) {
  return !isKatakanaWordCharacter(start ? text[start - 1] : context.prefix.at(-1)) &&
    !isKatakanaWordCharacter(text[end] ?? context.suffix[0]);
}

// Fold only kana width and voiced pairs. Never normalize the whole page:
// NFKC would also change symbols, fractions and other unrelated characters.
// The map stores UTF-16 boundaries, including both units of a surrogate pair.
const KANA_FOLD = /[ァ-ヺｦ-ﾝ][\u3099\u309aﾞﾟ]|[･ｦ-ﾟ]/gu;

function matchView(original) {
  if (!/[･ｦ-ﾟ\u3099\u309a]/u.test(original)) {
    return { text: original, original, offsets: null };
  }
  const offsets = [0];
  let cursor = 0;
  const text = original.replace(KANA_FOLD, (part, start) => {
    while (cursor < start) offsets.push(++cursor);
    const folded = part.normalize("NFKC");
    for (let i = 1; i <= folded.length; i += 1) {
      offsets.push(start + (i === folded.length ? part.length : i));
    }
    cursor = start + part.length;
    return folded;
  });
  while (cursor < original.length) offsets.push(++cursor);
  return { text, original, offsets };
}

function foldContext(value) {
  return typeof value === "string" ? value.replace(KANA_FOLD, (s) => s.normalize("NFKC")) : "";
}

const PROFESSIONAL_CONTEXT_BEFORE = /(?:元|現役|女子|男子|若手|トップ|ベテラン|アマ(?:チュア)?(?:から)?|職業)$/u;
const PROFESSIONAL_CONTEXT_AFTER = /^(?:野球|スポーツ|選手|契約|入り|転向|棋士|レス|ゴルファー|テニス|サッカー|ボクサー|レーサー|リーグ|チーム|コーチ|仕様|版|向け|用|並み|級|として|にな(?:る|った)|の(?:世界|仕事|選手)|が(?:参加|出場|指導)|を(?:目指|育成))/u;

function lacksRequiredLoanwordContext(text, surface, start, end, context = {}) {
  // マルク・ブロック refers to Marc Bloch, not the German currency.
  if (surface === "マルク" && /^[・\s]+ブロック/u.test(text.slice(end) + context.suffix)) {
    return true;
  }
  if (/^(?:アリーナ|アート)$/u.test(surface) && /^[・\s]+[ァ-ヺー]{2,}/u.test(text.slice(end) + context.suffix)) return true;
  if (surface === "コンパス" && /(?:この|その|同)\s*$/u.test(context.prefix + text.slice(0, start))
      && /^では/u.test(text.slice(end) + context.suffix)) return true;
  if (surface === "インクリメント" && /^[PＰ](?![A-Za-z])/u.test(text.slice(end) + context.suffix)) return true;
  if (surface === "コンパス" && /(?:[〈《「][^〉》」]{1,35})$/u.test(context.prefix + text.slice(0, start))
      && /^[〉》」](?:という|と呼ばれる)/u.test(text.slice(end) + context.suffix)) return true;
  if (surface === "ゲスト") {
    const paragraph = context.paragraph || context.prefix + text + context.suffix;
    return /映画|監督|原題|俳優|ゲスト(?:氏|監督|教授|著)/u.test(paragraph);
  }
  if (surface !== "プロ") {
    return false;
  }
  const prefix = typeof context.prefix === "string" ? context.prefix : "";
  const suffix = typeof context.suffix === "string" ? context.suffix : "";
  return !PROFESSIONAL_CONTEXT_BEFORE.test(`${prefix}${text.slice(0, start)}`)
    && !PROFESSIONAL_CONTEXT_AFTER.test(`${text.slice(end)}${suffix}`);
}

// Check the current occurrence, including across a safe inline boundary.
// A positive cue elsewhere in the paragraph cannot license its homograph.
const LOCAL_CUES = new Map([
  ["リスト", [/(?:再生|購読|連絡先|参加者|配信|候補|商品|在庫|チェック)$/, /^を(?:開|作成|更新|表示|確認|保存)/]],
  ["ベース", [/(?:依頼|時間|年率|日次|現金|契約)$/, /^(?:に|として|とし)(?:した|して|、|設計|考|開発)/]],
  ["パン", [/(?:焼きたての|焼き菓子や|朝食の|小麦の|食|菓子|焼いた)$/, /^(?:を(?:焼|食|つく|作)|屋|生地|粉)/]],
  ["リード", [/[0-9０-９一二三四五六七八九十]+点の$/, /^を(?:奪|広げ|守り切|縮め)/]],
  ["グローブ", [/(?:捕手の|野球用の|手につけた)$/, /^(?:で捕球|を(?:はめ|装着))/]],
  ["ロール", [/ピック[＆&]$/]],
  ["ベスト", [null, /^(?:[8８４4]|[1１][6６]|を尽く)/]],
  ["タイム", [/(?:完走|記録|走破|自己最高)$/, /^を(?:出|計|測|記録|競|縮め|評価|比較)/]],
  ["メイン", [null, /^(?:の(?!州)|会場|料理|画面|となる|にして)/]],
  ["ニーズ", [/(?:顧客|市場|消費者|個別|利用者|住民)の?$/, /^(?:に(?:応|合|対応)|を(?:満た|把握|調査))/]],
  ["リスク", [/(?:感染|経営|投資|健康|災害|発生)$/, /^(?:に(?:備|対応)|を(?:避|軽減|低減|管理|回避)|が(?:高|低))/]],
  ["パート", [/(?:講義|研修|前半|後半|解説|演習)$/]],
  ["ライン", [/(?:微妙な|境界|生産|製造|安全|合格)$/]],
  ["レート", [/(?:為替|交換|換算|変換)$/]],
  ["ミニ", [null, /^(?:解説|講座|展示|特集|企画)/]],
  ["トレーナー", [/(?:専属|担当|研修)の?$/, /^(?:として|が指導|から指導)/]]
]);

// A title can establish the topic, but it cannot turn every ambiguous
// occurrence in the article into a match. Prefer a negative cue on conflict.
function contextualEntry(text, start, end, context) {
  const entry = CONTEXT_INDEX.get(text.slice(start, end));
  if (!entry || (entry.kind === "components" && !context.components)) return null;
  if (entry.kind === "brand" && !context.brands) return null;

  const before = (context.prefix.slice(-60) + text.slice(Math.max(0, start - 60), start)).slice(-60);
  const after = (text.slice(end, end + 60) + context.suffix.slice(0, 60)).slice(0, 60);
  const paragraph = context.paragraph || context.prefix + text + context.suffix;
  const topic = context.title + "\n" + paragraph;
  const toy = /(?:^|[^\p{Script=Katakana}ー])レゴ(?:ブロック)?(?![\p{Script=Katakana}ー])|\bLEGO\b/iu.test(topic)
    && /ワークショップ|制作|組み立て|授業|積み木|玩具|おもちゃ/u.test(topic);
  switch (entry.boundary) {
    case "local": {
      const [left, right] = LOCAL_CUES.get(text.slice(start, end));
      return left?.test(before) || right?.test(after) ? entry : null;
    }
    case "sports":
      if (/ピック病|指揮者|ギター|列車|高速バス|乗車|鉄道|路線|線路/u.test(paragraph)) return null;
      if (text.slice(start, end) === "ピック") return /^[＆&]ロール/u.test(after)
        || /バスケ|ゴール下|スクリーンを掛/u.test(paragraph) ? entry : null;
      if (text.slice(start, end) === "ライナー") return /打球|打者|投手|野球|内野|外野|直球|三塁|二塁|遊撃/u.test(paragraph)
        && !/^(?:氏|さん|選手)/u.test(after) ? entry : null;
      if (/郵便|搬送|投入口|落下|煙道|鉄道|高架|ガード下|線路|警備|着用|上着|衣類|冬物|コートを(?:着|脱|羽織)|塗装|被膜|防寒|雨具/u.test(paragraph)) return null;
      return /バスケ|サッカー|フットサル|テニス|バレー|バドミントン|野球|打球|投手|打者|球場|ゴール|得点|試合|選手|大会|決勝|シュートを(?:打|決|放)/u.test(paragraph) ? entry : null;
    case "study":
      return /対談|講演|講座|セミナー|講師|登壇|テーマ|司会|ゲスト|番組|イベント|放送|対話|会話|スピーカー|トークを聴|カンファレンス|セッション|キーノート/u.test(paragraph)
        && !/帽子|料理人|調理師/u.test(paragraph) ? entry : null;
    case "tech":
      switch (text.slice(start, end)) {
        case "モード":
          return /設定|操作|切り替|動作|表示|有効|無効/u.test(paragraph)
            && !/流行|服飾|服装|音楽|調性|ファッション/u.test(paragraph) ? entry : null;
        case "ルート":
          return /経路|交通|道順|配送|移動|運行|路線|走行|案内|通勤/u.test(paragraph)
            && !/権限|平方根|√|ディレクトリ|管理者|証明書|root/iu.test(paragraph) ? entry : null;
        case "キー":
          return /暗号|API|押下|入力|認証|パスワード|署名|配列|キーを押/iu.test(paragraph)
            && !/鳴き?|叫び?|奇声/u.test(paragraph) ? entry : null;
        case "フォーム":
          if (/洗顔|泡|ウレタン|スポンジ|投球|打撃|姿勢|走法|水泳/u.test(paragraph)) return null;
          return /入力|登録|申し?込|送信|応募|記入|問い?合|回答|電子|アンケート|以下のフォーム|フォームから/u.test(paragraph) ? entry : null;
        case "コード":
          return /開発|変数|実装|ソース|生成|実行|関数|文字コード|GitHub|Python|JavaScript|プログラム|認証|QR|暗証|記述/iu.test(paragraph)
            && !/電源|電線|延長|接続|配線|和音|楽器|ギター|演奏|進行|音楽/u.test(paragraph) ? entry : null;
        case "レビュー":
          return /商品|製品|購入|投稿|評価|感想|記事|論文|査読|開発|コード|設計|変更|実装|審査/u.test(paragraph)
            && !/舞台|公演|宝塚|歌劇|踊り/u.test(paragraph) ? entry : null;
        case "ベースライン":
          return /比較|評価|基準|測定|計測|知識|性能|モデル|精度/u.test(paragraph)
            && !/音楽|演奏|低音|楽曲|ギター/u.test(paragraph) ? entry : null;
        case "テナント":
          return /クラウド|サーバ|契約|入居|店舗|物件|賃貸|貸主|募集|分離|Azure|Microsoft/iu.test(paragraph)
            && !/^(?:氏|さん|教授|著)/u.test(after) ? entry : null;
        default:
          return null;
      }
    case "career":
      if (/通信|携帯|運搬|携行|感染|保菌|格安|回線|スマホ|スマートフォン|モバイル|端末|航空|自転車|運送|荷台|病原|端子|電荷|半導体|搬送|伝送|無症状|ウイルス|保因|キャリア波/u.test(paragraph)) {
        return null;
      }
      return /キャリアデザイン|職業|就職|進路|仕事|働き方|転職|卒業後|将来のキャリア|キャリアを(?:築|積)/u.test(topic)
        && /進路|就職|転職|仕事|働き|職業|自分のキャリア|キャリア(?:デザイン|を(?:考|見|築|積)|で大切|が開|について学)/u.test(paragraph)
        ? entry : null;
    case "toy":
      if (!toy || !/制作|作品|組み|作る|手に|手を|器|表す|個|選び|色|表現|積み/u.test(paragraph)) return null;
      if (/(?:経済|陣営|貿易|軍事|政治|マルク[・\s]*|同盟|姓|選挙|欧州|歴史家|神経|地域|地区|建築)$/u.test(before)
        || /^(?:氏|教授|著|圏|経済|す|し|さ|解除|塀|議員|選手)/u.test(after)
        || /ＳＮＳ|SNS|遮断|拒否|ブロック(?:する|した|された)|(?:経済|貿易|政治|軍事)ブロック/iu.test(paragraph)) return null;
      return entry;
    case "software":
      // ツール also represents Tours, tour, and an animal name.
      if (/^(?:[・\s]*ド[・\s]|市|近郊|大聖堂|山羊)/u.test(after)) return null;
      return /(?:AI|ＡＩ|開発|分析|解析|検索|翻訳|生成|編集|支援|学習|管理|診断|可視化|内製|生成AI系の)\s*$/iu.test(before)
        || /^を(?:インストール|ダウンロード|起動|開発)/u.test(after) ? entry : null;
    case "lego":
      return /^\s*(?:®|シリアスプレイ)/u.test(after)
        || (toy && /発祥|デンマーク|レゴ(?:社|の(?:積み木|玩具|ブロック))/u.test(paragraph))
        ? entry : null;
    case "serious-play":
      return /(?:^|[^\p{Script=Katakana}ーA-Za-z])(?:レゴ|LEGO)[®\uFE0E\uFE0F\s]*$/u.test(before)
        ? entry : null;
    case "lego-block":
      return context.brands && toy && !/^(?:氏|教授|著)/u.test(after) ? entry : null;
    case "hygge":
      // The controller supplies evidence scoped to this article. A printed
      // transliteration already next to the term must not be duplicated.
      return context.hasDanishHygge && !/^\s*[（(]\s*[A-Za-z]/u.test(after)
        && !/hygge\s*[（(]\s*$/iu.test(before) ? entry : null;
    default:
      return null;
  }
}

function findCompleteCompoundPath(text, runStart, runEnd, context) {
  // Backpointers avoid repeatedly copying long suffix arrays on large runs.
  const paths = new Map([[runEnd, { length: 0 }]]);
  for (let position = runEnd - 1; position >= runStart; position -= 1) {
    const candidates = MATCH_CANDIDATES_BY_FIRST_CHARACTER.get(text[position]) ?? [];
    let bestPath = null;
    for (const candidate of candidates) {
      const end = position + candidate.surface.length;
      const suffix = paths.get(end);
      if (
        candidate.entry.boundary
        || end > runEnd
        || !suffix
        || !text.startsWith(candidate.surface, position)
        || lacksRequiredLoanwordContext(text, candidate.surface, position, end, context)
      ) {
        continue;
      }
      if (!bestPath || 1 + suffix.length < bestPath.length) {
        bestPath = { candidate, suffix, length: 1 + suffix.length };
      }
    }
    if (bestPath) {
      paths.set(position, bestPath);
    }
  }
  let path = paths.get(runStart);
  if (!path || path.length < 2) return null;
  const parts = [];
  while (path.candidate) {
    parts.push(path.candidate);
    path = path.suffix;
  }
  return parts;
}

function createMatch(view, from, to, entry, kind = entry.kind) {
  const start = view.offsets?.[from] ?? from;
  const end = view.offsets?.[to] ?? to;
  const annotation = formatLoanwordAnnotation(entry);
  return Object.freeze({
    id: entry.id,
    kind,
    sourceId: entry.sourceId,
    reviewedAt: entry.reviewedAt,
    start,
    end,
    surface: view.original.slice(start, end),
    origin: entry.origin,
    languageCode: entry.languageCode,
    languageLabel: entry.languageLabel,
    display: annotation,
    // Backward-compatible aliases make the matcher easy to consume from
    // older content-controller prototypes.
    language: entry.language,
    countryMark: entry.countryMark,
    annotation
  });
}

export function formatLoanwordAnnotation(entry) {
  if (!entry || typeof entry.origin !== "string") {
    throw new TypeError("A loanword-origin entry is required");
  }
  return entry.countryMark ? `（${entry.countryMark}）${entry.origin}` : entry.origin;
}

export function getLoanwordOrigin(surface) {
  return typeof surface === "string" ? SURFACE_INDEX.get(foldContext(surface)) ?? null : null;
}

// Returns longest-first-at-each-position, non-overlapping matches. Offsets are
// UTF-16 string offsets, matching DOM Text node and Range APIs.
export function findLoanwordMatches(original, options = {}) {
  if (typeof original !== "string") {
    throw new TypeError("Loanword matching requires a string");
  }

  const view = matchView(original);
  const { text } = view;
  const context = {
    prefix: foldContext(options.prefix),
    suffix: foldContext(options.suffix),
    paragraph: foldContext(options.paragraph),
    title: foldContext(options.title),
    hasDanishHygge: options.hasDanishHygge === true,
    brands: options.brands !== false,
    components: options.components !== false
  };
  const matches = [];
  let start = 0;
  while (start < text.length) {
    const candidates = MATCH_CANDIDATES_BY_FIRST_CHARACTER.get(text[start]) ?? [];
    const candidate = candidates.find(({ surface }) => {
      const end = start + surface.length;
      return text.startsWith(surface, start)
        && hasSafeKatakanaBoundaries(text, start, end, context)
        && !lacksRequiredLoanwordContext(text, surface, start, end, context);
    });

    if (!candidate && isKatakanaWordCharacter(text[start]) && !isKatakanaWordCharacter(text[start - 1])) {
      let runEnd = start + 1;
      while (runEnd < text.length && isKatakanaWordCharacter(text[runEnd])) {
        runEnd += 1;
      }
      if (!hasSafeKatakanaBoundaries(text, start, runEnd, context)) {
        start = runEnd;
        continue;
      }
      const contextual = contextualEntry(text, start, runEnd, context);
      if (contextual) {
        matches.push(createMatch(view, start, runEnd, contextual));
        start = runEnd;
        continue;
      }
      const compoundPath = context.components && findCompleteCompoundPath(text, start, runEnd, context);
      if (compoundPath) {
        let partStart = start;
        for (const part of compoundPath) {
          matches.push(createMatch(view, partStart, partStart + part.surface.length, part.entry, "components"));
          partStart += part.surface.length;
        }
      }
      start = runEnd;
      continue;
    }

    if (!candidate) {
      const codePoint = text.codePointAt(start);
      start += codePoint > 0xFFFF ? 2 : 1;
      continue;
    }

    const { surface, entry } = candidate;
    const end = start + surface.length;
    matches.push(createMatch(view, start, start + surface.length, entry));
    start = end;
  }

  return Object.freeze(matches);
}
