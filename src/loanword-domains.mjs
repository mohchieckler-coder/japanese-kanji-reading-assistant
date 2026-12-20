import { PUBLIC_GLOSSARY } from "./data/loanword-public-glossary.mjs";
import { DIGITAL_GLOSSARY } from "./data/loanword-digital-glossary.mjs";
import { ENGINEERING_EXPANSION } from "./data/loanword-engineering-expansion.mjs";
import { COMMUNITY_EXPANSION } from "./data/loanword-community-expansion.mjs";
import { SPORT_EXPANSION } from "./data/loanword-sport-expansion.mjs";
import { INDUSTRY_EXPANSION } from "./data/loanword-industry-expansion.mjs";
import { CONTEXT_EXPANSION } from "./data/loanword-context-expansion.mjs";
import { SCIENCE_EXPANSION } from "./data/loanword-science-expansion.mjs";
import { TECH_EXPANSION } from "./data/loanword-technical-expansion.mjs";
import { CULTURAL_EXPANSION } from "./data/loanword-cultural-expansion.mjs";
import { CLIPPINGS } from "./data/loanword-clippings.mjs";
import { CORROBORATED } from "./data/loanword-corroborated.mjs";

const jmdict = id => "https://www.edrdg.org/jmwsgi/entr.py?svc=jmdict&q=" + id;
const ewords = name => "https://e-words.jp/w/" + encodeURIComponent(name) + ".html";
function sense(surface, origin, negative, cue, veto, source, language = "en") {
  return Object.freeze({ surface, origin, language, negative, cue, veto, source });
}

