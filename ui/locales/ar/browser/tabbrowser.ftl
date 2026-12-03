# Mozilla's Arabic for Firefox ESR 153 (its language pack, MPL-2.0), with Astrelle's words:
# tabs علامة تبويب (not لسان), bookmarks الإشارات المرجعية (not العلامات), history السجل. Served in the
# pack's place by scripts/langpack-brand.mjs. Made by converting the pack's file, then read through.
tabbrowser-empty-tab-title = علامة تبويب جديدة
tabbrowser-empty-private-tab-title = علامة تبويب خاصة جديدة
tabbrowser-menuitem-close-tab =
    .label = أغلق اللّسان
tabbrowser-menuitem-close =
    .label = أغلق
tabbrowser-tab-tooltip-tab-group = { $tabGroupName }
tabbrowser-tab-tooltip-container = { $containerName }
tabbrowser-tab-tooltip-tab-group-container = { $tabGroupName } — { $containerName }
tabbrowser-close-tabs-button =
    .tooltiptext =
        { $tabCount ->
            [one] أغلِق علامة التبويب
            [two] أغلِق علامتي التبويب
            [few] أغلِق { $tabCount } علامات تبويب
            [many] أغلِق { $tabCount } علامة تبويب
           *[other] أغلِق { $tabCount } علامة تبويب
        }
tabbrowser-mute-tab-audio-tooltip =
    .label =
        { $tabCount ->
            [one] اكتم علامة التبويب ({ $shortcut })
            [two] اكتم علامتي التبويب ({ $shortcut })
            [few] اكتم { $tabCount } علامات تبويب ({ $shortcut })
            [many] اكتم { $tabCount } علامة تبويب ({ $shortcut })
           *[other] اكتم { $tabCount } علامة تبويب ({ $shortcut })
        }
tabbrowser-unmute-tab-audio-tooltip =
    .label =
        { $tabCount ->
            [one] أطلِق صوت علامة التبويب ({ $shortcut })
            [two] أطلِق صوت علامتي التبويب ({ $shortcut })
            [few] أطلِق صوت { $tabCount } علامات تبويب ({ $shortcut })
            [many] أطلِق صوت { $tabCount } علامة تبويب ({ $shortcut })
           *[other] أطلِق صوت { $tabCount } علامة تبويب ({ $shortcut })
        }
tabbrowser-mute-tab-audio-background-tooltip =
    .label =
        { $tabCount ->
            [one] اكتم علامة التبويب
            [two] اكتم علامتي التبويب
            [few] اكتم { $tabCount } علامات تبويب
            [many] اكتم { $tabCount } علامة تبويب
           *[other] اكتم { $tabCount } علامة تبويب
        }
tabbrowser-unmute-tab-audio-background-tooltip =
    .label =
        { $tabCount ->
            [one] أطلِق صوت علامة التبويب
            [two] أطلِق صوت علامتي التبويب
            [few] أطلِق صوت { $tabCount } علامات تبويب
            [many] أطلِق صوت { $tabCount } علامة تبويب
           *[other] أطلِق صوت { $tabCount } علامة تبويب
        }
tabbrowser-unblock-tab-audio-tooltip =
    .label =
        { $tabCount ->
            [one] شغِّل علامة التبويب
            [two] شغِّل علامتي التبويب
            [few] شغِّل { $tabCount } علامات تبويب
            [many] شغِّل { $tabCount } علامة تبويب
           *[other] شغِّل { $tabCount } علامة تبويب
        }
tabbrowser-unmute-tab-audio-aria-label =
    .aria-label = أطلِق صوت علامة التبويب
tabbrowser-mute-tab-audio-aria-label =
    .aria-label = أصمت علامة التبويب
tabbrowser-unblock-tab-audio-aria-label =
    .aria-label = شغل علامة التبويب
