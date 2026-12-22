# Astrelle: tarayıcı penceresi. İngilizceden çevrildi.

## The sidebar, toolbar and menus

astrelle-frosted-glass = Buzlu cam
astrelle-compact-mode = Kompakt mod
astrelle-compact-mode-tooltip = Kompakt mod: fare kenara gelene kadar kenar çubuğunu gizle ({ $keys })
astrelle-compact-mode-item = Kompakt mod
astrelle-compact-mode-description = Fare pencerenin kenarına gelene kadar kenar çubuğunu gizle ({ $keys })
astrelle-manage-settings = Astrelle ayarlarını yönet
astrelle-new-private-window-tooltip = Yeni gizli pencere ({ $keys })
astrelle-settings-menu = Astrelle ayarları…
astrelle-settings = Astrelle ayarları
astrelle-split-view = Bölünmüş görünüm
astrelle-split-view-tooltip = Bölünmüş görünüm: dört sekmeye kadar yan yana göster ({ $keys })
astrelle-split-layout-side = İkisi yan yana
astrelle-split-layout-stacked = Biri diğerinin üstünde
astrelle-split-layout-three = Üçü yan yana
astrelle-split-layout-main-side = Bir büyük, yanında iki
astrelle-split-layout-main-top = Bir büyük, altında iki
astrelle-split-layout-grid = Dördü ızgarada
astrelle-split-separate = Sekmeleri ayır
astrelle-split-close = Sekmeleri kapat
astrelle-split-pane-move = Yer değiştirmek için başka bir sayfanın üzerine sürükleyin
astrelle-split-pane-layout = Düzenler
astrelle-split-pane-add = Sayfa ekle
astrelle-split-pane-close = Bu sayfayı kapat
astrelle-split-pane-resize = Sayfaları yeniden boyutlandır
astrelle-split-pane-search-label = Ara
astrelle-split-pane-search = Bu sayfada ara veya adres yaz
astrelle-split-take-out = Bu sayfayı bölünmüş görünümden çıkar
astrelle-split-take-out-left = Seçilecek: { $count } · İptal için Esc
astrelle-peek-open-in-tab = Sekmede aç
astrelle-peek-close = Kapat (Esc)

## Workspaces

astrelle-workspaces = Çalışma alanları
astrelle-workspace-new-title = Yeni çalışma alanı
astrelle-workspace-new-prompt = Yeni çalışma alanının adı:
astrelle-workspace-rename-title = Çalışma alanını yeniden adlandır
astrelle-workspace-rename-prompt = Yeni ad:
astrelle-workspace-delete-title = Çalışma alanını sil
# $name: the workspace; $tabs: how many tabs it has; $heir: where they go.
astrelle-workspace-delete-prompt =
    { $tabs ->
        [0] “{ $name }” silinsin mi? Taşınacak sekmesi yok.
       *[other] “{ $name }” silinsin mi? { $tabs } sekmesi “{ $heir }” alanına taşınacak.
    }
astrelle-workspace-button-title = { $name } (yeniden adlandırmak ya da silmek için sağ tıklayın)
astrelle-workspace-add-title = Yeni çalışma alanı: geçiş yapabileceğiniz ayrı bir sekme grubu, örneğin Ders ya da İş
astrelle-workspace-add = Yeni çalışma alanı
astrelle-workspace-rename = Yeniden adlandır…
astrelle-workspace-delete = Sil…
astrelle-move-to-workspace = Çalışma alanına taşı

## New Tab

astrelle-newtab-pin = Sabitle
astrelle-newtab-unpin = Sabitlemeyi kaldır

## Welcome and Settings

