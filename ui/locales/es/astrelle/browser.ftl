# Astrelle: la ventana del navegador. Traducido del inglés.

## The sidebar, toolbar and menus

astrelle-frosted-glass = Vidrio esmerilado
astrelle-compact-mode = Modo compacto
astrelle-compact-mode-tooltip = Modo compacto: ocultar el panel lateral hasta que el ratón llegue al borde ({ $keys })
astrelle-compact-mode-item = Modo compacto
astrelle-compact-mode-description = Ocultar el panel lateral hasta que el ratón llegue al borde de la ventana ({ $keys })
astrelle-manage-settings = Gestionar los ajustes de Astrelle
astrelle-new-private-window-tooltip = Nueva ventana privada ({ $keys })
astrelle-settings-menu = Ajustes de Astrelle…
astrelle-settings = Ajustes de Astrelle
astrelle-split-view = Vista dividida
astrelle-split-view-tooltip = Vista dividida: mostrar hasta cuatro pestañas a la vez ({ $keys })
astrelle-split-layout-side = Dos lado a lado
astrelle-split-layout-stacked = Una encima de otra
astrelle-split-layout-three = Tres lado a lado
astrelle-split-layout-main-side = Una grande, dos al lado
astrelle-split-layout-main-top = Una grande, dos debajo
astrelle-split-layout-grid = Cuatro en cuadrícula
astrelle-split-separate = Separar pestañas
astrelle-split-close = Cerrar pestañas
astrelle-split-pane-move = Arrastra sobre otra página para intercambiarlas
astrelle-split-pane-layout = Distribuciones
astrelle-split-pane-add = Añadir una página
astrelle-split-pane-close = Cerrar esta página
astrelle-split-pane-resize = Cambiar el tamaño de las páginas
astrelle-split-pane-search-label = Buscar
astrelle-split-pane-search = Busca o escribe una dirección en esta página
astrelle-split-take-out = Sacar esta página de la vista dividida
astrelle-split-take-out-left = Por elegir: { $count } · Esc para cancelar
astrelle-peek-open-in-tab = Abrir en una pestaña
astrelle-peek-close = Cerrar (Esc)

## Workspaces

astrelle-workspaces = Espacios de trabajo
astrelle-workspace-new-title = Nuevo espacio de trabajo
astrelle-workspace-new-prompt = Nombre del nuevo espacio de trabajo:
astrelle-workspace-rename-title = Renombrar espacio de trabajo
astrelle-workspace-rename-prompt = Nuevo nombre:
astrelle-workspace-delete-title = Eliminar espacio de trabajo
# $name: the workspace; $tabs: how many tabs it has; $heir: where they go.
astrelle-workspace-delete-prompt =
    { $tabs ->
        [0] ¿Eliminar “{ $name }”? No tiene pestañas que mover.
        [one] ¿Eliminar “{ $name }”? Su pestaña irá a “{ $heir }”.
       *[other] ¿Eliminar “{ $name }”? Sus { $tabs } pestañas irán a “{ $heir }”.
    }
astrelle-workspace-button-title = { $name } (clic derecho para renombrar o eliminar)
astrelle-workspace-add-title = Nuevo espacio de trabajo: un grupo aparte de pestañas al que cambiar, como Estudio o Trabajo
astrelle-workspace-add = Nuevo espacio de trabajo
astrelle-workspace-rename = Renombrar…
astrelle-workspace-delete = Eliminar…
astrelle-move-to-workspace = Mover a espacio de trabajo

## New Tab

astrelle-newtab-pin = Fijar
astrelle-newtab-unpin = Desfijar

## Welcome and Settings

