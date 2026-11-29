// Every fact on the page comes from the repository (README.md, interfaces/mcp_server.py, tools/*).
// Sample rows (the week, the fold, the chat) are illustrative student data, labelled as sample in the
// fold's status bar. No em dashes in visible text (scroll-craft rule).

export type Lang = "tr" | "en";

/** One record a source returns in the fold. prev: the value at the last sync (undefined: not there
 *  before); now: the value this sync. The fold computes the diff and the brief from these. */
export interface SourceRecord {
  id: string;
  title: string;
  now: string;
  prev?: string;
  /** what the record is: decides the brief section it lands in */
  type: "class" | "exam" | "grade" | "attendance" | "deadline" | "file" | "announcement" | "gpa" | "mail";
  /** mail only: a mass announcement (filtered out) or a mail from an instructor */
  mass?: boolean;
  /** an instructor mail that cancels a class: the class record's id */
  cancels?: string;
  /** a deadline or a class that falls today, an exam this week, attendance at its limit */
  urgent?: boolean;
}

export interface Source {
  key: "moodle" | "stars" | "mail";
  name: string;
  how: string;
  records: SourceRecord[];
}

const tr = {
  meta: {
    title: "Bilkent Asistan: Moodle, STARS ve okul maili için öğrenci asistanı",
    description:
      "Moodle, STARS ve okul mailini kendi bilgisayarında okuyan, değişeni bulup sabah özeti çıkaran açık kaynak asistan. Resmi bir Bilkent uygulaması değildir.",
    ogDescription: "Üç sistem, tek sabah özeti. Bilgisayarında çalışır, salt okunur, açık kaynak.",
  },
  skip: "İçeriğe geç",
  nav: {
    how: "Nasıl çalışır",
    flowLabel: "Akış",
    flow: [
      { t: "Okur", d: "Moodle, STARS ve mail, salt okunur" },
      { t: "Karşılaştırır", d: "Bir önceki sync ile fark" },
      { t: "Özetler", d: "Her sabah 08:30'da tek özet" },
    ],
    useLabel: "Kullanım",
    use: [
      { t: "Masaüstü uygulaması", d: "Python gerekmez" },
      { t: "Bildirimler", d: "Önemli değişiklikte tek bildirim" },
      { t: "Terminal", d: "bilkent brief, week, gpa" },
    ],
    cardTitle: "Claude Desktop'ta",
    cardLine: "30 araç, kaydetmeden önce sorar",
    claude: "Claude",
    privacy: "Gizlilik",
    faq: "SSS",
    langSwitch: "EN",
    langSwitchAria: "Switch to English",
    themeAria: "Açık ya da koyu tema",
    menuAria: "Menü",
    download: "Uygulamayı indir",
  },
  hero: {
    h1: "Moodle, STARS ve mail. Tek sabah özeti.",
    lead: "Bilkent Asistan üç sistemi senin bilgisayarında iki saatte bir okur, değişeni bulur ve her sabah 08:30'da tek bir özet olarak önüne koyar.",
    appTitle: "Bilkent Asistan · Hafta",
    appAlt: "Bilkent Asistan masaüstü uygulamasında haftalık görünüm: dersler, iptal edilen bir ders ve bu geceki teslim",
    toast: { t: "Son tarih değişti", time: "şimdi", b: "ECON 102 projesi 5 Aralık'a alındı" },
    cta: "Uygulamayı indir",
    claude: "Claude'a ekle",
    proof: "Açık kaynak. macOS, Windows ve Linux. Resmi bir Bilkent uygulaması değildir.",
    alt: "Gün doğarken pencere kenarındaki çalışma masasında açık bir dizüstü bilgisayar ve bir fincan kahve",
  },
  problem: {
    label: "01 · Sorun",
    items: [
      { t: "Moodle son tarihi sessizce değiştirir.", d: "Proje 28 Kasım'dan 5 Aralık'a alınır; sayfayı yeniden açana kadar bilmezsin.", alt: "Gece masada açık bir dizüstü bilgisayar ve dağınık ders kâğıtları" },
      { t: "STARS her girişte kod ister.", d: "Oturum bir saatten kısa sürer. Sınav dersliğine bakmak için bile SMS beklersin.", alt: "Karanlık masada ekranı yanan bir telefon" },
      { t: "Ders iptali toplu duyurulara karışır.", d: "Hocanın maili kulüp ve kütüphane duyurularıyla aynı kutuya düşer.", alt: "Masada yığılmış zarflar, yalnızca biri ışıkta" },
    ],
  },
  turn: {
    label: "02 · Çözüm",
    h2: "Hepsini senin bilgisayarında okur.",
    d: "İki saatte bir, arka planda. Yalnızca okur: hiçbir şeyi değiştirmez, hiçbir şey göndermez.",
    appAlt: "Bilkent Asistan'ın değişiklikler ekranı: ertelenen proje, girilen not ve yeni lab föyü",
  },
  fold: {
    label: "03 · Nasıl çalışır",
    h2: "Okur, karşılaştırır, özetler.",
    lead: "Aşağıdaki pano uygulamanın kendi mantığıyla örnek kayıtları işler. Sayfayı kaydırdıkça üç kaynağı okur, neyin değiştiğini bulur ve sabah özetini yazar.",
    steps: [
      { t: "Okur", d: "Moodle, STARS ve okul maili, salt okunur." },
      { t: "Karşılaştırır", d: "Yeni kayıt, ertelenen tarih, girilen not. Toplu mailler ayıklanır." },
      { t: "Özetler", d: "Bugün önemli olan her şey tek özette." },
    ],
    surfaceLabel:
      "Moodle, STARS ve mailden gelen örnek kayıtların karşılaştırılıp sabah özetine dönüşmesi",
    status: {
      sync: "sync",
      sample: "örnek veri",
      read: "kayıt okundu",
      changes: "değişiklik",
      filtered: "toplu mail ayıklandı",
      lines: "satırlık özet",
    },
    marks: { new: "yeni", changed: "değişti", grade: "not", same: "aynı", noise: "toplu", signal: "hoca" },
    briefTitle: "Sabah özeti · Salı 08:30",
    briefSections: {
      class: "Bugün dersler",
      exam: "Sınavlar",
      grade: "Notlar",
      attendance: "Devam",
      deadline: "Teslimler",
      change: "Değişiklikler",
    },
    cancelled: "iptal (hoca maili)",
    sources: [
      {
        key: "moodle",
        name: "Moodle",
        how: "ödevler · notlar · dosyalar",
        records: [
          { id: "m-hw", type: "deadline", title: "CS 202 Homework 3", now: "Bugün 23:59 · teslim edilmedi", prev: "Bugün 23:59 · teslim edilmedi", urgent: true },
          { id: "m-proj", type: "deadline", title: "ECON 102 Dönem projesi", now: "5 Ara 23:59", prev: "28 Kas 23:59" },
          { id: "m-quiz", type: "grade", title: "MATH 225 Quiz 2", now: "82 / 100", prev: "notlanmadı" },
          { id: "m-file", type: "file", title: "CS 202 Lab 6 föyü", now: "eklendi" },
          { id: "m-ann", type: "announcement", title: "HIST 200 okuma listesi", now: "Cuma", prev: "Cuma" },
        ],
      },
      {
        key: "stars",
        name: "STARS",
        how: "program · sınavlar · devam",
        records: [
          { id: "s-c1", type: "class", title: "MATH 225 · 10:30", now: "B-Z05", prev: "B-Z05", urgent: true },
          { id: "s-c2", type: "class", title: "CS 202 · 13:30", now: "EE-01", prev: "EE-01", urgent: true },
          { id: "s-ex", type: "exam", title: "ECON 102 Midterm", now: "Per 18:30 · FF-B05", prev: "Per 18:30 · FF-B05", urgent: true },
          { id: "s-att", type: "attendance", title: "CS 202 lab devamı", now: "3 / 4 saat hakkın kaldı", prev: "4 / 4 saat hakkın kaldı", urgent: true },
          { id: "s-gpa", type: "gpa", title: "CGPA", now: "3.12", prev: "3.12" },
        ],
      },
      {
        key: "mail",
        name: "Okul maili",
        how: "hoca mailleri",
        records: [
          { id: "e-1", type: "mail", title: "Kulüp tanıtım günleri", now: "Öğrenci Toplulukları", mass: true },
          { id: "e-2", type: "mail", title: "CS 202: bugünkü ders iptal", now: "CS 202 hocası", cancels: "s-c2" },
          { id: "e-3", type: "mail", title: "Çalışma saatleri", now: "Kütüphane", mass: true },
          { id: "e-4", type: "mail", title: "Yeni dönem kayıtları", now: "Spor Merkezi", mass: true },
        ],
      },
    ] as Source[],
  },
  surfaces: {
    label: "04 · Kullanım",
    h2: "Nasıl istersen öyle kullan.",
    h2Muted: "Uygulama, bildirim ya da terminal: hepsi aynı veriyi okur.",
    app: {
      t: "Masaüstü uygulaması",
      d: "İndir, aç, bağlan. Hafta, not hesabı, GPA senaryosu ve değişiklikler tek pencerede.",
      label: "Uygulamadaki not hesabı: CS 202 için finalde gereken puan",
      head: "Not hesabı · CS 202",
      chip: "Syllabus'tan",
      rows: [
        { k: "Midterm · %30", v: "71" },
        { k: "Ödevler · %20", v: "88" },
        { k: "Lab · %10", v: "95" },
        { k: "Final · %40", v: "?" },
      ],
      result: "B için finalde en az",
      resultValue: "64",
    },
    notify: {
      t: "Bildirim ve sabah özeti",
      d: "Yeni ödev, ertelenen teslim ya da girilen not tek bildirim olarak gelir. Her sabah da özet.",
      label: "Bilkent Asistan bildirimleri: tarih değişikliği, yeni not ve sabah özeti",
      items: [
        { t: "Son tarih değişti", time: "şimdi", b: "ECON 102 projesi 5 Aralık'a alındı" },
        { t: "Yeni not", time: "2 sa", b: "MATH 225 Quiz 2: 82 / 100" },
        { t: "Sabah özeti", time: "08:30", b: "2 ders, 1 sınav, 1 teslim bugün" },
      ],
    },
    cli: {
      t: "Terminal",
      d: "Klavyeyi sevenler için: özet, hafta, not hesabı ve GPA senaryosu tek komutla.",
      label: "Terminalde bilkent gpa --if A komutunun çıktısı",
      cmd: "bilkent gpa --if A",
      lines: [
        { k: "dönem GPA", v: "4.00" },
        { k: "CGPA şimdi", v: "3.12" },
        { k: "CGPA sonra", v: "3.31" },
      ],
      done: "Lokal hesap, modelsiz",
    },
  },
  claude: {
    label: "05 · Claude",
    h2: "Claude'a sor.",
    h2Muted: "Okur ve hesaplar; bir şey kaydetmeden önce sana sorar.",
    toolsLabel: "Araç adları",
    groups: [
      {
        t: "Okur ve hesaplar",
        n: "26",
        d: "Haftan, değişiklikler, sınavlar, devam, notlar, syllabus ve mail. Finalden kaç alman gerektiğini de hesaplar.",
        tools: ["get_week", "list_changes", "get_exams", "get_attendance", "calc_needed_grade", "project_gpa", "search_mail", "read_mail"],
        more: "ve 18 araç daha",
      },
      {
        t: "Sorarak kaydeder",
        n: "3",
        d: "Yalnızca bilgisayarındaki not hesabına yazar ve her seferinde önce onayını ister.",
        tools: ["save_grade_weights", "set_grade_score", "set_grade_mapping"],
      },
      {
        t: "Yapamadıkları",
        n: "0",
        d: "Ödev teslim edemez, mail gönderemez, STARS'a giriş yapamaz. Bu araçlar hiç yok.",
        tools: [],
      },
    ],
    chatLabel: "Claude Desktop'ta Bilkent Asistan araçlarıyla bir konuşma ve kayıt öncesi onay penceresi",
    chat: {
      app: "Claude",
      server: "bilkent-asistan · stdio",
      q1: "ECON 102 finalinden kaç almam lazım?",
      calls: ["get_syllabus · ECON 102", "calc_needed_grade"],
      a1: "B+ için finalde en az <b>71</b> gerekiyor. Ağırlıklar syllabus'tan: Midterm %30, Proje %30, Final %40.",
      q2: "Bu ağırlıkları kaydet.",
      ask: {
        title: "Bilkent Asistan onay istiyor",
        tool: "save_grade_weights",
        lines: ["ECON 102", "Midterm %30 · Proje %30 · Final %40", "Yalnızca bu bilgisayara yazılır"],
        deny: "Reddet",
        ok: "Onayla",
      },
    },
    arch: {
      t: "Sunucu senin bilgisayarında çalışır.",
      d: "Claude Desktop, bilkent mcp komutunu stdio üzerinden başlatır; ağ portu açılmaz. Araçların adı, açıklaması ve şeması uygulamanın kendi koduyla aynı kaynaktan gelir; sonuçlar hem metin hem yapılandırılmış veri olarak döner.",
      viewsLabel: "Claude içinde açılan görünümler",
      views: ["Hafta", "Değişiklikler", "Not hesabı", "GPA senaryosu"],
      alt: "Claude Desktop, stdio üzerinden bilkent mcp sunucusuna bağlanır; sunucu okuma araçlarını hemen çalıştırır, kayıt araçları için onay sorar, teslim ve gönderme araçları ise hiç yoktur.",
      input: "Claude",
      inputSub: "stdio",
      core: "bilkent mcp",
      lanes: [
        { label: "26 okuma", sub: "data.db'den" },
        { label: "3 kayıt", sub: "önce sorar" },
        { label: "Teslim yok", sub: "gönderme de" },
      ],
    },
    stats: [
      { n: "30", d: "Claude'un çağırabildiği araç" },
      { n: "3", d: "kayıt aracı, her biri onay ister" },
      { n: "120", d: "dakikada bir arka plan sync'i" },
    ],
  },
  privacy: {
    label: "06 · Gizlilik",
    h2: "Verin bilgisayarından çıkmaz.",
    lead: "Ayrı bir sunucu ya da hesap yok. Her şey bilgisayarındaki tek bir dosyada durur; şifren hiçbir yapay zekâ modeline gitmez.",
    diagramAlt:
      "Moodle, STARS ve okul maili bu bilgisayardaki tek veritabanı dosyasına akar ve sabah özetini üretir.",
    diagram: {
      moodle: "Moodle",
      moodleSub: "token",
      stars: "STARS",
      starsSub: "yalnızca GET",
      mail: "Okul maili",
      mailSub: "salt okunur",
      target: "data.db",
      targetSub: "bu bilgisayar",
      then: "Sabah özeti",
      thenMeta: "08:30",
    },
    facts: [
      {
        icon: "key-round",
        t: "Şifreler anahtar zincirinde",
        d: "Moodle şifren saklanmaz. Mail şifren işletim sisteminin anahtar zincirinde durur.",
      },
      {
        icon: "shield-check",
        t: "Salt okunur",
        d: "Mailin okundu işareti bile değişmez. STARS'ta hiçbir form gönderilmez.",
      },
      {
        icon: "lock",
        t: "Yapay zekâ isteğe bağlı",
        d: "Özet, not hesabı ve bildirimler modelsiz çalışır. Soru sormak istersen modeli sen seçersin.",
      },
    ],
    providers: "Soru-cevapta seçilebilen modeller",
  },
  install: {
    label: "07 · Kurulum",
    h2: "İki dakikada kur.",
    h2Muted: "Ücretsiz ve açık kaynak. Python ya da terminal gerekmez.",
    primary: "Uygulamayı indir",
    others: "Diğer platformlar",
    tabs: { app: "Masaüstü uygulaması", claude: "Claude Desktop", cli: "Terminal" },
    copy: "Kopyala",
    copied: "Kopyalandı",
    app: {
      steps: [
        { t: "Sistemine uygun paketi indir.", d: "Python kurman gerekmez." },
        { t: "Uygulamayı aç, hesaplarını bağla.", d: "Kurulum sekmesi Moodle, mail ve STARS'ı ekler." },
        { t: "Hazır.", d: "Haftan, notların ve değişiklikler iki saatte bir güncellenir." },
      ],
      setup: {
        title: "Kurulum",
        rows: [
          { k: "Moodle", v: "token alındı", ok: true },
          { k: "Okul maili", v: "şifre anahtar zincirinde", ok: true },
          { k: "STARS", v: "giriş penceresi açılacak", ok: false },
        ],
        foot: "İlk sync sonrası özet hazır",
      },
      note: "Uygulama henüz Apple imzalı değil: ilk açılışta sağ tıklayıp Aç'ı seç. Windows SmartScreen çıkarsa Ek bilgi, sonra Yine de çalıştır.",
    },
    claude: {
      steps: [
        { t: ".mcpb eklentisini indir.", d: "Claude Desktop, Ayarlar, Extensions penceresine sürükle." },
        { t: "Terminalde ilk kurulumu bir kez yap.", d: "Moodle ve mail bağlantısı terminalde kurulur; uv gerekir." },
        { t: "Claude'a sor.", d: "\"Bu hafta neyim var?\" diye başlayabilirsin." },
      ],
      dl: "Claude Desktop eklentisi",
      cmt: "ilk kurulum",
    },
    cli: {
      steps: [
        { t: "uv'yi kur.", d: "Python'u da kendisi yönetir." },
        { t: "Kur ve başlat.", d: "init her adımı sırayla sorar." },
        { t: "Kullan.", d: "Tüm komutlar için bilkent features." },
      ],
      comments: ["günlük özet", "bu hafta", "GPA senaryosu", "yarın sınavım var mı?"],
      ask: "yarın sınavım var mı?",
    },
    uvLink: "uv kurulumu",
  },
  faq: {
    h2: "Sık sorulanlar",
    repo: { t: "Kaynak kodu GitHub'da", d: "Kodun tamamı açık: her sürüm, her değişiklik ve açık hatalar orada.", code: "Kodu incele", issues: "Hata bildir" },
    items: [
      { q: "Resmi bir Bilkent uygulaması mı?", a: "Hayır. Bilkent Üniversitesi ile bağlantısı yok; açık kaynak bir öğrenci projesi." },
      { q: "Ücretli mi?", a: "Ücretsiz. Yalnızca OpenAI ya da Gemini gibi bulut bir model bağlarsan kendi API anahtarın ücretlendirilir." },
      { q: "STARS doğrulama kodu nasıl çalışıyor?", a: "Varsayılan olarak açılan pencerede şifreni ve SMS kodunu kendin girersin. İstersen kodu okul mailinden okuyan otomatik girişi açabilirsin; varsayılan olarak kapalıdır." },
      { q: "Şifrelerim nerede tutuluyor?", a: "Moodle şifresi saklanmaz, yalnızca token alınır. Mail şifresi işletim sisteminin anahtar zincirinde durur. Şifre ve kod modele, log'a ya da ekrana gitmez." },
      { q: "Benim yerime ödev teslim eder ya da mail gönderir mi?", a: "Mail asla gönderilmez, yalnızca taslak hazırlanır. Claude'dan ödev teslimi yapılamaz; terminalde de her yükleme dosya ve onay ister." },
      { q: "Claude bağlantısı nasıl çalışıyor?", a: "Claude Desktop, Bilkent Asistan'ı kendi bilgisayarında bir eklenti olarak başlatır; ağ portu açılmaz ve araçlar senin veri dosyanı okur. Hafta, değişiklikler, not hesabı ve GPA senaryosu Claude'un içinde de açılır." },
      { q: "Hata buldum ya da önerim var.", a: "GitHub üzerinden issue ya da pull request açabilirsin." },
    ],
  },
  close: {
    h2: "Uygulamayı indir",
    line: "Ücretsiz ve açık kaynak. macOS, Windows ve Linux.",
    button: "Uygulamayı indir",
    lede: "Moodle, STARS ve okul mailini bilgisayarında okuyan öğrenci asistanı.",
    cols: [
      { h: "Ürün", links: [["Nasıl çalışır", "#nasil"], ["Claude", "#claude"], ["Gizlilik", "#gizlilik"]] },
      { h: "Kurulum", links: [["Masaüstü uygulaması", "#kurulum"], ["Claude Desktop", "#kurulum"], ["Terminal", "#kurulum"]] },
      { h: "Proje", links: [["GitHub", "repo"], ["Sürümler", "releases"], ["Hata bildir", "issues"]] },
    ],
    langLink: "English",
    theme: "Açık ya da koyu tema",
    disclaimer:
      "Bağımsız öğrenci projesi; Bilkent Üniversitesi ile bağlantılı değildir. \"Bilkent\", \"Moodle\" ve \"STARS\" ilgili sahiplerinin adlarıdır.",
  },
};