// These share a spelling with a different loanword, name or abbreviation.
// Context is limited to the current sentence around this occurrence.
const SENSES = [
  sense("サイエンス", "science", "科学雑誌サイエンス誌", /科学|研究|分野|技術|実験|領域|教育|理科/u,
    /雑誌|論文誌|サイエンス誌|学術誌|掲載/u, jmdict(1055410)),
  sense("ミッション", "mission", "自動車のミッションを交換", /任務|役割|達成|解決|事業|企業|理念|経営|目標|使命|チーム|遂行|開発|ユーザー|組織/u,
    /自動車|変速|車種|故障|ギア|整備|車両/u, jmdict(1130990)),
  sense("ブレイク", "break", "詩人ブレイクの作品", /休憩|休み|点差|得点|試合|テニス|バレー|選手|人気|大ブレイク/u,
    /人名|氏|詩人|作家|画家|作品|監督/u, jmdict(1114740)),
  sense("リンク", "rink", "サイトのリンクをクリック", /氷上|氷面|スケート|滑走|滑る|滑った|フィギュアの練習|リンクサイド|リンクに立|リンクで練習/u,
    /URL|ページ|遷移|クリック|接続|参照|関連|サイト|開く/iu, jmdict(2853644)),
  sense("コート", "coat", "選手がテニスのコートに立つ", /(?:服|冬物|防寒|上着|衣類|ウール|カシミヤ|キルト|コートを(?:着|脱|羽織))/u,
    /テニス|バレー|競技場|ゴール|塗装|被膜/u, jmdict(1049000)),
  sense("フォーム", "foam", "入力フォームに記入する", /洗顔フォーム|ウレタンフォーム|発泡|緩衝材|クッション素材/u,
    /入力|送信|申込|姿勢|走法|打撃|投球/u, jmdict(2855933)),
  sense("カテゴリー", "category", "哲学のカテゴリー概念", /商品|選択|記事|一覧|メニュー|タグ|登録|スポーツ|大会|出場|部門|年代別|カテゴリー別/u,
    /哲学|範疇|カント|論理学|認識論/u, "https://kotobank.jp/word/かてごりー-3147467"),
  sense("カテゴリ", "category", "哲学のカテゴリ", /商品|選択|記事|一覧|メニュー|タグ|登録|検索|ページ|カテゴリ別/u, /哲学|範疇|カント|論理学/u,
    "https://kotobank.jp/word/かてごりー-3147467"),
  sense("ゼロ", "zero", "ゼロ氏の講演", /ゼロ(?:になる|から|という|にする|件|点|で|を目指す|に近い)|実質ゼロ|被害ゼロ|負担ゼロ|ゼロ対|ゼロ円|[0-9０-９]対ゼロ/u, /人名|機体|戦闘機/u, jmdict(2839962)),
  sense("ラン", "run", "野生のランを栽培", /[0-9０-９一二三四]ラン|ランを(?:放|打)|得点|塁打|走者|本塁打|試合|本塁|打席|走行|ランニング|ラン(?:ができ|をおこな|を行)|ジョギング|走る/u, /植物|花|栽培|品種|野生|通信|配線/u, jmdict(1139940)),
  sense("タッグ", "tag", "タッグチーム", /タッグを組|タッグ戦|タッグで|チーム|試合|選手/u, null, jmdict(1076240)),
  sense("トライ", "try", "トライ氏", /トライ(?:して|でき|する|しよう|を決め|を奪|に挑戦)|得点|ラグビー|挑戦/u, /氏|社長|社名/u, jmdict(1085500)),
  sense("メモ", "memo", "メモさんの話", /メモ(?:を|して|する|に|帳|書き|欄|した|の内容|が残)|手書き|書き留め/u, /メモさん/u, jmdict(1133830)),
  sense("ラッシュ", "rush", "ラッシュ氏が到着した", /通勤|帰省|混雑|値上げ|出国|朝の|ラッシュ時|結婚ラッシュ|駆け込み/u, /氏|議員|首相|選手/u, jmdict(1139180)),
  sense("ラーメン", "拉麺", "鉄筋コンクリートのラーメン構造", /麺|料理|中華|味噌|食べ|店|醤油|塩味|スープ|豚骨|大盛|注文|屋台|ラーメン屋/u, /工法|建築|構造|鉄骨|鉄筋|コンクリート|橋脚|剛接/u, "https://kotobank.jp/word/拉麺-655416", "zh"),
  sense("ホーム", "home", "駅のホームで列車を待つ", /試合|ゴール|アウェイ|アウェー|本拠地|勝利|得点|ホームで負け|公式戦|声援|観客席/u, /鉄道|電車|列車|乗車|駅|番線|発車|線路/u, jmdict(2855797)),
  sense("ピーク", "peak", "ピーク氏", /ピーク(?:時|に達|を迎|を過ぎ|を超え|を越え|から|を境|は|期間|を記録)|需要|最大|最高|混雑|成長/u, /氏|さん|容疑者/u, jmdict(1106180)),
  sense("シッター", "sitter", "シッター氏の著書", /子ども|保育|託児|育児|子供|ママ|園児|依頼|預け|赤ちゃん|シッターさん/u, /氏|著書|教授|監督/u, jmdict(2725280)),
  sense("ブース", "booth", "ブース氏", /出展|会場|展示|イベント|試遊|体験|企業|設置|説明会|ブース(?:を|に|で|には|内)/u, /氏|市長|容疑者/u, jmdict(1113100)),
  sense("コンパクト", "compact", "コンパクトカー", /コンパクト(?:に|な|で|さ)|小型|軽量|省スペース|寸法|大きさ|サイズ|筐体/u, /車種|自動車/u, jmdict(1053090)),
  sense("トーキー", "talkie", "英国トーキーを旅行", /映画|音声|映像|無声|サイレント/u, /英国|海岸|旅行|イギリス/u, jmdict(1084440)),
  sense("バーナー", "burner", "広告バーナー", /火|ガス|炎|燃焼|こんろ|調理|料理|点火|コンロ/u, /広告|旗/u, jmdict(1097290)),
  sense("ストーブ", "stove", "ストーブリーグ", /ストーブガード|灯油|石油|暖房|加熱|冬|薪|焚き|ガス|電気|ヒーター|燃料|暖か|防災/u, /移籍|球団/u, jmdict(1070790)),
  sense("フレーム", "frame", "炎のフレームが上がる",
    /眼鏡|レンズ|グラス|ボタン|映像|動画|画面|写真|枠|フレームを選択|自転車|車体|骨組み|秒間|毎秒|フレームとフレーム|レンダリング|描画|フレーム・ジェネレーション/u, /炎|火炎|火力|燃焼|火が/u, jmdict(1112320)),
  sense("カラー", "color", "犬にカラーを着ける",
    /色|彩|塗装|配色|白黒|くすみカラー|カラー(?:は|を変え|を選|展開|変更|印刷|写真|画像|表示)|カラーが.*美し/u, /首輪|襟|えり|シャツ|首元|花束/u, jmdict(1038500)),
  sense("シート", "seat", "車の防水シートを広げる",
    /自動車|クルマ|運転|着席|客席|指定席|座席|シートに座|乗車|座り心地|乗り込/u, /紙|表計算|防水|敷く|広げ|覆う/u, jmdict(1059450)),
  sense("アップ", "up", "アプリをアップする",
    /(?:認知度|効率|成績|得点|収入|給料|賃金|売上|知名度|速度|能力|生産性|業績|品質|評価|税収|地価|好感度|満足度)の?アップ/u, /画像|写真|投稿|掲載|送信/u,
    "https://en.wiktionary.org/wiki/" + encodeURIComponent("アップ") + "#Japanese"),
  sense("ロード", "road", "データをロードした",
    /自転車|舗装|コース|マラソン|陸上|競技|走行|公道|ロードで|ロードの女王/u, /負荷|読込|読み込|読ん|データ|画面|処理|ゲーム|保存/u, jmdict(1146580)),
  sense("ロード", "load", "公道でロードを走る",
    /データ|ファイル|メモリ|読み込|処理|ゲーム|セーブ/u, /自転車|マラソン|陸上|競技|公道/u, jmdict(2860924)),
  sense("バント", "bunt", "民族名のバント",
    /野球|打球|打者|投手|守備|選手|送り|打席|塁|試合|得点|犠打/u, /民族|語族/u, jmdict(1100220)),
  sense("バトン", "baton", "バトン氏が指揮する",
    /リレー|走者|走る|渡す|渡し|引き継|陸上|選手|区間|引き受|競技|指揮棒/u, /氏|監督/u, jmdict(1099340)),
  sense("ピンク", "pink", "歌手のピンク",
    /色|青|緑|衣装|模様|柄|赤|白|薄い|濃い|淡い|桜|髪|服|染め/u, /歌手|ミュージシャン|楽曲|アルバム/u, jmdict(1107140)),
  sense("プール", "pool", "ワインをプールと注ぐ",
    /泳|水|飛び込|施設|屋外|屋内|予選|試合|資金|貯め|人材|プールで/u, /注ぐ|バレエ/u, jmdict(1115150)),
  sense("レガシー", "legacy", "自動車のレガシー",
    /遺産|残す|残し|継承|次世代|大会|五輪|システム|移行|旧式/u, /自動車|車種|走行|スバル/u, jmdict(2338530)),
  sense("フル", "full", "フルさんの充電器",
    /フル(?:充電|活用|稼働|出場|装備|回転|機能|参加|で|に|対応)/u, null, jmdict(1112030)),
  sense("ブロック", "block", "SNSで相手をブロックする",
    /(?:通信|危険な操作|迷惑メール|不正アクセス|不審な接続|広告|有害サイト)[^。]{0,14}ブロック|[A-Za-z]{3,}ブロック(?:の|は|で|が|メンバー|公開|専任)|(?:処理|暗号|記憶|データ|関数|画像|符号)ブロック|ブロック(?:単位|サイズ|構造|暗号|配置|の配置|の数|の回路)|(?:CPU|配線|回路|マイクラ|積み重な|ブロック数|守備|シュート|バスケ|スパイク|得点|バレー)[^。]{0,38}ブロック|ブロック[^。]{0,26}(?:配線|[0-9０-９]個|積み上げ|を決めた|ショット|に掴まり)/u, /人物|歴史家|経済|選挙|SNS|友達|軍事|貿易|マルク・|選挙区|政治|神経|圏内/iu, jmdict(1115010)),
  sense("ドル", "dollar", "ドルチェ", /[0-9０-９十百千万億兆米豪]ドル|ドル円|ドル高|ドル安/u, null, jmdict(1089090), "nl"),
  sense("スタック", "stack", "雪で車がスタックした",
    /技術スタック|実装|後入れ|先出し|データ構造|呼び出し|プッシュ|ポップ|メモリ|変数|積み重ね|スタック領域/u,
    /雪道|積雪|泥|砂地|車輪|脱出|タイヤ/u, ewords("スタック")),
  sense("スタック", "stuck", "開発時にスタックを操作",
    /雪|路面|凍結|ぬかるみ|泥|砂地|車輪|タイヤ|車がスタック/u,
    /技術スタック|データ構造|変数|プログラム/u, jmdict(2861546)),
  sense("ベース", "bass", "音楽をベースとして作る",
    /ベース(?:を弾|の演奏|担当|奏者)|(?:ドラム|ピアノ|ギター)[^。]{0,26}ベース(?:の|は|担当)|低音楽器/u,
    /ベースに|をベース|ベースとし|野球|塁/u, jmdict(2845313)),
  sense("マラソン", "marathon", "農薬のマラソンを散布",
    /完走|走者|選手|競技|大会|走る|走った|記録|五輪|陸上|メダル|男子|女子|出場|ランナー|42[.．]195/u,
    /害虫|農薬|殺虫|散布|薬剤|乳剤/u, jmdict(1129290)),
  sense("バス", "bus", "お風呂のバス用品",
    /鉄道やバス|公共交通|電車やバス|観光バス|バスの運賃|バス(?:路線|会社|通勤|通学|運転手|料金)|バスの便|バスの待合|乗車|乗り|路線|停留所|バス停|バスに乗|バスで|バスが来|車両|バス代|バスを降|バスを利用|運行|発車|定期券|時刻表|バス乗|バス旅行|バス』が行く/u,
    /入浴|浴室|洗面|風呂|釣り|魚|声部|低音|楽器/u, jmdict(1098390)),
  sense("グラス", "glasses", "ワインをグラスに注ぐ",
    /眼鏡|メガネ|スマートグラス|[AＡ][IＩ]グラス|[AXV]Rグラス|装着|ウェアラブル|レンズ|視野角|翻訳した音声|グラスで聞/iu,
    /食器|ワイン|注ぐ|牧草|芝生|グラスに|ビール/u, jmdict(2865210)),
  sense("バイト", "byte", "バイト先に出勤",
    /[0-9０-９]+(?:\s*)バイト|バイト(?:列|数|長|単位)|文字コード|記憶容量/u,
    /時給|アルバイト|求人|シフト|勤務/u, jmdict(2845801)),
  sense("ソフト", "soft", "ソフトをインストール",
    /ソフト(?:面|な感触|な肌触り|な風合い|な印象|な口調|な色|に仕上)/u,
    /インストール|ダウンロード|野球|打者|ソフト開発/u, jmdict(1075500))
];

