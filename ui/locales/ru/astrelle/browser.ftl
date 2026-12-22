# Astrelle: окно браузера. Переведено с английского.

## The sidebar, toolbar and menus

astrelle-frosted-glass = Матовое стекло
astrelle-compact-mode = Компактный режим
astrelle-compact-mode-tooltip = Компактный режим: скрывать боковую панель, пока мышь не дойдёт до края ({ $keys })
astrelle-compact-mode-item = Компактный режим
astrelle-compact-mode-description = Скрывать боковую панель, пока мышь не дойдёт до края окна ({ $keys })
astrelle-manage-settings = Управление настройками Astrelle
astrelle-new-private-window-tooltip = Новое приватное окно ({ $keys })
astrelle-settings-menu = Настройки Astrelle…
astrelle-settings = Настройки Astrelle
astrelle-split-view = Разделённый вид
astrelle-split-view-tooltip = Разделённый вид: показать до четырёх вкладок рядом ({ $keys })
astrelle-split-layout-side = Две рядом
astrelle-split-layout-stacked = Одна над другой
astrelle-split-layout-three = Три рядом
astrelle-split-layout-main-side = Одна большая, две рядом
astrelle-split-layout-main-top = Одна большая, две снизу
astrelle-split-layout-grid = Четыре сеткой
astrelle-split-separate = Разделить вкладки
astrelle-split-close = Закрыть вкладки
astrelle-split-pane-move = Перетащите на другую страницу, чтобы поменять их местами
astrelle-split-pane-layout = Раскладки
astrelle-split-pane-add = Добавить страницу
astrelle-split-pane-close = Закрыть эту страницу
astrelle-split-pane-resize = Изменить размер страниц
astrelle-split-pane-search-label = Поиск
astrelle-split-pane-search = Искать или ввести адрес на этой странице
astrelle-split-take-out = Убрать эту страницу из разделённого вида
astrelle-split-take-out-left = Осталось выбрать: { $count } · Esc — отмена
astrelle-peek-open-in-tab = Открыть во вкладке
astrelle-peek-close = Закрыть (Esc)

## Workspaces

astrelle-workspaces = Рабочие пространства
astrelle-workspace-new-title = Новое рабочее пространство
astrelle-workspace-new-prompt = Название нового рабочего пространства:
astrelle-workspace-rename-title = Переименовать рабочее пространство
astrelle-workspace-rename-prompt = Новое название:
astrelle-workspace-delete-title = Удалить рабочее пространство
# $name: the workspace; $tabs: how many tabs it has; $heir: where they go.
astrelle-workspace-delete-prompt =
    { $tabs ->
        [0] Удалить «{ $name }»? В нём нет вкладок для переноса.
        [one] Удалить «{ $name }»? Его { $tabs } вкладка перейдёт в «{ $heir }».
        [few] Удалить «{ $name }»? Его { $tabs } вкладки перейдут в «{ $heir }».
        [many] Удалить «{ $name }»? Его { $tabs } вкладок перейдут в «{ $heir }».
       *[other] Удалить «{ $name }»? Его { $tabs } вкладки перейдут в «{ $heir }».
    }
astrelle-workspace-button-title = { $name } (правый щелчок, чтобы переименовать или удалить)
astrelle-workspace-add-title = Новое рабочее пространство: отдельный набор вкладок, между которыми можно переключаться, например Учёба или Работа
astrelle-workspace-add = Новое рабочее пространство
astrelle-workspace-rename = Переименовать…
astrelle-workspace-delete = Удалить…
astrelle-move-to-workspace = Переместить в рабочее пространство

## New Tab

astrelle-newtab-pin = Закрепить
astrelle-newtab-unpin = Открепить

## Welcome and Settings

