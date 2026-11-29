// v4 copy. Every product fact comes from the repository (README.md, interfaces/mcp_server.py, tools/*).
// The rows in the notes, lists and screenshots are fictional sample data, never a real student's.
// No em dashes in visible text (scroll-craft rule).

export type Lang = "tr" | "en";

/** A note as one of the three systems shows it. Text between [ and ] is the part the assistant
 *  picks out; `to` names the row in the sorted list that it becomes. */
export interface Note { src: "moodle" | "stars" | "mail"; from: string; text: string; to: "a" | "b" | "c" | "d" }
export interface Row { id: "a" | "b" | "c" | "d"; when: string; tag: string; title: string; meta: string }

const tr = {
  meta: {
    title: "Bilkent Asistan: Moodle, STARS ve okul maili tek uygulamada",
    description:
      "Moodle, STARS ve okul mailini kendi bilgisayarında okuyan, değişeni bulup haftanı sıraya koyan ücretsiz, açık kaynak öğrenci asistanı. Resmi bir Bilkent uygulaması değildir.",
    ogDescription: "Üç sistem, tek hafta, her sabah tek özet. Bilgisayarında çalışır, salt okunur, açık kaynak.",
  },
  skip: "İçeriğe geç",
  nav: {
    links: [["Nasıl çalışır", "#nasil"], ["Gizlilik", "#gizlilik"], ["Kurulum", "#kurulum"], ["SSS", "#sss"]] as [string, string][],
    download: "İndir",
    langSwitch: "EN",
    langSwitchAria: "Switch to English",
    ribbon: ["Ücretsiz ve açık kaynak", "macOS", "Windows", "Linux", "Claude Desktop eklentisi"],
  },
  hero: {
    h1a: "Moodle, STARS ve mail.",
    h1b: "Tek haftada, sıralı.",
    lede: "Bilkent Asistan üç sistemi senin bilgisayarında okur, değişeni bulur ve haftanı sıraya koyar. Her sabah 08:30'da da tek bir özet.",
    cta: "Uygulamayı indir",
    alt: "Claude'a ekle",
    fine: "Ücretsiz ve açık kaynak. Resmi bir Bilkent uygulaması değildir.",
    appTitle: "Bilkent Asistan",
    appAlt: "Bilkent Asistan masaüstü uygulamasının Bugün ekranı: 48 saat içindeki teslim, yaklaşan sınav, bugünkü dersler ve devamsızlık uyarısı",
    toasts: [
      { t: "Sabah özeti", time: "08:30", b: "2 ders, 1 teslim, perşembe sınav" },
      { t: "Son tarih değişti", time: "dün", b: "ECON 102 projesi 5 Aralık'a alındı" },
    ],
  },
  tidy: {
    h2: "Dağınık gelen her şey tek listede.",
    lede: "Ödev Moodle'da, devamsızlık STARS'ta, ders iptali mailde. Bilkent Asistan üçünü de okur ve önemli olanı gününe ve dersine göre dizer.",
    left: "Üç ayrı yerden geliyor",
    right: "Asistan sıraya koyar",
    run: "Sırala",
    again: "Baştan",
    label: "Moodle, STARS ve mailden gelen dört örnek notun asistan tarafından günlük listeye dönüşmesi",
    notes: [
      { src: "moodle", from: "Moodle · CS 202", text: "Homework 3 için son teslim [bugün 23:59].", to: "a" },
      { src: "mail", from: "Mail · CS 202 asistanı", text: "Bugünkü 13:30 dersi [iptal], lab saati değişmedi.", to: "b" },
      { src: "stars", from: "STARS · Devamsızlık", text: "CS 202 lab: [8 saatin 5'i] kaçırıldı.", to: "c" },
      { src: "moodle", from: "Moodle · ECON 102", text: "Midterm [3 Aralık 18:30], salon FF-B05.", to: "d" },
    ] as Note[],
    rows: [
      { id: "b", when: "13:30", tag: "İptal", title: "CS 202 dersi", meta: "mail" },
      { id: "a", when: "23:59", tag: "Teslim", title: "CS 202 Homework 3", meta: "15 sa" },
      { id: "d", when: "Per 18:30", tag: "Sınav", title: "ECON 102 Midterm", meta: "FF-B05" },
      { id: "c", when: "Lab", tag: "Devam", title: "CS 202 lab", meta: "3 saat hakkın kaldı" },
    ] as Row[],
    today: "Salı · 1 Aralık",
  },
  changes: {
    h2: "Bir şey değişince ilk sen bil.",
    lede: "Her okuma bir öncekiyle karşılaştırılır. Ertelenen teslim, girilen not, yeni föy: hepsi tek listede, önemlisi en üstte.",
    points: [
      { t: "Tarih değişti", d: "Eski ve yeni son tarih yan yana." },
      { t: "Not girildi", d: "Puanını Moodle'ı açmadan gör." },
      { t: "Toplu duyurular ayıklanır", d: "Kulüp ve kütüphane mailleri araya karışmaz." },
    ],
    appTitle: "Değişiklikler",
    appAlt: "Değişiklikler ekranı: ertelenen ECON 102 projesi, girilen MATH 225 notu, yeni CS 202 föyü",
  },
  notify: {
    h2: "Sabah 08:30'da tek özet.",
    lede: "Uygulama arka planda iki saatte bir okur. Önemli bir şey değişirse tek bildirim gelir, her sabah da günün özeti.",
    label: "Bilkent Asistan bildirimleri: sabah özeti, yeni not ve tarih değişikliği",
    items: [
      { t: "Sabah özeti", time: "08:30", b: "2 ders, 1 teslim bugün. Perşembe ECON 102 Midterm." },
      { t: "Yeni not", time: "dün", b: "MATH 225 Quiz 2: 82 / 100" },
      { t: "Son tarih değişti", time: "dün", b: "ECON 102 projesi 28 Kasım'dan 5 Aralık'a alındı" },
    ],
  },
  academic: {
    h2: "Notunu, devamını ve sınavını bil.",
    lede: "Syllabus ağırlıklarıyla finalden kaç alman gerektiğini hesaplar, devamsızlık sınırına ne kaldığını ve sıradaki sınavın salonunu gösterir.",
    cards: [
      { id: "grade", t: "Not hesabı", d: "Hedef notun için finalde gereken puan.", alt: "Not hesabı ekranı: ECON 102 için hedef 70'te finalden 59.3 gerekiyor" },
      { id: "attendance", t: "Devamsızlık", d: "Syllabus sınırına kaç saat kaldı.", alt: "Devamsızlık ekranı: CS 202 labında 3 saat hak kaldı" },
      { id: "exams", t: "Sınavlar", d: "Tarih, saat ve salon, mailden teyitli.", alt: "Sınavlar ekranı: ECON 102 Midterm, MATH 225 Quiz 3, CS 202 Final" },
      { id: "gpa", t: "GPA senaryosu", d: "Bu dönemin harfleriyle CGPA'n ne olur.", alt: "GPA ekranı: dönem harfleriyle hesaplanan CGPA" },
    ],
  },
  claude: {
    h2: "Ya da Claude'a sor.",
    lede: "Claude Desktop eklentisiyle aynı veriyi sohbetten oku. Okur ve hesaplar; bir şey kaydetmeden önce sana sorar.",
    groups: [
      { n: "26", t: "Okur ve hesaplar", d: "Haftan, sınavların, notların, syllabus ve mail." },
      { n: "3", t: "Sorarak kaydeder", d: "Yalnızca not hesabına yazar, her seferinde onay ister." },
      { n: "0", t: "Teslim ve gönderim", d: "Ödev teslim edemez, mail gönderemez. Bu araçlar yok." },
    ],
    label: "Claude Desktop'ta Bilkent Asistan ile bir konuşma ve kayıt öncesi onay penceresi",
    chat: {
      q1: "ECON 102 finalinden kaç almam lazım?",
      calls: ["get_syllabus", "calc_needed_grade"],
      a1: "70 için finalde en az <b>59.3</b> gerekiyor. Ağırlıklar syllabus'tan: Midterm %30, Proje %30, Final %40.",
      q2: "Bu ağırlıkları kaydet.",
      ask: { title: "Bilkent Asistan onay istiyor", lines: ["ECON 102 · Midterm %30, Proje %30, Final %40", "Yalnızca bu bilgisayara yazılır"], deny: "Reddet", ok: "Onayla" },
    },
  },
  privacy: {
    h2: "Verin bilgisayarından çıkmaz.",
    lede: "Ayrı bir sunucu ya da hesap yok. Okunan her şey bilgisayarındaki tek bir dosyada durur.",
    button: "Kaynak kodu oku",
    file: { t: "data.db", d: "bu bilgisayar", rows: [["Moodle", "salt okunur"], ["STARS", "salt okunur"], ["Okul maili", "salt okunur"]] as [string, string][] },
    facts: [
      "Moodle şifren saklanmaz; yalnızca bir giriş anahtarı alınır.",
      "Mail şifren işletim sisteminin anahtar zincirinde durur.",
      "Salt okunur: mailin okundu işareti bile değişmez, STARS'ta hiçbir form gönderilmez.",
      "Özet, not hesabı ve bildirimler yapay zekâ olmadan çalışır.",
      "Soru sormak için modeli sen seçersin; şifre ve doğrulama kodu hiçbir modele gitmez.",
    ],
  },
  students: {
    h2: "Bilkent öğrencileri için.",
    d: "Bir öğrenci projesi. Dersleri, sınav salonlarını ve syllabus kurallarını senin hesabınla, senin bilgisayarında okur.",
    cta: "Uygulamayı indir",
    alt: "Gün doğarken boş bir kampüs yolu, ağaçlar ve binalar",
  },
  install: {
    h2: "İki kurulum yolu, ikisi de ücretsiz.",
    lede: "İkisi de açık kaynak ve aynı veriyi okur; istersen ikisini birlikte kullan.",
    app: {
      t: "Masaüstü uygulaması",
      big: "Ücretsiz",
      sub: "macOS, Windows ve Linux. Python gerekmez.",
      items: ["Bugün, hafta, sınavlar ve değişiklikler", "Not hesabı, GPA ve devamsızlık", "Bildirim ve sabah özeti"],
      cta: "Uygulamayı indir",
      others: "Diğer sistemler",
    },
    claude: {
      t: "Claude Desktop eklentisi",
      big: "26 araç",
      sub: "Claude'a sor; kaydetmeden önce onaylarsın.",
      items: ["Eklentiyi Claude Desktop'a sürükle", "İlk kurulumu terminalde bir kez yap", "\"Bu hafta neyim var?\" diye sor"],
      cta: "Eklentiyi indir",
      cmd: "uvx bilkent-asistan init",
      copy: "Kopyala",
      uv: "uv kurulumu",
    },
    note: "Uygulama henüz Apple imzalı değil: ilk açılışta sağ tıklayıp Aç'ı seç. Windows SmartScreen çıkarsa Ek bilgi, sonra Yine de çalıştır.",
  },
  faq: {
    h2: "Sık sorulanlar",
    items: [
      { q: "Resmi bir Bilkent uygulaması mı?", a: "Hayır. Bilkent Üniversitesi ile bağlantısı yok; açık kaynak bir öğrenci projesi." },
      { q: "Ücretli mi?", a: "Ücretsiz. Yalnızca OpenAI ya da Gemini gibi bulut bir model bağlarsan kendi API anahtarın ücretlendirilir." },
      { q: "STARS doğrulama kodu nasıl çalışıyor?", a: "Varsayılan olarak açılan pencerede şifreni ve SMS kodunu kendin girersin. İstersen kodu okul mailinden okuyan otomatik girişi açabilirsin; varsayılan olarak kapalıdır." },
      { q: "Şifrelerim nerede tutuluyor?", a: "Moodle şifresi saklanmaz, yalnızca giriş anahtarı alınır. Mail şifresi işletim sisteminin anahtar zincirinde durur. Şifre ve kod modele, kayıt dosyasına ya da ekrana gitmez." },
      { q: "Benim yerime ödev teslim eder ya da mail gönderir mi?", a: "Mail asla gönderilmez, yalnızca taslak hazırlanır. Claude'dan ödev teslimi yapılamaz; terminalde de her yükleme dosya ve onay ister." },
      { q: "Claude bağlantısı nasıl çalışıyor?", a: "Claude Desktop, Bilkent Asistan'ı kendi bilgisayarında bir eklenti olarak başlatır; ağ portu açılmaz ve araçlar senin veri dosyanı okur." },
      { q: "Hata buldum ya da önerim var.", a: "GitHub üzerinden issue ya da pull request açabilirsin." },
    ],
  },
  close: {
    h2: "Pazartesi sabahına hazır uyan.",
    line: "Ücretsiz ve açık kaynak. macOS, Windows ve Linux.",
    button: "Uygulamayı indir",
    cols: [
      { h: "Ürün", links: [["Nasıl çalışır", "#nasil"], ["Claude", "#claude"], ["Gizlilik", "#gizlilik"], ["SSS", "#sss"]] },
      { h: "Proje", links: [["GitHub", "repo"], ["Sürümler", "releases"], ["Hata bildir", "issues"]] },
    ] as Array<{ h: string; links: [string, string][] }>,
    langLink: "English",
    disclaimer: "Bağımsız öğrenci projesi; Bilkent Üniversitesi ile bağlantılı değildir. \"Bilkent\", \"Moodle\" ve \"STARS\" ilgili sahiplerinin adlarıdır.",
  },
};