tabbrowser-confirm-close-tabs-title =
    { $tabCount ->
        [one] أتريد إغلاق علامة التبويب؟
        [two] أتريد إغلاق علامتي التبويب؟
        [few] أتريد إغلاق { $tabCount } علامات تبويب؟
        [many] أتريد إغلاق { $tabCount } علامة تبويب؟
       *[other] أتريد إغلاق { $tabCount } علامة تبويب؟
    }
tabbrowser-confirm-close-tabs-button = أغلق علامات التبويب
tabbrowser-ask-close-tabs-checkbox = اسأل قبل محاولة إغلاق عدّة علامات تبويب
tabbrowser-confirm-close-windows-title =
    { $windowCount ->
        [one] أتريد إغلاق النافذة؟
        [two] أتريد إغلاق النافذتين؟
        [few] أتريد إغلاق { $windowCount } نوافذ؟
        [many] أتريد إغلاق { $windowCount } نافذة؟
       *[other] أتريد إغلاق { $windowCount } نافذة؟
    }
tabbrowser-confirm-close-windows-button =
    { PLATFORM() ->
        [windows] أغلِق وغادِر
       *[other] أغلِق وغادِر
    }
tabbrowser-confirm-close-tabs-with-key-title = أتريد إغلاق النافذة ومغادرة { -brand-short-name }؟
tabbrowser-confirm-close-tabs-with-key-button = غادِر { -brand-short-name }
tabbrowser-ask-close-tabs-with-key-checkbox = اسأل قبل المغادرة باستعمال { $quitKey }
tabbrowser-confirm-close-warn-shortcut-title = هل تريد إغلاق { -brand-short-name } أو إغلاق علامة التبويب الحالية؟
tabbrowser-confirm-close-windows-warn-shortcut-button =
    { PLATFORM() ->
        [windows] غادِر { -brand-short-name }
       *[other] أنهِ { -brand-short-name }
    }
tabbrowser-confirm-close-tab-only-button = أغلق علامة التبويب الحالية
tabbrowser-confirm-open-multiple-tabs-title = أكّد الفتح
tabbrowser-confirm-open-multiple-tabs-message =
    { $tabCount ->
       *[other] أنت على وشك فتح { $tabCount } علامات تبويب. قد يبطئ هذا { -brand-short-name } بينما يتمّ تحميل الصفحات. أمتأكّد أنّك تريد المتابعة؟
    }
tabbrowser-confirm-open-multiple-tabs-button = فتح علامات تبويب
tabbrowser-confirm-open-multiple-tabs-checkbox = نبّهني أنّ فتح عدّة علامات تبويب قد يبطئ { -brand-short-name }
tabbrowser-confirm-caretbrowsing-title = التصفّح بالمؤشّر
tabbrowser-confirm-caretbrowsing-message = ضغط F7 يعطّل التصفّح بالمؤشّر. تضع هذه الميزة مؤشّرًا متحرّكًا في صفحات الوِب، ما يسمح لك بتحديد النص بلوحة المفاتيح. أتريد تفعيل التصفّح بالمؤشّر؟
tabbrowser-confirm-caretbrowsing-checkbox = لا تعرض هذا الحوار مرّة أخرى.
tabbrowser-confirm-close-all-duplicate-tabs-title = أغلِق علامات التبويب المتكررة؟
tabbrowser-confirm-close-all-duplicate-tabs-text = سنقوم بإغلاق علامات التبويب المتكررة في هذه النافذة. وستظل علامات التبويب النشطة الأخيرة مفتوحة.
tabbrowser-confirm-close-all-duplicate-tabs-button-closetabs = أغلق علامات التبويب
tabbrowser-allow-dialogs-to-get-focus =
    .label = اسمح لإشعارات مثل هذه من { $domain } بنقلك إلى علامة التبويب الخاصة بها
tabbrowser-customizemode-tab-title = خصّص { -brand-short-name }
tabbrowser-context-mute-tab =
    .label = اكتم علامة التبويب
    .accesskey = ك
tabbrowser-context-mute-tab2 =
    .label = اكتم
    .accesskey = ك