astrelle-addon-downloading = Descargando y activando…
astrelle-protection-on = La protección está activada ✓
astrelle-protection-off = La protección está desactivada
astrelle-turning-on = Activando…
astrelle-turning-off = Desactivando…
astrelle-download-failed = No se pudo descargar. Comprueba tu conexión e inténtalo de nuevo.
astrelle-download-failed-skip = No se pudo descargar. Comprueba tu conexión e inténtalo de nuevo, o sáltalo por ahora.
astrelle-welcome-done-both = La protección y Sip están activados. Puedes cambiarlo cuando quieras en los ajustes de Astrelle.
astrelle-welcome-done-protection = La protección está activada. Puedes cambiarlo cuando quieras en los ajustes de Astrelle.
astrelle-welcome-done-sip = Sip está activado. Puedes cambiarlo cuando quieras en los ajustes de Astrelle.
astrelle-welcome-done-none = Puedes activar la protección o Sip cuando quieras en los ajustes de Astrelle.
astrelle-choose-wallpaper = Elegir un fondo de pantalla
astrelle-wallpaper-silk = Seda
astrelle-wallpaper-supernova = Supernova
astrelle-wallpaper-calm = Cielo en calma (antiguo)
astrelle-wallpaper-theme = Tu tema
astrelle-wallpaper-desktop = Tu escritorio
astrelle-choose-picture = Elegir una imagen…
astrelle-sip-used-saved = Sip sigue contando desde ahí ✓
astrelle-sip-used-invalid = Escribe lo que tu operador dice que has usado, en GB.

## Languages

# $language: a language's own name, e.g. العربية
astrelle-language-offer = Los menús y diálogos de Astrelle están disponibles en { $language }. ¿Descargarlos (menos de 1 MB)?
astrelle-language-download = Descargar
astrelle-language-not-now = Ahora no
astrelle-language-restart-to = Reinicia Astrelle para terminar de cambiar a { $language }.
astrelle-language-restart = Reiniciar
astrelle-language-failed = No se pudo descargar el idioma. Comprueba tu conexión y vuelve a elegirlo en los ajustes de Astrelle.
astrelle-language-system = Igual que tu sistema ({ $language })
astrelle-language-downloading = Descargando…
astrelle-language-restart-needed = Reinicia Astrelle para verlo en este idioma.
astrelle-media-play = Reproducir
astrelle-media-pause = Pausa
astrelle-media-previous = Anterior
astrelle-media-next = Siguiente
astrelle-media-mute = Silenciar
astrelle-media-unmute = Activar sonido
astrelle-media-close = Pausar y cerrar
astrelle-media-go-to-tab = Ir a la pestaña que reproduce { $title }
astrelle-media-restart = Volver al principio
astrelle-media-skip-to-end = Saltar al final (y al siguiente, donde el sitio reproduce uno)

## Updates (scripts/updates.mjs)

astrelle-update-ready = Hay una nueva versión de Astrelle, con las últimas correcciones.
astrelle-update-now = Actualizar
astrelle-update-download = Descargar
astrelle-update-updating = Actualizando Astrelle… Puedes seguir navegando.
astrelle-update-restart-to = Astrelle se ha actualizado. Reinícialo para terminar.
astrelle-update-failed = No se pudo actualizar Astrelle. Comprueba tu conexión; mañana se volverá a ofrecer.

## Mistyped site endings (scripts/site-endings.mjs)

astrelle-site-ending-went = Se abrió { $fixed }: { $typed } no existe.
astrelle-site-ending-go-typed = Ir a { $typed }

## The command list (scripts/command-palette.mjs, Ctrl+Alt+K or F2) and its commands
## (scripts/commands.mjs). A command's .keywords are more words a search finds it by (not shown).

astrelle-commands = Comandos
astrelle-commands-menu = Comandos…
astrelle-commands-search = Buscar comandos
astrelle-commands-none = Ningún comando coincide
astrelle-command-palette = Lista de comandos: cada comando con su atajo
astrelle-command-compact-mode = Activar o desactivar el modo compacto
astrelle-command-split-view = Activar o desactivar la vista dividida
astrelle-command-split-layouts = Distribuciones de la vista dividida
astrelle-command-workspace-next = Siguiente espacio de trabajo
astrelle-command-workspace-previous = Espacio de trabajo anterior
astrelle-command-workspace-move-next = Mover la pestaña al siguiente espacio de trabajo
astrelle-command-workspace-move-previous = Mover la pestaña al espacio de trabajo anterior
astrelle-command-layout = Panel lateral o barra superior
    .keywords = diseño pestañas vertical horizontal
