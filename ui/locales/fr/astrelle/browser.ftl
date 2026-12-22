# Astrelle : la fenêtre du navigateur (panneau latéral, menus, boutons). Traduit de l’anglais.

## La panneau latéral, la barre d’outils et les menus

astrelle-frosted-glass = Verre dépoli
astrelle-compact-mode = Mode compact
astrelle-compact-mode-tooltip = Mode compact : masquer le panneau latéral jusqu’à ce que la souris atteigne le bord ({ $keys })
astrelle-compact-mode-item = Mode compact
astrelle-compact-mode-description = Masquer le panneau latéral jusqu’à ce que la souris atteigne le bord de la fenêtre ({ $keys })
astrelle-manage-settings = Gérer les paramètres d’Astrelle
astrelle-new-private-window-tooltip = Nouvelle fenêtre privée ({ $keys })
astrelle-settings-menu = Paramètres d’Astrelle…
astrelle-settings = Paramètres d’Astrelle
astrelle-split-view = Vue partagée
astrelle-split-view-tooltip = Vue partagée : afficher jusqu’à quatre onglets côte à côte ({ $keys })
astrelle-split-layout-side = Deux côte à côte
astrelle-split-layout-stacked = L’un au-dessus de l’autre
astrelle-split-layout-three = Trois côte à côte
astrelle-split-layout-main-side = Un grand, deux à côté
astrelle-split-layout-main-top = Un grand, deux en dessous
astrelle-split-layout-grid = Quatre en grille
astrelle-split-separate = Séparer les onglets
astrelle-split-close = Fermer les onglets
astrelle-split-pane-move = Faire glisser sur une autre page pour les échanger
astrelle-split-pane-layout = Dispositions
astrelle-split-pane-add = Ajouter une page
astrelle-split-pane-close = Fermer cette page
astrelle-split-pane-resize = Redimensionner les pages
astrelle-split-pane-search-label = Rechercher
astrelle-split-pane-search = Rechercher ou saisir une adresse dans cette page
astrelle-split-take-out = Retirer cette page de la vue partagée
astrelle-split-take-out-left = Reste à choisir : { $count } · Échap pour annuler
astrelle-peek-open-in-tab = Ouvrir dans un onglet
astrelle-peek-close = Fermer (Échap)

## Espaces de travail

astrelle-workspaces = Espaces de travail
astrelle-workspace-new-title = Nouvel espace de travail
astrelle-workspace-new-prompt = Nom du nouvel espace de travail :
astrelle-workspace-rename-title = Renommer l’espace de travail
astrelle-workspace-rename-prompt = Nouveau nom :
astrelle-workspace-delete-title = Supprimer l’espace de travail
# $name : l’espace de travail ; $tabs : combien d’onglets il a ; $heir : où ils vont.
astrelle-workspace-delete-prompt =
    { $tabs ->
        [0] Supprimer « { $name } » ? Il n’a aucun onglet à déplacer.
        [one] Supprimer « { $name } » ? Son onglet ira dans « { $heir } ».
       *[other] Supprimer « { $name } » ? Ses { $tabs } onglets iront dans « { $heir } ».
    }
astrelle-workspace-button-title = { $name } (clic droit pour renommer ou supprimer)
astrelle-workspace-add-title = Nouvel espace de travail : un ensemble d’onglets à part, comme Études ou Travail
astrelle-workspace-add = Nouvel espace de travail
astrelle-workspace-rename = Renommer…
astrelle-workspace-delete = Supprimer…
astrelle-move-to-workspace = Déplacer vers l’espace de travail

## Nouvel onglet

astrelle-newtab-pin = Épingler
astrelle-newtab-unpin = Désépingler

## Accueil et paramètres