tabbrowser-context-unmute-tab =
    .label = أطلِق صوت علامة التبويب
    .accesskey = ط
tabbrowser-context-unmute-tab2 =
    .label = أطلق الصوت
    .accesskey = ل
tabbrowser-context-mute-selected-tabs =
    .label = اكتم علامات التبويب
    .accesskey = ك
tabbrowser-context-unmute-selected-tabs =
    .label = أطلِق صوت علامات التبويب
    .accesskey = ط
tabbrowser-tab-audio-playing-description = يشغّل صوتا
tabbrowser-ctrl-tab-list-all-tabs =
    .label =
        { $tabCount ->
            [two] اعرض علامتي تبويب
            [few] اعرض { $tabCount } علامات تبويب
            [many] اعرض { $tabCount } علامة تبويب
           *[other] اعرض { $tabCount } علامة تبويب
        }
tabbrowser-manager-mute-tab =
    .tooltiptext = اكتم علامة التبويب
tabbrowser-manager-unmute-tab =
    .tooltiptext = أطلِق صوت علامة التبويب
tabbrowser-manager-close-tab =
    .tooltiptext = أغلِق علامة التبويب
tabbrowser-manager-closed-tab-group =
    .label = { $tabGroupName }
    .tooltiptext = { $tabGroupName } — أُغلق
tabbrowser-manager-current-window-tab-group =
    .label = { $tabGroupName }
    .tooltiptext = { $tabGroupName } — النافذة الحالية
tab-groups-list-title = مجموعات علامات التبويب
tab-group-name-default = مجموعة غير مسمّاة
tab-group-editor-title-create = أنشئ مجموعة علامات تبويب
tab-group-editor-title-edit = أدر مجموعة علامات تبويب
tab-group-editor-name-label = الاسم
tab-group-editor-name-field =
    .placeholder = مثال: التسوق
tab-group-editor-cancel =
    .label = ألغ
    .accesskey = غ
tab-group-editor-color-selector =
    .aria-label = لون مجموعة علامات التبويب
tab-group-editor-color-selector2-blue = أزرق
    .title = أزرق
tab-group-editor-color-selector2-purple = أرجواني
    .title = أرجواني
tab-group-editor-color-selector2-cyan = سماوي
    .title = سماوي
tab-group-editor-color-selector2-orange = برتقالي
    .title = برتقالي
tab-group-editor-color-selector2-yellow = أصفر
    .title = أصفر
tab-group-editor-color-selector2-pink = وردي
    .title = وردي
tab-group-editor-color-selector2-green = أخضر
    .title = أخضر
tab-group-editor-color-selector2-gray = الرمادي
    .title = الرمادي
tab-group-editor-color-selector2-red = أحمر
    .title = أحمر
tab-group-menu-closed-tab-group =
    .label = { $tabGroupName }
    .title = { $tabGroupName } — أُغلِق
tab-group-description = { $tabGroupName } — مجموعة علامات التبويب
tab-group-label-tooltip-collapsed = { $tabGroupName } — مطوِ
tab-group-label-tooltip-expanded = { $tabGroupName } — مُوسَّع
tab-group-preview-name =
    .aria-label = علامات تبويب في مجموعة مطوية
tab-group-preview-open-description = قائمة علامات التبويب مفتوحة
tab-group-preview-closed-description = قائمة علامات التبويب أُغلقت
tab-context-unnamed-group =
    .label = مجموعة غير مسمّاة
tab-group-overflow-count = +{ $tabCount }
tab-group-overflow-count-tooltip =
    { $tabCount ->
        [zero] لا علامة تبويب إضافية
        [one] { $tabCount } علامة تبويب إضافية
        [two] { $tabCount } علامتا تبويب أخريان
        [few] { $tabCount } علامات تبويب إضافية
        [many] { $tabCount } علامة تبويب إضافية
       *[other] { $tabCount } علامة تبويب إضافية
    }