astrelle-addon-downloading = Загрузка и включение…
astrelle-protection-on = Защита включена ✓
astrelle-protection-off = Защита выключена
astrelle-turning-on = Включение…
astrelle-turning-off = Выключение…
astrelle-download-failed = Не удалось загрузить. Проверьте подключение и попробуйте ещё раз.
astrelle-download-failed-skip = Не удалось загрузить. Проверьте подключение и попробуйте ещё раз или пропустите пока.
astrelle-welcome-done-both = Защита и Sip включены. Это можно изменить в любой момент в настройках Astrelle.
astrelle-welcome-done-protection = Защита включена. Это можно изменить в любой момент в настройках Astrelle.
astrelle-welcome-done-sip = Sip включён. Это можно изменить в любой момент в настройках Astrelle.
astrelle-welcome-done-none = Включить защиту или Sip можно в любой момент в настройках Astrelle.
astrelle-choose-wallpaper = Выбрать обои
astrelle-wallpaper-silk = Шёлк
astrelle-wallpaper-supernova = Сверхновая
astrelle-wallpaper-calm = Тихое небо (старое)
astrelle-wallpaper-theme = Ваша тема
astrelle-wallpaper-desktop = Ваш рабочий стол
astrelle-choose-picture = Выбрать изображение…
astrelle-sip-used-saved = Sip продолжит счёт отсюда ✓
astrelle-sip-used-invalid = Введите, сколько, по словам оператора, вы израсходовали, в ГБ.

## Languages

# $language: a language's own name, e.g. العربية
astrelle-language-offer = Меню и диалоги Astrelle доступны на языке «{ $language }». Загрузить их (меньше 1 МБ)?
astrelle-language-download = Загрузить
astrelle-language-not-now = Не сейчас
astrelle-language-restart-to = Перезапустите Astrelle, чтобы завершить переход на язык «{ $language }».
astrelle-language-restart = Перезапустить
astrelle-language-failed = Не удалось загрузить язык. Проверьте подключение, затем выберите его снова в настройках Astrelle.
astrelle-language-system = Как в системе ({ $language })
astrelle-language-downloading = Загрузка…
astrelle-language-restart-needed = Перезапустите Astrelle, чтобы увидеть его на этом языке.
astrelle-media-play = Воспроизвести
astrelle-media-pause = Пауза
astrelle-media-previous = Предыдущее
astrelle-media-next = Следующее
astrelle-media-mute = Выключить звук
astrelle-media-unmute = Включить звук
astrelle-media-close = Приостановить и закрыть
astrelle-media-go-to-tab = Перейти к вкладке, где играет { $title }
astrelle-media-restart = В начало
astrelle-media-skip-to-end = В конец (и к следующему, если сайт его включает)

## Updates (scripts/updates.mjs)

astrelle-update-ready = Вышла новая версия Astrelle с последними исправлениями.
astrelle-update-now = Обновить
astrelle-update-download = Скачать
astrelle-update-updating = Astrelle обновляется… Можно продолжать работу.
astrelle-update-restart-to = Astrelle обновлён. Перезапустите его, чтобы завершить.
astrelle-update-failed = Не удалось обновить Astrelle. Проверьте подключение; завтра обновление будет предложено снова.

## Mistyped site endings (scripts/site-endings.mjs)

astrelle-site-ending-went = Открыт { $fixed }: сайта { $typed } не существует.
astrelle-site-ending-go-typed = Перейти на { $typed }

## The command list (scripts/command-palette.mjs, Ctrl+Alt+K or F2) and its commands
## (scripts/commands.mjs). A command's .keywords are more words a search finds it by (not shown).

astrelle-commands = Команды
astrelle-commands-menu = Команды…
astrelle-commands-search = Поиск команд
astrelle-commands-none = Нет подходящих команд
astrelle-command-palette = Список команд: каждая команда и её сочетание клавиш
astrelle-command-compact-mode = Включить или выключить компактный режим
astrelle-command-split-view = Включить или выключить разделённый вид
astrelle-command-split-layouts = Раскладки разделённого вида
astrelle-command-workspace-next = Следующее рабочее пространство
astrelle-command-workspace-previous = Предыдущее рабочее пространство
astrelle-command-workspace-move-next = Переместить вкладку в следующее рабочее пространство
astrelle-command-workspace-move-previous = Переместить вкладку в предыдущее рабочее пространство
astrelle-command-layout = Боковая или верхняя панель
    .keywords = расположение вкладки вертикально горизонтально
