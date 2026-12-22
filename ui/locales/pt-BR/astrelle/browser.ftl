# Astrelle: a janela do navegador. Traduzido do inglês.

## The sidebar, toolbar and menus

astrelle-frosted-glass = Vidro fosco
astrelle-compact-mode = Modo compacto
astrelle-compact-mode-tooltip = Modo compacto: ocultar o painel lateral até o mouse chegar à borda ({ $keys })
astrelle-compact-mode-item = Modo compacto
astrelle-compact-mode-description = Ocultar o painel lateral até o mouse chegar à borda da janela ({ $keys })
astrelle-manage-settings = Gerenciar as configurações do Astrelle
astrelle-new-private-window-tooltip = Nova janela privativa ({ $keys })
astrelle-settings-menu = Configurações do Astrelle…
astrelle-settings = Configurações do Astrelle
astrelle-split-view = Visão dividida
astrelle-split-view-tooltip = Visão dividida: mostrar até quatro abas lado a lado ({ $keys })
astrelle-split-layout-side = Duas lado a lado
astrelle-split-layout-stacked = Uma acima da outra
astrelle-split-layout-three = Três lado a lado
astrelle-split-layout-main-side = Uma grande, duas ao lado
astrelle-split-layout-main-top = Uma grande, duas abaixo
astrelle-split-layout-grid = Quatro em grade
astrelle-split-separate = Separar abas
astrelle-split-close = Fechar abas
astrelle-split-pane-move = Arraste para outra página para trocá-las
astrelle-split-pane-layout = Layouts
astrelle-split-pane-add = Adicionar uma página
astrelle-split-pane-close = Fechar esta página
astrelle-split-pane-resize = Redimensionar as páginas
astrelle-split-pane-search-label = Pesquisar
astrelle-split-pane-search = Pesquise ou digite um endereço nesta página
astrelle-split-take-out = Tirar esta página da visualização dividida
astrelle-split-take-out-left = Falta escolher: { $count } · Esc para cancelar
astrelle-peek-open-in-tab = Abrir em uma aba
astrelle-peek-close = Fechar (Esc)

## Workspaces

astrelle-workspaces = Espaços de trabalho
astrelle-workspace-new-title = Novo espaço de trabalho
astrelle-workspace-new-prompt = Nome do novo espaço de trabalho:
astrelle-workspace-rename-title = Renomear espaço de trabalho
astrelle-workspace-rename-prompt = Novo nome:
astrelle-workspace-delete-title = Excluir espaço de trabalho
# $name: the workspace; $tabs: how many tabs it has; $heir: where they go.
astrelle-workspace-delete-prompt =
    { $tabs ->
        [0] Excluir “{ $name }”? Ele não tem abas para mover.
        [one] Excluir “{ $name }”? A aba dele irá para “{ $heir }”.
       *[other] Excluir “{ $name }”? As { $tabs } abas dele irão para “{ $heir }”.
    }
astrelle-workspace-button-title = { $name } (clique com o botão direito para renomear ou excluir)
astrelle-workspace-add-title = Novo espaço de trabalho: um conjunto separado de abas para alternar, como Estudos ou Trabalho
astrelle-workspace-add = Novo espaço de trabalho
astrelle-workspace-rename = Renomear…
astrelle-workspace-delete = Excluir…
astrelle-move-to-workspace = Mover para espaço de trabalho

## New Tab

astrelle-newtab-pin = Fixar
astrelle-newtab-unpin = Desafixar

## Welcome and Settings

