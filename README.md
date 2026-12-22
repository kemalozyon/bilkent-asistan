# Bilkent Asistan

Bilkent öğrencisinin kendi bilgisayarında çalışan, Moodle, STARS ve okul mailini tek yerde toplayan açık kaynak AI asistanı. Mimari ve kapsam için `docs/` altındaki notlara bakın.

## Kurulum

macOS, Windows ve Linux'ta çalışır. [uv](https://docs.astral.sh/uv/) kurulu olmalı.

```sh
uv tool install bilkent-asistan   # `bilkent` komutu kalıcı olarak kurulur
bilkent init                      # Moodle, mail, STARS, ilk sync, Claude/Antigravity'ye kayıt, arka plan işi
```

Başka yollar (GitHub Releases'ta):

- **Claude Desktop eklentisi** (`bilkent-asistan-X.Y.Z.mcpb`): Claude Desktop → Ayarlar → Extensions'a sürükle.
  Eklenti şifre sormaz; ilk kurulum için terminalde bir kez `uvx bilkent-asistan init` çalıştır.
- **Masaüstü uygulaması** (macOS `.dmg`, Windows `.msi`/`.exe`, Linux `.AppImage`/`.deb`): Python gerekmez.
  Hafta, not hesabı, GPA senaryosu ve değişiklikler; ilk açılışta Kurulum sekmesi Moodle, mail ve STARS'ı
  bağlar. Uygulama henüz imzasız olduğu için ilk açılışta işletim sistemi uyarır:
  - **macOS:** açmayı bir kez dene, sonra Sistem Ayarları → Gizlilik ve Güvenlik → "Yine de Aç".
    "Hasarlı" uyarısı çıkarsa: `xattr -dr com.apple.quarantine "/Applications/Bilkent Asistan.app"`
  - **Windows:** SmartScreen penceresinde "Ek bilgi" → "Yine de çalıştır".

Denemek için kurmadan da çalışır: `uvx bilkent-asistan init` (arka plan işi için `uv tool install` gerekir).
`init` her adımı sorar; adımlar tek tek de çalıştırılabilir (`bilkent setup`, `bilkent mcp install`,
`bilkent schedule install`).

## Kurulum (geliştirme)

```sh
uv sync
uv run bilkent setup     # Moodle token'ını bir kez alır, OS keychain'e yazar (şifre saklanmaz)
uv run bilkent doctor    # bağlantıyı ve izinli Moodle fonksiyonlarını gösterir
uv run bilkent sync      # Moodle'ı okuyup ~/.bilkent-asistan/data.db'ye yazar (model gerekmez)
uv run bilkent week      # bu hafta: teslimler, gecikenler, yeni notlar, duyurular, eklenenler
uv run bilkent changes   # son sync'lerin yakaladığı değişiklikler (yeni, tarihi değişen, kaldırılan, not)
uv run bilkent brief     # günlük özet: teslim/sınav, gecikenler, görülmemiş değişiklikler, tazelik
uv run bilkent course CTIS365            # bir dersin her şeyi: hoca/TA, notlar, yaklaşanlar, gruplarım
uv run bilkent people CTIS365 --role kadro   # katılımcılar (ders, --query ad/e-posta, --role kadro|öğrenci)
uv run bilkent person "ali" --refresh    # tek kişinin profili; --refresh Moodle'dan şimdi tazeler
uv run bilkent search "midterm"          # lokal arama: ödev/duyuru/dosya başlık ve açıklamaları, kişiler
uv run bilkent features  # neler yapılabildiği: komutlar, tool'lar, veri kaynakları, sınırlar
uv run bilkent ask "Bu hafta ne var?"   # lokal veri üzerinde soru-cevap (model gerekir)
uv run pytest
```

### Arka plan sync ve sabah özeti (macOS, Windows, Linux)

```sh
uv run bilkent schedule install   # launchd: iki iş kurar (aşağıda)
uv run bilkent schedule status    # yüklü mü, son sync ne zaman
uv run bilkent schedule uninstall
```

Kurulan iş platforma göre: macOS'ta launchd (`~/Library/LaunchAgents`), Windows'ta Görev Zamanlayıcı
(`\BilkentAsistan\` klasörü, yönetici yetkisi gerekmez, pencere açmamak için `pythonw` ile), Linux'ta systemd
kullanıcı zamanlayıcıları (`~/.config/systemd/user/`; systemd yoksa eklenecek crontab satırlarını söyler).
Bildirim macOS'ta Bildirim Merkezi, Windows'ta toast, Linux'ta `notify-send` ile gelir.

- **sync**: oturum açılınca ve her 120 dakikada bir `bilkent sync --background`. Önemli bir değişiklik
  (yeni ödev/quiz/duyuru, son tarihi değişen ya da kaldırılan teslim, girilen not) yakalanırsa tek
  bir macOS bildirimi gönderir. Sonuç `~/.bilkent-asistan/logs/sync.log`'a yazılır.
- **özet**: her gün 08:30'da `bilkent brief --notify`. Moodle verisi bir saatten eskiyse önce sessizce
  sync eder, özeti `~/.bilkent-asistan/briefs/<tarih>.txt`'ye yazar ve kısa bir bildirim gönderir.

Sync aynı anda tek çalışır (`~/.bilkent-asistan/sync.lock`). Ayarlar `config.toml`'da:

```toml
[sync]
interval_minutes = 120   # en az 30

[brief]
time = "08:30"           # yerel saat

[notify]
enabled = true           # false: bildirim yok (özet yine dosyaya yazılır)
```

### Değişiklikler ve özet

Her sync, bir önceki sync'e göre farkları `changes` tablosuna yazar (bir kaynağın ilk sync'i
"baseline"dır, değişiklik sayılmaz). `bilkent changes` ve `bilkent brief` terminalde gösterdiklerini
"görüldü" işaretler; bir sonraki seferde yalnızca yenileri çıkar (`changes --all` hepsini gösterir).
Özetin sırası: bugünkü dersler, sınavlar, açıklanan notlar, devam, GPA/CGPA, sonra Moodle teslimleri ve
diğer değişiklikler. Özet varsayılan olarak koddan, sabit şablonla basılır; `bilkent brief --model` ayarlı modele yeniden
yazdırır, model hata verirse şablon basılır.

### STARS oturumu

STARS'ın API'si yok ve her girişte doğrulama kodu istiyor; bu yüzden giriş her zaman elle yapılır:

```sh
uv run bilkent stars login           # görünür Chrome açılır; şifre ve kodu sen girersin
uv run bilkent stars status --check  # oturum ne zaman açıldı, çerezler ne zaman bitiyor, hâlâ geçerli mi
uv run bilkent stars logout          # kayıtlı oturum dosyasını siler
uv run bilkent doctor --stars        # izinli STARS sayfalarını birer kez okur (içerik basmaz)
uv run bilkent stars                 # özet: GPA/CGPA, bugün ve yarın dersler, yaklaşan sınavlar, devam
uv run bilkent stars sync            # GPA, sınav, not, devam ve programı okur (oturum yoksa giriş önerir)
uv run bilkent gpa [--letters]       # CGPA, standing, dönem dönem GPA; --letters harf notları
uv run bilkent exams                 # yaklaşan sınavlar: gerçek başlangıç, blok, derslik (--all geçmiş de)
uv run bilkent attendance [CTIS359]  # STARS devam oranı ve kaçırılan saat; ders verilirse oturum oturum
uv run bilkent program [yarın]       # haftalık ders programı ya da tek gün
```

STARS girişi kurulu Chrome'u açar (Windows'ta Chrome yoksa Edge). İkisi de yoksa
`bilkent stars install-browser` Playwright'ın Chromium'unu bir kez indirir.

STARS oturumu bir saatten kısa sürer (2026-11-11'de ölçüldü). `bilkent sync` STARS'ı yalnızca son
girişten bu yana `[stars] session_minutes` (varsayılan 40) dakika geçmediyse okur; geçtiyse STARS'a
istek bile atmaz. Giriş 2FA ister (kod önce SMS'le gelir, mail seçilebilir). STARS verisi 3 günden
eskiyse günde bir "STARS girişi gerekli" bildirimi gelir. Oturumu canlı tutmak için istek atılmaz.

#### Otomatik giriş (isteğe bağlı, varsayılan kapalı)

```sh
uv run bilkent stars auto-login enable   # açık onay; STARS ve mail şifresi keychain'e
uv run bilkent stars login --auto        # şimdi dene
uv run bilkent stars auto-login disable  # kapatır, şifreleri siler
```

Açıksa araç görünmez bir tarayıcıda Keycloak formunu doldurur; STARS kodu önce SMS'le gönderdiği için
"Try Another Way" ile e-postayı seçer ve kodu Bilkent mailinden salt okunur olarak (okundu işareti dahil
hiçbir şey değişmeden) okur; telefonuna yine de SMS gelebilir. Kod, sayfadaki referans koduyla birebir
eşleşen mailden alınır. Elle denemede
sınır yok, arka planda günde 1; başarısız deneme kendiliğinden tekrarlanmaz, STARS şifreyi reddederse
şifre `auto-login enable` ile yeniden girilene kadar durur. Şifre ve kod modele, log'a ya da ekrana gitmez.

Oturum `~/.bilkent-asistan/stars/state.json`'da (yalnızca sen okuyabilirsin) tutulur; sayfalar
tarayıcısız, yalnızca GET ile okunur. Okunabilen sayfalar `connectors/stars_client.py`'deki
`STARS_READ_PATHS` listesidir. Hiçbir form gönderilmez.

### Okul maili (M3, salt okunur)

```sh
uv run bilkent mail --setup                  # mail adresi + şifre; giriş sınanır, şifre keychain'e
uv run bilkent sync                          # Moodle, STARS ve mail (ilk sefer son 30 gün, sonra yalnızca yeniler)
uv run bilkent mail [kelime] [-c CTIS365] [--days 30]   # son mailler / arama
uv run bilkent mail --show 12                # tek mailin tamamı
uv run bilkent mail --important             # önemli / yanıt bekleyen mailler (süzme)
uv run bilkent mail --triage                # kuralın karar veremediklerini modele sınıflandırt
uv run bilkent gpa --if A [--set CTIS365=B+]   # senaryo: bu dönem bu harfler → dönem GPA'sı ve CGPA
uv run bilkent gpa --if A --remaining          # kalan müfredat da A → mezuniyetteki CGPA
uv run bilkent grades [CTIS365] [-g]            # notlar ders ders (Moodle esas; STARS yalnızca Moodle'da yoksa)
uv run bilkent draft 359 "cuma gelemem, telafi sor" --copy   # yanıt taslağı; GÖNDERMEZ, panoya kopyalar
```

`mail.bilkent.edu.tr` IMAP'i salt okunur açılır (`EXAMINE`, `BODY.PEEK`): okundu işareti bile değişmez;
mail gönderilmez, silinmez, taşınmaz. Gövde düz metin olarak saklanır, ekler indirilmez (yalnızca adları).
`ask` ve MCP'de `search_mail` / `read_mail` tool'ları var; mail içeriği modele dış içerik
(`untrusted_*`) olarak verilir. Süzme `bilkent mail --important` / `--triage` ile, yanıt taslağı `bilkent draft` ile
(göndermez; `[mail] server_drafts = true` ise Taslaklar klasörüne de yazar).

### Moodle'dan ne okunuyor

Ödevler, quizler, duyurular, ders dosyaları, not defteri (kalemler, ders toplamı, hoca yorumu),
derslerin tam katılımcı listesi (ad, e-posta, şehir, rol, grup, profil alanları, diğer dersleri;
günde bir tazelenir) ve öğrencinin kendi grupları. Bu, Moodle'ın öğrenciye zaten gösterdiği
"Katılımcılar" bilgisidir; alınan alanlar `connectors/moodle_people.py`'deki `ROSTER_FIELDS`
listesidir (`bilkent doctor --people` alanların yalnızca şeklini, değersiz gösterir). Yalnızca okuma:
çağrılabilen Moodle fonksiyonları `connectors/moodle_functions.py`'deki sabit listededir.

`ask` içindeki tek canlı Moodle çağrısı `refresh_person`'dır (mimari kural 2a): roster'daki tek bir
kişinin profilini ve çevrimiçi durumunu 2 istekle tazeler, çalışma başına en çok 3 kişi.
Bilkent Moodle'ında genel arama (`core_search`) kapalı olduğu için `search` lokal depoda arar.

### MCP (Claude, Antigravity vb.)

`bilkent mcp` lokal veriyi MCP sunucusu olarak (stdio) açar: tüm okuma tool'ları, Moodle syllabus dosyasının metni (`get_syllabus_text`) ve onaylı iki lokal kayıt (`save_grade_weights`, `set_grade_score`). Her kayıttan önce istemci sana onay sorar; onay soramayan istemcide hiçbir şey yazılmaz. Ödev teslimi, STARS girişi ve mesaj gönderme yok.

İstemciye kaydetmek:

```sh
bilkent mcp install                        # Claude Desktop (macOS, Windows, Linux ayar dosyası)
bilkent mcp install --client antigravity   # Antigravity (~/.gemini/config/mcp_config.json)
bilkent mcp install --client claude-code   # Claude Code (`claude mcp add --scope user ...`)
bilkent mcp uninstall [--client ...]
```

`mcp install` ayar dosyasına yalnızca `mcpServers.bilkent-asistan` kaydını yazar, önce ne yazacağını gösterip
onay ister, eski dosyayı `.bak` olarak saklar. Komut mutlak yoldur; `uvx` ile çalışıyorsan kayıt `uvx bilkent-asistan mcp`
olur. Sonra istemciyi yeniden başlat (ya da Antigravity'de yeni konuşma aç). Not: istemcinin gördüğü veri (notlar, syllabus) o istemcinin modeline gider.

### Paketleri derlemek (geliştirici)

```sh
cd ui && npm ci && npm run build && cd ..        # MCP Apps görünümleri → src/bilkent_asistan/ui_dist/
uv build                                          # PyPI wheel/sdist → dist/
uv run python scripts/build_mcpb.py --skip-ui     # Claude Desktop eklentisi → dist/*.mcpb
uv run python scripts/build_sidecar.py            # masaüstü için Python çekirdeği (PyInstaller)
cd ui && npx tauri build                          # masaüstü uygulaması → ui/src-tauri/target/release/bundle/
```

`vX.Y.Z` etiketi atılınca `.github/workflows/release.yml` hepsini üç platformda üretir, PyPI'a yükler ve
taslak bir GitHub Release açar.

### Model denemesi

```sh
uv run python scripts/model_trial.py --model bonsai-2:latest
```

12 sabit soruyu `ask` ile aynı yoldan sorar; tool seçimi, adım ve süre tablosunu basar, tam cevapları
`~/.bilkent-asistan/model-trial-*.md` dosyasına (yalnızca kullanıcı okuyabilir) yazar.

### Model seçimi (`ask` için)

```sh
uv run bilkent model use ollama --model qwen3:8b   # yerel: veri bilgisayardan çıkmaz
uv run bilkent model use gemini     # API key'i yapıştır, listeden model seç, onayla
uv run bilkent model use openai     # ya da anthropic, openrouter
uv run bilkent model status         # etkin sağlayıcı/model, hangi key'ler kayıtlı (key gösterilmez)
uv run bilkent model key gemini     # key'i değiştir (önce sağlayıcıya doğrulatılır)
uv run bilkent model forget gemini  # key'i keychain'den sil
```

Key'ler OS keychain'de, sağlayıcı başına ayrı durur; `config.toml`'a yazılmaz. Bulut sağlayıcı
seçilince `ask` sorduğun soruyu ve modelin okuduğu Moodle verisini o sağlayıcıya gönderir; `model use`
bunu söyler ve onay vermeden (varsayılan hayır) hiçbir şey kaydetmez. Onay verilirse
`~/.bilkent-asistan/config.toml` şöyle olur:

```toml
[llm]
provider = "gemini"          # ollama (varsayılan), openai, gemini, anthropic, openrouter
model = "gemini-3.8-flash"
allow_remote = true          # uzak sunucu ve Ollama bulut modelleri (:cloud) için açık onay
# base_url = "..."           # verilirse sağlayıcının adresi yerine bu kullanılır (OpenAI uyumlu her sunucu)
# timeout = 120
```

`model use` yalnızca `[llm]` içindeki `provider`, `model`, `allow_remote` ve `base_url` satırlarını
yeniler; diğer ayarlar ve yorumlar kalır.

Veriler `~/.bilkent-asistan/` altında tutulur (`BILKENT_ASISTAN_HOME` ile değiştirilebilir).

## Lisans

[MIT](LICENSE) © 2026 Kemal Özyön. Bağımsız bir öğrenci projesidir; Bilkent Üniversitesi ile resmi bir bağı yoktur.
"Bilkent", "Moodle" ve "STARS" ilgili sahiplerinin adlarıdır.

Paketlerle gelen üçüncü taraf yazılımların lisansları derlemede toplanır ve `THIRD_PARTY_LICENSES.txt` olarak
paketin içine konur (masaüstü uygulamasında kaynak klasöründe; macOS'ta `Contents/Resources/`).
