# Bilkent Asistan v2: Gemini prompt sheet (scroll-craft)

Hazırlayan: scroll-craft (`references/assets.md`, `worlds.md`, `hero-depth.md`, `devices.md` kuralları).
Görselleri sen üretiyorsun: fotoğraflar **Nano Banana**, videolar **Veo**. Hepsini
`site/public/media/` klasörüne **aşağıdaki adlarla** koy. Ham dosyaları ben encode edip
(webp, scrub için yoğun keyframe'li mp4) aynı klasöre web sürümlerini yazacağım; ham olanları
`site/media-src/`'ye taşıyacağım ki build'e girmesinler.

## Kurallar (her prompt için)

1. **Stil girişi (preamble) her prompt'un başına, kelimesi kelimesine.** Değiştirme, kısaltma.
   Bütün setin tek bir çekimden çıkmış gibi görünmesini sağlayan tek şey bu.
2. Prompt = preamble + boş satır + sahne.
3. Görselde **hiç yazı, logo, okunabilir ekran yok.** Ekranlar sadece yumuşak, odak dışı ışık.
   Arayüzü ben HTML olarak üstüne koyacağım.
4. Bilkent logosu, tanınabilir Bilkent binası ya da gerçek kişi yüzü yok (resmi uygulama değiliz).
5. Videolar: **tek çekim, tek yönlü, yavaş, kesintisiz kamera hareketi.** Kadraja hiçbir şey
   girmez ya da çıkmaz, özne hep kadrajda kalır. Ses gerekmez (ben siliyorum).
6. Nano Banana'da en-boy oranını ayardan seç (yoksa prompt'taki oran yeter). Veo'da
   "başlangıç karesi" (image-to-video) olarak verilen görseli kullan.
7. Beğenmediğini yeniden üret: setteki ışık yönü ve renk tonu bir görselde farklıysa onu at.

## Stil girişi (STYLE PREAMBLE, her prompt'un en başına)

```
Cinematic photograph, shot on a 35mm full-frame camera with a 50mm lens at f/2. Early morning just after sunrise: one warm, low key light from a window on the left, cool blue ambient fill from the room, soft falloff into shadow. Colour grade: deep blue-charcoal shadows, warm amber highlights, desaturated mid-tones, one muted deep-green accent. Fine natural film grain, real surface texture (worn oak, brushed aluminium, paper fibres), slight halation on highlights. Photographic realism. NOT a 3D render, NOT CGI, NOT illustration, NOT clay, no digital glow, no plastic sheen. No text, no letters, no numbers, no logos, no readable screen content anywhere in the image.
```

---

## Act 1, Hero: `pin` + `parallax` (katmanlı sahne)

Masaüstünde 3 katman ayrı hızlarda kayacak: arka plan (pencere ve gökyüzü), özne (laptop ve
kupa), ön plan (odak dışı bitki). Hizalı olsunlar diye önce tek tam sahne üretiyorsun, sonra
Nano Banana'nın **düzenleme** özelliğiyle o sahneden katmanları çıkarıyorsun.

### 1a. `01-hero-full.png`, 16:9, Nano Banana

```
[STYLE PREAMBLE]

A quiet student desk by a large window at sunrise. An open silver laptop sits on the desk, slightly right of centre, its screen showing only a soft out-of-focus pale glow. Beside it a ceramic coffee mug with a thin wisp of steam and a closed paper notebook. Through the window: soft, blurred distant hills and low modern campus buildings under a pale amber-to-blue dawn sky. In the bottom-right foreground, very close to the lens and heavily out of focus, the dark leaves of a potted plant overlap the frame edge. Camera at desk height, looking slightly down at the laptop. Large calm empty space across the upper left of the frame for a headline. Aspect ratio 16:9.
```

### 1b. `01-hero-plate.png`, Nano Banana düzenleme (girdi: 01-hero-full.png)

```
Edit this image. Remove the laptop, the coffee mug, the notebook and the foreground plant leaves completely. Rebuild the bare oak desk surface and the window view behind where they were, matching the existing light, grain, perspective and colour exactly. Change nothing else. Keep the aspect ratio and framing identical.
```

### 1c. `01-hero-subject.png`, Nano Banana düzenleme (girdi: 01-hero-full.png)

```
Edit this image. Keep only the laptop, the coffee mug with its steam, and the notebook exactly as they are, same position, size, light and perspective. Replace everything else (the desk surface, the window, the sky, the plant) with a perfectly flat, uniform chroma-key green, hex #00B140, with no shadows, gradients or texture on the green. Keep the aspect ratio and framing identical.
```