astrelle-addon-downloading = Baixando e ativando…
astrelle-protection-on = A proteção está ativada ✓
astrelle-protection-off = A proteção está desativada
astrelle-turning-on = Ativando…
astrelle-turning-off = Desativando…
astrelle-download-failed = Não foi possível baixar. Verifique sua conexão e tente de novo.
astrelle-download-failed-skip = Não foi possível baixar. Verifique sua conexão e tente de novo, ou pule por enquanto.
astrelle-welcome-done-both = A proteção e o Sip estão ativados. Você pode mudar isso a qualquer momento nas configurações do Astrelle.
astrelle-welcome-done-protection = A proteção está ativada. Você pode mudar isso a qualquer momento nas configurações do Astrelle.
astrelle-welcome-done-sip = O Sip está ativado. Você pode mudar isso a qualquer momento nas configurações do Astrelle.
astrelle-welcome-done-none = Você pode ativar a proteção ou o Sip a qualquer momento nas configurações do Astrelle.
astrelle-choose-wallpaper = Escolher um papel de parede
astrelle-wallpaper-silk = Seda
astrelle-wallpaper-supernova = Supernova
astrelle-wallpaper-calm = Céu calmo (antigo)
astrelle-wallpaper-theme = Seu tema
astrelle-wallpaper-desktop = Sua área de trabalho
astrelle-choose-picture = Escolher uma imagem…
astrelle-sip-used-saved = O Sip continua contando a partir daí ✓
astrelle-sip-used-invalid = Digite o que sua operadora diz que você usou, em GB.

## Languages

# $language: a language's own name, e.g. العربية
astrelle-language-offer = Os menus e diálogos do Astrelle estão disponíveis em { $language }. Baixá-los (menos de 1 MB)?
astrelle-language-download = Baixar
astrelle-language-not-now = Agora não
astrelle-language-restart-to = Reinicie o Astrelle para terminar a mudança para { $language }.
astrelle-language-restart = Reiniciar
astrelle-language-failed = Não foi possível baixar o idioma. Verifique sua conexão e escolha-o de novo nas configurações do Astrelle.
astrelle-language-system = Igual ao seu sistema ({ $language })
astrelle-language-downloading = Baixando…
astrelle-language-restart-needed = Reinicie o Astrelle para vê-lo neste idioma.
astrelle-media-play = Reproduzir
astrelle-media-pause = Pausar
astrelle-media-previous = Anterior
astrelle-media-next = Próximo
astrelle-media-mute = Silenciar
astrelle-media-unmute = Ativar som
astrelle-media-close = Pausar e fechar
astrelle-media-go-to-tab = Ir para a aba que está tocando { $title }
astrelle-media-restart = Voltar ao início
astrelle-media-skip-to-end = Pular para o fim (e para o próximo, quando o site toca um)

## Updates (scripts/updates.mjs)

astrelle-update-ready = Uma nova versão do Astrelle está disponível, com as correções mais recentes.
astrelle-update-now = Atualizar
astrelle-update-download = Baixar
astrelle-update-updating = Atualizando o Astrelle… Você pode continuar navegando.
astrelle-update-restart-to = O Astrelle foi atualizado. Reinicie-o para concluir.
astrelle-update-failed = Não foi possível atualizar o Astrelle. Verifique sua conexão; a atualização será oferecida de novo amanhã.

## Mistyped site endings (scripts/site-endings.mjs)

astrelle-site-ending-went = Fomos para { $fixed }: { $typed } não existe.
astrelle-site-ending-go-typed = Ir para { $typed }

## The command list (scripts/command-palette.mjs, Ctrl+Alt+K or F2) and its commands
## (scripts/commands.mjs). A command's .keywords are more words a search finds it by (not shown).

astrelle-commands = Comandos
astrelle-commands-menu = Comandos…
astrelle-commands-search = Pesquisar comandos
astrelle-commands-none = Nenhum comando corresponde
astrelle-command-palette = Lista de comandos: cada comando com seu atalho
astrelle-command-compact-mode = Ativar ou desativar o modo compacto
astrelle-command-split-view = Ativar ou desativar a visão dividida
astrelle-command-split-layouts = Layouts da visão dividida
astrelle-command-workspace-next = Próximo espaço de trabalho
astrelle-command-workspace-previous = Espaço de trabalho anterior
astrelle-command-workspace-move-next = Mover a aba para o próximo espaço de trabalho
astrelle-command-workspace-move-previous = Mover a aba para o espaço de trabalho anterior
astrelle-command-layout = Painel lateral ou barra superior
    .keywords = layout abas vertical horizontal
