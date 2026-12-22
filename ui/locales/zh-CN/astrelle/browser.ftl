# Astrelle：浏览器窗口。译自英文。

## The sidebar, toolbar and menus

astrelle-frosted-glass = 磨砂玻璃
astrelle-compact-mode = 紧凑模式
astrelle-compact-mode-tooltip = 紧凑模式：隐藏侧栏，直到鼠标移到边缘（{ $keys }）
astrelle-compact-mode-item = 紧凑模式
astrelle-compact-mode-description = 隐藏侧栏，直到鼠标移到窗口边缘（{ $keys }）
astrelle-manage-settings = 管理 Astrelle 设置
astrelle-new-private-window-tooltip = 新建隐私窗口（{ $keys }）
astrelle-settings-menu = Astrelle 设置…
astrelle-settings = Astrelle 设置
astrelle-split-view = 分屏视图
astrelle-split-view-tooltip = 分屏视图：最多并排显示四个标签页（{ $keys }）
astrelle-split-layout-side = 两个并排
astrelle-split-layout-stacked = 上下排列
astrelle-split-layout-three = 三个并排
astrelle-split-layout-main-side = 一大，旁边两个
astrelle-split-layout-main-top = 一大，下面两个
astrelle-split-layout-grid = 四宫格
astrelle-split-separate = 分开标签页
astrelle-split-close = 关闭标签页
astrelle-split-pane-move = 拖到另一个页面上以交换
astrelle-split-pane-layout = 布局
astrelle-split-pane-add = 添加页面
astrelle-split-pane-close = 关闭此页面
astrelle-split-pane-resize = 调整页面大小
astrelle-split-pane-search-label = 搜索
astrelle-split-pane-search = 在此页面中搜索或输入网址
astrelle-split-take-out = 将此页面移出分屏视图
astrelle-split-take-out-left = 还需选择：{ $count } · 按 Esc 取消
astrelle-peek-open-in-tab = 在标签页中打开
astrelle-peek-close = 关闭（Esc）

## Workspaces

astrelle-workspaces = 工作区
astrelle-workspace-new-title = 新建工作区
astrelle-workspace-new-prompt = 新工作区的名称：
astrelle-workspace-rename-title = 重命名工作区
astrelle-workspace-rename-prompt = 新名称：
astrelle-workspace-delete-title = 删除工作区
# $name: the workspace; $tabs: how many tabs it has; $heir: where they go.
astrelle-workspace-delete-prompt =
    { $tabs ->
        [0] 删除“{ $name }”？它没有需要移动的标签页。
       *[other] 删除“{ $name }”？它的 { $tabs } 个标签页将移到“{ $heir }”。
    }
astrelle-workspace-button-title = { $name }（右键点击可重命名或删除）
astrelle-workspace-add-title = 新建工作区：一组可以切换的独立标签页，例如“学习”或“工作”
astrelle-workspace-add = 新建工作区
astrelle-workspace-rename = 重命名…
astrelle-workspace-delete = 删除…
astrelle-move-to-workspace = 移至工作区

## New Tab

astrelle-newtab-pin = 固定
astrelle-newtab-unpin = 取消固定

## Welcome and Settings

astrelle-addon-downloading = 正在下载并开启…
astrelle-protection-on = 保护已开启 ✓
astrelle-protection-off = 保护已关闭
astrelle-turning-on = 正在开启…
astrelle-turning-off = 正在关闭…
astrelle-download-failed = 下载失败。请检查网络连接后重试。
astrelle-download-failed-skip = 下载失败。请检查网络连接后重试，或暂时跳过。
astrelle-welcome-done-both = 保护和 Sip 已开启。你可以随时在 Astrelle 设置中更改。
astrelle-welcome-done-protection = 保护已开启。你可以随时在 Astrelle 设置中更改。
astrelle-welcome-done-sip = Sip 已开启。你可以随时在 Astrelle 设置中更改。
astrelle-welcome-done-none = 你可以随时在 Astrelle 设置中开启保护或 Sip。
astrelle-choose-wallpaper = 选择壁纸
astrelle-wallpaper-silk = 丝绸
astrelle-wallpaper-supernova = 超新星
astrelle-wallpaper-calm = 宁静夜空（旧版）
astrelle-wallpaper-theme = 你的主题
astrelle-wallpaper-desktop = 你的桌面
astrelle-choose-picture = 选择图片…
astrelle-sip-used-saved = Sip 将从这里继续计数 ✓
astrelle-sip-used-invalid = 请输入运营商显示的已用流量，单位为 GB。

## Languages

# $language: a language's own name, e.g. العربية
astrelle-language-offer = Astrelle 的菜单和对话框有{ $language }版本。是否下载（不到 1 MB）？
astrelle-language-download = 下载
astrelle-language-not-now = 以后再说
astrelle-language-restart-to = 重启 Astrelle 以完成切换到{ $language }。
astrelle-language-restart = 重启
astrelle-language-failed = 无法下载该语言。请检查网络连接，然后在 Astrelle 设置中重新选择。
astrelle-language-system = 与系统相同（{ $language }）
astrelle-language-downloading = 正在下载…
astrelle-language-restart-needed = 重启 Astrelle 后即可以该语言显示。
astrelle-media-play = 播放
astrelle-media-pause = 暂停
astrelle-media-previous = 上一个
astrelle-media-next = 下一个
astrelle-media-mute = 静音
astrelle-media-unmute = 取消静音
astrelle-media-close = 暂停并关闭
astrelle-media-go-to-tab = 转到正在播放 { $title } 的标签页
astrelle-media-restart = 回到开头
astrelle-media-skip-to-end = 跳到结尾（如果网站会播放下一个，就到下一个）