### 1d. `01-hero-fore.png`, Nano Banana düzenleme (girdi: 01-hero-full.png)

```
Edit this image. Keep only the out-of-focus potted plant leaves in the bottom-right foreground exactly as they are, same position, size, blur and light. Replace everything else with a perfectly flat, uniform chroma-key green, hex #00B140, with no shadows, gradients or texture on the green. Keep the aspect ratio and framing identical.
```

> Yeşil zemini ben ffmpeg ile alfa kanalına çeviriyorum (`colorkey` + `despill`). Yeşil düz ve
> tek tonsa kenarlar temiz çıkar; özne üzerinde yeşil yansıma varsa yeniden üret.

### 1e. `01-hero-m.png`, 9:16, Nano Banana (telefon için ayrı kompozisyon, tek katman)

```
[STYLE PREAMBLE]

The same quiet student desk by a window at sunrise, composed vertically. An open silver laptop in the lower middle third, its screen showing only a soft out-of-focus pale glow, a ceramic coffee mug with a thin wisp of steam beside it. The window and a pale amber-to-blue dawn sky fill the upper half, softly blurred. Large calm empty space across the upper third of the frame for a headline. Aspect ratio 9:16.
```

---

## Act 2, Problem: `pin` + `reveal` (üç tam ekran görsel birbirini siler)

Üç sahne, her biri bir sistemin derdi. Kenardan kenara wipe ile birbirine dönüşecekler.
Telefonda ortadan kırpılacaklar, bu yüzden **özne orta üçte birde, alt bant boş**.

### `02-moodle.png`, 16:9

```
[STYLE PREAMBLE]

Late night variant of the same desk: the room is dark, the only light is the cool glow of an open laptop screen (soft, out of focus, no readable content) falling on a tired hand resting near the trackpad and a scattered stack of printed course papers. The laptop sits in the centre third of the frame. The bottom quarter of the frame is calm dark desk surface with nothing on it. Aspect ratio 16:9.
```

### `02-stars.png`, 16:9

```
[STYLE PREAMBLE]

Close-up of a smartphone lying face up on the dark oak desk at night, its screen lit with a plain soft glow (no digits, no interface, no text), the glow spilling onto the wood. A laptop edge blurred in the background. The phone sits in the centre third of the frame. The bottom quarter of the frame is calm dark desk surface with nothing on it. Aspect ratio 16:9.
```

### `02-mail.png`, 16:9

```
[STYLE PREAMBLE]

Overhead view of the dark desk at night covered in a messy pile of paper envelopes and loose printed notices, one single envelope in the centre lit by a narrow warm beam, all others in cool shadow. No writing, no stamps, no logos on any paper. The lit envelope sits in the centre third of the frame. The bottom quarter of the frame is calm dark wood with nothing on it. Aspect ratio 16:9.
```

---

## Act 3, Turn: `scrub` (video #1)

Kamera masaya doğru yavaşça ilerler, ekranın ışığı kadrajı doldurur, ardından sayfa "fold"
panosuna geçer.

### `03-turn-start.png`, 16:9, Nano Banana (Veo'ya başlangıç karesi)

```
[STYLE PREAMBLE]

The student desk at sunrise seen from about two metres away: the open silver laptop in the exact centre of the frame, its screen a soft out-of-focus pale glow, the window light raking across the desk from the left. The laptop occupies about a quarter of the frame width, with even empty space on both sides. Aspect ratio 16:9.
```

### `03-turn.mp4`, 16:9, **8 sn**, Veo (image-to-video, başlangıç: 03-turn-start.png)

```
[STYLE PREAMBLE]

The camera pushes slowly and steadily forward toward the laptop screen in one smooth continuous dolly-in, perfectly straight, no tilt and no pan. The window light stays constant. The laptop stays exactly centred and in frame throughout; by the last second its softly glowing screen fills most of the frame. Nothing enters or leaves the frame, nothing else moves. One single continuous take, no cuts, no camera shake, no zoom snap, no speed changes. Slow, calm, controlled. No music, no sound. Duration 8 seconds, aspect ratio 16:9.
```

### (önerilir) `03-turn-start-m.png` (9:16) + `03-turn-m.mp4` (9:16, 8 sn)

Aynı iki prompt; görsel prompt'unda "occupies about a quarter of the frame width" yerine
**"occupies about half of the frame width, with empty space above and below"** yaz ve oranı
9:16 yap. Veo 9:16 vermiyorsa atla, ben 16:9'u ortadan kırparım.