astrelle-command-frosted-glass = Ativar ou desativar o vidro fosco
    .keywords = liquid aparência estilo
# $name: a colour theme, e.g. Ocean
astrelle-command-theme = Tema de cores: { $name }
    .keywords = cor paleta
astrelle-command-veil = Configurações do Veil
    .keywords = proteção bloqueio anúncios rastreadores
astrelle-command-data-saver = Configurações da economia de dados
    .keywords = Sip limite franquia
astrelle-command-welcome = Tour de boas-vindas
    .keywords = início configuração
astrelle-command-new-tab = Nova aba
astrelle-command-new-window = Nova janela
astrelle-command-private-window = Nova janela privativa
    .keywords = anônima incógnito
astrelle-command-reopen-tab = Reabrir aba fechada
    .keywords = desfazer restaurar
astrelle-command-close-tab = Fechar aba
astrelle-command-reload = Recarregar página
    .keywords = atualizar
astrelle-command-history = Histórico
    .keywords = visitados
astrelle-command-bookmarks = Favoritos
    .keywords = salvos
astrelle-command-bookmark-page = Adicionar esta página aos favoritos
    .keywords = salvar estrela
astrelle-command-downloads = Downloads
astrelle-command-find = Localizar na página
    .keywords = procurar buscar
astrelle-command-print = Imprimir
    .keywords = papel PDF
astrelle-command-zoom-in = Ampliar
    .keywords = zoom maior
astrelle-command-zoom-out = Reduzir
    .keywords = zoom menor
astrelle-command-zoom-reset = Redefinir zoom
    .keywords = tamanho real
astrelle-command-full-screen = Tela cheia
    .keywords = maximizar
astrelle-command-reader-view = Modo leitura
    .keywords = ler artigo
astrelle-command-screenshot = Captura de tela
    .keywords = screenshot imagem
astrelle-command-add-ons = Extensões
    .keywords = complementos temas
astrelle-command-clear-history = Limpar histórico recente
    .keywords = apagar cookies cache
astrelle-command-advanced-settings = Configurações avançadas
    .keywords = Firefox preferências opções
astrelle-media-position = Posição (clique ou arraste para mudar)

## Veil in the address bar's panel (scripts/veil-panel.mjs)
astrelle-veil = Veil
astrelle-veil-on-guard = O Veil está de guarda
astrelle-veil-blocked =
    { $count ->
        [0] Nada para bloquear nesta página por enquanto.
        [1] O Veil bloqueou um anúncio ou rastreador nesta página.
       *[other] O Veil bloqueou { $count } anúncios e rastreadores nesta página.
    }
astrelle-veil-paused = O Veil está pausado neste site.
astrelle-veil-site = Veil neste site
astrelle-veil-off = O Veil está desativado
astrelle-veil-off-description = Ative-o para bloquear anúncios e rastreadores em todos os sites.
astrelle-veil-turn-on = Ativar o Veil

## Hiding items on a page (scripts/hide-items.mjs), recently closed tabs from the new-tab button
## (scripts/closed-tabs-menu.mjs), back to search results (scripts/commands.mjs)

astrelle-hide-item = Ocultar isto
astrelle-show-hidden = Mostrar o que você ocultou neste site
astrelle-no-closed-tabs = Nenhuma aba fechada recentemente
astrelle-command-search-results = Voltar aos resultados da pesquisa
    .keywords = pesquisa resultados voltar google
# $keys: the shortcut
astrelle-clean-page = Remover distrações ({ $keys })
astrelle-clean-page-undo = Trazer de volta o que foi removido ({ $keys })
astrelle-command-clean-page = Remover distrações desta página
    .keywords = limpar distrações banners pop-ups