astrelle-addon-downloading = İndiriliyor ve açılıyor…
astrelle-protection-on = Koruma açık ✓
astrelle-protection-off = Koruma kapalı
astrelle-turning-on = Açılıyor…
astrelle-turning-off = Kapatılıyor…
astrelle-download-failed = İndirilemedi. Bağlantınızı kontrol edip yeniden deneyin.
astrelle-download-failed-skip = İndirilemedi. Bağlantınızı kontrol edip yeniden deneyin ya da şimdilik atlayın.
astrelle-welcome-done-both = Koruma ve Sip açık. Bunu istediğiniz zaman Astrelle ayarlarından değiştirebilirsiniz.
astrelle-welcome-done-protection = Koruma açık. Bunu istediğiniz zaman Astrelle ayarlarından değiştirebilirsiniz.
astrelle-welcome-done-sip = Sip açık. Bunu istediğiniz zaman Astrelle ayarlarından değiştirebilirsiniz.
astrelle-welcome-done-none = Korumayı ya da Sip’i istediğiniz zaman Astrelle ayarlarından açabilirsiniz.
astrelle-choose-wallpaper = Duvar kâğıdı seçin
astrelle-wallpaper-silk = İpek
astrelle-wallpaper-supernova = Süpernova
astrelle-wallpaper-calm = Sakin gökyüzü (eski)
astrelle-wallpaper-theme = Temanız
astrelle-wallpaper-desktop = Masaüstünüz
astrelle-choose-picture = Resim seçin…
astrelle-sip-used-saved = Sip saymaya buradan devam ediyor ✓
astrelle-sip-used-invalid = Operatörünüzün kullandığınızı söylediği miktarı GB olarak girin.

## Languages

# $language: a language's own name, e.g. العربية
astrelle-language-offer = Astrelle’in menüleri ve iletişim kutuları { $language } dilinde mevcut. İndirilsin mi (1 MB’tan az)?
astrelle-language-download = İndir
astrelle-language-not-now = Şimdi değil
astrelle-language-restart-to = { $language } diline geçişi tamamlamak için Astrelle’i yeniden başlatın.
astrelle-language-restart = Yeniden başlat
astrelle-language-failed = Dil indirilemedi. Bağlantınızı kontrol edin, sonra Astrelle ayarlarından yeniden seçin.
astrelle-language-system = Sisteminizle aynı ({ $language })
astrelle-language-downloading = İndiriliyor…
astrelle-language-restart-needed = Bu dilde görmek için Astrelle’i yeniden başlatın.
astrelle-media-play = Oynat
astrelle-media-pause = Duraklat
astrelle-media-previous = Önceki
astrelle-media-next = Sonraki
astrelle-media-mute = Sesi kapat
astrelle-media-unmute = Sesi aç
astrelle-media-close = Duraklat ve kapat
astrelle-media-go-to-tab = { $title } çalan sekmeye git
astrelle-media-restart = Başa dön
astrelle-media-skip-to-end = Sona atla (site bir sonrakini çalıyorsa ona geçer)

## Updates (scripts/updates.mjs)

astrelle-update-ready = Astrelle’ın yeni bir sürümü çıktı, en son düzeltmelerle birlikte.
astrelle-update-now = Güncelle
astrelle-update-download = İndir
astrelle-update-updating = Astrelle güncelleniyor… Gezinmeye devam edebilirsiniz.
astrelle-update-restart-to = Astrelle güncellendi. Tamamlamak için yeniden başlatın.
astrelle-update-failed = Astrelle güncellenemedi. Bağlantınızı kontrol edin; yarın yeniden önerilecek.

## Mistyped site endings (scripts/site-endings.mjs)

astrelle-site-ending-went = { $fixed } açıldı: { $typed } diye bir site yok.
astrelle-site-ending-go-typed = { $typed } adresine git

## The command list (scripts/command-palette.mjs, Ctrl+Alt+K or F2) and its commands
## (scripts/commands.mjs). A command's .keywords are more words a search finds it by (not shown).

astrelle-commands = Komutlar
astrelle-commands-menu = Komutlar…
astrelle-commands-search = Komut ara
astrelle-commands-none = Eşleşen komut yok
astrelle-command-palette = Komut listesi: her komut ve kısayolu
astrelle-command-compact-mode = Kompakt modu aç veya kapat
astrelle-command-split-view = Bölünmüş görünümü aç veya kapat
astrelle-command-split-layouts = Bölünmüş görünüm düzenleri
astrelle-command-workspace-next = Sonraki çalışma alanı
astrelle-command-workspace-previous = Önceki çalışma alanı
astrelle-command-workspace-move-next = Sekmeyi sonraki çalışma alanına taşı
astrelle-command-workspace-move-previous = Sekmeyi önceki çalışma alanına taşı
astrelle-command-layout = Kenar çubuğu veya üst çubuk
    .keywords = düzen sekmeler dikey yatay
