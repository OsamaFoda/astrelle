# Astrelle: das Browserfenster. Aus dem Englischen übersetzt.

## The sidebar, toolbar and menus

astrelle-frosted-glass = Milchglas
astrelle-compact-mode = Kompaktmodus
astrelle-compact-mode-tooltip = Kompaktmodus: Sidebar ausblenden, bis die Maus den Rand erreicht ({ $keys })
astrelle-compact-mode-item = Kompaktmodus
astrelle-compact-mode-description = Sidebar ausblenden, bis die Maus den Fensterrand erreicht ({ $keys })
astrelle-manage-settings = Astrelle-Einstellungen verwalten
astrelle-new-private-window-tooltip = Neues privates Fenster ({ $keys })
astrelle-settings-menu = Astrelle-Einstellungen…
astrelle-settings = Astrelle-Einstellungen
astrelle-split-view = Geteilte Ansicht
astrelle-split-view-tooltip = Geteilte Ansicht: bis zu vier Tabs nebeneinander anzeigen ({ $keys })
astrelle-split-layout-side = Zwei nebeneinander
astrelle-split-layout-stacked = Übereinander
astrelle-split-layout-three = Drei nebeneinander
astrelle-split-layout-main-side = Einer groß, zwei daneben
astrelle-split-layout-main-top = Einer groß, zwei darunter
astrelle-split-layout-grid = Vier im Raster
astrelle-split-separate = Tabs trennen
astrelle-split-close = Tabs schließen
astrelle-split-pane-move = Auf eine andere Seite ziehen, um sie zu tauschen
astrelle-split-pane-layout = Anordnungen
astrelle-split-pane-add = Seite hinzufügen
astrelle-split-pane-close = Diese Seite schließen
astrelle-split-pane-resize = Größe der Seiten ändern
astrelle-split-pane-search-label = Suchen
astrelle-split-pane-search = Für diese Seite suchen oder eine Adresse eingeben
astrelle-split-take-out = Diese Seite aus der geteilten Ansicht nehmen
astrelle-split-take-out-left = Noch zu wählen: { $count } · Esc zum Abbrechen
astrelle-peek-open-in-tab = In Tab öffnen
astrelle-peek-close = Schließen (Esc)

## Workspaces

astrelle-workspaces = Arbeitsbereiche
astrelle-workspace-new-title = Neuer Arbeitsbereich
astrelle-workspace-new-prompt = Name des neuen Arbeitsbereichs:
astrelle-workspace-rename-title = Arbeitsbereich umbenennen
astrelle-workspace-rename-prompt = Neuer Name:
astrelle-workspace-delete-title = Arbeitsbereich löschen
# $name: the workspace; $tabs: how many tabs it has; $heir: where they go.
astrelle-workspace-delete-prompt =
    { $tabs ->
        [0] „{ $name }“ löschen? Es enthält keine Tabs.
        [one] „{ $name }“ löschen? Sein Tab wird nach „{ $heir }“ verschoben.
       *[other] „{ $name }“ löschen? Seine { $tabs } Tabs werden nach „{ $heir }“ verschoben.
    }
astrelle-workspace-button-title = { $name } (Rechtsklick zum Umbenennen oder Löschen)
astrelle-workspace-add-title = Neuer Arbeitsbereich: eine eigene Gruppe von Tabs zum Wechseln, etwa Studium oder Arbeit
astrelle-workspace-add = Neuer Arbeitsbereich
astrelle-workspace-rename = Umbenennen…
astrelle-workspace-delete = Löschen…
astrelle-move-to-workspace = In Arbeitsbereich verschieben

## New Tab

astrelle-newtab-pin = Anheften
astrelle-newtab-unpin = Lösen

## Welcome and Settings

