# Astrelle: the browser window (sidebar, menus, buttons). English is the source.

## The sidebar, toolbar and menus

astrelle-frosted-glass = Frosted Glass
astrelle-compact-mode = Compact Mode
astrelle-compact-mode-tooltip = Compact Mode: hide the sidebar until the mouse reaches the edge ({ $keys })
astrelle-compact-mode-item = Compact mode
astrelle-compact-mode-description = Hide the sidebar until the mouse reaches the edge of the window ({ $keys })
astrelle-manage-settings = Manage Astrelle settings
astrelle-new-private-window-tooltip = New private window ({ $keys })
astrelle-settings-menu = Astrelle Settings…
astrelle-settings = Astrelle Settings
astrelle-split-view = Split View
astrelle-split-view-tooltip = Split View: show up to four tabs side by side ({ $keys })
astrelle-split-layout-side = Two side by side
astrelle-split-layout-stacked = One above the other
astrelle-split-layout-three = Three side by side
astrelle-split-layout-main-side = One large, two beside it
astrelle-split-layout-main-top = One large, two below it
astrelle-split-layout-grid = Four in a grid
astrelle-split-separate = Separate tabs
astrelle-split-close = Close tabs
astrelle-split-pane-move = Drag onto another page to swap them
astrelle-split-pane-layout = Layouts
astrelle-split-pane-add = Add a page
astrelle-split-pane-close = Close this page
astrelle-split-pane-resize = Resize the pages
astrelle-split-pane-search-label = Search
astrelle-split-pane-search = Search or enter an address in this page
astrelle-split-take-out = Take this page out of Split View
astrelle-split-take-out-left = Still to choose: { $count } · Esc to cancel
astrelle-peek-open-in-tab = Open in tab
astrelle-peek-close = Close (Esc)

## Workspaces

astrelle-workspaces = Workspaces
astrelle-workspace-new-title = New workspace
astrelle-workspace-new-prompt = Name for the new workspace:
astrelle-workspace-rename-title = Rename workspace
astrelle-workspace-rename-prompt = New name:
astrelle-workspace-delete-title = Delete workspace
# $name: the workspace; $tabs: how many tabs it has; $heir: where they go.
astrelle-workspace-delete-prompt =
    { $tabs ->
        [0] Delete "{ $name }"? It has no tabs to move.
        [one] Delete "{ $name }"? Its { $tabs } tab will move to "{ $heir }".
       *[other] Delete "{ $name }"? Its { $tabs } tabs will move to "{ $heir }".
    }
astrelle-workspace-button-title = { $name } (right-click to rename or delete)
astrelle-workspace-add-title = New workspace: a separate set of tabs to switch to, like Study or Work
astrelle-workspace-add = New workspace
astrelle-workspace-rename = Rename…
astrelle-workspace-delete = Delete…
astrelle-move-to-workspace = Move to Workspace

## New Tab

astrelle-newtab-pin = Pin
astrelle-newtab-unpin = Unpin

## Welcome and Settings

astrelle-addon-downloading = Downloading and turning on…
astrelle-protection-on = Protection is on ✓
astrelle-protection-off = Protection is off
astrelle-turning-on = Turning on…
astrelle-turning-off = Turning off…
astrelle-download-failed = Couldn't download it. Check your connection and try again.
astrelle-download-failed-skip = Couldn't download it. Check your connection and try again, or skip for now.
astrelle-welcome-done-both = Protection and Sip are on. You can change this any time in Astrelle Settings.
astrelle-welcome-done-protection = Protection is on. You can change this any time in Astrelle Settings.
astrelle-welcome-done-sip = Sip is on. You can change this any time in Astrelle Settings.
astrelle-welcome-done-none = You can turn on protection or Sip any time in Astrelle Settings.
astrelle-choose-wallpaper = Choose a wallpaper
astrelle-wallpaper-silk = Silk
astrelle-wallpaper-supernova = Supernova
astrelle-wallpaper-calm = Calm sky (legacy)
astrelle-wallpaper-theme = Your theme
astrelle-wallpaper-desktop = Your desktop
astrelle-choose-picture = Choose a picture…
astrelle-sip-used-saved = Sip counts on from there ✓
astrelle-sip-used-invalid = Enter what your carrier says you've used, in GB.

## Languages

# $language: a language's own name, e.g. العربية
astrelle-language-offer = Astrelle's menus and dialogs are available in { $language }. Download them (under 1 MB)?
astrelle-language-download = Download
astrelle-language-not-now = Not now
astrelle-language-restart-to = Restart Astrelle to finish switching to { $language }.
astrelle-language-restart = Restart
astrelle-language-failed = Couldn't download the language. Check your connection, then choose it again in Astrelle Settings.
astrelle-language-system = Same as your system ({ $language })
astrelle-language-downloading = Downloading…
astrelle-language-restart-needed = Restart Astrelle to see it in this language.
astrelle-media-play = Play
astrelle-media-pause = Pause
astrelle-media-previous = Previous
astrelle-media-next = Next
astrelle-media-mute = Mute
astrelle-media-unmute = Unmute
astrelle-media-close = Pause and close
astrelle-media-go-to-tab = Go to the tab playing { $title }
astrelle-media-restart = Back to the start
astrelle-media-skip-to-end = Skip to the end (on to the next, where the site plays one)

