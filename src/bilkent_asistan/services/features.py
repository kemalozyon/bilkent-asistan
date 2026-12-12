"""Yetenek listesi: `bilkent features` ve `list_features` tool'u.

Tool listesi registry'den üretilir, elle tutulmaz. CLI komut listesi burada
sabittir; testler typer'da kayıtlı komutlarla birebir eşleştiğini doğrular.
"""

from __future__ import annotations

from collections.abc import Iterable
from typing import Any

# Komut → kısa açıklama. Yeni komut eklenince burası da güncellenir (test zorlar).
COMMANDS: dict[str, str] = {
    "init": "İlk kurulum sihirbazı: Moodle, mail, STARS, ilk sync, Claude'a kayıt, arka plan işi.",
    "setup": "Moodle token'ını bir kez alıp keychain'e kaydeder (şifre saklanmaz).",
    "doctor": "Kurulumu, Moodle ve STARS bağlantısını kontrol eder (--probe, --shapes, --roles, --people, --all-functions, --stars [--save-raw]).",
    "sync": "Moodle'ı ve kayıtlı oturum varsa STARS'ı okuyup lokal depoya yazar; --background arka plan işi içindir.",
    "week": "Bu haftanın özeti: teslimler, gecikenler, yeni notlar, duyurular, eklenenler.",
    "changes": "Sync'lerin yakaladığı değişiklikler: yeni ödev/duyuru, tarihi değişen, kaldırılan, girilen not (--all, --days, --course).",
    "brief": "Günlük özet: yaklaşan teslim ve sınavlar, gecikenler, görülmemiş değişiklikler, veri tazeliği (--model, --notify).",
    "course": "Bir dersin her şeyi: hoca/TA, notlar, yaklaşanlar, son eklenenler, gruplarım.",
    "people": "Katılımcılar: bir dersin listesi ya da ad/e-posta araması (--role kadro|öğrenci).",
    "person": "Tek kişinin profili; --refresh Moodle'dan şimdi tazeler.",
    "mail": "Okul maili (lokal kopya): son mailler, arama (--course, --days), --show ID tek mail; --important önemliler, --triage süz; --setup giriş. Salt okunur, göndermez.",
    "grades": "Notlar ders ders: Moodle not defteri esas, STARS notu yalnızca Moodle’da karşılığı yoksa; -g yalnızca notlananlar.",
    "draft": "Mail yanıtı taslağı: bilkent draft MAIL_ID NİYET; model yazar, lokal kaydedilir, --copy panoya. Göndermez.",
    "search": "Lokal depoda kelime araması: ödev, duyuru, dosya başlık/açıklamaları ve kişiler.",
    "features": "Bu listeyi gösterir.",
    "stars": "STARS: komutsuz özet (GPA, bugün/yarın dersler, sınavlar, devam); login, sync, status, logout, auto-login, install-browser.",
    "gpa": "STARS GPA/CGPA: genel durum (CGPA, standing, sınıf), dönem dönem GPA; --letters harf notları.",
    "exams": "STARS sınav takvimi: tarih, gerçek başlangıç, ayrılan blok, derslik; aynı gün sınav ve sınav öncesi teslim uyarısı.",
    "attendance": "Devam: STARS kayıtları + syllabus sınırları (ders/lab ayrı, saat ya da yüzde), kalan pay ve durum (ok/warning/critical/exceeded); ders verilirse oturum oturum.",
    "program": "STARS haftalık ders programı; gün verilirse (bugün, yarın, pazartesi …) yalnızca o gün.",
    "syllabus": "Birleşik syllabus (Moodle dosyası esas, STARS yedek): ağırlıklar, devam ve FZ puan kuralları, çelişkiler, haftalık konular; --open STARS sayfasını açar.",
    "grade": "Not hesabı: ağırlıklarla toplanan puan, hedef için kalanlardan/finalden gereken not, FZ durumu; --from-moodle Moodle syllabus'ını okur, --set elle not.",
    "calendar": "Takvim dosyası (.ics): ders programı, sınavlar, teslimler; sync'ten sonra kendiliğinden tazelenir.",
    "schedule": "Arka plan işlerini (sync ve sabah özeti; launchd, Görev Zamanlayıcı ya da systemd) kurar, kaldırır, durumunu gösterir.",
    "download": "Bir dosyayı, klasörü ya da ödev eklerini Moodle'dan indirir (~/Downloads/Bilkent/<ders>/).",
    "submit": "Ödeve dosya yükler; önce tam planı gösterip onay ister, gerekirse ayrıca 'gönder' onayı.",
    "model": "Model seçimi ve API key'leri: yerel Ollama ya da OpenAI, Gemini, Anthropic, OpenRouter (use, key, forget, status).",
    "ask": "Lokal veri üzerinde soru-cevap; model yerel (Ollama) ya da onaylı bir bulut sağlayıcı.",
    "mcp": "MCP sunucusu (stdio): Claude, Antigravity gibi istemciler lokal veriyi okur; `mcp install` istemciye kaydeder.",
}