export type SiteCopy = typeof tr;

const en: SiteCopy = {
  meta: {
    title: "Bilkent Asistan: a student assistant for Moodle, STARS and school mail",
    description:
      "An open-source assistant that reads Moodle, STARS and your school mail on your own computer, finds what changed and writes a morning brief. Not an official Bilkent app.",
    ogDescription: "Three systems, one morning brief. Runs on your computer, read-only, open source.",
  },
  skip: "Skip to content",
  nav: {
    how: "How it works",
    flowLabel: "Flow",
    flow: [
      { t: "Reads", d: "Moodle, STARS and mail, read-only" },
      { t: "Compares", d: "The difference from the last sync" },
      { t: "Summarises", d: "One brief every morning at 08:30" },
    ],
    useLabel: "Ways in",
    use: [
      { t: "Desktop app", d: "No Python needed" },
      { t: "Notifications", d: "One alert per important change" },
      { t: "Terminal", d: "bilkent brief, week, gpa" },
    ],
    cardTitle: "In Claude Desktop",
    cardLine: "30 tools, asks before it saves",
    claude: "Claude",
    privacy: "Privacy",
    faq: "FAQ",
    langSwitch: "TR",
    langSwitchAria: "Türkçeye geç",
    themeAria: "Light or dark theme",
    menuAria: "Menu",
    download: "Download the app",
  },
  hero: {
    h1: "Moodle, STARS and mail. One morning brief.",
    lead: "Bilkent Asistan reads all three systems on your computer every two hours, finds what changed and puts it in one brief in front of you at 08:30 each morning.",
    appTitle: "Bilkent Asistan · Week",
    appAlt: "The week view in the Bilkent Asistan desktop app: classes, a cancelled lecture and tonight's deadline",
    toast: { t: "Deadline moved", time: "now", b: "ECON 102 project moved to 5 December" },
    cta: "Download the app",
    claude: "Add to Claude",
    proof: "Open source. macOS, Windows and Linux. Not an official Bilkent app.",
    alt: "An open laptop and a cup of coffee on a study desk by a window at sunrise",
  },
  problem: {
    label: "01 · The problem",
    items: [
      { t: "Moodle moves deadlines quietly.", d: "A project goes from 28 November to 5 December; you find out when you next open the page.", alt: "An open laptop and scattered course papers on a desk at night" },
      { t: "STARS wants a code every time.", d: "A session lasts less than an hour. You wait for an SMS even to check an exam room.", alt: "A phone with a lit screen on a dark desk" },
      { t: "Cancellations drown in mass mail.", d: "The instructor's mail lands in the same inbox as club and library announcements.", alt: "A pile of envelopes on a desk, only one of them in the light" },
    ],
  },
  turn: {
    label: "02 · The fix",
    h2: "It reads all of it on your computer.",
    d: "Every two hours, in the background. It only reads: it changes nothing and sends nothing.",
    appAlt: "The Bilkent Asistan changes screen: a moved project deadline, a posted grade and a new lab sheet",
  },
  fold: {
    label: "03 · How it works",
    h2: "It reads, compares and summarises.",
    lead: "The panel below runs the app's own logic on sample records. As you scroll it reads all three sources, finds what changed and writes the morning brief.",
    steps: [
      { t: "Reads", d: "Moodle, STARS and school mail, read-only." },
      { t: "Compares", d: "New records, moved dates, posted grades. Mass mail is filtered out." },
      { t: "Summarises", d: "Everything that matters today in one brief." },
    ],
    surfaceLabel: "Sample records from Moodle, STARS and mail being compared and turned into the morning brief",
    status: {
      sync: "sync",
      sample: "sample data",
      read: "records read",
      changes: "changes",
      filtered: "mass mails filtered",
      lines: "line brief",
    },
    marks: { new: "new", changed: "moved", grade: "grade", same: "same", noise: "mass", signal: "instructor" },
    briefTitle: "Morning brief · Tue 08:30",
    briefSections: {
      class: "Classes today",
      exam: "Exams",
      grade: "Grades",
      attendance: "Attendance",
      deadline: "Due",
      change: "Changes",
    },
    cancelled: "cancelled (instructor mail)",
    sources: [
      {
        key: "moodle",
        name: "Moodle",
        how: "assignments · grades · files",
        records: [
          { id: "m-hw", type: "deadline", title: "CS 202 Homework 3", now: "Today 23:59 · not submitted", prev: "Today 23:59 · not submitted", urgent: true },
          { id: "m-proj", type: "deadline", title: "ECON 102 Term project", now: "5 Dec 23:59", prev: "28 Nov 23:59" },
          { id: "m-quiz", type: "grade", title: "MATH 225 Quiz 2", now: "82 / 100", prev: "not graded" },
          { id: "m-file", type: "file", title: "CS 202 Lab 6 sheet", now: "added" },
          { id: "m-ann", type: "announcement", title: "HIST 200 reading list", now: "Friday", prev: "Friday" },
        ],
      },
      {
        key: "stars",
        name: "STARS",
        how: "schedule · exams · attendance",
        records: [
          { id: "s-c1", type: "class", title: "MATH 225 · 10:30", now: "B-Z05", prev: "B-Z05", urgent: true },
          { id: "s-c2", type: "class", title: "CS 202 · 13:30", now: "EE-01", prev: "EE-01", urgent: true },
          { id: "s-ex", type: "exam", title: "ECON 102 Midterm", now: "Thu 18:30 · FF-B05", prev: "Thu 18:30 · FF-B05", urgent: true },
          { id: "s-att", type: "attendance", title: "CS 202 lab attendance", now: "3 of 4 hours left", prev: "4 of 4 hours left", urgent: true },
          { id: "s-gpa", type: "gpa", title: "CGPA", now: "3.12", prev: "3.12" },
        ],
      },
      {
        key: "mail",
        name: "School mail",
        how: "instructor mail",
        records: [
          { id: "e-1", type: "mail", title: "Club fair days", now: "Student Clubs", mass: true },
          { id: "e-2", type: "mail", title: "CS 202: today's class cancelled", now: "CS 202 instructor", cancels: "s-c2" },
          { id: "e-3", type: "mail", title: "Opening hours", now: "Library", mass: true },
          { id: "e-4", type: "mail", title: "New term registration", now: "Sports Centre", mass: true },
        ],
      },
    ],
  },
  surfaces: {
    label: "04 · Ways to use it",
    h2: "Use it the way you like.",
    h2Muted: "App, notifications or terminal: all of them read the same data.",
    app: {
      t: "Desktop app",
      d: "Download, open, connect. Your week, grade math, GPA scenarios and changes in one window.",
      label: "Grade math in the app: the final score CS 202 needs",
      head: "Grade math · CS 202",
      chip: "From syllabus",
      rows: [
        { k: "Midterm · 30%", v: "71" },
        { k: "Homework · 20%", v: "88" },
        { k: "Lab · 10%", v: "95" },
        { k: "Final · 40%", v: "?" },
      ],
      result: "For a B the final needs at least",
      resultValue: "64",
    },
    notify: {
      t: "Notifications and the morning brief",
      d: "A new assignment, a moved deadline or a posted grade arrives as one notification. And a brief every morning.",
      label: "Bilkent Asistan notifications: a moved date, a new grade and the morning brief",
      items: [
        { t: "Deadline moved", time: "now", b: "ECON 102 project moved to 5 December" },
        { t: "New grade", time: "2 h", b: "MATH 225 Quiz 2: 82 / 100" },
        { t: "Morning brief", time: "08:30", b: "2 classes, 1 exam, 1 deadline today" },
      ],
    },
    cli: {
      t: "Terminal",
      d: "For keyboard people: the brief, the week, grade math and GPA scenarios, one command each.",
      label: "Output of the bilkent gpa --if A command in a terminal",
      cmd: "bilkent gpa --if A",
      lines: [
        { k: "term GPA", v: "4.00" },
        { k: "CGPA now", v: "3.12" },
        { k: "CGPA after", v: "3.31" },
      ],
      done: "Local, no model",
    },
  },
  claude: {
    label: "05 · Claude",
    h2: "Ask Claude.",
    h2Muted: "It reads and calculates; before it saves anything, it asks you.",
    toolsLabel: "Tool names",
    groups: [
      {
        t: "Reads and calculates",
        n: "26",
        d: "Your week, changes, exams, attendance, grades, syllabus and mail. It also works out what you need on the final.",
        tools: ["get_week", "list_changes", "get_exams", "get_attendance", "calc_needed_grade", "project_gpa", "search_mail", "read_mail"],
        more: "and 18 more",
      },
      {
        t: "Saves after asking",
        n: "3",
        d: "They write only to the grade math on your computer, and ask for your approval every time.",
        tools: ["save_grade_weights", "set_grade_score", "set_grade_mapping"],
      },
      {
        t: "What it can't do",
        n: "0",
        d: "It can't submit assignments, send mail or sign in to STARS. Those tools don't exist.",
        tools: [],
      },
    ],
    chatLabel: "A conversation in Claude Desktop using Bilkent Asistan tools, with the approval prompt before a save",
    chat: {
      app: "Claude",
      server: "bilkent-asistan · stdio",
      q1: "What do I need on the ECON 102 final?",
      calls: ["get_syllabus · ECON 102", "calc_needed_grade"],
      a1: "For a B+ you need at least <b>71</b> on the final. Weights from the syllabus: midterm 30%, project 30%, final 40%.",
      q2: "Save these weights.",
      ask: {
        title: "Bilkent Asistan asks for approval",
        tool: "save_grade_weights",
        lines: ["ECON 102", "Midterm 30% · Project 30% · Final 40%", "Written to this computer only"],
        deny: "Decline",
        ok: "Approve",
      },
    },
    arch: {
      t: "The server runs on your computer.",
      d: "Claude Desktop starts the bilkent mcp command over stdio; no network port is opened. Tool names, descriptions and schemas come from the same source as the app's own code, and results return as text and as structured data.",
      viewsLabel: "Views that open inside Claude",
      views: ["Week", "Changes", "Grade math", "GPA scenario"],
      alt: "Claude Desktop connects to the bilkent mcp server over stdio; the server runs read tools at once, asks before save tools, and has no submit or send tools at all.",
      input: "Claude",
      inputSub: "stdio",
      core: "bilkent mcp",
      lanes: [
        { label: "26 reads", sub: "from data.db" },
        { label: "3 saves", sub: "ask first" },
        { label: "No submit", sub: "no send either" },
      ],
    },
    stats: [
      { n: "30", d: "tools Claude can call" },
      { n: "3", d: "save tools, each one asks first" },
      { n: "120", d: "minutes between background syncs" },
    ],
  },
  privacy: {
    label: "06 · Privacy",
    h2: "Your data stays on your computer.",
    lead: "No separate server, no account. Everything sits in one file on your computer, and your password never reaches an AI model.",
    diagramAlt: "Moodle, STARS and school mail flow into one database file on this computer, which produces the morning brief.",
    diagram: {
      moodle: "Moodle",
      moodleSub: "token",
      stars: "STARS",
      starsSub: "GET only",
      mail: "School mail",
      mailSub: "read-only",
      target: "data.db",
      targetSub: "this computer",
      then: "Morning brief",
      thenMeta: "08:30",
    },
    facts: [
      {
        icon: "key-round",
        t: "Passwords in the keychain",
        d: "Your Moodle password is not stored. Your mail password stays in your system keychain.",
      },
      {
        icon: "shield-check",
        t: "Read-only",
        d: "Not even a mail's read flag changes. No form is ever submitted on STARS.",
      },
      {
        icon: "lock",
        t: "AI is optional",
        d: "The brief, grade math and notifications run without a model. If you want to ask questions, you pick the model.",
      },
    ],
    providers: "Models you can pick for Q&A",
  },
  install: {
    label: "07 · Install",
    h2: "Set up in two minutes.",
    h2Muted: "Free and open source. No Python, no terminal needed.",
    primary: "Download the app",
    others: "Other platforms",
    tabs: { app: "Desktop app", claude: "Claude Desktop", cli: "Terminal" },
    copy: "Copy",
    copied: "Copied",
    app: {
      steps: [
        { t: "Download the installer for your system.", d: "No Python setup needed." },
        { t: "Open the app and connect your accounts.", d: "The Setup tab links Moodle, mail and STARS." },
        { t: "You're set.", d: "Your week, grades and changes refresh every two hours." },
      ],
      setup: {
        title: "Setup",
        rows: [
          { k: "Moodle", v: "token received", ok: true },
          { k: "School mail", v: "password in the keychain", ok: true },
          { k: "STARS", v: "sign-in window opens next", ok: false },
        ],
        foot: "The brief is ready after the first sync",
      },
      note: "Not Apple-notarized yet: on first launch, right-click and choose Open. If Windows SmartScreen appears, choose More info, then Run anyway.",
    },
    claude: {
      steps: [
        { t: "Download the .mcpb extension.", d: "Drag it into Claude Desktop, Settings, Extensions." },
        { t: "Run the one-time setup in a terminal.", d: "Moodle and mail connect in the terminal; it needs uv." },
        { t: "Ask Claude.", d: "Start with \"What do I have this week?\"" },
      ],
      dl: "Claude Desktop extension",
      cmt: "first-time setup",
    },
    cli: {
      steps: [
        { t: "Install uv.", d: "It manages Python for you." },
        { t: "Install and initialise.", d: "init walks you through each step." },
        { t: "Use it.", d: "Every command: bilkent features. The CLI speaks Turkish." },
      ],
      comments: ["daily brief", "this week", "GPA scenario", "do I have an exam tomorrow?"],
      ask: "yarın sınavım var mı?",
    },
    uvLink: "Installing uv",
  },
  faq: {
    h2: "Common questions",
    repo: { t: "The source is on GitHub", d: "All of the code is open: every release, every change and the open issues are there.", code: "Read the code", issues: "Report a bug" },
    items: [
      { q: "Is this an official Bilkent app?", a: "No. It's an independent open-source student project, not affiliated with Bilkent University." },
      { q: "Does it cost anything?", a: "It's free. You only pay if you connect your own cloud API key, such as OpenAI or Gemini." },
      { q: "How does STARS verification work?", a: "By default you type your password and SMS code yourself in the window that opens. You can turn on auto sign-in, which reads the code from your school mail; it is off by default." },
      { q: "Where are my passwords stored?", a: "Your Moodle password isn't saved, only a token. Mail credentials stay in your system keychain. Passwords and codes never reach a model, a log or the screen." },
      { q: "Will it submit assignments or send mail for me?", a: "It never sends mail; it only drafts. Claude cannot submit assignments; in the terminal every upload asks for the file and your approval." },
      { q: "How does the Claude connection work?", a: "Claude Desktop starts Bilkent Asistan on your own computer as an extension; no network port is opened and the tools read your local data file. The week, changes, grade math and GPA views open inside Claude too." },
      { q: "I found a bug or have a suggestion.", a: "Open an issue or a pull request on GitHub." },
    ],
  },
  close: {
    h2: "Download the app",
    line: "Free and open source. macOS, Windows and Linux.",
    button: "Download the app",
    lede: "A student assistant that reads Moodle, STARS and school mail on your computer.",
    cols: [
      { h: "Product", links: [["How it works", "#nasil"], ["Claude", "#claude"], ["Privacy", "#gizlilik"]] },
      { h: "Install", links: [["Desktop app", "#kurulum"], ["Claude Desktop", "#kurulum"], ["Terminal", "#kurulum"]] },
      { h: "Project", links: [["GitHub", "repo"], ["Releases", "releases"], ["Report a bug", "issues"]] },
    ],
    langLink: "Türkçe",
    theme: "Light or dark theme",
    disclaimer:
      "Independent student project; not affiliated with Bilkent University. \"Bilkent\", \"Moodle\" and \"STARS\" belong to their respective owners.",
  },
};

export const COPY: Record<Lang, SiteCopy> = { tr, en };