## Updates (scripts/updates.mjs)

astrelle-update-ready = A new version of Astrelle is out, with the latest fixes.
astrelle-update-now = Update
astrelle-update-download = Download
astrelle-update-updating = Updating Astrelle… You can keep browsing.
astrelle-update-restart-to = Astrelle is updated. Restart it to finish.
astrelle-update-failed = Couldn't update Astrelle. Check your connection; it will offer again tomorrow.

## Mistyped site endings (scripts/site-endings.mjs)

# $fixed: the address Astrelle went to; $typed: the one typed, which doesn't exist.
astrelle-site-ending-went = Went to { $fixed }: { $typed } doesn't exist.
astrelle-site-ending-go-typed = Go to { $typed }

## The command list (scripts/command-palette.mjs, Ctrl+Alt+K or F2) and its commands
## (scripts/commands.mjs). A command's .keywords are more words a search finds it by (not shown).

astrelle-commands = Commands
astrelle-commands-menu = Commands…
astrelle-commands-search = Search commands
astrelle-commands-none = No command matches
astrelle-command-palette = Command list: every command, with its shortcut
astrelle-command-compact-mode = Compact mode on or off
astrelle-command-split-view = Split view on or off
astrelle-command-split-layouts = Split view layouts
astrelle-command-workspace-next = Next workspace
astrelle-command-workspace-previous = Previous workspace
astrelle-command-workspace-move-next = Move tab to the next workspace
astrelle-command-workspace-move-previous = Move tab to the previous workspace
astrelle-command-layout = Sidebar or top bar
    .keywords = layout tabs vertical horizontal
astrelle-command-frosted-glass = Frosted Glass on or off
    .keywords = liquid look style
# $name: a colour theme, e.g. Ocean
astrelle-command-theme = Colour theme: { $name }
    .keywords = color palette
astrelle-command-veil = Veil settings
    .keywords = protection blocking ads trackers
astrelle-command-data-saver = Data saver settings
    .keywords = sip budget data
astrelle-command-welcome = Welcome tour
    .keywords = start setup
astrelle-command-new-tab = New tab
astrelle-command-new-window = New window
astrelle-command-private-window = New private window
    .keywords = incognito
astrelle-command-reopen-tab = Reopen closed tab
    .keywords = undo restore
astrelle-command-close-tab = Close tab
astrelle-command-reload = Reload page
    .keywords = refresh
astrelle-command-history = History
    .keywords = visited past
astrelle-command-bookmarks = Bookmarks
    .keywords = favorites saved
astrelle-command-bookmark-page = Bookmark this page
    .keywords = save star
astrelle-command-downloads = Downloads
astrelle-command-find = Find in page
    .keywords = search
astrelle-command-print = Print
    .keywords = paper pdf
astrelle-command-zoom-in = Zoom in
    .keywords = bigger larger
astrelle-command-zoom-out = Zoom out
    .keywords = smaller
astrelle-command-zoom-reset = Reset zoom
    .keywords = actual size
astrelle-command-full-screen = Full screen
    .keywords = fullscreen maximize
astrelle-command-reader-view = Reader view
    .keywords = read article
astrelle-command-screenshot = Screenshot
    .keywords = capture picture
astrelle-command-add-ons = Add-ons
    .keywords = extensions themes
astrelle-command-clear-history = Clear recent history
    .keywords = delete cookies cache
astrelle-command-advanced-settings = Advanced settings
    .keywords = firefox preferences options
astrelle-media-position = Where it is (click or drag to move it)

## Veil in the address bar's panel (scripts/veil-panel.mjs)
astrelle-veil = Veil
astrelle-veil-on-guard = Veil is on guard
astrelle-veil-blocked =
    { $count ->
        [0] Nothing to block on this page so far.
        [1] Veil blocked one ad or tracker on this page.
       *[other] Veil blocked { $count } ads and trackers on this page.
    }
astrelle-veil-paused = Veil is paused on this site.
astrelle-veil-site = Veil on this site
astrelle-veil-off = Veil is off
astrelle-veil-off-description = Turn it on to block ads and trackers on every site.
astrelle-veil-turn-on = Turn on Veil

## Hiding items on a page (scripts/hide-items.mjs), recently closed tabs from the new-tab button
## (scripts/closed-tabs-menu.mjs), back to search results (scripts/commands.mjs)

astrelle-hide-item = Hide this
astrelle-show-hidden = Show what you hid on this site
astrelle-no-closed-tabs = No recently closed tabs
astrelle-command-search-results = Back to search results
    .keywords = search results previous google
# $keys: the shortcut
astrelle-clean-page = Clear distractions ({ $keys })
astrelle-clean-page-undo = Bring back what was cleared ({ $keys })
astrelle-command-clean-page = Clear distractions from this page
    .keywords = clean distractions banners pop-ups sticky
