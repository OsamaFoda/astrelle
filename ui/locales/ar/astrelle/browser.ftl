# Astrelle: the browser window, in Arabic.
# Terms: علامة تبويب (tab), الإشارات المرجعية (bookmarks), السجل (history), رشفة (Sip), ستار (Veil).

## The sidebar, toolbar and menus

astrelle-frosted-glass = زجاج مُصنفَر
astrelle-compact-mode = الوضع المدمج
astrelle-compact-mode-tooltip = الوضع المدمج: يُخفي الشريط الجانبي إلى أن يبلغ المؤشر حافة النافذة ({ $keys })
astrelle-compact-mode-item = الوضع المدمج
astrelle-compact-mode-description = يُخفي الشريط الجانبي إلى أن يبلغ المؤشر حافة النافذة ({ $keys })
astrelle-manage-settings = إدارة إعدادات Astrelle
astrelle-new-private-window-tooltip = نافذة خاصة جديدة ({ $keys })
astrelle-settings-menu = إعدادات Astrelle…
astrelle-settings = إعدادات Astrelle
astrelle-split-view = العرض المُقسَّم
astrelle-split-view-tooltip = العرض المُقسَّم: ما يصل إلى أربع علامات تبويب متجاورة ({ $keys })
astrelle-split-layout-side = اثنتان متجاورتان
astrelle-split-layout-stacked = واحدة فوق الأخرى
astrelle-split-layout-three = ثلاث متجاورة
astrelle-split-layout-main-side = واحدة كبيرة وبجانبها اثنتان
astrelle-split-layout-main-top = واحدة كبيرة وتحتها اثنتان
astrelle-split-layout-grid = أربع في شبكة
astrelle-split-separate = فصل علامات التبويب
astrelle-split-close = إغلاق علامات التبويب
astrelle-split-pane-move = اسحبها إلى صفحة أخرى لتبديلهما
astrelle-split-pane-layout = التخطيطات
astrelle-split-pane-add = إضافة صفحة
astrelle-split-pane-close = إغلاق هذه الصفحة
astrelle-split-pane-resize = تغيير حجم الصفحات
astrelle-split-pane-search-label = بحث
astrelle-split-pane-search = ابحث أو أدخل عنوانًا في هذه الصفحة
astrelle-split-take-out = أخرِج هذه الصفحة من العرض المُقسَّم
astrelle-split-take-out-left = المتبقي للاختيار: { $count } · Esc للإلغاء
astrelle-peek-open-in-tab = فتح في علامة تبويب
astrelle-peek-close = إغلاق (Esc)

## Workspaces

astrelle-workspaces = مساحات العمل
astrelle-workspace-new-title = مساحة عمل جديدة
astrelle-workspace-new-prompt = اسم مساحة العمل الجديدة:
astrelle-workspace-rename-title = إعادة تسمية مساحة العمل
astrelle-workspace-rename-prompt = الاسم الجديد:
astrelle-workspace-delete-title = حذف مساحة العمل
# $name: the workspace; $tabs: how many tabs it has; $heir: where they go.
astrelle-workspace-delete-prompt =
    { $tabs ->
        [0] هل تريد حذف «{ $name }»؟ لا توجد فيها علامات تبويب.
        [one] هل تريد حذف «{ $name }»؟ ستُنقل علامة التبويب التي فيها إلى «{ $heir }».
        [two] هل تريد حذف «{ $name }»؟ ستُنقل علامتا التبويب اللتان فيها إلى «{ $heir }».
        [few] هل تريد حذف «{ $name }»؟ ستُنقل علامات التبويب التي فيها ({ $tabs }) إلى «{ $heir }».
       *[other] هل تريد حذف «{ $name }»؟ ستُنقل علامات التبويب التي فيها ({ $tabs }) إلى «{ $heir }».
    }
astrelle-workspace-button-title = { $name } (انقر بالزر الأيمن لإعادة التسمية أو الحذف)
astrelle-workspace-add-title = مساحة عمل جديدة: مجموعة مستقلة من علامات التبويب تنتقل إليها، مثل «الدراسة» أو «العمل»
astrelle-workspace-add = مساحة عمل جديدة
astrelle-workspace-rename = إعادة تسمية…
astrelle-workspace-delete = حذف…
astrelle-move-to-workspace = نقل إلى مساحة عمل

## New Tab

astrelle-newtab-pin = تثبيت
astrelle-newtab-unpin = إلغاء التثبيت

## Welcome and Settings