astrelle-addon-downloading = Wird heruntergeladen und eingeschaltet…
astrelle-protection-on = Schutz ist eingeschaltet ✓
astrelle-protection-off = Schutz ist ausgeschaltet
astrelle-turning-on = Wird eingeschaltet…
astrelle-turning-off = Wird ausgeschaltet…
astrelle-download-failed = Herunterladen fehlgeschlagen. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.
astrelle-download-failed-skip = Herunterladen fehlgeschlagen. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut, oder überspringen Sie es vorerst.
astrelle-welcome-done-both = Schutz und Sip sind eingeschaltet. Sie können das jederzeit in den Astrelle-Einstellungen ändern.
astrelle-welcome-done-protection = Schutz ist eingeschaltet. Sie können das jederzeit in den Astrelle-Einstellungen ändern.
astrelle-welcome-done-sip = Sip ist eingeschaltet. Sie können das jederzeit in den Astrelle-Einstellungen ändern.
astrelle-welcome-done-none = Sie können Schutz oder Sip jederzeit in den Astrelle-Einstellungen einschalten.
astrelle-choose-wallpaper = Hintergrundbild wählen
astrelle-wallpaper-silk = Seide
astrelle-wallpaper-supernova = Supernova
astrelle-wallpaper-calm = Ruhiger Himmel (alt)
astrelle-wallpaper-theme = Ihr Farbschema
astrelle-wallpaper-desktop = Ihr Desktop
astrelle-choose-picture = Bild wählen…
astrelle-sip-used-saved = Sip zählt ab hier weiter ✓
astrelle-sip-used-invalid = Geben Sie ein, was Ihr Anbieter als verbraucht angibt, in GB.

## Languages

# $language: a language's own name, e.g. العربية
astrelle-language-offer = Astrelles Menüs und Dialoge gibt es auf { $language }. Herunterladen (unter 1 MB)?
astrelle-language-download = Herunterladen
astrelle-language-not-now = Nicht jetzt
astrelle-language-restart-to = Starten Sie Astrelle neu, um den Wechsel zu { $language } abzuschließen.
astrelle-language-restart = Neu starten
astrelle-language-failed = Die Sprache konnte nicht heruntergeladen werden. Prüfen Sie Ihre Verbindung und wählen Sie sie dann erneut in den Astrelle-Einstellungen.
astrelle-language-system = Wie Ihr System ({ $language })
astrelle-language-downloading = Wird heruntergeladen…
astrelle-language-restart-needed = Starten Sie Astrelle neu, um es in dieser Sprache zu sehen.
astrelle-media-play = Abspielen
astrelle-media-pause = Pause
astrelle-media-previous = Zurück
astrelle-media-next = Weiter
astrelle-media-mute = Stummschalten
astrelle-media-unmute = Ton einschalten
astrelle-media-close = Anhalten und schließen
astrelle-media-go-to-tab = Zum Tab, der { $title } abspielt
astrelle-media-restart = Zum Anfang
astrelle-media-skip-to-end = Zum Ende springen (weiter zum nächsten, wo die Seite eines abspielt)

## Updates (scripts/updates.mjs)

astrelle-update-ready = Eine neue Version von Astrelle ist da, mit den neuesten Korrekturen.
astrelle-update-now = Aktualisieren
astrelle-update-download = Herunterladen
astrelle-update-updating = Astrelle wird aktualisiert … Sie können weitersurfen.
astrelle-update-restart-to = Astrelle ist aktualisiert. Starten Sie es neu, um abzuschließen.
astrelle-update-failed = Astrelle konnte nicht aktualisiert werden. Prüfen Sie Ihre Verbindung; morgen wird es erneut angeboten.

## Mistyped site endings (scripts/site-endings.mjs)

astrelle-site-ending-went = Zu { $fixed } gewechselt: { $typed } gibt es nicht.
astrelle-site-ending-go-typed = Zu { $typed } gehen

## The command list (scripts/command-palette.mjs, Ctrl+Alt+K or F2) and its commands
## (scripts/commands.mjs). A command's .keywords are more words a search finds it by (not shown).

astrelle-commands = Befehle
astrelle-commands-menu = Befehle…
astrelle-commands-search = Befehle durchsuchen
astrelle-commands-none = Kein Befehl gefunden
astrelle-command-palette = Befehlsliste: jeder Befehl mit seinem Tastenkürzel
astrelle-command-compact-mode = Kompaktmodus ein oder aus
astrelle-command-split-view = Geteilte Ansicht ein oder aus
astrelle-command-split-layouts = Anordnungen der geteilten Ansicht
astrelle-command-workspace-next = Nächster Arbeitsbereich
astrelle-command-workspace-previous = Vorheriger Arbeitsbereich
astrelle-command-workspace-move-next = Tab in den nächsten Arbeitsbereich verschieben
astrelle-command-workspace-move-previous = Tab in den vorherigen Arbeitsbereich verschieben
astrelle-command-layout = Sidebar oder Leiste oben
    .keywords = Layout Tabs senkrecht waagerecht