astrelle-command-frosted-glass = Включить или выключить матовое стекло
    .keywords = liquid вид стиль
# $name: a colour theme, e.g. Ocean
astrelle-command-theme = Цветовая тема: { $name }
    .keywords = цвет палитра
astrelle-command-veil = Настройки Veil
    .keywords = защита блокировка реклама трекеры
astrelle-command-data-saver = Настройки экономии данных
    .keywords = Sip лимит трафик
astrelle-command-welcome = Приветственный тур
    .keywords = начало настройка
astrelle-command-new-tab = Новая вкладка
astrelle-command-new-window = Новое окно
astrelle-command-private-window = Новое приватное окно
    .keywords = инкогнито
astrelle-command-reopen-tab = Восстановить закрытую вкладку
    .keywords = отменить вернуть
astrelle-command-close-tab = Закрыть вкладку
astrelle-command-reload = Обновить страницу
    .keywords = перезагрузить
astrelle-command-history = Журнал
    .keywords = история посещённые
astrelle-command-bookmarks = Закладки
    .keywords = избранное сохранённые
astrelle-command-bookmark-page = Добавить страницу в закладки
    .keywords = сохранить звезда
astrelle-command-downloads = Загрузки
astrelle-command-find = Найти на странице
    .keywords = поиск
astrelle-command-print = Печать
    .keywords = бумага PDF
astrelle-command-zoom-in = Увеличить
    .keywords = масштаб крупнее
astrelle-command-zoom-out = Уменьшить
    .keywords = масштаб мельче
astrelle-command-zoom-reset = Сбросить масштаб
    .keywords = реальный размер
astrelle-command-full-screen = Полный экран
    .keywords = развернуть
astrelle-command-reader-view = Вид для чтения
    .keywords = читать статья
astrelle-command-screenshot = Скриншот
    .keywords = скриншот захват
astrelle-command-add-ons = Дополнения
    .keywords = расширения темы
astrelle-command-clear-history = Удалить недавнюю историю
    .keywords = очистить куки кэш журнал
astrelle-command-advanced-settings = Расширенные настройки
    .keywords = Firefox параметры опции
astrelle-media-position = Позиция (щёлкните или перетащите, чтобы изменить)

## Veil in the address bar's panel (scripts/veil-panel.mjs)
astrelle-veil = Veil
astrelle-veil-on-guard = Veil на страже
astrelle-veil-blocked =
    { $count ->
        [0] На этой странице пока нечего блокировать.
        [1] Veil заблокировал одну рекламу или трекер на этой странице.
       *[other] Veil заблокировал рекламу и трекеры на этой странице: { $count }.
    }
astrelle-veil-paused = Veil приостановлен на этом сайте.
astrelle-veil-site = Veil на этом сайте
astrelle-veil-off = Veil выключен
astrelle-veil-off-description = Включите его, чтобы блокировать рекламу и трекеры на всех сайтах.
astrelle-veil-turn-on = Включить Veil

## Hiding items on a page (scripts/hide-items.mjs), recently closed tabs from the new-tab button
## (scripts/closed-tabs-menu.mjs), back to search results (scripts/commands.mjs)

astrelle-hide-item = Скрыть это
astrelle-show-hidden = Показать скрытое на этом сайте
astrelle-no-closed-tabs = Нет недавно закрытых вкладок
astrelle-command-search-results = Назад к результатам поиска
    .keywords = поиск результаты назад google
# $keys: the shortcut
astrelle-clean-page = Убрать отвлекающее ({ $keys })
astrelle-clean-page-undo = Вернуть убранное ({ $keys })
astrelle-command-clean-page = Убрать отвлекающее с этой страницы
    .keywords = очистить отвлекающее баннеры всплывающие