astrelle-command-frosted-glass = Buzlu camı aç veya kapat
    .keywords = liquid görünüm stil
# $name: a colour theme, e.g. Ocean
astrelle-command-theme = Renk teması: { $name }
    .keywords = renk palet
astrelle-command-veil = Veil ayarları
    .keywords = koruma engelleme reklam izleyici
astrelle-command-data-saver = Veri tasarrufu ayarları
    .keywords = Sip bütçe kota
astrelle-command-welcome = Karşılama turu
    .keywords = başlangıç kurulum
astrelle-command-new-tab = Yeni sekme
astrelle-command-new-window = Yeni pencere
astrelle-command-private-window = Yeni gizli pencere
    .keywords = özel gizli
astrelle-command-reopen-tab = Kapatılan sekmeyi yeniden aç
    .keywords = geri al geri yükle
astrelle-command-close-tab = Sekmeyi kapat
astrelle-command-reload = Sayfayı yenile
    .keywords = tazele
astrelle-command-history = Geçmiş
    .keywords = ziyaret edilenler
astrelle-command-bookmarks = Yer imleri
    .keywords = favoriler kaydedilenler
astrelle-command-bookmark-page = Bu sayfayı yer imlerine ekle
    .keywords = kaydet yıldız
astrelle-command-downloads = İndirmeler
astrelle-command-find = Sayfada bul
    .keywords = ara
astrelle-command-print = Yazdır
    .keywords = kağıt PDF
astrelle-command-zoom-in = Yakınlaştır
    .keywords = büyüt
astrelle-command-zoom-out = Uzaklaştır
    .keywords = küçült
astrelle-command-zoom-reset = Yakınlaştırmayı sıfırla
    .keywords = gerçek boyut
astrelle-command-full-screen = Tam ekran
    .keywords = büyüt
astrelle-command-reader-view = Okuyucu görünümü
    .keywords = oku makale
astrelle-command-screenshot = Ekran görüntüsü
    .keywords = yakala resim
astrelle-command-add-ons = Eklentiler
    .keywords = uzantılar temalar
astrelle-command-clear-history = Yakın geçmişi temizle
    .keywords = sil çerezler önbellek
astrelle-command-advanced-settings = Gelişmiş ayarlar
    .keywords = Firefox tercihler seçenekler
astrelle-media-position = Konum (değiştirmek için tıklayın veya sürükleyin)

## Veil in the address bar's panel (scripts/veil-panel.mjs)
astrelle-veil = Veil
astrelle-veil-on-guard = Veil nöbette
astrelle-veil-blocked =
    { $count ->
        [0] Bu sayfada şimdilik engellenecek bir şey yok.
        [1] Veil bu sayfada bir reklam veya izleyici engelledi.
       *[other] Veil bu sayfada { $count } reklam ve izleyici engelledi.
    }
astrelle-veil-paused = Veil bu sitede duraklatıldı.
astrelle-veil-site = Bu sitede Veil
astrelle-veil-off = Veil kapalı
astrelle-veil-off-description = Tüm sitelerde reklamları ve izleyicileri engellemek için açın.
astrelle-veil-turn-on = Veil’i aç

## Hiding items on a page (scripts/hide-items.mjs), recently closed tabs from the new-tab button
## (scripts/closed-tabs-menu.mjs), back to search results (scripts/commands.mjs)

astrelle-hide-item = Bunu gizle
astrelle-show-hidden = Bu sitede gizlediklerini göster
astrelle-no-closed-tabs = Yakın zamanda kapatılan sekme yok
astrelle-command-search-results = Arama sonuçlarına dön
    .keywords = arama sonuçlar geri google
# $keys: the shortcut
astrelle-clean-page = Dikkat dağıtanları kaldır ({ $keys })
astrelle-clean-page-undo = Kaldırılanları geri getir ({ $keys })
astrelle-command-clean-page = Bu sayfadan dikkat dağıtanları kaldır
    .keywords = temizle dikkat afiş açılır
