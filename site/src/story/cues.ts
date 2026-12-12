// Narration of the story film, timed against the FILM clock (seconds), generated from
// video/src/timings.json + video/public/audio/durations.json (scene offsets: LEAD 10, TRANS 20 frames @30fps).
// The scroll clip slows the peak scene (05, campus) to PEAK.rate, so clip time != film time inside it.

export const PEAK = { start: 98.33, end: 119.07, rate: 0.6 };

export type StoryCue = { start: number; end: number; tr: string; en: string };
export type StoryScene = { id: string; start: number; end: number; cues: StoryCue[] };

export const SCENES: StoryScene[] = [
  {
    "id": "01-tanisma",
    "start": 0.0,
    "end": 14.7,
    "cues": [
      {
        "start": 0.33,
        "end": 0.99,
        "tr": "Bu Kemal.",
        "en": "This is Kemal."
      },
      {
        "start": 0.99,
        "end": 2.76,
        "tr": "Bilkent'te üçüncü sınıf.",
        "en": "Third year at Bilkent."
      },
      {
        "start": 2.76,
        "end": 4.52,
        "tr": "Kemal'in bir sorunu var:",
        "en": "Kemal has a problem:"
      },
      {
        "start": 4.52,
        "end": 5.4,
        "tr": "çok üşengeç.",
        "en": "he is very lazy."
      },
      {
        "start": 5.4,
        "end": 6.95,
        "tr": "Ama öyle böyle değil.",
        "en": "And not just a little."
      },
      {
        "start": 6.95,
        "end": 14.08,
        "tr": "Bir işi iki kere elle yapması gerekiyorsa, bir de oturup onu otomatiğe bağlamaya çalışan cinsten.",
        "en": "The kind who, if he has to do something by hand twice, sits down to automate it."
      }
    ]
  },
  {
    "id": "02-sabah",
    "start": 14.03,
    "end": 44.9,
    "cues": [
      {
        "start": 14.37,
        "end": 16.63,
        "tr": "Kemal'in sabahı şöyle geçiyordu:",
        "en": "Kemal's mornings went like this:"
      },
      {
        "start": 16.63,
        "end": 20.31,
        "tr": "STARS'a gir, şifreyi yaz, telefona gelen kodu bekle.",
        "en": "Log in to STARS, type the password, wait for the code on the phone."
      },
      {
        "start": 20.31,
        "end": 24.06,
        "tr": "Devamsızlığına bakarken bir de bakmış, oturum düşmüş.",
        "en": "Halfway through checking attendance, the session has timed out."
      },
      {
        "start": 24.06,
        "end": 26.11,
        "tr": "Bir daha şifre, bir daha kod.",
        "en": "Password again, code again."
      },
      {
        "start": 26.11,
        "end": 30.92,
        "tr": "Sonra Moodle'da ders ders dolaş, yeni bir şey yüklenmiş mi diye bak.",
        "en": "Then click through Moodle course by course to see if anything new was posted."
      },
      {
        "start": 30.92,
        "end": 32.97,
        "tr": "Bir de mail kutusu var tabii.",
        "en": "And of course there is the inbox."
      },
      {
        "start": 32.97,
        "end": 35.72,
        "tr": "Kulüp bültenleri, kütüphane duyuruları…",
        "en": "Club newsletters, library announcements…"
      },
      {
        "start": 35.72,
        "end": 39.12,
        "tr": "ve bir yerlerde, hocanın bugünkü ders yok maili.",
        "en": "and somewhere in there, the professor's \"no class today\" email."
      },
      {
        "start": 39.12,
        "end": 41.66,
        "tr": "Kemal o maili bir keresinde görmedi.",
        "en": "Once, Kemal missed that email."
      },
      {
        "start": 41.66,
        "end": 42.87,
        "tr": "Boş sınıfa gitti.",
        "en": "He went to an empty classroom."
      },
      {
        "start": 42.87,
        "end": 44.28,
        "tr": "Orada biraz bozuldu.",
        "en": "That stung a little."
      }
    ]
  },
  {
    "id": "03-neden-elle",
    "start": 44.23,
    "end": 63.07,
    "cues": [
      {
        "start": 44.57,
        "end": 46.29,
        "tr": "Bir akşam şunu düşündü:",
        "en": "One evening he thought:"
      },
      {
        "start": 46.29,
        "end": 50.76,
        "tr": "Her şeyin yapay zekâyla otomatiğe bağlandığı bir dönemdeyiz.",
        "en": "We live in a time when everything is being automated with AI."
      },
      {
        "start": 50.76,
        "end": 55.38,
        "tr": "Ben neden hâlâ her sabah aynı üç siteyi elle kontrol ediyorum?",
        "en": "So why am I still checking the same three sites by hand every morning?"
      },
      {
        "start": 55.38,
        "end": 57.85,
        "tr": "Ve tam bir üşengeç gibi davrandı:",
        "en": "And he did what any lazy person would:"
      },
      {
        "start": 57.85,
        "end": 60.46,
        "tr": "Bir kere oturdu, uzun uzun uğraştı…",
        "en": "He sat down once and worked on it for a long time…"
      },
      {
        "start": 60.46,
        "end": 62.47,
        "tr": "ki bir daha hiç uğraşmasın.",
        "en": "so he would never have to again."
      }
    ]
  },
  {
    "id": "04-kendisi-icin",
    "start": 62.4,
    "end": 99.0,
    "cues": [
      {
        "start": 62.73,
        "end": 66.22,
        "tr": "İlk başta sadece kendisi için küçük bir düzenek yazdı.",
        "en": "At first he wrote a small setup just for himself."
      },
      {
        "start": 66.22,
        "end": 70.76,
        "tr": "Moodle'ı, STARS'ı ve okul mailini kendi bilgisayarında okuyan bir şey.",
        "en": "Something that reads Moodle, STARS and school mail on his own computer."
      },
      {
        "start": 70.76,
        "end": 71.79,
        "tr": "Sonra iş büyüdü.",
        "en": "Then it grew."
      },
      {
        "start": 71.79,
        "end": 75.03,
        "tr": "Şimdi her sabah sekiz buçukta günün özeti geliyor.",
        "en": "Now a summary of the day arrives every morning at 8:30."
      },
      {
        "start": 75.03,
        "end": 79.75,
        "tr": "Bir hoca teslim tarihini değiştirirse, eskisi ve yenisi yan yana duruyor.",
        "en": "If a professor moves a deadline, the old and new dates sit side by side."
      },
      {
        "start": 79.75,
        "end": 83.83,
        "tr": "Syllabus'ı okuyup finalden kaç alması gerektiğini o hesaplıyor.",
        "en": "It reads the syllabus and works out what he needs on the final."
      },
      {
        "start": 83.83,
        "end": 86.55,
        "tr": "Devamsızlıkta kaç saat hakkı kaldığını da.",
        "en": "And how many hours of absence he has left."
      },
      {
        "start": 86.55,
        "end": 88.23,
        "tr": "Kemal en çok şunu seviyor:",
        "en": "What Kemal likes most:"
      },
      {
        "start": 88.23,
        "end": 93.47,
        "tr": "Claude'a bu hafta neyim var diye soruyor, cevap arka plandaki araçlardan geliyor.",
        "en": "he asks Claude what he has this week, and the answer comes from the tools behind it."
      },
      {
        "start": 93.47,
        "end": 96.19,
        "tr": "Canı istemezse hiç yapay zekâ kullanmıyor.",
        "en": "If he doesn't feel like using AI, he doesn't."
      },
      {
        "start": 96.19,
        "end": 98.39,
        "tr": "Terminalden komutu yazıyor, yeter.",
        "en": "He types the command in the terminal, and that's it."
      }
    ]
  },
  {
    "id": "05-bencil-degil",
    "start": 98.33,
    "end": 119.07,
    "cues": [
      {
        "start": 98.67,
        "end": 103.81,
        "tr": "Bir süre sonra Kemal fark etti ki bu dert sadece onun derdi değil.",
        "en": "After a while Kemal realised this wasn't only his problem."
      },
      {
        "start": 103.81,
        "end": 110.9,
        "tr": "Kampüsteki herkes aynı STARS kodunu bekliyor, aynı maili kaçırıyor, aynı syllabus'ı arıyor.",
        "en": "Everyone on campus is waiting for the same STARS code, missing the same email, hunting for the same syllabus."
      },
      {
        "start": 110.9,
        "end": 112.46,
        "tr": "Kemal üşengeç, evet.",
        "en": "Kemal is lazy, yes."
      },
      {
        "start": 112.46,
        "end": 113.79,
        "tr": "Ama bencil değil.",
        "en": "But he isn't selfish."
      },
      {
        "start": 113.79,
        "end": 118.46,
        "tr": "O yüzden kendisi için yazdığı bu aracı şimdi herkese açıyor.",
        "en": "So he is opening the tool he wrote for himself to everyone."
      }
    ]
  },
  {
    "id": "06-durust",
    "start": 118.4,
    "end": 135.13,
    "cues": [
      {
        "start": 118.73,
        "end": 122.31,
        "tr": "Veriler senin bilgisayarında kalıyor, arada bir sunucu yok.",
        "en": "Your data stays on your computer, with no server in between."
      },
      {
        "start": 122.31,
        "end": 125.59,
        "tr": "Kimsenin yerine ödev teslim etmiyor, mail göndermiyor.",
        "en": "It never submits assignments or sends email on anyone's behalf."
      },
      {
        "start": 125.59,
        "end": 126.87,
        "tr": "Kusursuz değil tabii.",
        "en": "It isn't perfect, of course."
      },
      {
        "start": 126.87,
        "end": 129.05,
        "tr": "Kemal bunu derslerin arasında yazdı.",
        "en": "Kemal wrote it between classes."
      },
      {
        "start": 129.05,
        "end": 134.52,
        "tr": "Bir şey yanlış görünürse ya da aklına bir fikir gelirse, sitede ona doğrudan yazabilirsin.",
        "en": "If something looks wrong or you have an idea, you can write to him directly on the site."
      }
    ]
  },
  {
    "id": "07-kapanis",
    "start": 134.47,
    "end": 143.13,
    "cues": [
      {
        "start": 134.8,
        "end": 136.21,
        "tr": "Kemal hâlâ üşengeç.",
        "en": "Kemal is still lazy."
      },
      {
        "start": 136.21,
        "end": 138.59,
        "tr": "Ama artık o boş sınıfa gitmiyor.",
        "en": "But he no longer walks into that empty classroom."
      },
      {
        "start": 138.59,
        "end": 139.78,
        "tr": "Bilkent Asistan.",
        "en": "Bilkent Asistan."
      },
      {
        "start": 139.78,
        "end": 142.53,
        "tr": "Kemal'den, onun gibi üşengeç herkese.",
        "en": "From Kemal, to everyone as lazy as he is."
      }
    ]
  }
];

/** Scroll-clip seconds -> film seconds (inverse of the peak slow-down). */
export function filmTime(clip: number): number {
  const slowEnd = PEAK.start + (PEAK.end - PEAK.start) / PEAK.rate;
  if (clip <= PEAK.start) return clip;
  if (clip <= slowEnd) return PEAK.start + (clip - PEAK.start) * PEAK.rate;
  return clip - (slowEnd - PEAK.end);
}

/** Film seconds -> scroll-clip seconds. */
export function clipTime(film: number): number {
  if (film <= PEAK.start) return film;
  if (film <= PEAK.end) return PEAK.start + (film - PEAK.start) / PEAK.rate;
  return film + (PEAK.end - PEAK.start) * (1 / PEAK.rate - 1);
}