tab-context-move-tab-to-new-group =
    .label =
        { $tabCount ->
            [1] أضف علامة تبويب إلى مجموعة جديدة
            [zero] لا علامات تبويب لإضافة إلى مجموعة جديدة
            [one] أضف علامة تبويب إلى مجموعة جديدة
            [two] أضف علامتي تبويب إلى مجموعة جديدة
            [few] أضف علامات تبويب إلى مجموعة جديدة
            [many] أضف علامات تبويب إلى مجموعة جديدة
           *[other] أضف علامات تبويب إلى مجموعة جديدة
        }
    .accesskey = ض
tab-context-move-tab-to-group =
    .label =
        { $tabCount ->
            [1] أضف علامة تبويب إلى مجموعة
            [zero] لا علامات تبويب لإضافة إلى مجموعة
            [one] أضف علامة تبويب إلى مجموعة
            [two] أضف علامتي تبويب إلى مجموعة
            [few] أضف علامات تبويب إلى مجموعة
            [many] أضف علامات تبويب إلى مجموعة
           *[other] أضف علامات تبويب إلى مجموعة
        }
    .accesskey = ض
tab-context-move-split-view-to-new-group =
    .label =
        { $splitViewCount ->
            [1] أضف العرض المنقسم لمجموعة جديدة
            [zero] لا عرض منفسم لإضافة
            [one] أضف العرض المنقسمة لمجموعة جديدة
            [two] أضف العروض المنقسمة لمجموعة جديدة
            [few] أضف العروض المنقسمة لمجموعة جديدة
            [many] أضف العروض المنقسمة لمجموعة جديدة
           *[other] أضف العروض المنقسمة لمجموعة جديدة
        }
    .accesskey = ض
tab-context-move-split-view-to-group =
    .label =
        { $splitViewCount ->
            [1] أضف العرض المنقسم لمجموعة
            [zero] لا عرض منقسم لإضافة
            [one] أضف العرض المنقسم لمجموعة
            [two] أضف العروض المنقسمة لمجموعة
            [few] أضف العروض المنقسمة لمجموعة
            [many] أضف العروض المنقسمة لمجموعة
           *[other] أضف العروض المنقسمة لمجموعة
        }
    .accesskey = ض
tab-splitview-splitter =
    .aria-label = غيّر حجم علامات تبويب العرض المنقسم
tab-context-move-tab-to-group-saved-groups =
    .label = علامات التبويب المغلقة
tab-group-editor-action-new-tab =
    .label = علامة تبويب جديدة في المجموعة
tab-group-editor-action-new-window =
    .label = انقل المجموعة إلى نافذة جديدة
tab-group-editor-action-copy-links =
    .label =
        { $linkCount ->
            [1] انسخ الرابط في المجموعة
            [zero] لا راوابط للنسخ في المجموعة
            [one] انسخ رابط في المجموعة
            [two] انسخ رابطين في المجموعة
            [few] انسخ { $linkCount } روابط في المجموعة
            [many] انسخ { $linkCount } رابطًا في المجموعة
           *[other] انسخ { $linkCount } رابط في المجموعة
        }
tab-group-editor-action-save =
    .label = احفظ وأغلق المجموعة
tab-group-editor-action-ungroup =
    .label = ألغِ تجميع علامات التبويب
tab-group-editor-action-delete =
    .label = احذف المجموعة
tab-group-editor-done =
    .label = تمّ
    .accessKey = م
tab-group-editor-action-share-tab-group =
    .label = شارك مجموعة علامات التبويب
tab-context-reopen-tab-group =
    .label = إعادة فتح مجموعة علامات تبويب
tab-context-ungroup-tab =
    .label =
        { $groupCount ->
            [1] أزل من مجموعة
            [zero] لا مجموعات لإزالة
            [one] أزل من مجموعة
            [two] أزل من المجموعات
            [few] أزل من المجموعات
            [many] أزل من المجموعات
           *[other] أزل من المجموعات
        }
    .accesskey = ل