function lexical(surface, origin, source, language = "en") {
  return Object.freeze({ surface, origin, language, source, negative: surface + "フガフガ" });
}

const GENERAL = [
  // Also recorded with a secondary name or a clipped sense. These ordinary
  // spellings were reviewed using the first JMdict sense, UniDic and the
  // English Wiktionary etymology. Keep them out of automatic composition.
  lexical("バーティカル", "vertical", jmdict(2842051)),
  lexical("エンパワー", "empower", jmdict(2793480)),
  lexical("オゾン", "ozone", jmdict(1034400)),
  lexical("アングル", "angle", jmdict(1019900)),
  lexical("インク", "ink", jmdict(1022210)),
  lexical("インゴット", "ingot", jmdict(1022300)),
  lexical("エーカー", "acre", jmdict(1026910)),
  lexical("エキシビション", "exhibition", jmdict(1027730)),
  lexical("エコノミー", "economy", jmdict(1028320)),
  lexical("エプロン", "apron", jmdict(1029760)),
  lexical("エンドレス", "endless", jmdict(1031260)),
  lexical("カラフル", "colorful", jmdict(1038700)),
  lexical("ガウン", "gown", jmdict(1040020)),
  lexical("ギア", "gear", jmdict(1042770)),
  lexical("クランク", "crank", jmdict(1044370)),
  lexical("グリル", "grill", jmdict(1047220)),
  lexical("ケージ", "cage", jmdict(1047870)),
  lexical("サイレント", "silent", jmdict(1056180)),
  lexical("シールド", "shield", jmdict(1059680)),
  lexical("ショール", "shawl", jmdict(1062580)),
  lexical("シンガー", "singer", jmdict(1063390)),
  lexical("スケルトン", "skeleton", jmdict(1068950)),
  lexical("ステープラー", "stapler", jmdict(1070440)),
  lexical("スマート", "smart", jmdict(1073570)),
  lexical("セール", "sale", jmdict(1074330)),
  lexical("セールス", "sales", jmdict(1074340)),
  lexical("セダン", "sedan", jmdict(1074560)),
  lexical("ターボ", "turbo", jmdict(1075750)),
  lexical("タイト", "tight", jmdict(1075880)),
  lexical("タイマー", "timer", jmdict(1075990)),
  lexical("タブロイド", "tabloid", jmdict(1076420)),
  lexical("チェンジ", "change", jmdict(1077650)),
  lexical("ツイン", "twin", jmdict(1078440)),
  lexical("ツナ", "tuna", jmdict(1078470)),
  lexical("ディスコ", "disco", jmdict(1081840)),
  lexical("ディジタル", "digital", jmdict(1083030)),
  lexical("デッキ", "deck", jmdict(1083270)),
  lexical("トースト", "toast", jmdict(1084540)),
  lexical("トス", "toss", jmdict(1084970)),
  lexical("トラス", "truss", jmdict(1085710)),
  lexical("ドロー", "draw", jmdict(1089390)),
  lexical("ナンバー", "number", jmdict(1090860)),
  lexical("ハウジング", "housing", jmdict(1095660)),
  lexical("ハミング", "humming", jmdict(1096170)),
  lexical("バーゲン", "bargain", jmdict(1097030)),
  lexical("バレル", "barrel", jmdict(1097430)),
  lexical("バッジ", "badge", jmdict(1099110)),
  lexical("バブル", "bubble", jmdict(1099540)),
  lexical("バラエティー", "variety", jmdict(1099600)),
  lexical("パッド", "pad", jmdict(1101890)),
  lexical("パワー", "power", jmdict(1102990)),
  lexical("ビーム", "beam", jmdict(1104520)),
  lexical("ピクルス", "pickles", jmdict(1106540)),
  lexical("ファクシミリ", "facsimile", jmdict(1107960)),
  lexical("フェリー", "ferry", jmdict(1109980)),
  lexical("フェルト", "felt", jmdict(1110010)),
  lexical("フック", "hook", jmdict(1110940)),
  lexical("フライング", "flying", jmdict(1111200)),
  lexical("フレッシュ", "fresh", jmdict(1112480)),
  lexical("ブラケット", "bracket", jmdict(1113700)),
  lexical("ブラックリスト", "blacklist", jmdict(1113980)),
  lexical("ブリッジ", "bridge", jmdict(1114250)),
  lexical("プライス", "price", jmdict(1115360)),
  lexical("プラント", "plant", jmdict(1115950)),
  lexical("プランニング", "planning", jmdict(1115990)),
  lexical("ヘッダ", "header", jmdict(1118340)),
  lexical("ベーコン", "bacon", jmdict(1119160)),
  lexical("ベンダー", "vendor", jmdict(1120250)),
  lexical("ボート", "boat", jmdict(1123440)),
  lexical("ボディー", "body", jmdict(1123990)),
  lexical("ボディ", "body", jmdict(1123990)),
  lexical("ボンネット", "bonnet", jmdict(1124520)),
  lexical("ポーク", "pork", jmdict(1124580)),
  lexical("レフレクター", "reflector", jmdict(1145860)),
  lexical("ローション", "lotion", jmdict(1146400)),
  lexical("ロビー", "lobby", jmdict(1147800)),
  lexical("ワゴン", "wagon", jmdict(1148990)),
  lexical("ギガバイト", "gigabyte", jmdict(2002940)),
  lexical("クリーチャー", "creature", jmdict(2016640)),
  lexical("ダーツ", "darts", jmdict(2071900)),
  lexical("ニッチ", "niche", jmdict(2105290)),
  lexical("サーボ", "servo", jmdict(2164830)),
  lexical("スパイシー", "spicy", jmdict(2183780)),
  lexical("インバウンド", "inbound", jmdict(2283900)),
  lexical("フリース", "fleece", jmdict(2399790)),
  lexical("クランプ", "clamp", jmdict(2466850)),
  lexical("レーズン", "raisin", jmdict(2494280)),
  lexical("デュース", "deuce", jmdict(2843595)),
  lexical("ジョブ", "job", jmdict(1066420)),
  lexical("カラム", "column", jmdict(1038710)),
  lexical("パブ", "pub", jmdict(1102260)),
  lexical("リプレイス", "replace", ewords("リプレース")),
  lexical("リプレース", "replace", ewords("リプレース")),
  lexical("テックリード", "tech lead", "https://startupclass.co.jp/article/2026/11/18/what-is-tech-lead/"),
  lexical("テックブログ", "tech blog", "https://note.openlogi.com/n/na4885cf0239a"),
  lexical("プロポーズ", "propose", "https://kotobank.jp/word/ぷろぽーず-3218215"),
  lexical("バーラウンジ", "bar lounge", "https://anaintercontinental-tokyo.jp/dine/mixx-bar-lounge/"),
  lexical("ワークフロー", "workflow", jmdict(2339880)),
  lexical("アドバイザー", "adviser", jmdict(1017060)),
  lexical("パディング", "padding", jmdict(2862065)),
  lexical("キメラ", "chimera", jmdict(1041310)),
  lexical("クリスマス", "Christmas", jmdict(1044830)),
  lexical("シリンダー", "cylinder", jmdict(1063100)),
  lexical("ボックス", "box", jmdict(1123920)),
  lexical("ログハウス", "log house", jmdict(2075450)),
  lexical("ヴィレッジ", "village", jmdict(1106100)),
  lexical("リビング", "living", jmdict(1142410)),
  lexical("インテリア", "interior", jmdict(1023420)),
  lexical("バクテリア", "bacteria", jmdict(1098250)),
  lexical("ターン", "turn", jmdict(1075820)),
  lexical("モンタージュ", "montage", jmdict(1136120), "fr"),
  lexical("スイーツ", "sweets", jmdict(2188070)),
  lexical("イコール", "equal", jmdict(1021220)),
  lexical("トップクラス", "top-class", jmdict(1085050)),
  lexical("ゲストハウス", "guesthouse", jmdict(1048560)),
  lexical("ダイニング", "dining", jmdict(1076840)),
  lexical("キャベツ", "cabbage", jmdict(1041870)),
  lexical("サーキット", "circuit", jmdict(1054780)),
  lexical("オフロード", "off-road", jmdict(1034870)),
  lexical("スポーツイベント", "sports event", jmdict(1073220)),
  lexical("ブラッシュアップ", "brush up", jmdict(2276560)),
  lexical("ワンツーフィニッシュ", "one-two finish", jmdict(2856011)),
  lexical("アクシデント", "accident", jmdict(1015160)),
  lexical("ベテラン", "veteran", jmdict(1119700)),
  lexical("ショック", "shock", jmdict(1062660)),
  lexical("コモンルーム", "common room", "https://www.nichibun.ac.jp/ja/about/uploads/pdf/yoran_2025.pdf?new=#page=59"),
  lexical("アートセラピー", "art therapy", "https://www.jstage.jst.go.jp/article/jssd/48/0/48_184/_pdf/-char/ja#page=1"),
  lexical("サマーシーズン", "summer season", "https://www.biwako-valley.com/wordpress/wp-content/uploads/2025/11/Season_Pamphlet.pdf#page=1"),
  lexical("イタリアンレストラン", "Italian restaurant", "https://airta.jp/ja/jobs/j/NIFqNAXQF6R645d4nKjLH"),
  lexical("クアードダブルス", "quad doubles", "https://www.itftennis.com/media/5751/pg2020-_wte_c75_wteodoubles-01010.pdf#page=1"),
  lexical("ユニバーサルリレー", "universal relay", "https://japaneserecords.org/japanese-records/7675/"),
  lexical("ロードタイムトライアル", "road time trial", "https://jcf.or.jp/wp2012/wp-content/uploads/downloads/2015/11/2015PARA_COM.pdf#page=46"),
  lexical("オフィシャルショップ", "official shop", "https://www.sanga-fc.jp/club/shop"),
  lexical("カウントダウンイベント", "countdown event", "https://carnivaltokyo.jp/event/2024%E2%86%922025-countdown-event/")
];

