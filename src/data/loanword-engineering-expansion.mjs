// Checked 2026-12-16 against dictionary entries and bilingual technical usage.
// References are for review, never fetched in the extension.
const kotobank = (slug) => "https://kotobank.jp/word/" + encodeURIComponent(slug);
const eWords = (surface) => "https://e-words.jp/w/" + encodeURIComponent(surface) + ".html";

function entry(surface, origin, negative, source = eWords(surface)) {
  return Object.freeze({ surface, origin, language: "en", source, negative });
}

export const ENGINEERING_EXPANSION = Object.freeze([
  // Observing, imaging, devices, development and service reliability.
  entry("コロナグラフ", "coronagraph", "コロナグラフシステム", kotobank("ころなぐらふ-3152167")),
  entry("メインベルト", "main belt", "メインベルトコンベヤー",
    "https://nagoya.repo.nii.ac.jp/record/23772/files/k11805_thesis.pdf#page=12"),
  entry("スターバースト", "starburst", "スターバーストモデル", "https://kotobank.jp/ejword/starburst"),
  entry("スーパーフレア", "superflare", "スーパーフレアモデル", kotobank("すーぱーふれあ-3156937")),
  entry("シャッタースピード", "shutter speed", "シャッタースピードダイヤル", kotobank("しやつたーすぴーど-3212051")),
  entry("ギガピクセル", "gigapixel", "ギガピクセルカメラ",
    "https://jglobal.jst.go.jp/detail?JGLOBAL_ID=202602214631721498"),
  entry("タイムラプス", "time-lapse", "タイムラプスムービー",
    "https://www.kenko-tokina.co.jp/slik/mt-images/ASTRA_ECH-630_manual_A4.pdf#page=11"),
  entry("フラッグシップスマートフォン", "flagship smartphone", "フラッグシップスマートフォンモデル",
    "https://www.mediatek.com/ja-jp/products/smartphones/mediatek-dimensity-9000plus"),
  entry("サイドボタン", "side button", "サイドボタンカバー",
    "https://www.docomo.ne.jp/binary/pdf/support/manual/p07a/P-07A_J_23.pdf#page=18"),
  entry("スニーカー", "sneaker", "スニーカーブランド", "https://dictionary.jlia.or.jp/detail.php?id=954"),
  entry("エラーバジェット", "error budget", "エラーバジェットポリシー",
    "https://kobesoft.co.jp/mikata/words/network-cloud/sli-slo-error-budget/"),
  entry("ワークフローエンジン", "workflow engine", "ワークフローエンジンモジュール",
    "https://www.keyware.co.jp/keywareservice/products/mycabi/introduction/pdf/leaflet_mycabi-workflow.pdf#page=2"),
  entry("オンコール", "on call", "オンコールチーム", kotobank("おんこーる-455763")),
  entry("メンテナー", "maintainer", "メンテナンス",
    "https://www.ipa.go.jp/jinzai/ics/core_human_resource/final_project/2022/ngi93u0000002jso-att/000099578.pdf#page=12"),
  entry("コードベース", "codebase", "コードベースド", kotobank("こーどべーす-3258641")),
  entry("チェックリスト", "checklist", "チェックリストアプリ", kotobank("ちえつくりすと-3213890")),
  entry("プロダクトチーム", "product team", "プロダクトチームリーダー",
    "https://www.peoplecert.jp/doc/PC_DO_SRE_Syllabus_v1.0_Japanese.pdf#page=41"),
  entry("テックカンファレンス", "tech conference", "テックカンファレンスイベント", "https://recruit-event.connpass.com/event/333019/"),
  entry("カスタマーサービス", "customer service", "カスタマーサービスセンター",
    "https://www.zendesk.co.jp/blog/customer-service/support/what-is-customer-service/"),
  entry("カスタムエラー", "custom error", "カスタムエラーメッセージ",
    "https://www.say-tech.co.jp/contents/blog/yamanxworld/2026vol229"),
  entry("ビットコイン", "Bitcoin", "ビットコインキャッシュ",
    "https://www.boj.or.jp/paym/fintech/rel161128a.pdf#page=17"),
  entry("プログラムコード", "program code", "プログラムコードエディタ",
    "https://patents.google.com/patent/JP4938991B2/en"),

  // English aliases listed for complete headwords in IT用語辞典 e-Words.
  entry("チェックアウト", "checkout", "チェックアウトタイム"),
  entry("イテレーション", "iteration", "イテレーションプランニング"),
  entry("インメモリ", "in-memory", "インメモリキャッシュ"),
  entry("エラーコード", "error code", "エラーコードリスト"),
  entry("ロールアウト", "rollout", "ロールアウトプラン"),
  entry("フェイルバック", "failback", "フェイルバックテスト"),
  entry("スケールアップ", "scale up", "スケールアップモデル"),
  entry("スケールイン", "scale-in", "スケールインポリシー"),
  entry("スケールダウン", "scale down", "スケールダウンテスト"),
  entry("プロビジョニング", "provisioning", "プロビジョニングツール"),
  entry("サービスメッシュ", "service mesh", "サービスメッシュアーキテクチャ"),
  entry("サインアップ", "sign-up", "サインアップフォーム"),
  entry("サービスアカウント", "service account", "サービスアカウントキー"),
  entry("セキュリティパッチ", "security patch", "セキュリティパッチリスト"),
  entry("コンパイル", "compile", "コンパイラー"),
  entry("ビルドツール", "build tool", "ビルドツールチェイン"),
  entry("ソースファイル", "source file", "ソースファイルリスト"),
  entry("コールバック", "callback", "コールバックハンドラ"),
  entry("オブザーバビリティ", "observability", "オブザーバビリティツール"),
  entry("ロギング", "logging", "ロギングサービス"),
  entry("トラブルシューティング", "troubleshooting", "トラブルシューティングガイド"),
  entry("タイムスタンプ", "timestamp", "タイムスタンプサービス"),
  entry("タイムスライス", "time slice", "タイムスライスモード"),
  entry("フルバックアップ", "full backup", "フルバックアップファイル"),
  entry("ディザスタリカバリ", "disaster recovery", "ディザスタリカバリプラン"),
  entry("ハイパーバイザー", "hypervisor", "ハイパーバイザーモード"),
  entry("リバースプロキシ", "reverse proxy", "リバースプロキシサーバー"),
  entry("クライアントサイド", "client side", "クライアントサイドスクリプト"),
  entry("パケットロス", "packet loss", "パケットロステスト"),
  entry("エンドポイント", "endpoint", "エンドポイントリスト"),
  entry("エンドツーエンド", "end to end", "エンドツーエンドテスト"),
  entry("オブジェクトストレージ", "object storage", "オブジェクトストレージサービス"),
  entry("ブロックストレージ", "block storage", "ブロックストレージデバイス"),
  entry("イメージセンサー", "image sensor", "イメージセンサーモジュール"),
  entry("メガピクセル", "mega-pixel", "メガピクセルカメラ"),
  entry("ビットレート", "bit rate", "ビットレートモード"),
  entry("レイトレーシング", "ray tracing", "レイトレーシングエンジン"),
  entry("レンダリングエンジン", "rendering engine", "レンダリングエンジンモジュール"),

  // Keep theatrical revue separate from evaluation and code review.
  Object.freeze({
    ...entry("レビュー", "review", "劇場でレビュー公演を見る"),
    cue: /コード|設計|開発|実装|変更|修正|コメント|評価|製品|商品|購入|投稿|記事|読者|論文|査読|レビュー(?:を依頼|を受け|する|した|して)/u,
    veto: /歌劇|劇場|宝塚|歌舞|舞台|演目|公演|ダンス/u
  }),
]);