tab-groups-list-create-group-button = مجموعة جديدة
tab-groups-list-empty-header = رتّب علامات التبويب لديك
tab-groups-list-empty-description = اسحب علامة التبويب إلى أخرى أو انقر بزر الفأرة الأيمن على علامة التبويب لبدء التنظيم. سنحفظ مجموعاتك هنا ليسهل العثور عليها لاحقًا.
tab-groups-list-empty-button = أنشئ مجموعة علامات تبويب
tab-group-context-move-to-new-window =
    .label = انقل المجموعة إلى نافذة جديدة
tab-group-context-move-to-this-window =
    .label = انقل المجموعة إلى هذه النافذة
tab-group-context-delete =
    .label = احذف المجموعة
tab-group-context-open-saved-group-in-this-window =
    .label = افتح المجموعة في هذه النافذة
tab-group-context-open-saved-group-in-new-window =
    .label = افتح في مجموعة علامات تبويب جديدة
tab-context-add-note =
    .label = أضف ملاحظة
    .accesskey = ض
tab-context-edit-note =
    .label = حرّر الملاحظة
    .accesskey = ر
tab-context-delete-note =
    .label = احذف الملاحظة
    .accesskey = ذ
tab-note-editor-title-create = أضف ملاحظة
tab-note-editor-title-edit = حرِّر الملاحظة
tab-note-editor-text-field =
    .placeholder = ماذا تريد أن تتذكر حول هذه علامة التبويب؟
tab-note-editor-button-cancel =
    .label = ألغ
    .accesskey = غ
tab-note-editor-button-save =
    .label = احفظ
    .accesskey = ف
tab-note-editor-button-delete =
    .aria-label = احذف الملاحظة
    .title = احذف الملاحظة
    .accesskey = ذ
tab-note-preview-edit-icon =
    .alt = حرِّر الملاحظة
tab-note-preview-expand = اطّلع على المزيد
tab-note-panel-add-note-new-badge =
    .label = جديد
tab-note-editor-character-limit =
    { $maxAllowedCharacters ->
        [zero] { NUMBER($totalCharacters, useGrouping: "false") }/{ NUMBER($maxAllowedCharacters, useGrouping: "false") } حرف
        [one] { NUMBER($totalCharacters, useGrouping: "false") }/{ NUMBER($maxAllowedCharacters, useGrouping: "false") } حرف
        [two] { NUMBER($totalCharacters, useGrouping: "false") }/{ NUMBER($maxAllowedCharacters, useGrouping: "false") } حرفان
        [few] { NUMBER($totalCharacters, useGrouping: "false") }/{ NUMBER($maxAllowedCharacters, useGrouping: "false") } أحرف
        [many] { NUMBER($totalCharacters, useGrouping: "false") }/{ NUMBER($maxAllowedCharacters, useGrouping: "false") } حرفًا
       *[other] { NUMBER($totalCharacters, useGrouping: "false") }/{ NUMBER($maxAllowedCharacters, useGrouping: "false") } حرف
    }
tabbrowser-tab-label-tab-split-view-left = { $label }, عرض منقسم إلى اليسار
tabbrowser-tab-label-tab-split-view-right = { $label }, عرض منقسم إلى اليمين
tab-context-add-split-view =
    .label = أضف عرض منقسم
    .accesskey = ض
tab-context-open-in-split-view =
    .label = افتح في عرض منقسم
    .accesskey = م
tab-context-separate-split-view =
    .label = عرض مقسم منفصل
    .accesskey = ص
tab-context-reverse-split-view =
    .label = اعكس علامات التبويب
    .accesskey = ك
tab-context-badge-new = جديد
split-view-menuitem-separate-tabs =
    .label = علامات تبويب منفصلة
split-view-menuitem-reverse-tabs =
    .label = اعكس علامات التبويب
split-view-menuitem-close-both-tabs =
    .label = أغلق كلا علامات التبويب
