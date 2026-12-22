# Astrelle: ブラウザーウィンドウ。英語から翻訳。

## The sidebar, toolbar and menus

astrelle-frosted-glass = すりガラス
astrelle-compact-mode = コンパクトモード
astrelle-compact-mode-tooltip = コンパクトモード: マウスが端に来るまでサイドバーを隠します ({ $keys })
astrelle-compact-mode-item = コンパクトモード
astrelle-compact-mode-description = マウスがウィンドウの端に来るまでサイドバーを隠します ({ $keys })
astrelle-manage-settings = Astrelle の設定を管理
astrelle-new-private-window-tooltip = 新しいプライベートウィンドウ ({ $keys })
astrelle-settings-menu = Astrelle の設定…
astrelle-settings = Astrelle の設定
astrelle-split-view = 分割ビュー
astrelle-split-view-tooltip = 分割ビュー: 最大 4 つのタブを並べて表示します ({ $keys })
astrelle-split-layout-side = 2 つを横に並べる
astrelle-split-layout-stacked = 上下に並べる
astrelle-split-layout-three = 3 つを横に並べる
astrelle-split-layout-main-side = 大 1 つ、横に 2 つ
astrelle-split-layout-main-top = 大 1 つ、下に 2 つ
astrelle-split-layout-grid = 4 つをグリッドに
astrelle-split-separate = タブを分ける
astrelle-split-close = タブを閉じる
astrelle-split-pane-move = 別のページにドラッグして入れ替え
astrelle-split-pane-layout = レイアウト
astrelle-split-pane-add = ページを追加
astrelle-split-pane-close = このページを閉じる
astrelle-split-pane-resize = ページのサイズを変更
astrelle-split-pane-search-label = 検索
astrelle-split-pane-search = このページで検索またはアドレスを入力
astrelle-split-take-out = このページを分割ビューから外す
astrelle-split-take-out-left = あと { $count } つ選んでください · Esc でキャンセル
astrelle-peek-open-in-tab = タブで開く
astrelle-peek-close = 閉じる (Esc)

## Workspaces

astrelle-workspaces = ワークスペース
astrelle-workspace-new-title = 新しいワークスペース
astrelle-workspace-new-prompt = 新しいワークスペースの名前:
astrelle-workspace-rename-title = ワークスペースの名前を変更
astrelle-workspace-rename-prompt = 新しい名前:
astrelle-workspace-delete-title = ワークスペースを削除
# $name: the workspace; $tabs: how many tabs it has; $heir: where they go.
astrelle-workspace-delete-prompt =
    { $tabs ->
        [0] 「{ $name }」を削除しますか? 移動するタブはありません。
       *[other] 「{ $name }」を削除しますか? { $tabs } 個のタブは「{ $heir }」へ移動します。
    }
astrelle-workspace-button-title = { $name } (右クリックで名前の変更または削除)
astrelle-workspace-add-title = 新しいワークスペース: 切り替えて使える別のタブのまとまり。「勉強」や「仕事」など
astrelle-workspace-add = 新しいワークスペース
astrelle-workspace-rename = 名前を変更…
astrelle-workspace-delete = 削除…
astrelle-move-to-workspace = ワークスペースへ移動

## New Tab

astrelle-newtab-pin = ピン留め
astrelle-newtab-unpin = ピン留めを外す

## Welcome and Settings

astrelle-addon-downloading = ダウンロードしてオンにしています…
astrelle-protection-on = 保護はオンです ✓
astrelle-protection-off = 保護はオフです
astrelle-turning-on = オンにしています…
astrelle-turning-off = オフにしています…
astrelle-download-failed = ダウンロードできませんでした。接続を確認して、もう一度お試しください。
astrelle-download-failed-skip = ダウンロードできませんでした。接続を確認してもう一度お試しいただくか、今はスキップしてください。
astrelle-welcome-done-both = 保護と Sip がオンです。Astrelle の設定でいつでも変更できます。
astrelle-welcome-done-protection = 保護がオンです。Astrelle の設定でいつでも変更できます。
astrelle-welcome-done-sip = Sip がオンです。Astrelle の設定でいつでも変更できます。
astrelle-welcome-done-none = 保護や Sip は Astrelle の設定でいつでもオンにできます。
astrelle-choose-wallpaper = 壁紙を選ぶ
astrelle-wallpaper-silk = シルク
astrelle-wallpaper-supernova = 超新星
astrelle-wallpaper-calm = 静かな夜空（旧版）
astrelle-wallpaper-theme = テーマ
astrelle-wallpaper-desktop = デスクトップ
astrelle-choose-picture = 画像を選ぶ…
astrelle-sip-used-saved = Sip はここから数え続けます ✓
astrelle-sip-used-invalid = 通信会社が示す使用量を GB で入力してください。

## Languages

# $language: a language's own name, e.g. العربية
astrelle-language-offer = Astrelle のメニューとダイアログは{ $language }でも利用できます。ダウンロードしますか (1 MB 未満)?
astrelle-language-download = ダウンロード
astrelle-language-not-now = 今はしない
astrelle-language-restart-to = { $language }への切り替えを完了するには Astrelle を再起動してください。
astrelle-language-restart = 再起動
astrelle-language-failed = 言語をダウンロードできませんでした。接続を確認してから、Astrelle の設定でもう一度選んでください。
astrelle-language-system = システムと同じ ({ $language })
astrelle-language-downloading = ダウンロード中…
astrelle-language-restart-needed = この言語で表示するには Astrelle を再起動してください。
astrelle-media-play = 再生
astrelle-media-pause = 一時停止
astrelle-media-previous = 前へ
astrelle-media-next = 次へ
astrelle-media-mute = ミュート
astrelle-media-unmute = ミュート解除
astrelle-media-close = 一時停止して閉じる
astrelle-media-go-to-tab = { $title } を再生中のタブへ移動
astrelle-media-restart = 最初に戻る
astrelle-media-skip-to-end = 最後へ (サイトが次を再生する場合は次へ)

