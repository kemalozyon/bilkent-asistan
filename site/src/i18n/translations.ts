// v6 copy: Aeruk architectural obsidian monograph adapted for Bilkent Asistan.
// Every product fact, tool name, command, and file path comes directly from the repository
// (README.md, CHANGELOG.md, src/bilkent_asistan/interfaces/mcp_server.py, ui/src/views/*).
// Sample course records are fictional demo examples, never a real student's data.
// Hard rule: zero em dashes anywhere in visible text.

export type Lang = "tr" | "en";

export interface SyncSignal {
  id: string;
  src: "moodle" | "stars" | "mail";
  from: string;
  raw: string;
  rule: string;
  kind: "keep" | "cross" | "drop";
}

export interface SyncRow {
  id: string;
  when: string;
  tag: string;
  tone: "warn" | "danger" | "info" | "ok";
  title: string;
  proof: string;
  struck?: boolean;
}

export interface ShowcaseItem {
  id: string;
  num: string;
  title: string;
  summary: string;
  tags: string[];
  img: string;
  alt: string;
  layout: "featured-right" | "featured-left" | "pair-left" | "pair-right";
}

const tr = {
  meta: {
    title: "Bilkent Asistan: Moodle, STARS ve okul mailini bilgisayarında birleştiren açık kaynak asistan",
    description:
      "Bilkent öğrencileri için Moodle, STARS ve okul mailini kendi bilgisayarında salt okunur birleştiren, değişiklikleri yakalayan, not ve FZ hesaplayan ücretsiz masaüstü uygulaması, 32 araçlı Claude MCP eklentisi ve CLI.",
    ogDescription:
      "Moodle, STARS ve Bilkent maili tek yerel uygulamada: haftalık akış, değişiklik takibi, syllabus destekli not ve FZ hesabı, Claude MCP ve 08:30 sabah özeti.",
  },
  skip: "İçeriğe geç",
  nav: {
    links: [
      ["Modüller", "#ozellikler"],
      ["Mimari", "#amac"],
      ["Canlı Sync", "#nasil"],
      ["Claude & CLI", "#arayuzler"],
      ["Kurulum", "#kurulum"],
    ] as [string, string][],
    story: ["Hikâye", "/hikaye/"] as [string, string],
    download: "Uygulamayı indir",
    menuOpen: "Menüyü aç",
    langSwitch: "EN",
    langSwitchAria: "Switch to English",
    railGithub: "GitHub deposu (yeni sekme)",
    railDownload: "Sürümleri indir",
  },
  hero: {
    h1Line1: "Moodle, STARS",
    h1Pre: "ve okul",
    h1Em: "mailin.",
    sub: "Bilkent öğrencileri için üç okul sistemini kendi bilgisayarında salt okunur birleştiren, 32 Claude MCP aracı ve 08:30 sabah özeti sunan ücretsiz açık kaynak masaüstü uygulaması.",
    ctaPrimary: "Uygulamayı indir",
    ctaSecondary: "Modülleri incele",
    noteSigned: "Uygulama henüz Apple imzalı değil: Mac'te ilk açılışta Sistem Ayarları → Gizlilik ve Güvenlik → “Yine de Aç”.",
    noteAgent: "Hiç uğraşmak istemiyor musun? Bu metni Claude'a ver, o kursun; sertifika uyarısıyla da uğraşmazsın.",
    promptCopy: "Kopyala",
    orbitAria: "3D B logosunu döndür: sürükle veya ok tuşlarını kullan. Sıfırlamak için Enter.",
    orbitHint: "3D modeli döndürmek için sürükle",
    marqueeLabel: "Bağlanan sistemler ve bileşenler",
    marquee: [
      { label: "Bilkent Moodle", icon: "moodle" as const },
      { label: "STARS", glyph: "graduation-cap" as const },
      { label: "Bilkent Mail (IMAP)", glyph: "mail" as const },
      { label: "SQLite FTS5", glyph: "database" as const },
      { label: "Claude MCP · 32 Araç", icon: "claude" as const },
      { label: "Ollama Yerel AI", icon: "ollama" as const },
      { label: "macOS · Windows · Linux", glyph: "laptop" as const },
    ],
    chapters: [
      {
        id: "idea",
        line1: "Üç kopuk",
        em: "sistem.",
        body: "Moodle ödevleri ders ders dağılır, STARS oturumu 40 dakikada düşer, ders iptali mailleri kulüp bültenlerinin altında kaybolur.",
      },
      {
        id: "identity",
        line1: "Tek yerel",
        em: "çekirdek.",
        body: "Hiçbir dış sunucu ya da üyelik yok. İki saatte bir sessizce salt okunur senkronize eder, farkı çıkarır ve yalnızca ~/.bilkent-asistan/data.db içine yazar.",
      },
      {
        id: "experience",
        line1: "Aynı veriye",
        em: "üç kapı.",
        body: "Masaüstü uygulamasından, 32 araçlı Claude Desktop eklentisinden veya Ollama destekli terminal CLI üzerinden aynı yerel veri tabanını kullan.",
      },
      {
        id: "outro",
        line1: "Her sabah 08:30,",
        em: "günün hazır.",
        body: "Bilkent Asistan masaüstü uygulamasının gerçek ekranları aşağıda.",
      },
    ],
  },
  showcase: {
    h2Line1: "Uygulama",
    h2Em: "ekranları",
    eyebrow: "MASAÜSTÜ UYGULAMASI / 01 - 06",
    cta: "Kuruluma geç",
    items: [
      {
        id: "today",
        num: "01",
        title: "Bugün ve Hafta Zaman Çizelgesi",
        summary: "48 saat içindeki teslimler, üstü çizili mail iptalleri, Spare Hour blokları ve devamsızlık uyarıları tek ekranda.",
        tags: ["MOODLE", "STARS", "MAIL", "08:30 ÖZET"],
        img: "/media/ui-today.jpg",
        alt: "Bilkent Asistan Bugün ekranı: 48 saatte 1 teslim, ECON 102 Midterm geri sayımı, maille iptal edilen CS 202 dersinin üstü çizili programı ve devamsızlık uyarısı",
        layout: "featured-right",
      },
      {
        id: "changes",
        num: "02",
        title: "Değişiklikler ve Fark Motoru",
        summary: "Ertelenen ödev tarihlerini eski-yeni yan yana gösterir; STARS ve Moodle çift notlarını tek olayda birleştirir.",
        tags: ["SNAPSHOT DIFF", "BİLDİRİM"],
        img: "/media/ui-changes.jpg",
        alt: "Değişiklikler ekranı: ECON 102 dönem projesi tarih değişikliği, MATH 225 Quiz 2 notu, yeni Lab 6 föyü ve devamsızlık kaydı",
        layout: "pair-left",
      },
      {
        id: "grade",
        num: "03",
        title: "Syllabus Destekli Not Hesabı",
        summary: "PDF veya DOCX syllabus ağırlıklarını ve harf tablosunu okuyup hedef not için finalden kaç gerektiğini hesaplar.",
        tags: ["PDF SYLLABUS", "NOT HESABI"],
        img: "/media/ui-grade.jpg",
        alt: "Not hesabı ekranı: ECON 102 için kazanılan puan 46.3, ortalama 77.2 ve 70 hedefi için finalden 59.3 gerektiği tablosu",
        layout: "pair-right",
      },
      {
        id: "attendance",
        num: "04",
        title: "Devamsızlık ve FZ Sınırı Kalkanı",
        summary: "STARS yoklama saatlerini syllabus FZ kural ağacıyla (Ders VE/VEYA Lab) birleştirir; kalan hakkı tek ondalıkla gösterir.",
        tags: ["STARS YOKLAMA", "FZ KALKANI"],
        img: "/media/ui-attendance.jpg",
        alt: "Devamsızlık ekranı: CS 202 labında 8 saatin 5'i kaçırıldı, 3 saat daha kaçırabilirsin uyarısı",
        layout: "featured-left",
      },
      {
        id: "exams",
        num: "05",
        title: "Sınav Takvimi ve Mail Teyitli Salonlar",
        summary: "Önümüzdeki 60 günün Midterm, Quiz ve Final salonlarını toplar; hoca mailiyle doğrulananları 'mail ✓' ile işaretler.",
        tags: ["60 GÜN", "MAIL ✓"],
        img: "/media/ui-exams.jpg",
        alt: "Sınavlar ekranı: ECON 102 Midterm FF-B05 mail onaylı, MATH 225 Quiz 3 B-Z05 ve CS 202 Final EE-01",
        layout: "pair-left",
      },
      {
        id: "gpa",
        num: "06",
        title: "GPA ve Mezuniyet Simülatörü",
        summary: "STARS transkript kredilerinden dönem ortalamasını, yeni CGPA değerini ve kalan müfredat senaryolarını anında hesaplar.",
        tags: ["TRANSKRİPT", "CGPA"],
        img: "/media/ui-gpa.jpg",
        alt: "GPA senaryosu ekranı: 3.55 dönem GPA, 3.20 yeni CGPA ve ders ders harf seçicileri",
        layout: "pair-right",
      },
    ] as ShowcaseItem[],
    mailCard: {
      tag: "SALT OKUNUR IMAP",
      title: "Okul Maili Süzme ve Yerel Taslak",
      body: "mail.bilkent.edu.tr sunucusuna EXAMINE ve BODY.PEEK ile bağlanır: okunmamış maillerin bozulmaz. List-Id toplu bültenleri gizler, yanıt bekleyen hoca maillerini ayırır; asla mail göndermez.",
      rows: [
        { from: "Dr. Selin Kaya", course: "ECON 102", badge: "sınav bilgisi", subj: "Midterm Exam Room & Seating Plan (FF-B05)", date: "30 Kas" },
        { from: "Mert Demir (TA)", course: "CS 202", badge: "yanıt bekliyor", subj: "Project Group Confirmation Before Friday", date: "30 Kas" },
        { from: "STARS Bilgi Sistemi", course: "STARS", badge: "sistem", subj: "Attendance Record Updated for CS 202", date: "29 Kas" },
      ],
    },
    searchCard: {
      tag: "SQLITE FTS5 + OCR",
      title: "Lokal Tam Metin Arama ve Ders Rehberi",
      body: "Bilkent Moodle'da genel arama kapalıdır. İndirilen tüm duyuru, syllabus PDF, mail ve öğretim kadrosu kayıtlarını Türkçe-İngilizce kök eşleşmesiyle SQLite FTS5 üzerinde anında arar.",
      cmd: 'bilkent search "midterm"  ·  bilkent people CS202 --role kadro',
      hits: [
        { kind: "Syllabus", course: "ECON 102", title: "Midterm %30, Project %30, Final %40 (FZ: <20 ders saati)" },
        { kind: "Duyuru", course: "MATH 225", title: "Midterm Grading Rubric & Office Hours" },
        { kind: "Kadro", course: "CS 202", title: "Öğretim Üyesi + 3 Asistan (TA) · e-posta ve ofis bilgisi" },
      ],
    },
  },
  architecture: {
    eyebrow: "Yerel Mimari",
    h2Line1: "Üç okul sistemi,",
    h2Em: "tek yerel dosya.",
    lede: "Bilkent Asistan hiçbir aracı sunucu ya da hesap istemez. Üç kaynaktan yalnızca okuma izniyle veri çeker, deterministik kurallarla çapraz doğrular ve tüm veriyi bilgisayarındaki ~/.bilkent-asistan/data.db dosyasında tutar.",
    cols: [
      {
        num: "01",
        title: "Salt okunur kaynaklar",
        body: "Moodle ödev, föy, not ve syllabusları; STARS ders programı, sınav, GPA ve yoklaması; IMAP EXAMINE/BODY.PEEK ile okul maili. Hiçbir form göndermez, mail atmaz, okundu işaretini değiştirmez.",
      },
      {
        num: "02",
        title: "~/.bilkent-asistan/data.db",
        body: "Snapshot fark motoru, syllabus ağırlık ve FZ ağacı çözücü, 2 saatlik arka plan senkronizasyonu, 08:30 yapay zekâsız sabah özeti ve SQLite FTS5 arama tamamen bilgisayarında çalışır.",
      },
      {
        num: "03",
        title: "Aynı veriye üç kapı",
        body: "Kurulum sihirbazlı masaüstü uygulaması (macOS, Windows, Linux), 32 araçlı Claude Desktop & Code MCP sunucusu ve Ollama destekli 25+ komutlu terminal CLI.",
      },
    ],
  },
  approach: {
    eyebrow: "Canlı Senkronizasyon",
    h2Line1: "Nasıl çalışır.",
    h2Em: "Adım adım sync.",
    intro: "Üç kaynaktan gelen 6 ham kayıt her senkronizasyonda süzülür, çapraz doğrulanır ve yapay zekâya gerek kalmadan bugünkü planına dönüşür.",
    cta: "Claude ve CLI araçlarına geç",
    tabs: [
      {
        num: "01",
        labelPre: "Ham kayıtları",
        labelEm: "oku",
        desc: "Moodle teslimleri, STARS ders blokları, yoklama saatleri ve IMAP üzerinden gelen hoca mailleri tek turda salt okunur toplanır.",
      },
      {
        num: "02",
        labelPre: "Ayıkla ve",
        labelEm: "eşleştir",
        desc: "List-Id kulüp bültenleri ve Moodle-STARS çift notları (stars_shadowed) elenir. Asistanın ders iptali STARS bloğuna, salon maili sınava bağlanır.",
      },
      {
        num: "03",
        labelPre: "Günü ve",
        labelEm: "özeti kur",
        desc: "Yalnızca aksiyon gerektiren 4 satır Bugün ekranına yerleşir; her sabah 08:30'da sabit şablonlu sabah özeti bildirimi üretilir.",
      },
    ],
    stageHeader: [
      "Moodle + STARS + Mail · 6 ham kayıt",
      "Çapraz doğrulama · 2 gürültü elendi, 2 eşleşme",
      "Birleşik Bugün Ekranı · Salı, 1 Aralık",
    ],
    signals: [
      { id: "s1", src: "moodle", from: "Moodle · CS 202", raw: "Homework 3 son teslim: bugün 23:59 (teslim edilmedi)", rule: "48 saat içinde -> Yapılacaklar", kind: "keep" },
      { id: "s2", src: "mail", from: "Mail · CS 202 Asistanı", raw: "\"Bugünkü 13:30 dersi iptal, cuma lab saati değişmedi.\"", rule: "STARS 13:30 ile eşleşti -> İptal", kind: "cross" },
      { id: "s3", src: "stars", from: "STARS + Mail · ECON 102", raw: "Midterm: Per 18:30 · Hoca maili: Salon FF-B05", rule: "Tarih ve salon doğrulandı (mail ✓)", kind: "cross" },
      { id: "s4", src: "stars", from: "STARS Yoklama + Syllabus", raw: "CS 202 Lab: 5 saat kaçırıldı · FZ sınırı: 8 saat", rule: "FZ kuralı -> 3.0 saat hak kaldı", kind: "keep" },
      { id: "s5", src: "stars", from: "STARS Not · MATH 225", raw: "Quiz 2: 82 / 100 (Moodle defterinde zaten var)", rule: "Çift kayıt (stars_shadowed) -> Elendi", kind: "drop" },
      { id: "s6", src: "mail", from: "Mail · Topluluk Listesi", raw: "List-Id: Haftalık kampüs etkinlik bülteni...", rule: "Toplu liste -> Gündeme alınmaz", kind: "drop" },
    ] as SyncSignal[],
    rows: [
      { id: "r1", when: "13:30", tag: "İptal (mail)", tone: "danger", title: "CS 202 Dersi · EE-01", proof: "Asistan mailiyle eşleşti", struck: true },
      { id: "r2", when: "23:59", tag: "Teslim", tone: "ok", title: "CS 202 Homework 3", proof: "15 saat kaldı · Moodle" },
      { id: "r3", when: "Per 18:30", tag: "Midterm", tone: "warn", title: "ECON 102 · Salon FF-B05", proof: "2 gün kaldı · mail ✓" },
      { id: "r4", when: "Lab FZ", tag: "Dikkat", tone: "info", title: "CS 202 Lab Devamsızlık", proof: "5 / 8 sa · 3.0 saat hak kaldı" },
    ] as SyncRow[],
    briefTitle: "08:30 Sabah Özeti · Deterministik şablon",
    briefBody: "Günaydın. Bugün 10:30 MATH 225 var (13:30 CS 202 maille iptal). Bu gece 23:59 CS 202 Homework 3 teslimi. Perşembe 18:30 ECON 102 Midterm (FF-B05).",
  },
  interfaces: {
    eyebrow: "04 / CLAUDE MCP VE TERMİNAL CLI",
    h2Line1: "Masaüstü dışında,",
    h2Em: "Claude ve terminal.",
    lede: "Bilkent Asistan tam kapsamlı yerel bir MCP sunucusu ve komut satırı aracıyla gelir. İzin sınırları kod düzeyinde kilitlidir.",
    stats: [
      { n: "29", t: "Okuma ve hesaplama aracı", d: "Hafta, değişiklik, syllabus, not, GPA, yoklama, mail, kişiler ve FTS5 arama." },
      { n: "4", t: "Claude içi interaktif görünüm", d: "MCP Apps ile Hafta, Not Hesabı, GPA ve Değişiklikler kartları sohbette açılır." },
      { n: "3", t: "Onaylı yerel kayıt aracı", d: "Not ağırlığı, puan ve eşleştirme yalnızca onay penceresinden sonra data.db'ye yazılır." },
      { n: "0", t: "Ödev teslimi veya mail gönderimi", d: "Claude üzerinden ödev yükleme ya da e-posta gönderme aracı bulunmaz." },
    ],
    chatLabel: "Claude Desktop içinde Bilkent Asistan MCP konuşması ve kayıt öncesi onay penceresi",
    chat: {
      q1: "ECON 102'de 70 ortalama için finalden kaç almam lazım?",
      calls: ["get_syllabus", "calc_needed_grade"],
      a1: "70 ortalamayı tutturmak için finalden en az <b>59.3</b> alman gerekiyor. Syllabus ağırlıkları: Midterm %30, Proje %30, Final %40.",
      q2: "Bu ağırlıkları not hesabıma kaydet.",
      ask: {
        title: "Bilkent Asistan kayıt onayı istiyor",
        lines: ["ECON 102 · Midterm %30, Proje %30, Final %40", "Yalnızca bu bilgisayardaki data.db dosyasına yazılır"],
        deny: "Vazgeç",
        ok: "Onayla",
      },
    },
    cli: {
      title: "Terminal CLI ve Yerel / Bulut AI",
      sub: "25+ komutla terminalden sorgula; 'bilkent ask' için sağlayıcıyı kendin seç.",
      lines: [
        ["bilkent week", "Teslimler, dersler, iptaller ve yeni föyler"],
        ["bilkent brief", "Sabah 08:30 özeti (model gerekmez)"],
        ["bilkent gpa --if A-", "Dönem ve mezuniyet CGPA senaryosu"],
        ["bilkent people CS202", "Hoca, asistan ve katılımcı rehberi"],
        ["bilkent model use ollama", "%100 yerel model: veri bilgisayardan çıkmaz"],
        ['bilkent ask "Bu hafta ne var?"', "Seçtiğin modelle lokal veri üzerinde soru-cevap"],
      ] as [string, string][],
      providersLabel: "Desteklenen sağlayıcılar (anahtarlar OS Keychain'de saklanır):",
      providers: ["Ollama (Yerel)", "Gemini", "OpenAI", "Claude", "OpenRouter"],
    },
    allToolsSummary: "MCP sunucusundaki 32 aracın tam listesini göster",
    allTools:
      "Okuma & Hesaplama (29): get_week, list_upcoming, list_changes, mark_changes_seen, calc_needed_grade, project_gpa, get_attendance, get_exams, get_schedule, get_syllabus, get_syllabus_text, get_course_overview, list_course_updates, get_item, list_grades, list_recent_grades, get_academic_status, get_curriculum, search_mail, read_mail, create_draft, search_local, download_files, search_people, get_person, refresh_person, sync_status, list_features, sync · Onaylı Lokal Yazma (3): save_grade_weights, set_grade_score, set_grade_mapping.",
  },
  privacy: {
    eyebrow: "05 / GİZLİLİK VE GÜVENLİK",
    h2Line1: "Verin bilgisayarında",
    h2Em: "kalır.",
    statement: "Arada bize ait bir sunucu, bulut veri tabanı ya da telemetri yoktur. Tüm veriler yalnızca senin kullanıcı hesabının okuyabildiği ~/.bilkent-asistan/data.db dosyasında durur.",
    facts: [
      { k: "Moodle Token", v: "Moodle şifren diske yazılmaz; kurulumda yalnızca oturum anahtarı alınıp OS Keychain'e konur." },
      { k: "OS Keychain", v: "Okul maili şifren config.toml içine değil, macOS Keychain / Windows Credential Locker / Linux Secret Service içine kaydedilir." },
      { k: "Görünür STARS 2FA", v: "STARS şifreni ve SMS doğrulama kodunu kendi Chrome pencerene yazarsın; otomatik giriş varsayılan kapalıdır." },
      { k: "Sabit Salt-Okunur İzinler", v: "Mailde EXAMINE/BODY.PEEK, STARS'ta yalnızca GET (STARS_READ_PATHS), Moodle'da salt okuma çağrıları kilitlidir." },
      { k: "Sıfır Şifre İletimi", v: "Şifreler ve 2FA kodları hiçbir zaman log dosyasına, ekrana veya yapay zekâ modeline gönderilmez." },
    ],
    ossLabel: "AÇIK KAYNAK DOĞRULAMA",
    ossPlatform: "GitHub · MIT Lisansı",
    ossTitle: "Tüm bağlayıcıları ve izin listelerini kaynak kodda incele",
  },
  install: {
    eyebrow: "Kurulum",
    h2Line1: "Üç kurulum yolu,",
    h2Em: "hepsi ücretsiz.",
    lede: "Hepsi aynı ~/.bilkent-asistan/data.db dosyasını paylaşır. En kolay yol olarak aşağıdaki metni doğrudan yapay zekâ ajanına yapıştırıp MCP sunucusunu kurdurabilir, istersen masaüstü uygulamasını veya CLI'ı seçebilirsin.",
    mcp: {
      badge: "ÖNERİLEN · EN KOLAY KURULUM",
      t: "AI Agent & MCP Sunucusu",
      big: "Ajana yapıştır, kursun",
      sub: "Tek kurulum metnini kullandığın MCP uyumlu yapay zekâya yapıştır: kurulumu, bağlantıyı ve 32 aracı senin yerine ayarlasın.",
      clientsLabel: "MCP destekleyen istemcilerle doğrudan çalışır:",
      promptLabel: "Ajana yapıştırılacak kurulum metni",
      agentPrompt:
        'Bilkent Asistan MCP sunucusunu benim için kur ve bağla: uv kurulu değilse önce uv kur, sonra "uv tool install bilkent-asistan" komutunu çalıştır. Moodle/STARS/okul maili kurulumu için "bilkent init" komutunu kendi terminalimde çalıştırmamı söyle; şifrelerimi sohbette isteme. Ardından kullandığım bu istemciye stdio MCP sunucusunu ekle ("bilkent mcp install" ya da mcpServers ayarına "uvx bilkent-asistan mcp"). Kaynak depo: https://github.com/kemalozyon/bilkent-asistan',
      copyPromptCta: "Ajana yapıştırılacak komutu kopyala",
      items: [
        "Önerilen kullanım kolaylığı: terminal adımlarını ezberlemeden ajanına tek mesajla kurdur",
        "Kurulum sonrası Claude, Cursor, Windsurf, Codex, Gemini veya VS Code içinde 32 aracı doğrudan kullan",
        "Tüm kayıt araçları her seferinde senden açık onay ister; ödev teslimi veya mail gönderimi yoktur",
      ],
      jsonSummary: "Manuel kurulum için mcpServers JSON ayarını göster",
      mcpJson: `{
  "mcpServers": {
    "bilkent-asistan": {
      "command": "uvx",
      "args": ["bilkent-asistan", "mcp"]
    }
  }
}`,
      copyJson: "JSON Kopyala",
      mcpbCta: "Claude Desktop için .mcpb indir",
    },
    app: {
      badge: "GÖRSEL MASAÜSTÜ",
      t: "Masaüstü Uygulaması",
      big: "Python gerekmez",
      sub: "macOS (Apple Silicon & Intel), Windows ve Linux.",
      items: [
        "İlk açılışta 6 adımlı görsel kurulum sihirbazı",
        "Bugün, Hafta, Sınavlar, Notlar, GPA, Devamsızlık ve Mail",
        "Tek tıkla arka plan sync, 08:30 özeti ve MCP bağlantısı",
      ],
      cta: "Uygulamayı indir",
      others: "Diğer paketler:",
    },
    cli: {
      badge: "GELİŞTİRİCİ & OLLAMA",
      t: "Terminal CLI (uv)",
      big: "bilkent komutu",
      sub: "Hızlı terminal akışı ve Ollama ile %100 çevrimdışı soru-cevap.",
      items: [
        "Kalıcı 'bilkent' komutunu uv ile tek satırda kur",
        "'bilkent init' ile Moodle, mail, STARS ve zamanlayıcıyı bağla",
        "'bilkent week', 'brief', 'gpa', 'search' ve 'ask' komutlarını kullan",
      ],
      cmd1: "uv tool install bilkent-asistan",
      cmd2: "bilkent init",
      copy: "Kopyala",
      uv: "uv kurulum rehberi",
    },
    note: "Not: Masaüstü uygulaması henüz Apple Developer / Microsoft EV sertifikasıyla imzalanmadı. macOS uyarsa sağ tık -> Aç, Windows SmartScreen çıkarsa Ek bilgi -> Yine de çalıştır adımlarını izle.",
  },
  faq: {
    h2Line1: "Sık sorulan",
    h2Em: "sorular.",
    items: [
      {
        q: "Resmi bir Bilkent Üniversitesi uygulaması mı?",
        a: "Hayır. Bilkent Üniversitesi ile hiçbir resmi bağı yoktur; Bilkent öğrencileri için geliştirilmiş bağımsız, ücretsiz ve açık kaynak bir öğrenci projesidir.",
      },
      {
        q: "Ücretli bir özelliği veya aboneliği var mı?",
        a: "Tamamen ücretsizdir. Özet, bildirimler, not, GPA ve devamsızlık hesaplarının hiçbiri yapay zekâ gerektirmez. Soru-cevap için Ollama tamamen ücretsizdir; OpenAI veya Gemini seçersen kendi API anahtarın kullanılır.",
      },
      {
        q: "STARS oturumu ve doğrulama kodu nasıl işliyor?",
        a: "Varsayılan olarak bilgisayarındaki Chrome açılır, şifreni ve SMS kodunu doğrudan kendin girersin. STARS oturumu ~40 dakika açık kaldığı için arka plan sync yalnızca oturum tazeyken STARS'ı okur.",
      },
      {
        q: "Şifrelerim nerede saklanıyor?",
        a: "Moodle şifresi hiç saklanmaz, yalnızca giriş anahtarı (token) alınır. Mail şifresi işletim sisteminin kendi güvenli anahtar zincirinde (Keychain / Credential Locker) durur.",
      },
      {
        q: "Yanlışlıkla ödev teslim eder veya mail gönderir mi?",
        a: "Hayır. STARS ve mail bağlantıları tamamen salt okunurdur. Claude MCP sunucusunda ödev teslim eden veya mail gönderen araç yoktur.",
      },
      {
        q: "Claude bağlantısı verilerimi nereye gönderiyor?",
        a: "Claude eklentisi bilgisayarında yerel bir süreç (stdio) olarak çalışır, ağ portu açmaz. Claude'a soru sorduğunda yalnızca çağrılan aracın döndürdüğü ders/not bilgisi yanıt için Claude modeline iletilir. Verinin hiç çıkmamasını istiyorsan masaüstü uygulamasını veya Ollama kullanabilirsin.",
      },
    ],
  },
  contact: {
    eyebrow: "07 / İLETİŞİM",
    h2Line1: "Bir sorun mu",
    h2Em: "var?",
    lede: "Kurulumda takıldıysan, bir not veya sınav bilgisi yanlış göründüyse ya da yeni bir önerin varsa doğrudan yaz.",
    reasons: [
      "Kurulumda veya ilk girişte takıldım",
      "Bir not, sınav veya devamsızlık bilgisi yanlış görünüyor",
      "Bir özellik önerim var",
    ],
    anon: "Adını ve e‑postanı vermek zorunda değilsin; istersen anonim yaz. E‑posta bırakırsan sana dönebilirim.",
    name: "Adın",
    email: "E-posta adresin",
    optional: "(isteğe bağlı)",
    message: "Mesajın",
    messagePh: "Ne oldu, ne bekliyordun? Şifre ya da doğrulama kodu yazma.",
    submit: "Mesajı gönder",
    sending: "Gönderiliyor...",
    ok: "Teşekkürler, mesajın bana ulaştı. E-posta bıraktıysan birkaç gün içinde dönüyorum.",
    err: "Mesaj gönderilemedi. Biraz sonra tekrar dene ya da GitHub'da issue aç.",
    rate: "Kısa sürede çok fazla mesaj geldi. Biraz sonra tekrar dene ya da GitHub'da issue aç.",
    fine: "Mesajın bu sitede saklanmaz; Resend üzerinden yalnızca e‑posta olarak iletilir. Spam'e karşı IP adresinin tek yönlü özeti bir gün tutulur ve maile eklenmez.",
  },
  storyPage: {
    meta: {
      title: "Projenin hikâyesi · Bilkent Asistan",
      description:
        "Bilkent Asistan'ın neden yazıldığını anlatan iki buçuk dakikalık animasyon. İster sesli izle, ister kaydırdıkça ilerlesin.",
      ogDescription: "Üç site, her sabah aynı kontroller ve kaçan tek bir mail: Bilkent Asistan'ın hikâyesi.",
    },
    h1Line1: "Projenin",
    h1Em: "hikâyesi.",
    sub: "Üç site, her sabah aynı kontroller ve bir gün kaçan tek bir mail. Bilkent Asistan'ın nasıl doğduğunu iki buçuk dakikalık bir animasyonla anlattım.",
    watch: "Videoyu izle · 2:23",
    scroll: "Kaydırarak izle",
    choiceNote: "Sesli izleyebilir ya da aşağı kaydırıp filmi kendi hızında ilerletebilirsin.",
    filmLabel: "Hikâye filmi: kaydırdıkça ilerler, altyazılar sayfada",
    chaptersLabel: "Bölümler",
    chapters: ["Tanışma", "Sabahlar", "Bir akşam", "Düzenek", "Kampüs", "Dürüst olalım", "Kapanış"],
    transcriptTitle: "Anlatımın tamamı",
    endKicker: "Bilkent Asistan.",
    endLine1: "Kemal'den, onun gibi",
    endEm: "üşengeç herkese.",
    endCta: "Bilkent Asistan'ı kur",
    endWatch: "Sesli izle",
    credits: [
      ["Hikâye ve yazılım", "Kemal Özyön"],
      ["Animasyon", "Remotion ile kodla çizildi"],
      ["Seslendirme", "Yapay zekâ (Gemini TTS)"],
    ] as [string, string][],
    dialogTitle: "Projenin hikâyesi",
    close: "Kapat",
  },
  close: {
    h2Line1: "Pazartesi sabahına",
    h2Em: "hazır başla.",
    line: "Moodle, STARS ve okul mailin bilgisayarında, düzenli ve salt okunur. macOS, Windows ve Linux için ücretsiz.",
    button: "Uygulamayı indir",
    github: "GitHub Deposu",
    signature: "BILKENT",
    links: [
      ["Modüller", "#ozellikler"],
      ["Mimari", "#amac"],
      ["Canlı Sync", "#nasil"],
      ["Claude & CLI", "#arayuzler"],
      ["Kurulum", "#kurulum"],
      ["Sürümler", "releases"],
      ["Hata Bildir", "issues"],
    ] as [string, string][],
    langLink: "English",
    disclaimer:
      'Bağımsız açık kaynak öğrenci projesi; Bilkent Üniversitesi ile bağlantılı değildir. "Bilkent", "Moodle" ve "STARS" ilgili sahiplerinin adlarıdır.',
  },
};