---

## Act 4, The fold: `pin` (imza hareketi, görsel yok)

Senden görsel istemiyor. Pano HTML'dir ve kaydırma sync'i çalıştırır (okur, karşılaştırır,
özetler). Sayfanın zirvesi bu act; en uzun kaydırma alanı ona ayrılacak.

---

## Act 7, Privacy: `scrub` (video #2)

"Veri bilgisayarında kalır": kapalı bir laptop'un kenarı boyunca makro bir kayma.

### `07-local-start.png`, 16:9, Nano Banana

```
[STYLE PREAMBLE]

Macro close-up of the edge of a closed brushed-aluminium laptop resting on the oak desk at dawn, 100mm macro feel, razor-thin plane of focus on the laptop's front edge, the warm window light grazing the metal from the left and catching the fine brushed texture. The rest falls into soft blue-charcoal shadow. The laptop edge runs diagonally from lower left to centre right. Large calm dark empty space across the upper half of the frame. Aspect ratio 16:9.
```

### `07-local.mp4`, 16:9, **8 sn**, Veo (başlangıç: 07-local-start.png)

```
[STYLE PREAMBLE]

The camera slides very slowly and steadily to the right along the edge of the closed laptop in one smooth continuous lateral dolly, keeping exactly the same distance and focus plane. The warm light highlight travels gently along the brushed metal as the camera moves. The laptop never moves and stays in frame throughout. Nothing enters or leaves the frame. One single continuous take, no cuts, no camera shake, no focus pulls, no speed changes, no reversal. Slow, calm, controlled. No music, no sound. Duration 8 seconds, aspect ratio 16:9.
```

### (önerilir) `07-local-m.mp4`, 9:16, 8 sn

Aynı prompt, oran 9:16, başlangıç karesi olarak 9:16 bir `07-local-start-m.png`. Yoksa ben kırparım.

---

## Act 9, Close: kapanış görseli

### `09-close.png`, 16:9 ve `09-close-m.png`, 9:16

```
[STYLE PREAMBLE]

A wide, empty modern university campus walkway at sunrise, long warm shadows of trees across pale stone, low modern buildings softly blurred in the distance, no people, no signs, no logos. Calm and open. The walkway leads from the bottom centre toward the horizon. Large calm empty sky across the upper half of the frame. Aspect ratio 16:9.
```

Telefon için aynı prompt, son cümle `Aspect ratio 9:16.`

---

## Dosya listesi (`site/public/media/`)

| dosya | araç | oran | act | zorunlu |
|---|---|---|---|---|
| 01-hero-full.png | Nano Banana | 16:9 | 1 hero | evet |
| 01-hero-plate.png | Nano Banana düzenleme | 16:9 | 1 hero | evet |
| 01-hero-subject.png | Nano Banana düzenleme | 16:9 | 1 hero | evet |
| 01-hero-fore.png | Nano Banana düzenleme | 16:9 | 1 hero | evet |
| 01-hero-m.png | Nano Banana | 9:16 | 1 hero, telefon | evet |
| 02-moodle.png | Nano Banana | 16:9 | 2 problem | evet |
| 02-stars.png | Nano Banana | 16:9 | 2 problem | evet |
| 02-mail.png | Nano Banana | 16:9 | 2 problem | evet |
| 03-turn-start.png | Nano Banana | 16:9 | 3 turn | evet (Veo girdisi) |
| 03-turn.mp4 | Veo | 16:9, 8 sn | 3 turn | evet |
| 03-turn-start-m.png, 03-turn-m.mp4 | Nano Banana, Veo | 9:16 | 3 turn, telefon | önerilir |
| 07-local-start.png | Nano Banana | 16:9 | 7 privacy | evet (Veo girdisi) |
| 07-local.mp4 | Veo | 16:9, 8 sn | 7 privacy | evet |
| 07-local-start-m.png, 07-local-m.mp4 | Nano Banana, Veo | 9:16 | 7 privacy, telefon | önerilir |
| 09-close.png | Nano Banana | 16:9 | 9 close | evet |
| 09-close-m.png | Nano Banana | 9:16 | 9 close, telefon | önerilir |

Toplam: 12 zorunlu görsel + 2 video; telefon için 3 görsel + 2 video önerilir.
Videoların poster'ını ayrıca üretme: poster, encode edilmiş videonun ilk karesinden çıkarılır
(üretilmiş bir benzeri, video oynamaya başladığında görünür bir zıplama yapar).