astrelle-addon-downloading = Téléchargement et activation…
astrelle-protection-on = La protection est activée ✓
astrelle-protection-off = La protection est désactivée
astrelle-turning-on = Activation…
astrelle-turning-off = Désactivation…
astrelle-download-failed = Le téléchargement a échoué. Vérifiez votre connexion et réessayez.
astrelle-download-failed-skip = Le téléchargement a échoué. Vérifiez votre connexion et réessayez, ou passez cette étape pour l’instant.
astrelle-welcome-done-both = La protection et Sip sont activés. Vous pouvez changer cela à tout moment dans les paramètres d’Astrelle.
astrelle-welcome-done-protection = La protection est activée. Vous pouvez changer cela à tout moment dans les paramètres d’Astrelle.
astrelle-welcome-done-sip = Sip est activé. Vous pouvez changer cela à tout moment dans les paramètres d’Astrelle.
astrelle-welcome-done-none = Vous pouvez activer la protection ou Sip à tout moment dans les paramètres d’Astrelle.
astrelle-choose-wallpaper = Choisir un fond d’écran
astrelle-wallpaper-silk = Soie
astrelle-wallpaper-supernova = Supernova
astrelle-wallpaper-calm = Ciel paisible (ancien)
astrelle-wallpaper-theme = Votre thème
astrelle-wallpaper-desktop = Votre bureau
astrelle-choose-picture = Choisir une image…
astrelle-sip-used-saved = Sip compte à partir de là ✓
astrelle-sip-used-invalid = Indiquez ce que votre opérateur dit que vous avez utilisé, en Go.

## Langues

# $language : le nom d’une langue dans cette langue, p. ex. العربية
astrelle-language-offer = Les menus et boîtes de dialogue d’Astrelle sont disponibles en { $language }. Les télécharger (moins de 1 Mo) ?
astrelle-language-download = Télécharger
astrelle-language-not-now = Pas maintenant
astrelle-language-restart-to = Redémarrez Astrelle pour terminer le passage en { $language }.
astrelle-language-restart = Redémarrer
astrelle-language-failed = Le téléchargement de la langue a échoué. Vérifiez votre connexion, puis choisissez-la à nouveau dans les paramètres d’Astrelle.
astrelle-language-system = Comme votre système ({ $language })
astrelle-language-downloading = Téléchargement…
astrelle-language-restart-needed = Redémarrez Astrelle pour l’afficher dans cette langue.

## Contrôles des médias

astrelle-media-play = Lecture
astrelle-media-pause = Pause
astrelle-media-previous = Précédent
astrelle-media-next = Suivant
astrelle-media-mute = Couper le son
astrelle-media-unmute = Rétablir le son
astrelle-media-close = Mettre en pause et fermer
astrelle-media-go-to-tab = Aller à l’onglet qui lit { $title }
astrelle-media-restart = Revenir au début
astrelle-media-skip-to-end = Aller à la fin (puis au suivant, si le site en lit un)

## Updates (scripts/updates.mjs)

astrelle-update-ready = Une nouvelle version d’Astrelle est disponible, avec les derniers correctifs.
astrelle-update-now = Mettre à jour
astrelle-update-download = Télécharger
astrelle-update-updating = Mise à jour d’Astrelle… Vous pouvez continuer à naviguer.
astrelle-update-restart-to = Astrelle est à jour. Redémarrez-le pour terminer.
astrelle-update-failed = Impossible de mettre à jour Astrelle. Vérifiez votre connexion ; la mise à jour sera proposée à nouveau demain.

## Mistyped site endings (scripts/site-endings.mjs)

astrelle-site-ending-went = Redirigé vers { $fixed } : { $typed } n’existe pas.
astrelle-site-ending-go-typed = Aller sur { $typed }

## The command list (scripts/command-palette.mjs, Ctrl+Alt+K or F2) and its commands
## (scripts/commands.mjs). A command's .keywords are more words a search finds it by (not shown).

astrelle-commands = Commandes
astrelle-commands-menu = Commandes…
astrelle-commands-search = Rechercher une commande
astrelle-commands-none = Aucune commande ne correspond
astrelle-command-palette = Liste des commandes : chaque commande avec son raccourci
astrelle-command-compact-mode = Activer ou désactiver le mode compact
astrelle-command-split-view = Activer ou désactiver la vue partagée
astrelle-command-split-layouts = Dispositions de la vue partagée
astrelle-command-workspace-next = Espace de travail suivant
astrelle-command-workspace-previous = Espace de travail précédent
astrelle-command-workspace-move-next = Déplacer l’onglet vers l’espace de travail suivant
astrelle-command-workspace-move-previous = Déplacer l’onglet vers l’espace de travail précédent
astrelle-command-layout = Panneau latéral ou barre du haut
    .keywords = disposition onglets vertical horizontal
