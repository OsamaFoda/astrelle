# Astrelle: la finestra del browser. Tradotto dall’inglese.

## The sidebar, toolbar and menus

astrelle-frosted-glass = Vetro smerigliato
astrelle-compact-mode = Modalità compatta
astrelle-compact-mode-tooltip = Modalità compatta: nascondi la barra laterale finché il mouse non raggiunge il bordo ({ $keys })
astrelle-compact-mode-item = Modalità compatta
astrelle-compact-mode-description = Nascondi la barra laterale finché il mouse non raggiunge il bordo della finestra ({ $keys })
astrelle-manage-settings = Gestisci le impostazioni di Astrelle
astrelle-new-private-window-tooltip = Nuova finestra anonima ({ $keys })
astrelle-settings-menu = Impostazioni di Astrelle…
astrelle-settings = Impostazioni di Astrelle
astrelle-split-view = Vista divisa
astrelle-split-view-tooltip = Vista divisa: mostra fino a quattro schede affiancate ({ $keys })
astrelle-split-layout-side = Due affiancate
astrelle-split-layout-stacked = Una sopra l’altra
astrelle-split-layout-three = Tre affiancate
astrelle-split-layout-main-side = Una grande, due accanto
astrelle-split-layout-main-top = Una grande, due sotto
astrelle-split-layout-grid = Quattro in griglia
astrelle-split-separate = Separa le schede
astrelle-split-close = Chiudi schede
astrelle-split-pane-move = Trascina su un'altra pagina per scambiarle
astrelle-split-pane-layout = Disposizioni
astrelle-split-pane-add = Aggiungi una pagina
astrelle-split-pane-close = Chiudi questa pagina
astrelle-split-pane-resize = Ridimensiona le pagine
astrelle-split-pane-search-label = Cerca
astrelle-split-pane-search = Cerca o inserisci un indirizzo in questa pagina
astrelle-split-take-out = Togli questa pagina dalla vista divisa
astrelle-split-take-out-left = Ancora da scegliere: { $count } · Esc per annullare
astrelle-peek-open-in-tab = Apri in una scheda
astrelle-peek-close = Chiudi (Esc)

## Workspaces

astrelle-workspaces = Aree di lavoro
astrelle-workspace-new-title = Nuova area di lavoro
astrelle-workspace-new-prompt = Nome della nuova area di lavoro:
astrelle-workspace-rename-title = Rinomina area di lavoro
astrelle-workspace-rename-prompt = Nuovo nome:
astrelle-workspace-delete-title = Elimina area di lavoro
# $name: the workspace; $tabs: how many tabs it has; $heir: where they go.
astrelle-workspace-delete-prompt =
    { $tabs ->
        [0] Eliminare “{ $name }”? Non ha schede da spostare.
        [one] Eliminare “{ $name }”? La sua scheda andrà in “{ $heir }”.
       *[other] Eliminare “{ $name }”? Le sue { $tabs } schede andranno in “{ $heir }”.
    }
astrelle-workspace-button-title = { $name } (clic destro per rinominare o eliminare)
astrelle-workspace-add-title = Nuova area di lavoro: un gruppo separato di schede tra cui passare, come Studio o Lavoro
astrelle-workspace-add = Nuova area di lavoro
astrelle-workspace-rename = Rinomina…
astrelle-workspace-delete = Elimina…
astrelle-move-to-workspace = Sposta in un’area di lavoro

## New Tab

astrelle-newtab-pin = Fissa
astrelle-newtab-unpin = Rimuovi fissaggio

## Welcome and Settings