export const DOMAIN_TERMS = Object.freeze([...TECH_EXPANSION, ...CULTURAL_EXPANSION, ...SCIENCE_EXPANSION,
  ...PUBLIC_GLOSSARY, ...DIGITAL_GLOSSARY, ...ENGINEERING_EXPANSION, ...COMMUNITY_EXPANSION, ...INDUSTRY_EXPANSION, ...SPORT_EXPANSION, ...CONTEXT_EXPANSION, ...GENERAL, ...SENSES, ...CLIPPINGS]);
const bySurface = new Map();
for (const row of DOMAIN_TERMS) {
  const key = row.surface;
  if (!bySurface.has(key)) bySurface.set(key, []);
  bySurface.get(key).push(row);
}

// Only index the larger dictionary once loanword lookup is actually used.
// The original whole-word dictionary and all context restrictions take
// precedence. This index is intentionally excluded from compound splitting.
let pairs;
function dictionaryEntry(surface) {
  if (!pairs) {
    pairs = new Map();
    for (const line of CORROBORATED.split("\n")) {
      const index = line.indexOf("\t");
      pairs.set(line.slice(0, index), line.slice(index + 1));
    }
  }
  const encoded = pairs.get(surface);
  if (!encoded) return null;
  const [origin, seq, evidence] = encoded.split("\t");
  return { surface, origin, language: "en", source: jmdict(seq), evidence, sequence: seq };
}