DATA_SOURCES: list[dict[str, Any]] = [
    {"source": "Moodle", "status": "açık",
     "data": ["ödevler (açıklama, son tarih, teslim durumu)", "quizler", "duyurular",
              "dosya, klasör, bağlantı ve sayfalar", "not defteri (kalemler, ders toplamı, hoca yorumu)",
              "hoca ve asistanlar", "katılımcı listesi (ad, e-posta, rol, grup, profil alanları)",
              "katılımcı sayıları (rol başına)", "gruplarım",
              "syllabus dosyası: sync'te ayrıştırılır (ağırlıklar, devam ve FZ puan kuralları); kurallar için "
              "STARS'tan önce gelir, değişince syllabus_changed"]},
    {"source": "STARS", "status": "açık (elle ya da [stars] auto_login ile otomatik giriş; oturum 1 saatten kısa, "
                                   "arka plan yalnızca taze girişle okur)",
     "data": ["GPA, CGPA, standing, dönem dönem GPA ve harf notları", "sınav takvimi (gerçek başlangıç, derslik)",
              "not kayıtları", "devam kayıtları ve STARS devam oranı",
              "haftalık ders programı", "ders adları, şubeler, kredi/ECTS ve ders türü",
              "müfredat (ders ders durum, seçmeliler, kalan ders sayıları)",
              "danışman, ders yükü sınırları, AGPA/sıralama, burs, çekilme hakları",
              "syllabus (değerlendirme ağırlıkları, önkoşul, FZ kuralı, haftalık konular; Moodle syllabus'ı "
              "yoksa kurallar buradan)"]},
    {"source": "Okul maili", "status": "açık (IMAP, salt okunur; `bilkent mail --setup` ile)",
     "data": ["gelen kutusu: gönderen, alıcılar, konu, tarih, düz metin gövde, ek adları (ekler indirilmez)",
              "ders eşleştirmesi: konudaki/gövdedeki ders kodu, hoca adı, Moodle bildirim satırı",
              "süzme: kategori, önem, yanıt bekliyor, yapılacak iş (action_needed); kural + isteğe bağlı model",
              "hoca maillerinden görev ve ders/lab iptalleri (get_week, list_upcoming, get_schedule)",
              "yanıt taslakları (lokal; [mail] server_drafts=true ise sunucudaki Taslaklar klasörüne de)",
              "ilk sync son 30 gün, sonra yalnızca yeni mailler"]},
]

STARS_LOGIN_MANUAL = ("STARS'a araç kendisi giriş yapmaz ([stars] auto_login kapalı): giriş penceresinde şifre ve "
                      "kodu kullanıcı girer; okumalar yalnızca GET.")
STARS_LOGIN_AUTO = ("STARS otomatik girişi açık ([stars] auto_login): oturum bitince araç keychain'deki şifreyle ve okul "
                    "mailine gelen kodla kendisi giriş yapar (arka planda günde en çok bir kez; şifre reddedilirse "
                    "durur); okumalar yalnızca GET.")