astrelle-addon-downloading = Download e attivazione…
astrelle-protection-on = La protezione è attiva ✓
astrelle-protection-off = La protezione è disattivata
astrelle-turning-on = Attivazione…
astrelle-turning-off = Disattivazione…
astrelle-download-failed = Download non riuscito. Controlla la connessione e riprova.
astrelle-download-failed-skip = Download non riuscito. Controlla la connessione e riprova, oppure salta per ora.
astrelle-welcome-done-both = Protezione e Sip sono attivi. Puoi cambiarlo in qualsiasi momento nelle impostazioni di Astrelle.
astrelle-welcome-done-protection = La protezione è attiva. Puoi cambiarlo in qualsiasi momento nelle impostazioni di Astrelle.
astrelle-welcome-done-sip = Sip è attivo. Puoi cambiarlo in qualsiasi momento nelle impostazioni di Astrelle.
astrelle-welcome-done-none = Puoi attivare la protezione o Sip in qualsiasi momento nelle impostazioni di Astrelle.
astrelle-choose-wallpaper = Scegli uno sfondo
astrelle-wallpaper-silk = Seta
astrelle-wallpaper-supernova = Supernova
astrelle-wallpaper-calm = Cielo sereno (vecchio)
astrelle-wallpaper-theme = Il tuo tema
astrelle-wallpaper-desktop = Il tuo desktop
astrelle-choose-picture = Scegli un’immagine…
astrelle-sip-used-saved = Sip continua a contare da lì ✓
astrelle-sip-used-invalid = Inserisci quanto il tuo operatore dice che hai usato, in GB.

## Languages

# $language: a language's own name, e.g. العربية
astrelle-language-offer = I menu e le finestre di dialogo di Astrelle sono disponibili in { $language }. Scaricarli (meno di 1 MB)?
astrelle-language-download = Scarica
astrelle-language-not-now = Non ora
astrelle-language-restart-to = Riavvia Astrelle per completare il passaggio a { $language }.
astrelle-language-restart = Riavvia
astrelle-language-failed = Impossibile scaricare la lingua. Controlla la connessione, poi sceglila di nuovo nelle impostazioni di Astrelle.
astrelle-language-system = Come il tuo sistema ({ $language })
astrelle-language-downloading = Download in corso…
astrelle-language-restart-needed = Riavvia Astrelle per vederlo in questa lingua.
astrelle-media-play = Riproduci
astrelle-media-pause = Pausa
astrelle-media-previous = Precedente
astrelle-media-next = Successivo
astrelle-media-mute = Disattiva audio
astrelle-media-unmute = Attiva audio
astrelle-media-close = Metti in pausa e chiudi
astrelle-media-go-to-tab = Vai alla scheda che riproduce { $title }
astrelle-media-restart = Torna all’inizio
astrelle-media-skip-to-end = Vai alla fine (e al successivo, dove il sito ne riproduce uno)

## Updates (scripts/updates.mjs)

astrelle-update-ready = È disponibile una nuova versione di Astrelle, con le ultime correzioni.
astrelle-update-now = Aggiorna
astrelle-update-download = Scarica
astrelle-update-updating = Aggiornamento di Astrelle in corso… Puoi continuare a navigare.
astrelle-update-restart-to = Astrelle è aggiornato. Riavvialo per completare.
astrelle-update-failed = Impossibile aggiornare Astrelle. Controlla la connessione; l’aggiornamento verrà riproposto domani.

## Mistyped site endings (scripts/site-endings.mjs)

astrelle-site-ending-went = Aperto { $fixed }: { $typed } non esiste.
astrelle-site-ending-go-typed = Vai a { $typed }

## The command list (scripts/command-palette.mjs, Ctrl+Alt+K or F2) and its commands
## (scripts/commands.mjs). A command's .keywords are more words a search finds it by (not shown).

astrelle-commands = Comandi
astrelle-commands-menu = Comandi…
astrelle-commands-search = Cerca comandi
astrelle-commands-none = Nessun comando corrispondente
astrelle-command-palette = Elenco dei comandi: ogni comando con la sua scorciatoia
astrelle-command-compact-mode = Attiva o disattiva la modalità compatta
astrelle-command-split-view = Attiva o disattiva la vista divisa
astrelle-command-split-layouts = Disposizioni della vista divisa
astrelle-command-workspace-next = Area di lavoro successiva
astrelle-command-workspace-previous = Area di lavoro precedente
astrelle-command-workspace-move-next = Sposta la scheda nell’area di lavoro successiva
astrelle-command-workspace-move-previous = Sposta la scheda nell’area di lavoro precedente
astrelle-command-layout = Barra laterale o barra in alto
    .keywords = layout schede verticale orizzontale