export function localSentence(before, surface, after) {
  const left = before.split(/[。！？!?\n]/u).at(-1);
  const right = after.split(/[。！？!?\n]/u, 1)[0];
  // A name or conflicting sense elsewhere in this same sentence must not
  // automatically veto this occurrence. Do not pass another spelling hit.
  const prior = left.lastIndexOf(surface);
  const next = right.indexOf(surface);
  // If two uses share a sentence, a clause from the first use can
  // otherwise veto the second (e.g. a concert hall and a golf hole).
  const head = prior < 0 ? left : left.slice(prior + surface.length).split(/[、，,]/u).at(-1);
  const tail = next < 0 ? right : right.slice(0, next).split(/[、，,]/u, 1)[0];
  return head + surface + tail;
}

function looksLikeName(before, after) {
  return /^(?:株式会社|賞|を受賞|社(?:が|の|に|から|で|を|製)|氏|さん|様|君|ちゃん|議員|首相|大統領|教授|博士|監督|容疑者|選手の本名)/u.test(after)
    || /[ァ-ヺー]{2,}・$/u.test(before) && /^・[ァ-ヺー]{2,}/u.test(after);
}

export function domainTerm(surface, before, after, abbreviations) {
  // Standalone サイド may be a clipping of サイドスロー in baseball.
  if (surface === "サイド" && /サイド(?:に挑戦|に転向|から投げ)|投球|投法|投手/u.test(localSentence(before, surface, after))) return null;
  if (surface.length > 48 || (looksLikeName(before, after) &&
      !(/^(?:ベビー)?シッター$/u.test(surface) && after.startsWith("さん")))) return null;
  const rows = bySurface.get(surface);
  if (!rows) {
    if (/^(?:コミュニティー?|ホールディングス|サービス|システムズ)$/u.test(surface) &&
        /(?:東急|三井|三菱|住友|東京|東日本|西日本|株式会社|有限会社)$/u.test(before)) return null;
    if (surface === "キャプテン" && /(?:喫茶店|店舗|店名|番組|作品|楽曲|アニメ|漫画)[「『]$/u.test(before)) return null;
    if (surface === "アクロス" && /^\p{Script=Han}{2}/u.test(after)) return null;
    if (surface.length < 3 || /[ァ-ヺー]・$/u.test(before) ||
        /^・[ァ-ヺー]/u.test(after) || /^(?:社長|株式会社|社製|社が|社の|選手|知事)/u.test(after)) return null;
    return dictionaryEntry(surface);
  }
  const local = localSentence(before, surface, after);
  // For shared senses combine domain cues, while any contradictory cue
  // excludes that reading. Conflicting surviving readings must not compete
  // by registration order.
  const accepted = new Map();
  const rejected = new Set();
  for (const row of rows) {
    if (row.kind === "abbreviation" && !abbreviations) continue;
    if (row.veto?.test(local)) rejected.add(row.origin);
    if (!row.cue || row.cue.test(local)) accepted.set(row.origin, row);
  }
  for (const origin of rejected) accepted.delete(origin);
  return accepted.size === 1 ? accepted.values().next().value : null;
}