astrelle-addon-downloading = جارٍ التنزيل والتفعيل…
astrelle-protection-on = الحماية مُفعَّلة ✓
astrelle-protection-off = الحماية معطَّلة
astrelle-turning-on = جارٍ التفعيل…
astrelle-turning-off = جارٍ التعطيل…
astrelle-download-failed = تعذّر التنزيل. تأكد من اتصالك بالإنترنت ثم حاول مرة أخرى.
astrelle-download-failed-skip = تعذّر التنزيل. تأكد من اتصالك بالإنترنت ثم حاول مرة أخرى، أو تخطَّ هذه الخطوة الآن.
astrelle-welcome-done-both = الحماية ورشفة مُفعَّلتان. يمكنك تغيير ذلك متى شئت من إعدادات Astrelle.
astrelle-welcome-done-protection = الحماية مُفعَّلة. يمكنك تغيير ذلك متى شئت من إعدادات Astrelle.
astrelle-welcome-done-sip = رشفة مُفعَّلة. يمكنك تغيير ذلك متى شئت من إعدادات Astrelle.
astrelle-welcome-done-none = يمكنك تفعيل الحماية أو رشفة متى شئت من إعدادات Astrelle.
astrelle-choose-wallpaper = اختيار خلفية
astrelle-wallpaper-silk = حرير
astrelle-wallpaper-supernova = مستعر أعظم
astrelle-wallpaper-calm = سماء هادئة (قديمة)
astrelle-wallpaper-theme = خلفية السمة
astrelle-wallpaper-desktop = خلفية سطح المكتب
astrelle-choose-picture = اختيار صورة…
astrelle-sip-used-saved = ستُكمل رشفة العدّ من هنا ✓
astrelle-sip-used-invalid = أدخل الاستهلاك الذي تذكره شركة الاتصالات، بالغيغابايت.

## Languages
# $language: a language's own name, e.g. العربية

astrelle-language-offer = قوائم Astrelle ونوافذه متوفرة باللغة { $language }. هل تريد تنزيلها (أقل من ١ ميغابايت)؟
astrelle-language-download = تنزيل
astrelle-language-not-now = ليس الآن
astrelle-language-restart-to = أعد تشغيل Astrelle لإكمال التحويل إلى { $language }.
astrelle-language-restart = إعادة التشغيل
astrelle-language-failed = تعذّر تنزيل اللغة. تأكد من اتصالك بالإنترنت، ثم اخترها مرة أخرى من إعدادات Astrelle.
astrelle-language-system = لغة النظام ({ $language })
astrelle-language-downloading = جارٍ التنزيل…
astrelle-language-restart-needed = أعد تشغيل Astrelle لتظهر بهذه اللغة.
astrelle-media-play = تشغيل
astrelle-media-pause = إيقاف مؤقت
astrelle-media-previous = السابق
astrelle-media-next = التالي
astrelle-media-mute = كتم الصوت
astrelle-media-unmute = إلغاء كتم الصوت
astrelle-media-close = إيقاف مؤقت وإغلاق
astrelle-media-go-to-tab = الانتقال إلى علامة التبويب التي تعرض { $title }
astrelle-media-restart = العودة إلى البداية
astrelle-media-skip-to-end = التخطي إلى النهاية (والانتقال إلى التالي إن كان الموقع يشغّله)

## Updates (scripts/updates.mjs)

astrelle-update-ready = صدر إصدار جديد من Astrelle يتضمن أحدث الإصلاحات.
astrelle-update-now = تحديث
astrelle-update-download = تنزيل
astrelle-update-updating = جارٍ تحديث Astrelle… يمكنك متابعة التصفح.
astrelle-update-restart-to = اكتمل تحديث Astrelle. أعد تشغيله لإنهاء التحديث.
astrelle-update-failed = تعذّر تحديث Astrelle. تأكد من اتصالك بالإنترنت، وسيُعرض عليك التحديث مجددًا غدًا.

## Mistyped site endings (scripts/site-endings.mjs)
# $fixed: the address Astrelle went to; $typed: the one typed, which doesn't exist.

astrelle-site-ending-went = فُتح { $fixed } لأن { $typed } غير موجود.
astrelle-site-ending-go-typed = الانتقال إلى { $typed }

## The command list (scripts/command-palette.mjs, Ctrl+Alt+K or F2) and its commands
## (scripts/commands.mjs). A command's .keywords are more words a search finds it by (not shown).

astrelle-commands = الأوامر
astrelle-commands-menu = الأوامر…
astrelle-commands-search = البحث في الأوامر
astrelle-commands-none = لا يوجد أمر مطابق
astrelle-command-palette = قائمة الأوامر: كل الأوامر مع اختصاراتها
astrelle-command-compact-mode = تفعيل الوضع المدمج أو تعطيله
astrelle-command-split-view = تفعيل العرض المُقسَّم أو تعطيله
astrelle-command-split-layouts = تخطيطات العرض المُقسَّم
astrelle-command-workspace-next = مساحة العمل التالية
astrelle-command-workspace-previous = مساحة العمل السابقة
astrelle-command-workspace-move-next = نقل علامة التبويب إلى مساحة العمل التالية
astrelle-command-workspace-move-previous = نقل علامة التبويب إلى مساحة العمل السابقة
astrelle-command-layout = شريط جانبي أو شريط علوي
    .keywords = تخطيط علامات تبويب عمودي أفقي جانبي