export type SiteCopy = typeof tr;

const en: SiteCopy = {
  meta: {
    title: "Bilkent Asistan: Open-source local assistant unifying Moodle, STARS and school mail",
    description:
      "A free, open-source desktop app, 32-tool Claude MCP extension and CLI for Bilkent students that reads Moodle, STARS and school mail locally in read-only mode, tracks changes, and calculates grades and FZ limits.",
    ogDescription:
      "Moodle, STARS and Bilkent mail in one local app: unified week, snapshot diffs, syllabus-aware grade & FZ calculators, Claude MCP, and an 08:30 morning brief.",
  },
  skip: "Skip to content",
  nav: {
    links: [
      ["Modules", "#ozellikler"],
      ["Architecture", "#amac"],
      ["Live Sync", "#nasil"],
      ["Claude & CLI", "#arayuzler"],
      ["Install", "#kurulum"],
    ],
    story: ["Story", "/en/story/"],
    download: "Download the app",
    menuOpen: "Open menu",
    langSwitch: "TR",
    langSwitchAria: "Türkçeye geç",
    railGithub: "GitHub repository (new tab)",
    railDownload: "Download releases",
  },
  hero: {
    h1Line1: "Moodle, STARS",
    h1Pre: "and school",
    h1Em: "mail.",
    sub: "Free open-source desktop app, 32-tool Claude MCP server and CLI for Bilkent students. Reads all three campus systems locally in read-only mode and prepares an 08:30 brief.",
    ctaPrimary: "Download the app",
    ctaSecondary: "See all modules",
    noteSigned: "The app isn't Apple-signed yet: on first launch, go to System Settings → Privacy & Security → “Open Anyway”.",
    noteAgent: "Don't want the hassle? Give this prompt to Claude and it installs everything, no certificate warnings.",
    promptCopy: "Copy",
    orbitAria: "Rotate the 3D B emblem: drag or use the arrow keys. Press Enter to reset.",
    orbitHint: "Drag to rotate the 3D emblem",
    marqueeLabel: "Connected campus systems and local tools",
    marquee: [
      { label: "Bilkent Moodle", icon: "moodle" },
      { label: "STARS", glyph: "graduation-cap" },
      { label: "Bilkent Mail (IMAP)", glyph: "mail" },
      { label: "SQLite FTS5", glyph: "database" },
      { label: "Claude MCP · 32 Tools", icon: "claude" },
      { label: "Ollama Local AI", icon: "ollama" },
      { label: "macOS · Windows · Linux", glyph: "laptop" },
    ],
    chapters: [
      {
        id: "idea",
        line1: "Three siloed",
        em: "systems.",
        body: "Moodle scatters deadlines course by course, STARS drops your session after 40 minutes, and TA cancellation emails sink beneath club newsletters.",
      },
      {
        id: "identity",
        line1: "One local",
        em: "core.",
        body: "No external server and no account. Syncs every two hours in read-only mode, diffs against the last snapshot, and writes only to ~/.bilkent-asistan/data.db.",
      },
      {
        id: "experience",
        line1: "Three doors,",
        em: "one store.",
        body: "Use the same local SQLite database through the native desktop app, the 32-tool Claude MCP extension, or the terminal CLI with offline Ollama.",
      },
      {
        id: "outro",
        line1: "Every morning 08:30,",
        em: "sorted.",
        body: "Inspect the real desktop screens below.",
      },
    ],
  },
  showcase: {
    h2Line1: "Selected",
    h2Em: "modules",
    eyebrow: "DESKTOP APPLICATION / 01 - 06",
    cta: "Install the app",
    items: [
      {
        id: "today",
        num: "01",
        title: "Today & Weekly Schedule",
        summary: "48-hour deadlines, crossed-out mail cancellations, STARS Spare Hours, and FZ warnings in one view.",
        tags: ["MOODLE", "STARS", "MAIL", "08:30 BRIEF"],
        img: "/media/ui-today.jpg",
        alt: "Today screen of Bilkent Asistan: 1 deadline within 48 hours, ECON 102 Midterm countdown, mail-cancelled CS 202 class struck through, and attendance warning",
        layout: "featured-right",
      },
      {
        id: "changes",
        num: "02",
        title: "Snapshot Diffs & Alerts",
        summary: "Shows moved deadlines old-vs-new side by side and merges duplicate STARS and Moodle quiz scores automatically.",
        tags: ["SNAPSHOT DIFF", "ALERTS"],
        img: "/media/ui-changes.jpg",
        alt: "Changes view: moved ECON 102 term project date, MATH 225 Quiz 2 grade, new Lab 6 handout, and attendance update",
        layout: "pair-left",
      },
      {
        id: "grade",
        num: "03",
        title: "Syllabus Grade Calculator",
        summary: "Parses PDF and DOCX syllabi for grading weights and letter scales to calculate the exact final score you need.",
        tags: ["PDF SYLLABUS", "GRADES"],
        img: "/media/ui-grade.jpg",
        alt: "Grade calculator showing 46.3 earned points, 77.2 average, and 59.3 needed on the final for a 70 target in ECON 102",
        layout: "pair-right",
      },
      {
        id: "attendance",
        num: "04",
        title: "Attendance & FZ Limit Shield",
        summary: "Pairs hourly STARS attendance with De Morgan lecture/lab FZ trees from your syllabus, reporting exact hours left.",
        tags: ["STARS HOURS", "FZ SHIELD"],
        img: "/media/ui-attendance.jpg",
        alt: "Attendance screen warning that 5 of 8 CS 202 lab hours are missed with 3.0 hours remaining before FZ",
        layout: "featured-left",
      },
      {
        id: "exams",
        num: "05",
        title: "Exam Schedule & Mail-Verified Rooms",
        summary: "Lists the next 60 days of midterms, quizzes, and finals with classroom codes cross-checked against instructor emails.",
        tags: ["60 DAYS", "MAIL ✓"],
        img: "/media/ui-exams.jpg",
        alt: "Exams view listing ECON 102 Midterm in FF-B05 verified by mail, MATH 225 Quiz 3 in B-Z05, and CS 202 Final in EE-01",
        layout: "pair-left",
      },
      {
        id: "gpa",
        num: "06",
        title: "GPA & Graduation Simulator",
        summary: "Reads completed STARS transcript credits to model semester GPA, new CGPA, and remaining curriculum targets live.",
        tags: ["TRANSCRIPT", "CGPA"],
        img: "/media/ui-gpa.jpg",
        alt: "GPA simulator displaying 3.55 term GPA, 3.20 projected CGPA, and per-course letter pickers",
        layout: "pair-right",
      },
    ],
    mailCard: {
      tag: "READ-ONLY IMAP",
      title: "Mail Triage & Local Drafts",
      body: "Connects to mail.bilkent.edu.tr with EXAMINE and BODY.PEEK so unread flags never change. Filters List-Id club newsletters, highlights instructor messages needing a reply, and never sends mail.",
      rows: [
        { from: "Dr. Selin Kaya", course: "ECON 102", badge: "exam info", subj: "Midterm Exam Room & Seating Plan (FF-B05)", date: "30 Nov" },
        { from: "Mert Demir (TA)", course: "CS 202", badge: "needs reply", subj: "Project Group Confirmation Before Friday", date: "30 Nov" },
        { from: "STARS Info System", course: "STARS", badge: "system", subj: "Attendance Record Updated for CS 202", date: "29 Nov" },
      ],
    },
    searchCard: {
      tag: "SQLITE FTS5 + OCR",
      title: "Local Full-Text Search & Course Roster",
      body: "Global search is disabled on Bilkent Moodle. Bilkent Asistan indexes every announcement, syllabus PDF, email, and instructor roster locally in SQLite FTS5 with Turkish/English stem matching.",
      cmd: 'bilkent search "midterm"  ·  bilkent people CS202 --role kadro',
      hits: [
        { kind: "Syllabus", course: "ECON 102", title: "Midterm 30%, Project 30%, Final 40% (FZ: <20 lecture hrs)" },
        { kind: "Notice", course: "MATH 225", title: "Midterm Grading Rubric & Office Hours" },
        { kind: "Staff", course: "CS 202", title: "Instructor + 3 TAs · email, office and department" },
      ],
    },
  },
  architecture: {
    eyebrow: "Local Architecture",
    h2Line1: "Three campus portals,",
    h2Em: "one local file.",
    lede: "Bilkent Asistan has no external server and no account. It reads your three campus systems in read-only mode, cross-checks them with deterministic rules, and stores everything locally in ~/.bilkent-asistan/data.db.",
    cols: [
      {
        num: "01",
        title: "Read-only sources",
        body: "Moodle deadlines, files, grades and syllabi; STARS timetables, exams, GPA and attendance; IMAP EXAMINE/BODY.PEEK school mail. Never submits forms, sends mail, or flips read flags.",
      },
      {
        num: "02",
        title: "~/.bilkent-asistan/data.db",
        body: "Snapshot diff engine, syllabus weight and FZ tree parser, 2-hour background sync, deterministic 08:30 morning brief, and SQLite FTS5 full-text search all run offline on your machine.",
      },
      {
        num: "03",
        title: "Three doors in",
        body: "Guided native desktop app (macOS, Windows, Linux), 32-tool Claude Desktop & Code MCP server, and 25+ command terminal CLI with offline Ollama support.",
      },
    ],
  },
  approach: {
    eyebrow: "Live Reconciliation",
    h2Line1: "How it works.",
    h2Em: "Step by step.",
    intro: "Six raw records from three campus systems are filtered, cross-checked, and resolved into an ordered day without needing an AI model.",
    cta: "See Claude & CLI tools",
    tabs: [
      {
        num: "01",
        labelPre: "Read raw",
        labelEm: "records",
        desc: "Moodle assignments, STARS lecture blocks, attendance logs, and IMAP instructor emails are pulled in a single read-only pass.",
      },
      {
        num: "02",
        labelPre: "Filter and",
        labelEm: "cross-check",
        desc: "List-Id club newsletters and duplicate STARS/Moodle grades (stars_shadowed) are dropped. TA cancellations strike STARS blocks; room notices verify exams.",
      },
      {
        num: "03",
        labelPre: "Build day",
        labelEm: "and brief",
        desc: "Only 4 clear actions land on your Today board, and a deterministic 08:30 morning brief notification is generated locally.",
      },
    ],
    stageHeader: [
      "Moodle + STARS + Mail · 6 raw records",
      "Cross-check · 2 dropped, 2 cross-verified",
      "Unified Today View · Tuesday, 1 December",
    ],
    signals: [
      { id: "s1", src: "moodle", from: "Moodle · CS 202", raw: "Homework 3 due today 23:59 (not yet submitted)", rule: "Due <48h -> Added to Tasks", kind: "keep" },
      { id: "s2", src: "mail", from: "Mail · CS 202 TA", raw: '"Today\'s 13:30 lecture is cancelled; Friday lab unchanged."', rule: "Matched STARS 13:30 -> Cancelled", kind: "cross" },
      { id: "s3", src: "stars", from: "STARS + Mail · ECON 102", raw: "Midterm: Thu 18:30 · Instructor mail: Room FF-B05", rule: "Room verified by mail (mail ✓)", kind: "cross" },
      { id: "s4", src: "stars", from: "STARS Attendance + Syllabus", raw: "CS 202 Lab: 5 hours missed · FZ limit: 8 hours", rule: "FZ tree -> 3.0 hours remaining", kind: "keep" },
      { id: "s5", src: "stars", from: "STARS Grade · MATH 225", raw: "Quiz 2: 82 / 100 (already in Moodle gradebook)", rule: "Duplicate (stars_shadowed) -> Dropped", kind: "drop" },
      { id: "s6", src: "mail", from: "Mail · Club Mailing List", raw: "List-Id: Weekly campus events newsletter...", rule: "Mailing list -> Filtered out", kind: "drop" },
    ],
    rows: [
      { id: "r1", when: "13:30", tag: "Cancelled", tone: "danger", title: "CS 202 Lecture · EE-01", proof: "Matched TA email", struck: true },
      { id: "r2", when: "23:59", tag: "Due", tone: "ok", title: "CS 202 Homework 3", proof: "15 hours left · Moodle" },
      { id: "r3", when: "Thu 18:30", tag: "Midterm", tone: "warn", title: "ECON 102 · Room FF-B05", proof: "2 days left · mail ✓" },
      { id: "r4", when: "Lab FZ", tag: "Caution", tone: "info", title: "CS 202 Lab Attendance", proof: "5 / 8 hrs · 3.0 hrs left" },
    ],
    briefTitle: "08:30 Morning Brief · Deterministic template",
    briefBody: "Good morning. MATH 225 at 10:30 today (13:30 CS 202 cancelled by mail). CS 202 Homework 3 due tonight 23:59. ECON 102 Midterm Thu 18:30 (FF-B05).",
  },
  interfaces: {
    eyebrow: "04 / CLAUDE MCP & TERMINAL CLI",
    h2Line1: "Beyond desktop,",
    h2Em: "Claude and CLI.",
    lede: "Bilkent Asistan ships with a full local MCP server and terminal interface. Tool boundaries are enforced in code.",
    stats: [
      { n: "29", t: "Read & compute tools", d: "Week, diffs, syllabi, grades, GPA, attendance, mail, roster, and FTS5 search." },
      { n: "4", t: "Interactive Claude views", d: "MCP Apps render Week, Grade Calculator, GPA, and Changes inline in chat." },
      { n: "3", t: "Approval-gated local writes", d: "Grade weights, scores, and mappings write only to data.db after your confirmation." },
      { n: "0", t: "Submissions or sent emails", d: "No MCP tool can submit Moodle assignments or send outgoing mail." },
    ],
    chatLabel: "Bilkent Asistan MCP session inside Claude Desktop with local write confirmation",
    chat: {
      q1: "What final score do I need in ECON 102 to reach 70?",
      calls: ["get_syllabus", "calc_needed_grade"],
      a1: "You need at least <b>59.3</b> on the final to hit 70 overall. Syllabus weights: Midterm 30%, Project 30%, Final 40%.",
      q2: "Save those weights to my grade calculator.",
      ask: {
        title: "Bilkent Asistan requests write approval",
        lines: ["ECON 102 · Midterm 30%, Project 30%, Final 40%", "Writes only to local data.db on this computer"],
        deny: "Cancel",
        ok: "Approve",
      },
    },
    cli: {
      title: "Terminal CLI & Local / Cloud AI",
      sub: "25+ commands straight from your shell; pick any model for 'bilkent ask'.",
      lines: [
        ["bilkent week", "Deadlines, classes, cancellations and handouts"],
        ["bilkent brief", "08:30 morning brief (no AI required)"],
        ["bilkent gpa --if A-", "Semester and graduation CGPA projection"],
        ["bilkent people CS202", "Instructor, TA and participant directory"],
        ["bilkent model use ollama", "100% local model: zero data leaves your machine"],
        ['bilkent ask "What is due?"', "Ask questions over local data with your chosen model"],
      ],
      providersLabel: "Supported Q&A providers (API keys stored in OS Keychain):",
      providers: ["Ollama (Local)", "Gemini", "OpenAI", "Claude", "OpenRouter"],
    },
    allToolsSummary: "Show all 32 MCP server tools",
    allTools:
      "Read & Compute (29): get_week, list_upcoming, list_changes, mark_changes_seen, calc_needed_grade, project_gpa, get_attendance, get_exams, get_schedule, get_syllabus, get_syllabus_text, get_course_overview, list_course_updates, get_item, list_grades, list_recent_grades, get_academic_status, get_curriculum, search_mail, read_mail, create_draft, search_local, download_files, search_people, get_person, refresh_person, sync_status, list_features, sync · Approved Local Writes (3): save_grade_weights, set_grade_score, set_grade_mapping.",
  },
  privacy: {
    eyebrow: "05 / PRIVACY & SECURITY",
    h2Line1: "Your data stays",
    h2Em: "on disk.",
    statement: "There is no hosted backend, cloud database, or telemetry. Every record lives inside ~/.bilkent-asistan/data.db readable only by your OS user account.",
    facts: [
      { k: "Moodle Token Only", v: "Your Moodle password is never written to disk; setup exchanges it once for a session token stored in OS Keychain." },
      { k: "OS Keychain", v: "School mail credentials live in macOS Keychain, Windows Credential Locker, or Linux Secret Service, never config.toml." },
      { k: "Visible STARS 2FA", v: "You type your STARS password and SMS code in your own visible Chrome window; auto-login stays off by default." },
      { k: "Fixed Read-Only Allowlists", v: "IMAP uses EXAMINE/BODY.PEEK, STARS allows only GET on STARS_READ_PATHS, and Moodle uses read-only calls." },
      { k: "Zero Secret Leakage", v: "Passwords and verification codes are never logged, echoed, or passed to any AI model." },
    ],
    ossLabel: "OPEN-SOURCE VERIFICATION",
    ossPlatform: "GitHub · MIT License",
    ossTitle: "Inspect every connector and read-only allowlist in source",
  },
  install: {
    eyebrow: "Installation",
    h2Line1: "Three ways in,",
    h2Em: "all free.",
    lede: "All three share the exact same ~/.bilkent-asistan/data.db database. For the easiest start, paste the setup prompt below straight into your AI agent so it installs and registers the MCP server for you.",
    mcp: {
      badge: "RECOMMENDED · EASIEST SETUP",
      t: "AI Agent & MCP Server",
      big: "Paste to your agent",
      sub: "Paste one prompt into any MCP-compatible AI agent: it installs the CLI, walks you through setup, and connects all 32 tools.",
      clientsLabel: "Works directly with MCP-compatible clients:",
      promptLabel: "Prompt to paste into your AI agent",
      agentPrompt:
        'Install and connect the Bilkent Asistan MCP server for me: install uv first if missing, then run "uv tool install bilkent-asistan". For the Moodle/STARS/school mail setup, tell me to run "bilkent init" in my own terminal; never ask for my passwords in chat. Then register the stdio MCP server in this client ("bilkent mcp install", or an mcpServers entry running "uvx bilkent-asistan mcp"). Repo: https://github.com/kemalozyon/bilkent-asistan',
      copyPromptCta: "Copy agent setup prompt",
      items: [
        "Recommended ease of use: hand one message to your AI agent instead of typing setup commands manually",
        "Use all 32 tools right inside Claude, Cursor, Windsurf, Codex, Gemini, or VS Code",
        "Every local write asks for your approval; no homework submission or outgoing mail tools exist",
      ],
      jsonSummary: "Show manual mcpServers JSON config",
      mcpJson: `{
  "mcpServers": {
    "bilkent-asistan": {
      "command": "uvx",
      "args": ["bilkent-asistan", "mcp"]
    }
  }
}`,
      copyJson: "Copy JSON",
      mcpbCta: "Download .mcpb for Claude Desktop",
    },
    app: {
      badge: "VISUAL DESKTOP",
      t: "Desktop Application",
      big: "No Python needed",
      sub: "macOS (Apple Silicon & Intel), Windows, and Linux.",
      items: [
        "Guided 6-step visual Setup tab on first launch",
        "Today, Week, Exams, Grades, GPA, Attendance and Mail",
        "One-click background sync, 08:30 brief, and MCP link",
      ],
      cta: "Download the app",
      others: "Other builds:",
    },
    cli: {
      badge: "DEVELOPER & OLLAMA",
      t: "Terminal CLI (uv)",
      big: "bilkent command",
      sub: "Fast shell workflow and 100% offline Q&A with Ollama.",
      items: [
        "Install the global 'bilkent' command in one line via uv",
        "Run 'bilkent init' to link Moodle, mail, STARS and scheduler",
        "Use 'bilkent week', 'brief', 'gpa', 'search' and 'ask'",
      ],
      cmd1: "uv tool install bilkent-asistan",
      cmd2: "bilkent init",
      copy: "Copy",
      uv: "How to install uv",
    },
    note: "Note: The desktop app is not yet signed with Apple Developer / Microsoft EV certificates. On macOS right-click -> Open on first run; on Windows SmartScreen click More info -> Run anyway.",
  },
  faq: {
    h2Line1: "Common",
    h2Em: "questions.",
    items: [
      {
        q: "Is this an official Bilkent University app?",
        a: "No. It has no official affiliation with Bilkent University; it is an independent, free, open-source student project.",
      },
      {
        q: "Are there any paid features or subscriptions?",
        a: "Completely free. Briefs, alerts, grade, GPA and FZ calculations need no AI at all. For Q&A, local Ollama is free; cloud providers use your own API key.",
      },
      {
        q: "How do STARS sessions and 2FA codes work?",
        a: "By default your own Chrome window opens and you type your password and SMS code yourself. Background sync reads STARS only while the ~40-minute session is active.",
      },
      {
        q: "Where are my passwords stored?",
        a: "Your Moodle password is never stored; only its login token is kept. Your mail password lives inside your operating system's native Keychain or Credential Locker.",
      },
      {
        q: "Can it accidentally submit homework or send email?",
        a: "No. STARS and mail connectors are strictly read-only, and the Claude MCP server exposes zero assignment submission or mail sending tools.",
      },
      {
        q: "Where does the Claude extension send my data?",
        a: "The MCP server runs as a local stdio process with no network port. When you ask Claude a question, only the tool result returned for that prompt reaches Claude to answer it. Use the desktop app or local Ollama to keep everything 100% offline.",
      },
    ],
  },
  contact: {
    eyebrow: "07 / CONTACT",
    h2Line1: "Need a",
    h2Em: "hand?",
    lede: "Stuck during setup, spotted a wrong grade or exam date, or have a feature idea? Send a note directly.",
    reasons: [
      "I hit a snag during installation or first login",
      "A grade, exam or attendance record looks off",
      "I have a feature suggestion",
    ],
    anon: "Your name and email are optional, so you can write anonymously. Leave an email if you'd like a reply.",
    name: "Your name",
    email: "Your email",
    optional: "(optional)",
    message: "Message",
    messagePh: "What happened and what did you expect? Never include passwords or 2FA codes.",
    submit: "Send message",
    sending: "Sending...",
    ok: "Thanks, your message arrived. If you left an email, I usually reply within a few days.",
    err: "Could not send your message. Try again shortly or open an issue on GitHub.",
    rate: "Too many messages in a short time. Try again later or open an issue on GitHub.",
    fine: "Your message is not stored on this site; it is forwarded directly by email via Resend. To stop spam, a one-way hash of your IP address is kept for a day and never added to the email.",
  },
  storyPage: {
    meta: {
      title: "The story behind the project · Bilkent Asistan",
      description:
        "A two-and-a-half-minute animation on why Bilkent Asistan was made. Watch it with sound, or let it play as you scroll.",
      ogDescription: "Three sites, the same checks every morning and one missed email: the story of Bilkent Asistan.",
    },
    h1Line1: "The project's",
    h1Em: "story.",
    sub: "Three sites, the same checks every morning and one missed email. A two-and-a-half-minute animation on how Bilkent Asistan came about.",
    watch: "Watch the video · 2:23",
    scroll: "Watch by scrolling",
    choiceNote: "Narrated in Turkish: Turkish subtitles with sound, English ones when you scroll.",
    filmLabel: "The story film: it moves as you scroll, subtitles are on the page",
    chaptersLabel: "Chapters",
    chapters: ["Meet Kemal", "Mornings", "One evening", "The setup", "Campus", "Being honest", "Ending"],
    transcriptTitle: "Full narration",
    endKicker: "Bilkent Asistan.",
    endLine1: "From Kemal, to everyone",
    endEm: "as lazy as he is.",
    endCta: "Install Bilkent Asistan",
    endWatch: "Watch with sound",
    credits: [
      ["Story and software", "Kemal Özyön"],
      ["Animation", "Drawn in code with Remotion"],
      ["Narration", "AI voice (Gemini TTS)"],
    ],
    dialogTitle: "The story behind the project",
    close: "Close",
  },
  close: {
    h2Line1: "Wake up Monday",
    h2Em: "already sorted.",
    line: "Moodle, STARS and school mail together on your computer, read-only and open source. Free for macOS, Windows and Linux.",
    button: "Download the app",
    github: "GitHub Repository",
    signature: "BILKENT",
    links: [
      ["Modules", "#ozellikler"],
      ["Architecture", "#amac"],
      ["Live Sync", "#nasil"],
      ["Claude & CLI", "#arayuzler"],
      ["Install", "#kurulum"],
      ["Releases", "releases"],
      ["Report Issue", "issues"],
    ],
    langLink: "Türkçe",
    disclaimer:
      'Independent open-source student project; not affiliated with Bilkent University. "Bilkent", "Moodle" and "STARS" are trademarks of their respective owners.',
  },
};

export const COPY: Record<Lang, SiteCopy> = { tr, en };