## Updates (scripts/updates.mjs)

astrelle-update-ready = Astrelle 有新版本了，包含最新的修复。
astrelle-update-now = 更新
astrelle-update-download = 下载
astrelle-update-updating = 正在更新 Astrelle…你可以继续浏览。
astrelle-update-restart-to = Astrelle 已更新，重新启动即可完成。
astrelle-update-failed = 无法更新 Astrelle。请检查网络连接；明天会再次提示。

## Mistyped site endings (scripts/site-endings.mjs)

astrelle-site-ending-went = 已打开 { $fixed }：{ $typed } 不存在。
astrelle-site-ending-go-typed = 前往 { $typed }

## The command list (scripts/command-palette.mjs, Ctrl+Alt+K or F2) and its commands
## (scripts/commands.mjs). A command's .keywords are more words a search finds it by (not shown).

astrelle-commands = 命令
astrelle-commands-menu = 命令…
astrelle-commands-search = 搜索命令
astrelle-commands-none = 没有匹配的命令
astrelle-command-palette = 命令列表：所有命令及其快捷键
astrelle-command-compact-mode = 开启或关闭紧凑模式
astrelle-command-split-view = 开启或关闭分屏视图
astrelle-command-split-layouts = 分屏视图布局
astrelle-command-workspace-next = 下一个工作区
astrelle-command-workspace-previous = 上一个工作区
astrelle-command-workspace-move-next = 将标签页移至下一个工作区
astrelle-command-workspace-move-previous = 将标签页移至上一个工作区
astrelle-command-layout = 侧栏或顶栏
    .keywords = 布局 标签页 垂直 水平
astrelle-command-frosted-glass = 开启或关闭磨砂玻璃
    .keywords = liquid 外观 样式
# $name: a colour theme, e.g. Ocean
astrelle-command-theme = 配色主题：{ $name }
    .keywords = 颜色 调色板
astrelle-command-veil = Veil 设置
    .keywords = 保护 拦截 广告 跟踪器
astrelle-command-data-saver = 节省流量设置
    .keywords = Sip 流量 预算
astrelle-command-welcome = 欢迎导览
    .keywords = 开始 设置
astrelle-command-new-tab = 新建标签页
astrelle-command-new-window = 新建窗口
astrelle-command-private-window = 新建隐私窗口
    .keywords = 无痕 隐身
astrelle-command-reopen-tab = 重新打开关闭的标签页
    .keywords = 撤销 恢复
astrelle-command-close-tab = 关闭标签页
astrelle-command-reload = 重新载入页面
    .keywords = 刷新
astrelle-command-history = 历史
    .keywords = 历史记录 访问
astrelle-command-bookmarks = 书签
    .keywords = 收藏夹
astrelle-command-bookmark-page = 为此页添加书签
    .keywords = 收藏 保存 星标
astrelle-command-downloads = 下载
astrelle-command-find = 在页面中查找
    .keywords = 搜索
astrelle-command-print = 打印
    .keywords = 纸张 PDF
astrelle-command-zoom-in = 放大
    .keywords = 缩放
astrelle-command-zoom-out = 缩小
    .keywords = 缩放
astrelle-command-zoom-reset = 重置缩放
    .keywords = 实际大小
astrelle-command-full-screen = 全屏
    .keywords = 最大化
astrelle-command-reader-view = 阅读模式
    .keywords = 阅读 文章
astrelle-command-screenshot = 截图
    .keywords = 屏幕截图 捕获
astrelle-command-add-ons = 附加组件
    .keywords = 扩展 主题
astrelle-command-clear-history = 清除最近的历史记录
    .keywords = 删除 Cookie 缓存
astrelle-command-advanced-settings = 高级设置
    .keywords = Firefox 首选项 选项
astrelle-media-position = 播放位置（点击或拖动以调整）

## Veil in the address bar's panel (scripts/veil-panel.mjs)
astrelle-veil = Veil
astrelle-veil-on-guard = Veil 正在守护
astrelle-veil-blocked =
    { $count ->
        [0] 此页面暂时没有需要拦截的内容。
        [1] Veil 在此页面拦截了 1 个广告或跟踪器。
       *[other] Veil 在此页面拦截了 { $count } 个广告和跟踪器。
    }
astrelle-veil-paused = Veil 已在此网站暂停。
astrelle-veil-site = 此网站上的 Veil
astrelle-veil-off = Veil 已关闭
astrelle-veil-off-description = 开启后可在所有网站拦截广告和跟踪器。
astrelle-veil-turn-on = 开启 Veil

## Hiding items on a page (scripts/hide-items.mjs), recently closed tabs from the new-tab button
## (scripts/closed-tabs-menu.mjs), back to search results (scripts/commands.mjs)

astrelle-hide-item = 隐藏此项
astrelle-show-hidden = 显示你在此网站隐藏的内容
astrelle-no-closed-tabs = 没有最近关闭的标签页
astrelle-command-search-results = 返回搜索结果
    .keywords = 搜索 结果 返回 google
# $keys: the shortcut
astrelle-clean-page = 清除干扰（{ $keys }）
astrelle-clean-page-undo = 恢复已清除的内容（{ $keys }）
astrelle-command-clean-page = 清除此页面的干扰
    .keywords = 清理 干扰 横幅 弹窗