astrelle-command-frosted-glass = Attiva o disattiva il vetro smerigliato
    .keywords = liquid aspetto stile
# $name: a colour theme, e.g. Ocean
astrelle-command-theme = Tema di colori: { $name }
    .keywords = colore tavolozza
astrelle-command-veil = Impostazioni di Veil
    .keywords = protezione blocco pubblicità tracker
astrelle-command-data-saver = Impostazioni del risparmio dati
    .keywords = Sip budget dati
astrelle-command-welcome = Tour di benvenuto
    .keywords = inizio configurazione
astrelle-command-new-tab = Nuova scheda
astrelle-command-new-window = Nuova finestra
astrelle-command-private-window = Nuova finestra anonima
    .keywords = privata incognito
astrelle-command-reopen-tab = Riapri scheda chiusa
    .keywords = annulla ripristina
astrelle-command-close-tab = Chiudi scheda
astrelle-command-reload = Ricarica la pagina
    .keywords = aggiorna
astrelle-command-history = Cronologia
    .keywords = visitati
astrelle-command-bookmarks = Segnalibri
    .keywords = preferiti salvati
astrelle-command-bookmark-page = Aggiungi la pagina ai segnalibri
    .keywords = salva stella
astrelle-command-downloads = Download
astrelle-command-find = Trova nella pagina
    .keywords = cerca
astrelle-command-print = Stampa
    .keywords = carta PDF
astrelle-command-zoom-in = Aumenta zoom
    .keywords = ingrandisci più grande
astrelle-command-zoom-out = Riduci zoom
    .keywords = rimpicciolisci più piccolo
astrelle-command-zoom-reset = Reimposta zoom
    .keywords = dimensioni reali
astrelle-command-full-screen = Schermo intero
    .keywords = massimizza
astrelle-command-reader-view = Modalità lettura
    .keywords = leggi articolo
astrelle-command-screenshot = Screenshot
    .keywords = cattura schermata immagine
astrelle-command-add-ons = Componenti aggiuntivi
    .keywords = estensioni temi
astrelle-command-clear-history = Cancella la cronologia recente
    .keywords = elimina cookie cache
astrelle-command-advanced-settings = Impostazioni avanzate
    .keywords = Firefox preferenze opzioni
astrelle-media-position = Posizione (fai clic o trascina per cambiarla)

## Veil in the address bar's panel (scripts/veil-panel.mjs)
astrelle-veil = Veil
astrelle-veil-on-guard = Veil è di guardia
astrelle-veil-blocked =
    { $count ->
        [0] Niente da bloccare su questa pagina per ora.
        [1] Veil ha bloccato un annuncio o un tracker su questa pagina.
       *[other] Veil ha bloccato { $count } annunci e tracker su questa pagina.
    }
astrelle-veil-paused = Veil è in pausa su questo sito.
astrelle-veil-site = Veil su questo sito
astrelle-veil-off = Veil è disattivato
astrelle-veil-off-description = Attivalo per bloccare annunci e tracker su tutti i siti.
astrelle-veil-turn-on = Attiva Veil

## Hiding items on a page (scripts/hide-items.mjs), recently closed tabs from the new-tab button
## (scripts/closed-tabs-menu.mjs), back to search results (scripts/commands.mjs)

astrelle-hide-item = Nascondi
astrelle-show-hidden = Mostra ciò che hai nascosto su questo sito
astrelle-no-closed-tabs = Nessuna scheda chiusa di recente
astrelle-command-search-results = Torna ai risultati di ricerca
    .keywords = ricerca risultati indietro google
# $keys: the shortcut
astrelle-clean-page = Togli le distrazioni ({ $keys })
astrelle-clean-page-undo = Ripristina ciò che è stato tolto ({ $keys })
astrelle-command-clean-page = Togli le distrazioni da questa pagina
    .keywords = pulisci distrazioni banner pop-up
