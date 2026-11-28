export type Lang = "tr" | "en";

export interface FeatureCopy {
  title: string;
  description: string;
  warm?: boolean;
  tags?: string[];
}

export interface PrivacyItem {
  title: string;
  description: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface SiteCopy {
  nav: {
    features: string;
    privacy: string;
    install: string;
    faq: string;
    langAria: string;
    themeAria: string;
  };
  hero: {
    badge1: string;
    badge2: string;
    titleBefore: string;
    titleAccent: string;
    lead: string;
    download: string;
    claude: string;
    hint: string;
    mockAria: string;
  };
  mock: {
    title: string;
    today: string;
    cancel: string;
    exams: string;
    exam1: string;
    due: string;
    due1: string;
    notsub: string;
    new: string;
    new1: string;
    new2: string;
    att: string;
    att1: string;
  };
  features: {
    eyebrow: string;
    title: string;
    lead: string;
    items: FeatureCopy[];
  };
  privacy: {
    eyebrow: string;
    title: string;
    lead: string;
    items: PrivacyItem[];
  };
  install: {
    eyebrow: string;
    title: string;
    lead: string;
    tabs: {
      app: string;
      claude: string;
      cli: string;
    };
    copy: string;
    app: {
      s1: string;
      s1d: string;
      s2: string;
      s2d: string;
      s3: string;
      s3d: string;
      notePrefix: string;
      noteBeforeOpen: string;
      noteOpen: string;
      noteAfterOpen: string;
    };
    claude: {
      s1: string;
      s1d: string;
      s2: string;
      s2dBeforeUv: string;
      s2dAfterUv: string;
      s3: string;
      s3d: string;
      dl: string;
      cmt: string;
    };
    cli: {
      s1BeforeUv: string;
      s1AfterUv: string;
      s1d: string;
      s2: string;
      s2dAfterInit: string;
      s3: string;
      s3dBeforeCmd: string;
      s3dAfterCmd: string;
      c1: string;
      c2: string;
      c3: string;
      c4: string;
      c5: string;
    };
  };
  faq: {
    eyebrow: string;
    title: string;
    items: FaqItem[];
  };
  footer: {
    disclaimer: string;
    releases: string;
    issues: string;
  };
}

export const COPY: Record<Lang, SiteCopy> = {
  tr: {
    nav: {
      features: "Özellikler",
      privacy: "Gizlilik",
      install: "Kurulum",
      faq: "SSS",
      langAria: "Dil / Language",
      themeAria: "Tema",
    },
    hero: {
      badge1: "Açık kaynak",
      badge2: "macOS · Windows · Linux",
      titleBefore: "Moodle, STARS ve okul mailin ",
      titleAccent: "tek yerde.",
      lead: "Ödevler, sınavlar, notlar, devam durumu ve hoca mailleri. Hepsi kendi bilgisayarında, tek ekranda.",
      download: "İndir",
      claude: "Claude Desktop'a ekle",
      hint: "Resmi bir Bilkent uygulaması değildir.",
      mockAria: "Örnek sabah özeti",
    },
    mock: {
      title: "Sabah özeti · Salı 24 Kasım",
      today: "Bugün dersler",
      cancel: "iptal (hoca maili)",
      exams: "Sınavlar",
      exam1: "Per 26 · ECON 102 Midterm · 18:30 · FF-B05",
      due: "Teslimler",
      due1: "Bugün 23:59 · CS 202 Homework 3",
      notsub: "teslim edilmedi",
      new: "Yeni",
      new1: "MATH 225 Quiz 2 notu: 82/100",
      new2: "ECON 102 Proje son tarihi 5 Ara'ya alındı",
      att: "Devam",
      att1: "CS 202 lab: 3/4 saat hakkın kaldı",
    },
    features: {
      eyebrow: "Özellikler",
      title: "Üç sistem, tek özet.",
      lead: "Arka planda güncellenir, yalnızca değişen şeyleri öne çıkarır.",
      items: [
        {
          title: "Sabah özeti",
          description:
            "Günün dersleri, yaklaşan teslimler, sınavlar ve devam durumu tek özette.",
        },
        {
          title: "Değişiklik bildirimleri",
          description:
            "Yeni ödev, ertelenen teslim, girilen not veya güncellenen syllabus olduğunda haber verir.",
        },
        {
          title: "Not ve GPA hesabı",
          description:
            "Syllabus ağırlıklarıyla güncel puanını, finalde gereken notu ve CGPA senaryolarını hesaplar.",
        },
        {
          title: "STARS ve takvim",
          description:
            "Sınav derslikleri, ders programı, kalan devamsızlık hakkı ve transkript. Takvimine .ics olarak aktarabilirsin.",
        },
        {
          title: "Süzülmüş okul maili",
          description:
            "Toplu duyuruları ayırır; hoca maillerini ve ders iptallerini öne çıkarır. Taslak yazar, mail göndermez.",
        },
        {
          title: "Soru-cevap",
          description:
            "Claude Desktop veya kendi seçtiğin modelle derslerin ve notların hakkında soru sorabilirsin.",
          warm: true,
          tags: ["Claude (MCP)", "Ollama", "OpenAI", "Gemini", "OpenRouter"],
        },
      ],
    },
    privacy: {
      eyebrow: "Gizlilik",
      title: "Verin bilgisayarında kalır.",
      lead: "Ayrı bir sunucu ya da hesap yok. Uygulama doğrudan senin makinende çalışır.",
      items: [
        {
          title: "Yerel veritabanı",
          description:
            "Tüm veriler bilgisayarındaki tek bir SQLite dosyasında durur.",
        },
        {
          title: "Şifreler keychain'de",
          description:
            "Moodle için yalnızca token tutulur; mail şifresi işletim sisteminin anahtar zincirinde saklanır.",
        },
        {
          title: "Salt okunur",
          description:
            "STARS'ta form gönderilmez, maillerin okundu durumu değişmez. Ödev teslimi yalnız senin onayınla yapılır.",
        },
        {
          title: "Yapay zekâ isteğe bağlı",
          description:
            "Özet, not hesabı ve bildirimler modelsiz çalışır. Ollama ile soru-cevap da tamamen çevrimdışı kalır.",
        },
      ],
    },
    install: {
      eyebrow: "Kurulum",
      title: "Nasıl kurulur",
      lead: "Masaüstü uygulaması, Claude eklentisi veya terminal. Üçü de aynı yerel çekirdeği kullanır.",
      tabs: {
        app: "Masaüstü uygulaması",
        claude: "Claude Desktop",
        cli: "Terminal",
      },
      copy: "Kopyala",
      app: {
        s1: "Sistemine uygun paketi indir.",
        s1d: "Python kurman gerekmez.",
        s2: "Uygulamayı açıp hesaplarını bağla.",
        s2d: "Kurulum sekmesinden Moodle, mail ve STARS'ı ekle.",
        s3: "Hazır.",
        s3d: "Haftan, notların ve değişiklikler iki saatte bir güncellenir.",
        notePrefix: "Not:",
        noteBeforeOpen:
          " Uygulama henüz Apple imzalı değil. İlk açılışta sağ tıklayıp ",
        noteOpen: "Aç",
        noteAfterOpen:
          '\'ı seç. Windows SmartScreen çıkarsa "Ek bilgi" → "Yine de çalıştır".',
      },
      claude: {
        s1: ".mcpb eklentisini indir.",
        s1d: "Claude Desktop → Settings → Extensions penceresine sürükle.",
        s2: "Terminalde ilk kurulumu bir kez yap.",
        s2dBeforeUv: "Moodle ve mail bağlantısı terminalde kurulur. ",
        s2dAfterUv: " gerekir.",
        s3: "Claude'a sor.",
        s3d: '"Bu hafta neyim var?" diye sorabilirsin.',
        dl: "Claude Desktop eklentisi",
        cmt: "ilk kurulum",
      },
      cli: {
        s1BeforeUv: "",
        s1AfterUv: "'yi kur.",
        s1d: "Python'u da kendisi yönetir.",
        s2: "Kur ve başlat.",
        s2dAfterInit: " her adımı sırayla sorar.",
        s3: "Kullan.",
        s3dBeforeCmd: "Tüm komutlar için ",
        s3dAfterCmd: ".",
        c1: "günlük özet",
        c2: "bu hafta",
        c3: "finalden kaç lazım",
        c4: "GPA senaryosu",
        c5: "yarın sınavım var mı?",
      },
    },
    faq: {
      eyebrow: "SSS",
      title: "Sık sorulanlar",
      items: [
        {
          question: "Resmi bir Bilkent uygulaması mı?",
          answer:
            "Hayır. Bilkent Üniversitesi ile bir bağlantısı yok; açık kaynak bir öğrenci projesi.",
        },
        {
          question: "Ücretli mi?",
          answer:
            "Ücretsiz. Yalnızca OpenAI veya Gemini gibi bulut bir model bağlarsan kendi API anahtarın ücretlendirilir.",
        },
        {
          question: "STARS doğrulama kodu nasıl çalışıyor?",
          answer:
            "Varsayılan olarak açılan pencerede şifreni ve SMS kodunu kendin girersin. İstersen kodu okul mailinden okuyan otomatik girişi açabilirsin.",
        },
        {
          question: "Şifrelerim nerede tutuluyor?",
          answer:
            "Moodle şifresi saklanmaz, yalnızca token alınır. Mail şifresi işletim sisteminin keychain'inde durur.",
        },
        {
          question: "Benim yerime ödev teslim eder ya da mail gönderir mi?",
          answer:
            "Mail asla gönderilmez, sadece taslak hazırlanır. Ödev yükleme ise her seferinde dosya ve onay ister; süreli ödevlere dokunulmaz.",
        },
        {
          question: "Hata buldum ya da önerim var.",
          answer: "GitHub üzerinden issue veya pull request açabilirsin.",
        },
      ],
    },
    footer: {
      disclaimer:
        'Bağımsız öğrenci projesi; Bilkent Üniversitesi ile bağlantılı değildir. "Bilkent", "Moodle" ve "STARS" ilgili sahiplerinin adlarıdır.',
      releases: "Sürümler",
      issues: "Hata bildir",
    },
  },
  en: {
    nav: {
      features: "Features",
      privacy: "Privacy",
      install: "Install",
      faq: "FAQ",
      langAria: "Dil / Language",
      themeAria: "Theme",
    },
    hero: {
      badge1: "Open source",
      badge2: "macOS · Windows · Linux",
      titleBefore: "Moodle, STARS, and school mail ",
      titleAccent: "in one place.",
      lead: "Assignments, exams, grades, attendance, and instructor emails, all kept locally on your computer.",
      download: "Download",
      claude: "Add to Claude Desktop",
      hint: "Not an official Bilkent app.",
      mockAria: "Sample morning brief",
    },
    mock: {
      title: "Morning brief · Tue 24 Nov",
      today: "Classes today",
      cancel: "cancelled (instructor mail)",
      exams: "Exams",
      exam1: "Thu 26 · ECON 102 Midterm · 18:30 · FF-B05",
      due: "Due",
      due1: "Today 23:59 · CS 202 Homework 3",
      notsub: "not submitted",
      new: "New",
      new1: "MATH 225 Quiz 2 grade: 82/100",
      new2: "ECON 102 Project deadline moved to 5 Dec",
      att: "Attendance",
      att1: "CS 202 lab: 3 of 4 allowed hours left",
    },
    features: {
      eyebrow: "Features",
      title: "Three systems, one view.",
      lead: "Syncs in the background and surfaces what actually changed.",
      items: [
        {
          title: "Morning brief",
          description:
            "Today's classes, upcoming deadlines, exams, and attendance in one summary.",
        },
        {
          title: "Change alerts",
          description:
            "Notifies you when an assignment drops, a deadline moves, or a grade is posted.",
        },
        {
          title: "Grades & GPA",
          description:
            "Calculates weighted scores, what you need on the final, and CGPA scenarios.",
        },
        {
          title: "STARS & calendar",
          description:
            "Exam rooms, timetable, remaining absences, and transcript, plus .ics calendar export.",
        },
        {
          title: "Filtered school mail",
          description:
            "Separates mass announcements from instructor emails and cancellations. Drafts only, never sends.",
        },
        {
          title: "Ask questions",
          description:
            "Ask about your schedule or grades from Claude Desktop or any model you connect.",
          warm: true,
          tags: ["Claude (MCP)", "Ollama", "OpenAI", "Gemini", "OpenRouter"],
        },
      ],
    },
    privacy: {
      eyebrow: "Privacy",
      title: "Everything stays on your machine.",
      lead: "No external server or account. The app runs directly on your computer.",
      items: [
        {
          title: "Local database",
          description:
            "All data is stored in a single SQLite file on your disk.",
        },
        {
          title: "OS keychain",
          description:
            "Moodle stores a token, not your password; mail credentials stay in your system keychain.",
        },
        {
          title: "Read-only",
          description:
            "Nothing is submitted on STARS and email read flags stay untouched. Uploads always ask first.",
        },
        {
          title: "AI is optional",
          description:
            "Briefs, grade math, and alerts work without AI. Use Ollama to keep Q&A offline too.",
        },
      ],
    },
    install: {
      eyebrow: "Install",
      title: "Get started",
      lead: "Desktop app, Claude extension, or terminal. All three share the same local core.",
      tabs: {
        app: "Desktop app",
        claude: "Claude Desktop",
        cli: "Terminal",
      },
      copy: "Copy",
      app: {
        s1: "Download the installer for your OS.",
        s1d: "No Python setup needed.",
        s2: "Open the app and connect your accounts.",
        s2d: "Link Moodle, mail, and STARS from the Setup tab.",
        s3: "You're set.",
        s3d: "Your week, grades, and changes refresh every two hours.",
        notePrefix: "Note:",
        noteBeforeOpen:
          " Not Apple-notarized yet. On first launch, right-click and choose ",
        noteOpen: "Open",
        noteAfterOpen:
          '. On Windows SmartScreen: "More info" → "Run anyway".',
      },
      claude: {
        s1: "Download the .mcpb extension.",
        s1d: "Drag it into Claude Desktop → Settings → Extensions.",
        s2: "Run one-time setup in a terminal.",
        s2dBeforeUv: "Connects Moodle and mail locally. Requires ",
        s2dAfterUv: ".",
        s3: "Ask Claude.",
        s3d: 'Try asking "What do I have this week?"',
        dl: "Claude Desktop extension",
        cmt: "first-time setup",
      },
      cli: {
        s1BeforeUv: "Install ",
        s1AfterUv: ".",
        s1d: "Manages Python automatically.",
        s2: "Install and initialize.",
        s2dAfterInit: " walks you through each step.",
        s3: "Start using it.",
        s3dBeforeCmd: "See all commands with ",
        s3dAfterCmd: ". (CLI is in Turkish.)",
        c1: "daily brief",
        c2: "this week",
        c3: "score needed on final",
        c4: "GPA scenario",
        c5: "do I have an exam tomorrow?",
      },
    },
    faq: {
      eyebrow: "FAQ",
      title: "Common questions",
      items: [
        {
          question: "Is this an official Bilkent app?",
          answer:
            "No. It's an independent open-source student project, not affiliated with Bilkent University.",
        },
        {
          question: "Does it cost anything?",
          answer:
            "Free. You only pay if you choose to connect your own cloud API key (such as OpenAI or Gemini).",
        },
        {
          question: "How does STARS verification work?",
          answer:
            "By default you sign in yourself with your password and SMS code. Optionally, you can enable auto sign-in using the code sent to your Bilkent email.",
        },
        {
          question: "Where are my passwords stored?",
          answer:
            "Your Moodle password isn't saved, only a token is kept. Mail credentials stay in your OS keychain.",
        },
        {
          question: "Will it submit assignments or send mail on its own?",
          answer:
            "It never sends email (drafts only). Assignment uploads always ask for confirmation first, and timed assignments are skipped.",
        },
        {
          question: "I found a bug or have a suggestion.",
          answer: "Open an issue or pull request on GitHub.",
        },
      ],
    },
    footer: {
      disclaimer:
        'Independent student project; not affiliated with Bilkent University. "Bilkent", "Moodle", and "STARS" belong to their respective owners.',
      releases: "Releases",
      issues: "Report a bug",
    },
  },
};