astrelle-command-frosted-glass = Activar o desactivar el vidrio esmerilado
    .keywords = liquid aspecto estilo
# $name: a colour theme, e.g. Ocean
astrelle-command-theme = Tema de color: { $name }
    .keywords = colores paleta
astrelle-command-veil = Ajustes de Veil
    .keywords = protección bloqueo anuncios rastreadores
astrelle-command-data-saver = Ajustes del ahorro de datos
    .keywords = Sip presupuesto datos
astrelle-command-welcome = Recorrido de bienvenida
    .keywords = inicio configuración
astrelle-command-new-tab = Nueva pestaña
astrelle-command-new-window = Nueva ventana
astrelle-command-private-window = Nueva ventana privada
    .keywords = incógnito
astrelle-command-reopen-tab = Reabrir pestaña cerrada
    .keywords = deshacer restaurar
astrelle-command-close-tab = Cerrar pestaña
astrelle-command-reload = Recargar página
    .keywords = actualizar
astrelle-command-history = Historial
    .keywords = visitados
astrelle-command-bookmarks = Marcadores
    .keywords = favoritos guardados
astrelle-command-bookmark-page = Añadir esta página a marcadores
    .keywords = guardar estrella
astrelle-command-downloads = Descargas
astrelle-command-find = Buscar en la página
    .keywords = encontrar
astrelle-command-print = Imprimir
    .keywords = papel PDF
astrelle-command-zoom-in = Ampliar
    .keywords = zoom más grande
astrelle-command-zoom-out = Reducir
    .keywords = zoom más pequeño
astrelle-command-zoom-reset = Restablecer zoom
    .keywords = tamaño real
astrelle-command-full-screen = Pantalla completa
    .keywords = maximizar
astrelle-command-reader-view = Vista de lectura
    .keywords = leer artículo
astrelle-command-screenshot = Captura de pantalla
    .keywords = screenshot imagen
astrelle-command-add-ons = Complementos
    .keywords = extensiones temas
astrelle-command-clear-history = Borrar historial reciente
    .keywords = eliminar cookies caché
astrelle-command-advanced-settings = Ajustes avanzados
    .keywords = Firefox preferencias opciones
astrelle-media-position = Posición (haz clic o arrastra para cambiarla)

## Veil in the address bar's panel (scripts/veil-panel.mjs)
astrelle-veil = Veil
astrelle-veil-on-guard = Veil está en guardia
astrelle-veil-blocked =
    { $count ->
        [0] Nada que bloquear en esta página por ahora.
        [1] Veil bloqueó un anuncio o rastreador en esta página.
       *[other] Veil bloqueó { $count } anuncios y rastreadores en esta página.
    }
astrelle-veil-paused = Veil está en pausa en este sitio.
astrelle-veil-site = Veil en este sitio
astrelle-veil-off = Veil está desactivado
astrelle-veil-off-description = Actívalo para bloquear anuncios y rastreadores en todos los sitios.
astrelle-veil-turn-on = Activar Veil

## Hiding items on a page (scripts/hide-items.mjs), recently closed tabs from the new-tab button
## (scripts/closed-tabs-menu.mjs), back to search results (scripts/commands.mjs)

astrelle-hide-item = Ocultar esto
astrelle-show-hidden = Mostrar lo que ocultaste en este sitio
astrelle-no-closed-tabs = No hay pestañas cerradas recientemente
astrelle-command-search-results = Volver a los resultados de búsqueda
    .keywords = búsqueda resultados atrás google
# $keys: the shortcut
astrelle-clean-page = Quitar distracciones ({ $keys })
astrelle-clean-page-undo = Recuperar lo quitado ({ $keys })
astrelle-command-clean-page = Quitar distracciones de esta página
    .keywords = limpiar distracciones banners ventanas