astrelle-command-frosted-glass = Activer ou désactiver le verre dépoli
    .keywords = liquid apparence style
# $name: a colour theme, e.g. Ocean
astrelle-command-theme = Thème de couleurs : { $name }
    .keywords = couleur palette
astrelle-command-veil = Paramètres de Veil
    .keywords = protection blocage publicités traqueurs
astrelle-command-data-saver = Paramètres de l’économiseur de données
    .keywords = Sip budget forfait
astrelle-command-welcome = Visite de bienvenue
    .keywords = accueil démarrage configuration
astrelle-command-new-tab = Nouvel onglet
astrelle-command-new-window = Nouvelle fenêtre
astrelle-command-private-window = Nouvelle fenêtre privée
    .keywords = navigation privée incognito
astrelle-command-reopen-tab = Rouvrir l’onglet fermé
    .keywords = annuler restaurer
astrelle-command-close-tab = Fermer l’onglet
astrelle-command-reload = Actualiser la page
    .keywords = recharger
astrelle-command-history = Historique
    .keywords = visités passé
astrelle-command-bookmarks = Marque-pages
    .keywords = favoris
astrelle-command-bookmark-page = Marquer cette page
    .keywords = favori enregistrer étoile
astrelle-command-downloads = Téléchargements
astrelle-command-find = Rechercher dans la page
    .keywords = trouver
astrelle-command-print = Imprimer
    .keywords = papier PDF
astrelle-command-zoom-in = Zoom avant
    .keywords = agrandir plus grand
astrelle-command-zoom-out = Zoom arrière
    .keywords = réduire plus petit
astrelle-command-zoom-reset = Réinitialiser le zoom
    .keywords = taille réelle
astrelle-command-full-screen = Plein écran
    .keywords = agrandir
astrelle-command-reader-view = Mode lecture
    .keywords = lire article
astrelle-command-screenshot = Capture d’écran
    .keywords = screenshot image
astrelle-command-add-ons = Modules complémentaires
    .keywords = extensions thèmes add-ons
astrelle-command-clear-history = Effacer l’historique récent
    .keywords = supprimer cookies cache
astrelle-command-advanced-settings = Paramètres avancés
    .keywords = Firefox préférences options
astrelle-media-position = Position (cliquez ou faites glisser pour la changer)

## Veil in the address bar's panel (scripts/veil-panel.mjs)
astrelle-veil = Veil
astrelle-veil-on-guard = Veil veille
astrelle-veil-blocked =
    { $count ->
        [0] Rien à bloquer sur cette page pour l’instant.
        [1] Veil a bloqué une publicité ou un traqueur sur cette page.
       *[other] Veil a bloqué { $count } publicités et traqueurs sur cette page.
    }
astrelle-veil-paused = Veil est en pause sur ce site.
astrelle-veil-site = Veil sur ce site
astrelle-veil-off = Veil est désactivé
astrelle-veil-off-description = Activez-le pour bloquer publicités et traqueurs sur tous les sites.
astrelle-veil-turn-on = Activer Veil

## Hiding items on a page (scripts/hide-items.mjs), recently closed tabs from the new-tab button
## (scripts/closed-tabs-menu.mjs), back to search results (scripts/commands.mjs)

astrelle-hide-item = Masquer ceci
astrelle-show-hidden = Afficher ce que vous avez masqué sur ce site
astrelle-no-closed-tabs = Aucun onglet fermé récemment
astrelle-command-search-results = Revenir aux résultats de recherche
    .keywords = recherche résultats retour google
# $keys: the shortcut
astrelle-clean-page = Retirer les distractions ({ $keys })
astrelle-clean-page-undo = Rétablir ce qui a été retiré ({ $keys })
astrelle-command-clean-page = Retirer les distractions de cette page
    .keywords = nettoyer distractions bannières pop-ups