astrelle-command-frosted-glass = تفعيل الزجاج المُصنفَر أو تعطيله
    .keywords = زجاج شفاف مظهر شكل
# $name: a colour theme, e.g. Ocean
astrelle-command-theme = سمة الألوان: { $name }
    .keywords = لون ألوان سمة
astrelle-command-veil = إعدادات ستار
    .keywords = حماية حجب إعلانات متتبعات veil
astrelle-command-data-saver = إعدادات توفير البيانات
    .keywords = رشفة sip باقة بيانات إنترنت
astrelle-command-welcome = جولة الترحيب
    .keywords = بداية إعداد ترحيب
astrelle-command-new-tab = علامة تبويب جديدة
astrelle-command-new-window = نافذة جديدة
astrelle-command-private-window = نافذة خاصة جديدة
    .keywords = تصفح خاص متخفٍ
astrelle-command-reopen-tab = إعادة فتح علامة التبويب المغلقة
    .keywords = تراجع استعادة
astrelle-command-close-tab = إغلاق علامة التبويب
astrelle-command-reload = إعادة تحميل الصفحة
    .keywords = تحديث
astrelle-command-history = السجل
    .keywords = تاريخ زيارات سابقة
astrelle-command-bookmarks = الإشارات المرجعية
    .keywords = مفضلة محفوظات علامات
astrelle-command-bookmark-page = إضافة إشارة مرجعية لهذه الصفحة
    .keywords = حفظ نجمة مفضلة
astrelle-command-downloads = التنزيلات
astrelle-command-find = البحث في الصفحة
    .keywords = بحث
astrelle-command-print = طباعة
    .keywords = ورق pdf
astrelle-command-zoom-in = تكبير
    .keywords = أكبر
astrelle-command-zoom-out = تصغير
    .keywords = أصغر
astrelle-command-zoom-reset = إعادة ضبط التكبير
    .keywords = الحجم الفعلي
astrelle-command-full-screen = ملء الشاشة
    .keywords = شاشة كاملة
astrelle-command-reader-view = وضع القراءة
    .keywords = قراءة مقال قارئ
astrelle-command-screenshot = لقطة شاشة
    .keywords = تصوير صورة
astrelle-command-add-ons = الإضافات
    .keywords = امتدادات سمات
astrelle-command-clear-history = مسح السجل الحديث
    .keywords = حذف ملفات تعريف الارتباط كوكيز ذاكرة التخزين المؤقت تاريخ
astrelle-command-advanced-settings = الإعدادات المتقدمة
    .keywords = فايرفوكس firefox تفضيلات خيارات
astrelle-media-position = موضع التشغيل (انقر أو اسحب لتغييره)

## Veil in the address bar's panel (scripts/veil-panel.mjs)

astrelle-veil = ستار
astrelle-veil-on-guard = ستار يحميك
astrelle-veil-blocked =
    { $count ->
        [0] لم يحجب ستار شيئًا في هذه الصفحة حتى الآن.
        [1] حجب ستار إعلانًا أو متتبِّعًا واحدًا في هذه الصفحة.
       *[other] ما حجبه ستار من إعلانات ومتتبِّعات في هذه الصفحة: { $count }
    }
astrelle-veil-paused = ستار متوقف مؤقتًا في هذا الموقع.
astrelle-veil-site = ستار في هذا الموقع
astrelle-veil-off = ستار معطَّل
astrelle-veil-off-description = فعّله لحجب الإعلانات والمتتبِّعات في كل المواقع.
astrelle-veil-turn-on = تفعيل ستار

## Hiding items on a page (scripts/hide-items.mjs), recently closed tabs from the new-tab button
## (scripts/closed-tabs-menu.mjs), back to search results (scripts/commands.mjs)

astrelle-hide-item = إخفاء هذا
astrelle-show-hidden = إظهار ما أخفيته في هذا الموقع
astrelle-no-closed-tabs = لا توجد علامات تبويب مغلقة مؤخرًا
astrelle-command-search-results = العودة إلى نتائج البحث
    .keywords = بحث نتائج رجوع جوجل
# $keys: the shortcut
astrelle-clean-page = إزالة المشتتات ({ $keys })
astrelle-clean-page-undo = إعادة ما أُزيل ({ $keys })
astrelle-command-clean-page = إزالة المشتتات من هذه الصفحة
    .keywords = تنظيف مشتتات لافتات نوافذ منبثقة
