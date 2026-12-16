import test from "node:test";
import assert from "node:assert/strict";
import { getLoanwordOrigin, findLoanwordMatches } from "../../src/loanword-origins.mjs";
import {
  REVIEWED_CONTEXT_WORDS,
  REVIEWED_WHOLE_WORDS
} from "../../src/data/loanword-origins-reviewed-2026-12.mjs";

const lesson = {
  title: "レゴ®の授業で将来の仕事とキャリアデザインを考える",
  hasDanishHygge: true
};
const labels = (text, context) => findLoanwordMatches(text, context).map(m => m.annotation);

test("the December review registers sources, boundaries and per-entry counterexamples", () => {
  const reviews = [...REVIEWED_WHOLE_WORDS, ...REVIEWED_CONTEXT_WORDS];
  assert.equal(new Set(reviews.map(row => row.surface)).size, reviews.length);
  assert.equal(new Set(reviews.map(row => row.sourceId)).size, reviews.length);
  for (const row of reviews) {
    assert.ok(Object.isFrozen(row));
    assert.match(row.url, /^https:\/\//u);
    assert.equal(row.reviewedAt, "2026-12-16");
    assert.ok(row.boundary && row.negative);
    const matches = findLoanwordMatches(row.negative, lesson);
    assert.ok(matches.every(m => m.id !== row.id), row.negative);
  }
  for (const row of REVIEWED_CONTEXT_WORDS) {
    assert.equal(getLoanwordOrigin(row.surface), null, row.surface);
  }
  for (const row of REVIEWED_WHOLE_WORDS) {
    const [match] = findLoanwordMatches(row.surface);
    assert.equal(match.sourceId, row.sourceId, row.surface);
    assert.equal(match.reviewedAt, row.reviewedAt);
    assert.equal(match.kind, "lexical");
    assert.equal(match.entityKind, undefined);
    assert.deepEqual(labels(row.surface + "ピカピカ"), [], row.surface);
  }
});

test("complete forms keep loanword spelling, number and immediate donor language", () => {
  assert.deepEqual(labels("パーツ、ファシリテーター、タワー、ゲスト、アドバイス、アプローチ、レクチャー"), [
    "parts", "facilitator", "tower", "guest", "advice", "approach", "lecture"
  ]);
  assert.deepEqual(labels("グループワーク、スライド、タイミング、モチーフ、ウェルビーイング"), [
    "group work", "slide", "timing", "（仏）motif", "well-being"
  ]);
  assert.deepEqual(labels("映画のゲストとゲスト氏を紹介する"), []);
  assert.deepEqual(labels("ゲスト", { paragraph: "ゲストを授業に招待した" }), ["guest"]);
  assert.deepEqual(labels("アプリ、パソコン、スマホ、スクショ、デンマーク、2コマ"), []);
});

test("whole web terms take priority over shorter words without exposing ambiguous roots", () => {
  assert.deepEqual(labels("ログアウト、データソース、コミュニケーション、ガイド、チェック"), [
    "logout", "data source", "communication", "guide", "check"
  ]);
  assert.deepEqual(labels("リソース、スクリーンショット、メーリングリスト、サイトマップ、プライバシーポリシー"), [
    "resource", "screenshot", "mailing list", "site map", "privacy policy"
  ]);
  assert.deepEqual(labels("ログアウト、データソース", { components: false }), ["logout", "data source"]);
  assert.deepEqual(labels("ソース、リスト、メディカルチェック、チェックピカピカ"), []);
  assert.deepEqual(labels("コミュニケ、ガイドライン"), ["（仏）communiqué", "guideline"]);
  assert.deepEqual(labels("開発ツールとAIツールを起動する"), ["tool", "tool"]);
  assert.deepEqual(labels("ツール、ツール市とツール・ド・フランス"), []);
});

test("a career title cannot override a local carrier sense", () => {
  for (const text of [
    "携帯電話のキャリアの選び方", "航空会社は国際キャリアとして参入した",
    "自転車のキャリアを考えています", "無症状の感染キャリア", "通信キャリアを考える",
    "半導体のキャリアを考える", "キャリアの回線", "キャリア"
  ]) {
    assert.deepEqual(labels(text, lesson), [], text);
  }
  for (const text of ["共通の仕事がキャリアを広げる", "卒業後のキャリアを考える", "キャリアについて学ぶ"]) {
    assert.deepEqual(labels(text, lesson), ["career"]);
  }
  assert.deepEqual(labels("キャリア", { ...lesson, prefix: "就職後の", suffix: "を考える" }), ["career"]);
  assert.equal(findLoanwordMatches("将来のキャリアを考える", lesson)[0].kind, "contextual");
  assert.deepEqual(labels("グローバル・キャリアデザインの授業", lesson), ["global", "career · design"]);
  const [course] = findLoanwordMatches("グローバルキャリアデザインの授業", lesson);
  assert.equal(course.annotation, "global · career · design");
  assert.equal(course.kind, "components");
});

test("toy blocks require both a toy theme and a local physical use", () => {
  for (const text of [
    "作業中に相手をブロックした。", "経済ブロックを作る", "授業で歴史家ブロック氏の作品を読む",
    "マルク・ブロックの手紙を読む", "貿易ブロックの形成", "軍事ブロックを組み立てる",
    "SNSでブロックする", "ブロック"
  ]) {
    assert.deepEqual(labels(text, lesson), [], text);
  }
  assert.deepEqual(labels("赤いブロックを手にとった", lesson), ["block"]);
  assert.deepEqual(labels("ブロックで表す自分のキャリア", lesson), ["block", "career"]);
  assert.deepEqual(labels("赤いブロックを手にとった"), []);
  assert.deepEqual(labels("赤いブロックを手にとった", { title: "レゴリスの授業" }), []);
  assert.deepEqual(labels("通貨のマルク"), ["（独）Mark"]);
});

test("brand evidence stays separate from composition and from other proper names", () => {
  const text = "レゴ®︎シリアスプレイ®︎";
  const brands = findLoanwordMatches(text);
  assert.deepEqual(brands.map(m => [m.surface, m.annotation, m.kind]), [
    ["レゴ", "LEGO", "brand"], ["シリアスプレイ", "SERIOUS PLAY", "brand"]
  ]);
  for (const m of brands) {
    assert.equal(text.slice(m.start, m.end), m.surface);
    assert.equal(m.entityKind, undefined);
  }
  assert.deepEqual(labels("シリアスプレイ", { prefix: "レゴ®︎" }), ["SERIOUS PLAY"]);
  assert.deepEqual(labels("シリアスプレイ、レゴ、レゴリス"), []);
  assert.deepEqual(labels("レゴ発祥の国", lesson), ["LEGO"]);
  assert.deepEqual(labels("レゴブロックを使う", lesson), ["LEGO · block"]);
  assert.deepEqual(labels("レゴブロックを使う"), []);
  assert.deepEqual(labels(text + "とレゴブロックを使う", { ...lesson, brands: false }), []);
  assert.deepEqual(labels(text, { components: false }), ["LEGO", "SERIOUS PLAY"]);
  assert.deepEqual(labels("キャリアデザインとレゴブロックとスポーツニュース", {
    ...lesson, components: false
  }), []);
  assert.deepEqual(findLoanwordMatches("スポーツニュース").map(m => m.kind), ["components", "components"]);
});

test("Danish evidence is caller-scoped and never duplicates the printed spelling", () => {
  const text = "ヒュッゲ（Hygge）とヒュッゲ (hygge)。ヒュッゲを形にする";
  const reuse = findLoanwordMatches(text, lesson);
  assert.deepEqual(reuse.map(m => [m.start, m.annotation, m.kind]), [
    [text.lastIndexOf("ヒュッゲ"), "（丁）hygge", "cited"]
  ]);
  assert.deepEqual(labels("ヒュッゲ", { ...lesson, suffix: "（Hygge）" }), []);
  assert.deepEqual(labels("Hygge（ヒュッゲ）", lesson), []);
  assert.deepEqual(labels("ヒュッゲを形にする"), []);
  assert.deepEqual(labels("ヒュッゲ", { hasDanishHygge: "false" }), []);
});

test("width and voicing folds preserve raw UTF-16 spans and full-coverage boundaries", () => {
  const raw = "🧑‍💻ｺﾝﾋﾟｭｰﾀｰとﾃﾞｰﾀﾍﾞｰｽ、ｱ･ﾗ･ｶﾙﾄ、ｶﾞｲﾄﾞ、ク\u3099ループワークとﾛｸﾞｱｳﾄ。";
  const matches = findLoanwordMatches(raw);
  assert.deepEqual(matches.map(m => m.annotation), [
    "computer", "database", "（仏）à la carte", "guide", "group work", "logout"
  ]);
  let cursor = 0;
  for (const m of matches) {
    assert.ok(m.start >= cursor);
    assert.equal(raw.slice(m.start, m.end), m.surface);
    cursor = m.end;
  }
  assert.equal(matches[0].start, "🧑‍💻".length);
  assert.equal(matches[1].end, raw.indexOf("、"));
  assert.equal(getLoanwordOrigin("ｶﾞｲﾄﾞ"), getLoanwordOrigin("ガイド"));
  assert.deepEqual(labels("ﾆｭｰｽﾋﾟｶﾋﾟｶ、ﾚｺﾞﾘｽ、ﾎﾟｽﾄﾋﾟｶﾋﾟｶ"), []);
  assert.deepEqual(labels("ﾃﾞｰﾀ", { suffix: "ﾋﾟｶﾋﾟｶ" }), []);
  assert.deepEqual(labels("ﾆｭｰｽ", { prefix: "フガフガ" }), []);
  assert.deepEqual(labels("ﾚｺﾞ®ｼﾘｱｽﾌﾟﾚｲ®"), ["LEGO", "SERIOUS PLAY"]);
  assert.deepEqual(labels("ﾌﾟﾛ", { suffix: "野球" }), ["professional"]);
  assert.deepEqual(labels("ﾃﾞｰﾀﾍﾞｰｽｼｽﾃﾑ"), ["database", "system"]);
});

test("domain-specific words require a relevant local sense", () => {
  const pairs = [
    ["シュートを決めて得点", "shoot"], ["試合でガードを担当", "guard"],
    ["テニスのコート", "court"], ["打者のライナー", "liner"],
    ["講演のトーク", "talk"], ["入力フォームから送信", "form"],
    ["文字コードを選ぶ", "code"], ["商品レビューを投稿", "review"],
    ["比較のベースライン", "baseline"], ["入居テナント", "tenant"],
    ["操作モードを設定", "mode"], ["通勤ルート", "route"], ["暗号キー", "key"],
    ["購読リスト", "list"], ["契約ベース", "base"], ["パンを焼く", "（葡）pão"],
    ["３点のリード", "lead"], ["グローブで捕球", "glove"], ["ベスト８進出", "best"],
    ["完走タイムを測る", "time"], ["メイン会場", "main"], ["市場のニーズ", "needs"],
    ["投資リスク", "risk"], ["演習パート", "part"], ["製造ライン", "line"],
    ["為替レート", "rate"], ["ミニ講座", "mini"], ["専属トレーナー", "trainer"]
  ];
  for (const [sentence, origin] of pairs) {
    assert.ok(labels(sentence).includes(origin), sentence);
  }
  assert.deepEqual(labels("ピック＆ロール"), ["pick", "roll"]);
  assert.deepEqual(labels("リストと再生リスト"), ["list"]);
  assert.deepEqual(labels("ﾊﾟﾝ", { suffix: "を食べる" }), ["（葡）pão"]);
});

test("conflicting clues and company names override topical hints", () => {
  for (const [sentence, origin] of [
    ["野球の試合で冬物のコートを着る", "court"],
    ["演奏用の電源コードを開発", "code"],
    ["洗顔フォームを登録", "form"],
    ["宝塚のレビュー公演の感想", "review"],
    ["配送業者にルート権限", "route"],
    ["インクリメントPの地図", "increment"],
    ["アリーナ・ザギトワ選手", "arena"], ["アート・ガーファンクル", "art"]
  ]) {
    assert.ok(!labels(sentence).includes(origin), sentence);
  }
});