astrelle-command-frosted-glass = Milchglas ein oder aus
    .keywords = liquid Aussehen Stil
# $name: a colour theme, e.g. Ocean
astrelle-command-theme = Farbschema: { $name }
    .keywords = Farbe Palette Theme
astrelle-command-veil = Veil-Einstellungen
    .keywords = Schutz Blockieren Werbung Tracker
astrelle-command-data-saver = Datensparer-Einstellungen
    .keywords = Sip Budget Datenvolumen
astrelle-command-welcome = Willkommenstour
    .keywords = Start Einrichtung
astrelle-command-new-tab = Neuer Tab
astrelle-command-new-window = Neues Fenster
astrelle-command-private-window = Neues privates Fenster
    .keywords = inkognito
astrelle-command-reopen-tab = Geschlossenen Tab wieder öffnen
    .keywords = rückgängig wiederherstellen
astrelle-command-close-tab = Tab schließen
astrelle-command-reload = Seite neu laden
    .keywords = aktualisieren
astrelle-command-history = Chronik
    .keywords = Verlauf besucht
astrelle-command-bookmarks = Lesezeichen
    .keywords = Favoriten gespeichert
astrelle-command-bookmark-page = Lesezeichen für diese Seite
    .keywords = speichern Stern
astrelle-command-downloads = Downloads
astrelle-command-find = In Seite suchen
    .keywords = finden
astrelle-command-print = Drucken
    .keywords = Papier PDF
astrelle-command-zoom-in = Vergrößern
    .keywords = Zoom größer
astrelle-command-zoom-out = Verkleinern
    .keywords = Zoom kleiner
astrelle-command-zoom-reset = Zoom zurücksetzen
    .keywords = Originalgröße
astrelle-command-full-screen = Vollbild
    .keywords = maximieren
astrelle-command-reader-view = Leseansicht
    .keywords = lesen Artikel
astrelle-command-screenshot = Bildschirmfoto
    .keywords = Screenshot aufnehmen
astrelle-command-add-ons = Add-ons
    .keywords = Erweiterungen Themes
astrelle-command-clear-history = Neueste Chronik löschen
    .keywords = Cookies Cache entfernen Verlauf
astrelle-command-advanced-settings = Erweiterte Einstellungen
    .keywords = Firefox Einstellungen Optionen
astrelle-media-position = Position (klicken oder ziehen, um sie zu ändern)

## Veil in the address bar's panel (scripts/veil-panel.mjs)
astrelle-veil = Veil
astrelle-veil-on-guard = Veil passt auf
astrelle-veil-blocked =
    { $count ->
        [0] Auf dieser Seite gibt es bisher nichts zu blockieren.
        [1] Veil hat auf dieser Seite eine Werbung oder einen Tracker blockiert.
       *[other] Veil hat auf dieser Seite { $count } Werbungen und Tracker blockiert.
    }
astrelle-veil-paused = Veil ist auf dieser Website pausiert.
astrelle-veil-site = Veil auf dieser Website
astrelle-veil-off = Veil ist aus
astrelle-veil-off-description = Schalten Sie es ein, um Werbung und Tracker auf allen Websites zu blockieren.
astrelle-veil-turn-on = Veil einschalten

## Hiding items on a page (scripts/hide-items.mjs), recently closed tabs from the new-tab button
## (scripts/closed-tabs-menu.mjs), back to search results (scripts/commands.mjs)

astrelle-hide-item = Ausblenden
astrelle-show-hidden = Ausgeblendetes auf dieser Website zeigen
astrelle-no-closed-tabs = Keine kürzlich geschlossenen Tabs
astrelle-command-search-results = Zurück zu den Suchergebnissen
    .keywords = suche suchergebnisse zurück google
# $keys: the shortcut
astrelle-clean-page = Ablenkungen entfernen ({ $keys })
astrelle-clean-page-undo = Entferntes zurückholen ({ $keys })
astrelle-command-clean-page = Ablenkungen von dieser Seite entfernen
    .keywords = aufräumen ablenkungen banner pop-ups