STARS_LOGIN_UNKNOWN = "STARS girişi ayara bağlıdır ([stars] auto_login); okumalar yalnızca GET."

LIMITS = [
    "Moodle'a tek yazma: onaylı ödev teslimi (her seferinde tam plan + onay; foruma yazmaz, mesaj göndermez).",
    "Süreli ödevler buradan teslim edilmez (Moodle sayacını başlatmamak için).",
    "Not hesabı (`bilkent grade`) bizim hesabımızdır: syllabus ağırlıkları + tahminle eşleşen notlar (her eşleşmede güven ve gerekçe; elle: `--map`). Syllabus'ta harf tablosu varsa (ör. '70-74 B') hedefler harf olarak verilebilir ve varsayılan hedefler harf sınırlarıdır; yoksa hedefler yüzdedir. Sınır puanının hangi harfe dahil olduğu yazmıyorsa alt sınır dahil sayılır (boundary_rule).",
    "Moodle syllabus'ından ağırlık (`grade --from-moodle`): dosya Moodle'dan indirilir; model ayarlıysa metni model okur (uzak modelse metin oraya gider), yoksa kurallı ayrıştırıcı; kaydetmeden önce onay ister.",
    "Devam ve FZ kuralları birleşik syllabus'tan (Moodle > STARS): saat sınırı doğrudan, yüzde sınırı haftalık saat × syllabus'taki hafta sayısıyla (yoksa 14 varsayılır); ders ve lab ayrı. Lab devamı STARS'ta kayıtlı değilse kaçırılan saat bilinmez.",
    "Moodle'da tamamlanma takibi Bilkent derslerinde kapalı; bu yüzden gösterilmiyor.",
    "Okul maili okunurken hiçbir şey değişmez (okundu işareti dahil); mail gönderilmez, silinmez, taşınmaz. Tek yazma, açıkça açılırsa ([mail] server_drafts=true) taslağın Taslaklar klasörüne eklenmesidir; göndermek kullanıcının işidir.",
    "Doğrulama/giriş kodları mail önizlemesinde ve gövdesinde maskelenir.",
    "Bilkent Moodle'ında genel arama kapalı; search_local yalnızca senkronize edilmiş veride arar.",
]


def build_features(tools: Iterable[Any], live: set[str] | frozenset[str] = frozenset(), *,
                   stars_auto_login: bool | None = None) -> dict[str, Any]:
    """`tools`: bu istemcide çağrılabilen tool'lar (ad + açıklama taşıyan nesneler; registry ya da MCP listesi).

    `live`: Moodle'a canlı giden tool adları. Sınırlar metnindeki canlı tool listesi de buradan üretilir.
    """
    tools = list(tools)
    names = {t.name for t in tools}
    live_names = sorted(t.name for t in tools if t.name in live or getattr(t, "live", False))
    # Giriş metni gerçek ayardan (madde 11e): sabit "araç giriş yapmaz" cümlesi otomatik girişle çelişiyordu.
    login = {True: STARS_LOGIN_AUTO, False: STARS_LOGIN_MANUAL}.get(stars_auto_login, STARS_LOGIN_UNKNOWN)
    limits = [login, *LIMITS, "Moodle'a canlı giden tool'lar: " + (", ".join(live_names) or "yok")
              + "; geri kalan her şey lokal depodan."]
    if "submit_assignment" not in names:
        limits.append("Ödev teslimi bu istemcide yok (submit_assignment yalnızca terminalde `bilkent submit` / "
                      "`bilkent ask` ile, tam plan ve onayla).")
    return {
        "tools": [{"name": t.name, "description": t.description,
                   **({"live": "canlı (Moodle'a gider)"} if t.name in live_names else {})} for t in tools],
        "commands": [{"name": f"bilkent {k}", "description": v} for k, v in COMMANDS.items()],
        "data_sources": DATA_SOURCES,
        "limits": limits,
    }