## Updates (scripts/updates.mjs)

astrelle-update-ready = Astrelle の新しいバージョンが公開されました。最新の修正が含まれています。
astrelle-update-now = 更新
astrelle-update-download = ダウンロード
astrelle-update-updating = Astrelle を更新しています… そのまま閲覧を続けられます。
astrelle-update-restart-to = Astrelle が更新されました。再起動すると完了します。
astrelle-update-failed = Astrelle を更新できませんでした。接続を確認してください。明日もう一度お知らせします。

## Mistyped site endings (scripts/site-endings.mjs)

astrelle-site-ending-went = { $fixed } を開きました: { $typed } は存在しません。
astrelle-site-ending-go-typed = { $typed } に移動

## The command list (scripts/command-palette.mjs, Ctrl+Alt+K or F2) and its commands
## (scripts/commands.mjs). A command's .keywords are more words a search finds it by (not shown).

astrelle-commands = コマンド
astrelle-commands-menu = コマンド…
astrelle-commands-search = コマンドを検索
astrelle-commands-none = 一致するコマンドはありません
astrelle-command-palette = コマンド一覧: すべてのコマンドとそのショートカット
astrelle-command-compact-mode = コンパクトモードのオン/オフ
astrelle-command-split-view = 分割ビューのオン/オフ
astrelle-command-split-layouts = 分割ビューのレイアウト
astrelle-command-workspace-next = 次のワークスペース
astrelle-command-workspace-previous = 前のワークスペース
astrelle-command-workspace-move-next = タブを次のワークスペースへ移動
astrelle-command-workspace-move-previous = タブを前のワークスペースへ移動
astrelle-command-layout = サイドバーまたは上部バー
    .keywords = レイアウト タブ 縦 横
astrelle-command-frosted-glass = すりガラスのオン/オフ
    .keywords = liquid 外観 スタイル
# $name: a colour theme, e.g. Ocean
astrelle-command-theme = カラーテーマ: { $name }
    .keywords = 色 パレット
astrelle-command-veil = Veil の設定
    .keywords = 保護 ブロック 広告 トラッカー
astrelle-command-data-saver = データ節約の設定
    .keywords = Sip 予算 データ量
astrelle-command-welcome = ようこそツアー
    .keywords = はじめに 設定
astrelle-command-new-tab = 新しいタブ
astrelle-command-new-window = 新しいウィンドウ
astrelle-command-private-window = 新しいプライベートウィンドウ
    .keywords = シークレット
astrelle-command-reopen-tab = 閉じたタブを開き直す
    .keywords = 元に戻す 復元
astrelle-command-close-tab = タブを閉じる
astrelle-command-reload = ページを再読み込み
    .keywords = 更新 リロード
astrelle-command-history = 履歴
    .keywords = 閲覧 記録
astrelle-command-bookmarks = ブックマーク
    .keywords = お気に入り
astrelle-command-bookmark-page = このページをブックマーク
    .keywords = 保存 スター
astrelle-command-downloads = ダウンロード
astrelle-command-find = ページ内を検索
    .keywords = 検索 探す
astrelle-command-print = 印刷
    .keywords = 紙 PDF
astrelle-command-zoom-in = 拡大
    .keywords = ズーム 大きく
astrelle-command-zoom-out = 縮小
    .keywords = ズーム 小さく
astrelle-command-zoom-reset = ズームをリセット
    .keywords = 実際のサイズ
astrelle-command-full-screen = 全画面表示
    .keywords = フルスクリーン 最大化
astrelle-command-reader-view = リーダービュー
    .keywords = 読む 記事
astrelle-command-screenshot = スクリーンショット
    .keywords = キャプチャ 画像
astrelle-command-add-ons = アドオン
    .keywords = 拡張機能 テーマ
astrelle-command-clear-history = 最近の履歴を消去
    .keywords = 削除 Cookie キャッシュ
astrelle-command-advanced-settings = 詳細設定
    .keywords = Firefox 設定 オプション
astrelle-media-position = 再生位置（クリックまたはドラッグで移動）

## Veil in the address bar's panel (scripts/veil-panel.mjs)
astrelle-veil = Veil
astrelle-veil-on-guard = Veil が守っています
astrelle-veil-blocked =
    { $count ->
        [0] このページでブロックするものはまだありません。
        [1] Veil がこのページで広告またはトラッカーを 1 件ブロックしました。
       *[other] Veil がこのページで広告とトラッカーを { $count } 件ブロックしました。
    }
astrelle-veil-paused = Veil はこのサイトで一時停止中です。
astrelle-veil-site = このサイトの Veil
astrelle-veil-off = Veil はオフです
astrelle-veil-off-description = オンにすると、すべてのサイトで広告とトラッカーをブロックします。
astrelle-veil-turn-on = Veil をオンにする

## Hiding items on a page (scripts/hide-items.mjs), recently closed tabs from the new-tab button
## (scripts/closed-tabs-menu.mjs), back to search results (scripts/commands.mjs)

astrelle-hide-item = これを非表示
astrelle-show-hidden = このサイトで非表示にしたものを表示
astrelle-no-closed-tabs = 最近閉じたタブはありません
astrelle-command-search-results = 検索結果に戻る
    .keywords = 検索 結果 戻る google
# $keys: the shortcut
astrelle-clean-page = 邪魔なものを消す（{ $keys }）
astrelle-clean-page-undo = 消したものを戻す（{ $keys }）
astrelle-command-clean-page = このページの邪魔なものを消す
    .keywords = 掃除 邪魔 バナー ポップアップ
