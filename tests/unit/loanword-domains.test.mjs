import test from "node:test";
import assert from "node:assert/strict";
import { findLoanwordMatches } from "../../src/loanword-origins.mjs";
import { DOMAIN_TERMS } from "../../src/loanword-domains.mjs";
import { CLIPPINGS } from "../../src/data/loanword-clippings.mjs";
import { CORROBORATED } from "../../src/data/loanword-corroborated.mjs";

const matches = text => findLoanwordMatches(text, { abbreviations: true });
const forWord = (text, surface) => matches(text).filter(m => m.surface === surface).map(m => m.annotation);

test("each new source has a counterexample and complete words match at the original offsets", () => {
  for (const row of DOMAIN_TERMS) {
    assert.match(row.source, /^https:\/\//u);
    assert.ok(Object.isFrozen(row) && row.negative && row.origin);
    assert.ok(matches(row.negative).every(m => m.surface !== row.surface || m.origin !== row.origin), row.surface);
    if (row.cue) continue;
    const raw = "🔎「" + row.surface + "」";
    const hit = matches(raw).find(m => m.surface === row.surface);
    assert.equal(hit?.origin, row.origin, row.surface);
    assert.equal(raw.slice(hit.start, hit.end), row.surface);
    assert.deepEqual(matches(row.surface + "フガフガ").filter(m => m.surface === row.surface), []);
  }
});

test("the corroborated index is unique, traceable and restricted to intact forms", () => {
  const lines = CORROBORATED.split("\n");
  const seen = new Set();
  assert.ok(lines.length > 8000);
  for (const line of lines) {
    const [surface, origin, seq, evidence] = line.split("\t");
    assert.match(surface, /^[ァ-ヺー]{2,}(?:・[ァ-ヺー]{2,})*$/u);
    assert.ok(surface.length >= 3 && surface.length <= 32);
    assert.match(origin, /^[a-z]+(?:[ -][a-z]+)*$/u);
    assert.match(seq, /^[0-9]+$/);
    assert.match(evidence, /^[BUWC]$/u);
    assert.ok(!seen.has(surface));
    seen.add(surface);
  }
  for (const risky of ["ジエン", "コミティア", "パトロン", "パティオ", "サラリーマン", "グッドデザイン"]) {
    assert.ok(!seen.has(risky), risky);
  }
  assert.deepEqual(matches("未知のアプリケーションフガフガを試す"), []);
});

test("clippings are reversible and the optional layer never licenses a partial match", () => {
  for (const row of CLIPPINGS) {
    assert.ok(row.expansion && row.expansion !== row.surface);
    if (row.cue) continue;
    const [m] = matches(row.surface);
    assert.equal(m.kind, "abbreviation", row.surface);
    assert.equal(m.expansion, row.expansion);
    assert.equal(m.origin, row.origin);
    assert.deepEqual(findLoanwordMatches(row.surface, { abbreviations: false })
      .filter(m => m.kind === "abbreviation"), []);
  }
  assert.deepEqual(matches("📲ｽﾏﾎでｱﾌﾟﾘを開き、ｽｸｼｮを撮る").map(m => m.annotation),
    ["smartphone", "application", "screenshot"]);
  assert.deepEqual(forWord("ゼミでの発表", "ゼミ"), ["（独）Seminar"]);
  assert.deepEqual(forWord("アブラゼミの鳴き声", "ゼミ"), []);
  assert.deepEqual(forWord("ビル・ゲイツ氏の新しいビルが建つ", "ビル"), ["building"]);
  assert.deepEqual(forWord("マイクさんが録音した", "マイク"), []);
});

test("distinct readings use local evidence and veto contradictory senses", () => {
  for (const [text, surface, expected] of [
    ["技術スタックを選ぶ。雪道で車がスタックした。", "スタック", ["stack", "stuck"]],
    ["新しいスタック", "スタック", []],
    ["バイト先の時給は変わった。容量は512バイト。", "バイト", ["（独）Arbeit", "byte"]],
    ["ファイルをロードする。自転車のロード競技にも出た。", "ロード", ["load", "road"]],
    ["地図モードを設定する", "モード", ["mode"]],
    ["流行のモードを表示する", "モード", []],
    ["主キーの値を調べる", "キー", ["key"]],
    ["編集ソフトをインストールする", "ソフト", ["software"]],
    ["原料のソフトな肌触り", "ソフト", ["soft"]],
    ["ワインをグラスに注ぐ。AIグラスを装着する。", "グラス", ["glass", "glasses"]],
    ["夕方のマラソン大会", "マラソン", ["marathon"]],
    ["農薬のマラソンを散布", "マラソン", []],
    ["ビル氏は会場を訪問した", "ビル", []],
    ["路線バスに乗る。お風呂のバス用品", "バス", ["bus"]],
    ["テナントを分ける", "テナント", ["tenant"]],
    ["書籍の読み上げリーダー", "リーダー", []]
  ]) assert.deepEqual(forWord(text, surface), expected, text);
});

test("specialized terms respect middle dots, dictionary boundaries and surface width", () => {
  for (const [text, origin] of [
    ["トランザクション", "transaction"], ["データモデリング", "data modeling"],
    ["フィールド", "field"], ["ミュージアム", "museum"], ["マスコット", "mascot"],
    ["パフォーマンス・チューニング", "performance tuning"],
    ["ﾈｯﾄﾜｰｸ･ｽﾗｲｼﾝｸﾞ", "network slicing"],
    ["ブラッシュアップ", "brush up"], ["ゴールボール", "goalball"]
  ]) assert.deepEqual(forWord(text, text), [origin], text);
  assert.deepEqual(matches("カタカナ・フガフガ"), []);
  assert.deepEqual(matches("フリーライブ"), []);
});

test("a nearby cue is required for ambiguous technical, sporting and shortened forms", () => {
  for (const [text, surface, expected] of [
    ["処理をバッチで実行する。制服にバッチを付けた。", "バッチ", ["batch"]],
    ["ファイルの絶対パスを設定。選手がパスを出す。", "パス", ["path", "pass"]],
    ["キャッシュのチップを搭載。店員にチップを渡す。", "チップ", ["chip"]],
    ["ソースをコンパイル。パスタにソースをかける。", "ソース", ["source", "sauce"]],
    ["荷物をトラックで運ぶ。音楽のトラックを録音。", "トラック", ["truck", "track"]],
    ["音楽ホールの公演後、ゴルフの最終ホールを見た", "ホール", ["hole"]],
    ["試合でクロスを送る。壁紙のクロスを張る。", "クロス", ["cross"]],
    ["デザートに果物。砂漠のデザート。", "デザート", ["dessert"]],
    ["スーパーで食品を買う。字幕のスーパーを入れる。", "スーパー", ["supermarket"]],
    ["省エネと再エネを推進", "エネ", ["（独）Energie", "（独）Energie"]],
    ["ネット環境を確認。テニスのネットを張る。", "ネット", ["Internet", "net"]],
    ["授業をサボった。木靴のサボを履いた。", "サボ", ["（仏）sabotage"]],
    ["公演のリハを見た。入院中のリハを続けた。", "リハ", ["rehearsal", "rehabilitation"]],
    ["オンプレ環境で起動", "オンプレ", ["on-premises"]],
    ["ラーメンを食べる。ラーメン構造を解析する。", "ラーメン", ["（中）拉麺"]],
    ["スタジアムにある店。ウェンブリー・スタジアム", "スタジアム", ["stadium"]],
    ["端末のロックを解除した。ロックのライブを見る。", "ロック", ["lock"]]
  ]) assert.deepEqual(forWord(text, surface), expected, text);
  assert.deepEqual(forWord("パス、クラブ、ホール、バッチ", "パス"), []);
  assert.deepEqual(forWord("映画の字幕をスーパーで表示", "スーパー"), []);
  assert.deepEqual(forWord("全員がブリティッシュ・ブック・アワードに注目した", "ブック"), []);
  assert.deepEqual(forWord("山崎バニラ（大正琴・パーカッション）", "バニラ"), []);
});

test("whole compounds require an independent dictionary entry and retain raw punctuation", () => {
  const raw = "📶ｱｸｾｽ･ﾎﾟｲﾝﾄ、ソフトウェア・エンジニア、ネットワークインターフェイスカード、プロモ－ション";
  const result = matches(raw);
  assert.deepEqual(result.map(m => m.origin), ["access point", "software engineer", "network interface card", "promotion"]);
  for (const m of result) assert.equal(raw.slice(m.start, m.end), m.surface);
  assert.deepEqual(result.map(m => m.surface), raw.slice(2).split("、"));
  assert.deepEqual(matches("リモートアクセスフガフガ"), []);
  assert.deepEqual(matches("未登録のテストフガフガテスト"), []);
  // Every generated dotted variant is attested under its own undotted
  // entry. It is not enough for its parts to be in the dictionary.
  const index = new Map(CORROBORATED.split("\n").map(line => {
    const [k, v, seq] = line.split("\t");
    return [k, v + "/" + seq];
  }));
  for (const [k, value] of index) {
    if (k.includes("・")) assert.equal(index.get(k.replaceAll("・", "")), value, k);
  }
});

test("old and new clippings share the page control while unshortened words still work", () => {
  const text = "テレビでプロ選手とインフラを紹介。テック企業のコンサル業務。";
  assert.deepEqual(matches(text).map(m => m.expansion),
    ["テレビジョン", "プロフェッショナル", "インフラストラクチャー", "テクノロジー", "コンサルティング"]);
  assert.deepEqual(findLoanwordMatches(text, { abbreviations: false }), []);
  assert.deepEqual(forWord("コンサルという肩書き", "コンサル"), ["consultant"]);
  assert.deepEqual(forWord("コンサルの話", "コンサル"), []);
  assert.deepEqual(forWord("組版に使うテック", "テック"), []);
  assert.deepEqual(forWord("駅前のビルに入る", "ビル"), ["building"]);
  assert.deepEqual(forWord("インフラストラクチャーを確認する", "インフラ"), []);
});

test("new domain evidence does not override contradictory terms or a company name", () => {
  for (const [text, key, wanted] of [
    ["歌手のアイドルが公演。セッションのアイドル時間", "アイドル", ["idol", "idle"]],
    ["スティール製の材料。バスケでスティールを決めた。", "スティール", ["steel", "steal"]],
    ["一軍とファームの選手", "ファーム", ["farm"]],
    ["経営コンサルティングファーム", "ファーム", []],
    ["哲学のカテゴリー概念", "カテゴリー", []],
    ["開発者が実装するツール。ツール市の観光。", "ツール", ["tool"]],
    ["商品を供給するイオンの店舗", "イオン", []],
    ["検査したイオン濃度", "イオン", ["ion"]],
    ["技術者はブロックの配置を確認して配線した", "ブロック", ["block"]],
    ["経済ブロック内の貿易", "ブロック", []],
    ["ポンとはじけた", "ポン", []],
    ["誤記のサーsビス", "ビス", []]
  ]) assert.deepEqual(forWord(text, key), wanted, text);
  for (const name of ["株式会社サン・クロレラ", "会社『ワールドリー・デザイン』を設立",
    "Pure Engineering（ピュア・エンジニアリング）", "AKTR（アクター）"]) {
    assert.deepEqual(matches(name), [], name);
  }
});

test("abbreviated technical compounds expand once and have reversible opt-out", () => {
  for (const [text, word, origin, expansion] of [
    ["ｾｷｭﾘﾃｨｿﾌﾄを更新", "ｾｷｭﾘﾃｨｿﾌﾄ", "security software", "セキュリティソフトウェア"],
    ["ミニアプリを公開", "ミニアプリ", "mini app", "ミニアプリケーション"],
    ["開発でテスト用のアプリターゲットを作る", "アプリターゲット", "app target", "アプリケーションターゲット"],
    ["プロマネを募集", "プロマネ", "project manager", "プロジェクトマネージャー"],
    ["電力とパワエレ", "パワエレ", "power electronics", "パワーエレクトロニクス"],
    ["インカムで連絡", "インカム", "intercom", "インターコム"],
    ["選手がスパイクを脱ぐ", "スパイク", "spikes", "スパイクシューズ"],
    ["公演のゲネプロ", "ゲネプロ", "Generalprobe", "ゲネラルプローベ"]
  ]) {
    const found = matches(text).filter(m => m.surface === word);
    assert.equal(found.length, 1, text);
    assert.equal(found[0].expansion, expansion, text);
    assert.equal(found[0].origin, origin, text);
    assert.ok(!findLoanwordMatches(text, {abbreviations: false}).some(
      m => m.start < found[0].end && m.end > found[0].start), text);
  }
});

test("a product name or competing sense blocks only the affected use", () => {
  for (const [text, word, expected] of [
    ["利用者向けの新商品「元気メイト」", "メイト", []],
    ["活動名は里山ウェーブ。髪にウェーブをかける。", "ウェーブ", ["wave"]],
    ["子会社のデジタル・メディア・ラボが発表", "ラボ", []],
    ["チーズ用のカード。案内カードを配る。", "カード", ["card"]],
    ["バリデーションをパスする。絶対パスを指定。", "パス", ["pass", "path"]],
    ["インカム収入を得る", "インカム", []],
    ["スケートのアクセルジャンプ。運転時にアクセルを踏む。", "アクセル", ["accelerator"]],
    ["ロゴ言語。会社のロゴを変える。", "ロゴ", ["logo"]],
    ["クラウドベンダを選択", "クラウドベンダ", ["cloud vendor"]],
    ["マルチクラスタの運用", "マルチクラスタ", ["multi-cluster"]]
  ]) assert.deepEqual(forWord(text, word), expected, text);
});

test("same spelling can be a network or net, an intern or internship, and a rink or link", () => {
  const two = "ネット環境を確認。テニスのネットを張る。";
  const disabled = (text, surface) => findLoanwordMatches(text, {abbreviations: false})
    .filter(m => m.surface === surface).map(m => m.annotation);
  assert.deepEqual(disabled(two, "ネット"), ["net"]);
  const jobs = "インターンを採用した。インターン期間は一週間。";
  assert.deepEqual(forWord(jobs, "インターン"), ["intern", "internship"]);
  assert.deepEqual(disabled(jobs, "インターン"), ["intern"]);
  const sport = "フィギュアの練習。模型のフィギュアを買う。";
  assert.deepEqual(forWord(sport, "フィギュア"), ["figure skating", "figure"]);
  assert.deepEqual(disabled(sport, "フィギュア"), ["figure"]);
  assert.deepEqual(forWord("スケートのリンクを滑る。スケートのリンクをクリック。", "リンク"), ["rink", "link"]);
  assert.deepEqual(forWord("リンクへ向かう", "リンク"), []);
  assert.deepEqual(forWord("預金はキャッシュで保有。ブラウザのキャッシュを削除。", "キャッシュ"), ["cash", "cache"]);
  assert.deepEqual(forWord("そのビューを更新。風がビューと吹く。", "ビュー"), ["view"]);
  assert.deepEqual(forWord("山道のハブに噛まれた", "ハブ"), []);
  assert.deepEqual(forWord("ミリ秒単位で計測", "ミリ"), []);
  assert.deepEqual(forWord("太陽のコロナを観測", "コロナ"), []);
});