export type SiteCopy = typeof tr;

const en: SiteCopy = {
  meta: {
    title: "Bilkent Asistan: Moodle, STARS and school mail in one app",
    description:
      "A free, open source student assistant that reads Moodle, STARS and your school mail on your own computer, finds what changed and puts your week in order. Not an official Bilkent app.",
    ogDescription: "Three systems, one week, one brief every morning. Runs on your computer, read only, open source.",
  },
  skip: "Skip to content",
  nav: {
    links: [["How it works", "#nasil"], ["Privacy", "#gizlilik"], ["Install", "#kurulum"], ["FAQ", "#sss"]],
    download: "Download",
    langSwitch: "TR",
    langSwitchAria: "Türkçeye geç",
    ribbon: ["Free and open source", "macOS", "Windows", "Linux", "Claude Desktop extension"],
  },
  hero: {
    h1a: "Moodle, STARS and mail.",
    h1b: "One week, in order.",
    lede: "Bilkent Asistan reads all three on your own computer, finds what changed and puts your week in order. Plus one brief every morning at 08:30.",
    cta: "Download the app",
    alt: "Add to Claude",
    fine: "Free and open source. Not an official Bilkent app.",
    appTitle: "Bilkent Asistan",
    appAlt: "The Today screen of the Bilkent Asistan desktop app: a deadline within 48 hours, the next exam, today's classes and an attendance warning",
    toasts: [
      { t: "Morning brief", time: "08:30", b: "2 classes, 1 deadline, exam on Thursday" },
      { t: "Deadline moved", time: "yesterday", b: "ECON 102 project moved to 5 December" },
    ],
  },
  tidy: {
    h2: "Everything scattered lands in one list.",
    lede: "Homework lives in Moodle, attendance in STARS, a cancelled class in your mail. Bilkent Asistan reads all three and lines up what matters by day and course.",
    left: "Arrives from three places",
    right: "The assistant sorts it",
    run: "Sort it",
    again: "Again",
    label: "Four sample notes from Moodle, STARS and mail turning into one list for the day",
    notes: [
      { src: "moodle", from: "Moodle · CS 202", text: "Homework 3 is due [today at 23:59].", to: "a" },
      { src: "mail", from: "Mail · CS 202 assistant", text: "Today's 13:30 class is [cancelled], the lab is unchanged.", to: "b" },
      { src: "stars", from: "STARS · Attendance", text: "CS 202 lab: [5 of 8 hours] missed.", to: "c" },
      { src: "moodle", from: "Moodle · ECON 102", text: "Midterm on [3 December 18:30], room FF-B05.", to: "d" },
    ],
    rows: [
      { id: "b", when: "13:30", tag: "Cancelled", title: "CS 202 class", meta: "mail" },
      { id: "a", when: "23:59", tag: "Due", title: "CS 202 Homework 3", meta: "15 h" },
      { id: "d", when: "Thu 18:30", tag: "Exam", title: "ECON 102 Midterm", meta: "FF-B05" },
      { id: "c", when: "Lab", tag: "Attendance", title: "CS 202 lab", meta: "3 hours left" },
    ],
    today: "Tuesday · 1 December",
  },
  changes: {
    h2: "Know first when something changes.",
    lede: "Every read is compared with the one before. A moved deadline, a posted grade, a new handout: all in one list, the important ones on top.",
    points: [
      { t: "Deadline moved", d: "Old and new date side by side." },
      { t: "Grade posted", d: "See your score without opening Moodle." },
      { t: "Mass mail filtered", d: "Club and library mail stays out of the way." },
    ],
    appTitle: "Changes",
    appAlt: "The Changes screen: a moved ECON 102 project, a posted MATH 225 grade, a new CS 202 handout",
  },
  notify: {
    h2: "One brief at 08:30.",
    lede: "The app reads in the background every two hours. When something important changes you get one notification, and every morning the day's brief.",
    label: "Bilkent Asistan notifications: the morning brief, a new grade and a moved deadline",
    items: [
      { t: "Morning brief", time: "08:30", b: "2 classes, 1 deadline today. ECON 102 Midterm on Thursday." },
      { t: "New grade", time: "yesterday", b: "MATH 225 Quiz 2: 82 / 100" },
      { t: "Deadline moved", time: "yesterday", b: "ECON 102 project moved from 28 November to 5 December" },
    ],
  },
  academic: {
    h2: "Know your grade, attendance and exams.",
    lede: "It works out what you need on the final from the syllabus weights, shows how much attendance you have left and where your next exam is.",
    cards: [
      { id: "grade", t: "Grade calculator", d: "What you need on the final for your target.", alt: "The grade screen: ECON 102 needs 59.3 on the final for a 70" },
      { id: "attendance", t: "Attendance", d: "Hours left before the syllabus limit.", alt: "The attendance screen: 3 hours left in the CS 202 lab" },
      { id: "exams", t: "Exams", d: "Date, time and room, confirmed by mail.", alt: "The exams screen: ECON 102 Midterm, MATH 225 Quiz 3, CS 202 Final" },
      { id: "gpa", t: "GPA scenario", d: "Your CGPA with this term's letters.", alt: "The GPA screen: CGPA worked out from this term's letters" },
    ],
  },
  claude: {
    h2: "Or ask Claude.",
    lede: "With the Claude Desktop extension, read the same data from a chat. It reads and works things out, and asks you before it saves anything.",
    groups: [
      { n: "26", t: "Reads and works out", d: "Your week, exams, grades, syllabus and mail." },
      { n: "3", t: "Saves only when asked", d: "Writes only to the grade calculator, with your approval each time." },
      { n: "0", t: "Submitting and sending", d: "It cannot submit homework or send mail. Those tools do not exist." },
    ],
    label: "A conversation with Bilkent Asistan in Claude Desktop and the approval prompt before a save",
    chat: {
      q1: "What do I need on the ECON 102 final?",
      calls: ["get_syllabus", "calc_needed_grade"],
      a1: "For a 70 you need at least <b>59.3</b> on the final. Weights from the syllabus: Midterm 30%, Project 30%, Final 40%.",
      q2: "Save these weights.",
      ask: { title: "Bilkent Asistan asks for approval", lines: ["ECON 102 · Midterm 30%, Project 30%, Final 40%", "Written to this computer only"], deny: "Deny", ok: "Approve" },
    },
  },
  privacy: {
    h2: "Your data stays on your computer.",
    lede: "No separate server, no account. Everything it reads lives in one file on your computer.",
    button: "Read the source",
    file: { t: "data.db", d: "this computer", rows: [["Moodle", "read only"], ["STARS", "read only"], ["School mail", "read only"]] },
    facts: [
      "Your Moodle password is never stored; only a sign-in key is kept.",
      "Your mail password stays in your operating system's keychain.",
      "Read only: not even a mail's read mark changes, and no form is ever sent on STARS.",
      "The brief, grade calculator and notifications work without any AI.",
      "To ask questions you choose the model; passwords and codes never reach one.",
    ],
  },
  students: {
    h2: "Made for Bilkent students.",
    d: "A student project. It reads your courses, exam rooms and syllabus rules with your account, on your computer.",
    cta: "Download the app",
    alt: "An empty campus path at sunrise, with trees and buildings",
  },
  install: {
    h2: "Two ways to install, both free.",
    lede: "Both are open source and read the same data; use both if you like.",
    app: {
      t: "Desktop app",
      big: "Free",
      sub: "macOS, Windows and Linux. No Python needed.",
      items: ["Today, week, exams and changes", "Grade calculator, GPA and attendance", "Notifications and the morning brief"],
      cta: "Download the app",
      others: "Other systems",
    },
    claude: {
      t: "Claude Desktop extension",
      big: "26 tools",
      sub: "Ask Claude; you approve before anything is saved.",
      items: ["Drag the extension into Claude Desktop", "Run the first setup once in a terminal", "Ask \"What do I have this week?\""],
      cta: "Download the extension",
      cmd: "uvx bilkent-asistan init",
      copy: "Copy",
      uv: "Install uv",
    },
    note: "The app is not Apple signed yet: on first launch, right click it and choose Open. If Windows SmartScreen appears, choose More info, then Run anyway.",
  },
  faq: {
    h2: "Questions",
    items: [
      { q: "Is this an official Bilkent app?", a: "No. It has no connection to Bilkent University; it is an open source student project." },
      { q: "Does it cost anything?", a: "It is free. Only if you connect a cloud model such as OpenAI or Gemini is your own API key charged." },
      { q: "How does the STARS verification code work?", a: "By default you type your password and SMS code into a window yourself. You can turn on an automatic sign-in that reads the code from your school mail; it is off by default." },
      { q: "Where are my passwords kept?", a: "Your Moodle password is not stored, only a sign-in key. Your mail password stays in the operating system's keychain. Passwords and codes never reach a model, a log file or the screen." },
      { q: "Will it submit homework or send mail for me?", a: "Mail is never sent, only drafted. Homework cannot be submitted from Claude; in the terminal every upload asks for a file and a confirmation." },
      { q: "How does the Claude connection work?", a: "Claude Desktop starts Bilkent Asistan as an extension on your own computer; no network port is opened and the tools read your own data file." },
      { q: "I found a bug or have an idea.", a: "Open an issue or a pull request on GitHub." },
    ],
  },
  close: {
    h2: "Wake up ready for Monday.",
    line: "Free and open source. macOS, Windows and Linux.",
    button: "Download the app",
    cols: [
      { h: "Product", links: [["How it works", "#nasil"], ["Claude", "#claude"], ["Privacy", "#gizlilik"], ["FAQ", "#sss"]] },
      { h: "Project", links: [["GitHub", "repo"], ["Releases", "releases"], ["Report a bug", "issues"]] },
    ],
    langLink: "Türkçe",
    disclaimer: "An independent student project, not affiliated with Bilkent University. \"Bilkent\", \"Moodle\" and \"STARS\" belong to their respective owners.",
  },
};

export const COPY: Record<Lang, SiteCopy> = { tr, en };
