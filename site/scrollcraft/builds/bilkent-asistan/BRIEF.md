# Bilkent Asistan, product explainer page

Self-authored under explicit creative delegation. The owner asked (2026-11-29) to rebuild the
demonstration page in `site/` with scroll-craft, taste-skill and mcp-builder so that it explains the
product's solution. No interview was held; every answer below is an authored decision, grounded in
the repository's README and code (evidence), never in invented quotes.

## The eight topics

1. **Vibe:** calm, exact, a tool you trust. References: a well-kept lab notebook, a train timetable
   board, the Things 3 inbox. (authored)
2. **Journey, in order:** the mess you already know (three systems), then watching the mess fold into
   one note, then the three doors into it (app, Claude, terminal), then what Claude may and may not
   touch, then where your data lives, then installing. (authored, follows the README's own order)
3. **Energy:** quiet hero, a sharper problem screen, the loudest moment is the fold, calm after,
   a firm ending.
4. **Feeling, stage by stage, and the one moment:** see the curve below. The moment: three noisy
   inboxes collapse into a six-line morning note under the visitor's own scroll.
5. **What no other site does:** the page runs the product's own logic in miniature: it reads sample
   records from three sources, diffs them against the last sync and builds the brief while you
   scroll. The scroll is the sync.
6. **Distance from premium-minimal:** close to it, with a technical edge (mono labels, real tool
   names). Not playful, not brutalist.
7. **One world or scenes:** distinct scenes. Nothing about the product is one continuous place.
8. **Assets:** none but the product's own UI and words. No photographs, no footage, no kie.ai spend.
   Real third-party icons (Claude, Ollama, OpenAI, Gemini, OS marks) come from icons.mjs.

## Journey

1. Recognition: Moodle, STARS and mail each hide the one thing that changed.
2. Turn: the fold. Read, compare, summarise.
3. Substance: one local core, three ways in.
4. Trust: what Claude can call, what it must ask for, what does not exist.
5. Safety: the data never leaves the laptop; the password never reaches a model.
6. Commitment: download the app.

## Feeling curve

| act | feeling | what causes it |
|---|---|---|
| hero | recognition, calm | the week as one window, a notification card that already knows |
| problem | mild irritation | three small screens each burying one change |
| fold (peak) | relief, "oh" | the rows physically leave their sources and become one note |
| ways in | ease | the same note in an app, in Claude, in a terminal |
| Claude | trust | a write stops and asks; submit and send do not exist |
| privacy | quiet confidence | one large sentence, four plain facts |
| install | readiness | one download per OS, one command |
| close | resolve | the name set large, the one action |

**The peak:** "You scroll and the three inboxes fold into one morning note." Lives in `#nasil`.

**Tell someone:** "It's the site where your Moodle, STARS and mail fold into one note while you scroll."

**Authored silence:** none. Every screen carries content.

## Grammar, signature, score

- **Grammar:** live surface, for the peak act (the panels compute their state from data arrays in
  the page, and the status bar says the data is sample data). The rest of the page follows the
  taste-skill system (nav, headed sections, one screen each), which the owner also asked for; the
  two skills disagree on marketing chrome, and taste-skill wins outside the peak act.
  Why not the others: filmic one-shot and continuous world need footage this product does not have;
  typographic poster and chaptered editorial would describe the product instead of showing it run;
  the remaining grammars are built for physical goods and galleries.
- **Signature move, "the fold":** a pinned act whose scroll progress is the sync. Step 1 reads (each
  source's rows land and a counter of records read climbs), step 2 compares (rows get +, ~ or
  greyed as noise), step 3 summarises (only the changed rows travel, FLIP-measured, from their
  source column into their slot in the brief). Reduced motion and phones show the finished brief.

| beat | device | why |
|---|---|---|
| hero | flow + the kit's hero entrance | the week is already sorted; no motion needed to say so |
| problem | flow, three still cards | irritation needs stillness, not motion |
| fold | `pin` + bespoke `--sc-p` logic | the change of state is the product; the visitor drives it |
| ways in | flow, card loops (kit) | three doors, one loop at a time |
| Claude | flow, `counter-rolls` row | real figures from the server code |
| privacy | `liquid-type` statement | the one sentence a visitor should carry away |
| install | tabs | a choice, not a story |
| close | `close-word` | the name, large; the one action |

## What changed in the build, and why

- **The fold is a flow act, not a pin.** The plan pinned it for one screen of scroll. taste-skill's finish gate
  forbids a held section (its rule: a scroll moment plays inside its own section and is finished before that
  section is framed), and the owner asked for both skills, so the act now scrubs while the section rises
  from 70% to 20% down the screen and holds its finished state once framed. The peak keeps its role and its
  logic (the brief is still computed from the records), but it no longer has the largest scroll span.
- **No text moves.** Brief lines first travelled from their source rows (FLIP). In-between states failed
  contrast and cut-text checks, so a textless packet now carries each row and the line appears on arrival.

## Feel check (from the screenshots, not a cold human scroll)

| act | intended | read from the shots |
|---|---|---|
| hero | recognition, calm | calm; the week window reads as the product |
| problem | irritation | mild; the struck date and the cancelled class read fast |
| fold | relief | strongest change on the page; the counts (14 read, 4 changes, 3 filtered, 8 lines) do the telling |
| ways in | ease | even; three equal cards |
| Claude | trust | the approval prompt lands; the 26 / 3 / 0 ledger is the clearest trust signal |
| privacy | confidence | the one-line statement carries it |
| close | resolve | firm; the name across the wrap |

Not verified: a real phone (iOS Safari), a cold scroll by a person, the dev server (`npm run dev`).

---

# v2 (2026-11-29): scroll-craft only

The owner asked for a rebuild with scroll-craft alone: taste-skill's rules and gate no longer apply,
`scrollcraft.css` is loaded, at least three pinned acts use the engine's devices, imagery comes from the
owner (generated by them in Gemini from `PROMPTS.md`), and the skill's own `shoot.mjs` verifies the result.

## Grammar: filmic one-shot

Photographic acts, a fixed minimal bar with one CTA label, the close as a held pin. Chosen because the
owner supplied a cinematic, single-world set of stills and two scrub clips. Why the others lost: live
surface forbids marketing chrome and scrub (the peak act keeps its live-surface idiom inside the act);
chaptered editorial bans scrub beyond one act; continuous world would need every clip chained; the poster,
gallery and product-grid grammars are built for type or physical goods, not for an app explained in scenes.

## Score

| # | act | device | span | feeling | media |
|---|---|---|---|---|---|
| 1 | hero | pin + parallax (plate and laptop share a translation, laptop scales on its contact point; plant on its own rate) | 2.6 | calm recognition | 01-* |
| 2 | problem | pin + reveal (three full-bleed wipes) | 3.2 | irritation | 02-* |
| 3 | turn | scrub | 2.8 | anticipation | 03-turn.mp4 |
| 4 | the fold (peak) | pin + bespoke --sc-p, wide screens | 4.2 | relief | live surface |
| 5 | ways in | pan, staggered settle | 3.4 | ease | UI mocks |
| 6 | Claude | flow + in + count (26, 3) | flow | trust | chat mock |
| 7 | privacy | scrub | 3.0 | quiet confidence | 07-local.mp4 |
| 8 | install + FAQ | flow + in | flow | readiness | none |
| 9 | close | pin + parallax + spotlight + magnet, holds | 1.9 | resolve | 09-close |

Seven pinned acts on desktop, six on a phone (the fold stays static there: its content is taller than a
screen). No device family twice in a row; two scrubs; the peak owns the largest span.

## Assets (owner-generated, checked before use)

- One preamble, one light direction (window left), one grade across the set. No text or logos, except a
  laptop maker's logo appearing in `07-local-m.mp4`: that file is not used, its phone clip is a centre crop
  of the 16:9 take instead.
- Hero layers keyed from #00B140 (measured #07a846) at similarity 0.10: at 0.28 the lid came out 64%
  transparent. Composite against `01-hero-full` matches (difference image near black). The plant was re-keyed
  with a soft, eroded edge after the first verification frames showed a blue fringe.
- Clips: `encode.sh` desktop (GOP 8, CRF 20, audio stripped, 4.0 MB each); phone clips by hand (720 wide, GOP 4).
  Posters are each encoded clip's own first frame. JPEG posters: this ffmpeg build has no libwebp.

## Verification (scroll-craft `shoot.mjs`, final runs)

| pass | dead scroll | scrub clips | cues | contrast over media |
|---|---|---|---|---|
| desktop 1440x900 | none | both keep moving | all peak | all clear 4.5:1 at the worst frame |
| phone 390x844 | none | both keep moving | all peak | all clear 4.5:1 |
| reduced motion | none | n/a (posters) | all peak | all clear 4.5:1 |

Fixed on the way: three contrast failures (hero, privacy, close) and three more on the phone, all copy over
bright frames, solved with scrims shaped to each act's copy (never a full-frame overlay); one cue that
peaked at 0.27; the peak's span (raised to 3.6 above the pan's 3.2). Measured by hand (the harness does not
catch it): the pan rail overflows by 0.70 of a viewport at 1440 and 3.12 at 390.

Not verified: a real phone (iOS video decoding, Low Power Mode), a cold scroll by a person (the feel check
above is read from frames). The one console error is GitHub's `releases/latest` returning 404: the repository
has no published release yet, so download links fall back to the releases page.

### v2.1: pacing (user feedback: "some things pass too fast while scrolling")

Cause: the engine drives cues, wipes, parallax and the pan rail 1:1 from scrollY (only scrub clips are
lerped), and several transitions were 50-230px of scroll, i.e. one to three wheel notches (the close
headline entered over 0.18 of a 0.3-viewport travel, about 50px). Fixes, engine untouched:
- Wheel inertia: Lenis 1.3.27 (`src/client/smooth.ts`), lerp 0.085, off under reduced motion, native on
  touch, anchors and nested scroll kept. One 120px notch now glides over ~600ms instead of jumping.
- Spans raised (table above; the fold stays the largest), and cue windows given explicit in/out ratios so
  every transition is at least ~0.25 of a viewport of scroll (most 0.3-0.4). Close cues stagger 0.02 /
  0.1 / 0.18 and hold (last act). Pan settle factor 4.4 -> 4.
- shoot.mjs re-run at 1440x900, 390x844 and reduced motion: no dead scroll, both clips move, every cue
  clears 4.5:1. Page is now 24.2 viewport-heights.

---

# v3 (2026-11-29): one system, the product in frame

Owner feedback: "the flow is good but it still doesn't feel professional". Read from a full pass at 1440x900:
the filmed acts and the UI acts looked like two sites, the product itself never appeared, the UI was small and
technical (IMAP, GET, tool names), the page ran 27 viewports, and the install act had no real download button.
Audience decided with the owner: the general Bilkent student.

## Decisions

- **The real app is in frame.** `public/media/app-{week,changes,grade}.jpg` are screenshots of the actual
  desktop shell (`ui/src/app/App.tsx`) rendered with fictional demo data (no personal data), themed through the
  app's own host style variables (site palette, Geist). The week window and a notification are a plane in the
  hero (desktop only; on a phone the portrait frame has no room beside the headline). The changes window comes
  into focus over the laptop at the end of the turn (`.turn__screen`, p 0.6 to 0.84), so the fold opens on it.
- **One visual system.** `Ground` (bits.tsx): every UI act (fold, ways, Claude, install) sits on one of the
  page's own frames, blurred and darkened, fading into the canvas at its edges. `Window` and `--win-shadow`: one
  chrome and one shadow for every product surface; product text at least 13 to 14px. `Eyebrow`: "01 · Sorun" to
  "07 · Kurulum" above every heading, in the accent.
- **Plain words.** Protocol and tool names left the visible copy; tool names fold into a details element in the
  Claude act; the architecture paragraph moved to the FAQ.
- **Shorter.** Spans: hero 3 -> 2.2 (second beat folded into the lead), problem 4.4 -> 3.2, turn 2.8 -> 2.4,
  fold 4.2 -> 3.6 (still the largest), ways 3.4 -> 3, privacy 4.4 -> 2.8 (the three facts land together as one
  row), close 1.9 -> 1.6. Page: 27.2 -> 21.8 viewports at 1440x900, 19.3 under reduced motion.
- **Conversion.** Install opens with a large OS-detected primary button (`page.ts` labels every
  `[data-hero-download]`); the other platforms are icon cards; the FAQ is an accordion; the footer has columns.
  The bar turns solid and blurred once the page leaves the hero.

## Verification

Headless Chrome passes at 1440x900, 390x844 and reduced motion (contact sheets read frame by frame), `npm run
build` (both languages prerendered). The only console error is still GitHub's `releases/latest` 404: no release
is published yet, so every download button lands on an empty releases page until one is.

Not verified: a real phone, a cold scroll by a person, contrast measured by the harness (`shoot.mjs` was not run).

---

## v4: the product page (2026-11-29)

**The ask, verbatim:** "https://www.awwwards.com/websites/ bu sitede arastirma yap bizim urune en yakin layoutu kullan elimizdeki hazir seylerden vazgecebilirsin ... tanitim icin kullanacagin fotolari zaten capturelamissin onlari kullanabilirsin"

**Reference.** Searched Awwwards (mobile apps, technology, startups, app style; November 2026 Sites of the Day). Closest product: **Tirus** (tirus.app), a personal tool that turns scattered input (voice notes) into one sorted list and keeps the data on the device. Runners up: Gnista (watches coding agents from the notch), Woday (Mac planner). Tirus's page shape fits our story beat for beat: hero over the product, the mess, a "try it" transform, the list, the nudge, privacy facts, plans, questions, a closing promise.

**Design DNA** (design-dna, measured from three Tirus screenshots): ground `#f8f6f0`, ink `#11100e`, accent pastel `#efcfee` plus terracotta from a stone photograph. Kept the ground and ink; the accent is the app's own green (`#2f6b47`, its "B" mark) with a pale sage ribbon, since pink belongs to Tirus. Type: Geist throughout (the app's face), display 500 at -0.04em.

**Grammar:** editorial product page. Floating pill nav with a facts ribbon that hides on scroll; centred hero over the real app on a framed photograph; one idea per screen; flow only (no pins, no scrubs). 11 sections, ~11.5 viewport heights at 1440x900, ~15 on a phone.

**Signature move: "Sort it".** Four notes as Moodle, STARS and mail leave them lie scattered on the envelopes photograph; on entry (or the button) each note straightens, its key words light in a colour, and its row drops into the day's list in time order in the same colour. Prerendered sorted, so no-JS and reduced motion read the finished list (`src/client/tidy.ts`).

**Real product everywhere.** The app's current UI (sidebar build), shot in light theme at 1180x760 @2x from `ui/src/app/App.tsx` with fictional demo data: `ui-today`, `ui-changes`, `ui-grade`, `ui-attendance`, `ui-exams`, `ui-gpa`. Bento cards crop the 230px sidebar away. The v2/v3 films, cutouts and dark app shots were removed from `public/media` (still in git and `media-src/`).

**Feeling curve.** Hero: recognition (my three systems, one window). Sort: relief (the mess straightens itself, the peak). Changes: control. Notify: calm. Academic: competence. Claude: curiosity, then trust (it asks first). Privacy: safety. Students: belonging. Install: ease. Close: resolve.

**Tell someone:** "It's the site where your Moodle, STARS and mail notes tidy themselves into your day."

**Fingerprint gate.** vs v1 (live surface): differs on grammar, nav, hero, signature (4). vs v2 (filmic): differs on all six. Close (giant name across the page) is shared with v1's close-word.

**Checks.** Headless Chrome: 1440x900 TR and EN, 390x844, the sort demo (plays once on entry, replays on the button, reduced motion shows it sorted). taste-skill copy-lint: 0 FAIL (one stat-strip warning for the numbered install steps). `npm run build` prerenders both languages. Not run: taste-skill gate/consistency, scroll-craft shoot.mjs contrast pass, a real phone.

---

## v5: continuous-scroll product dossier (2026-12-03)

**The ask, verbatim:** "install those skills [scroll-craft, design-dna, taste-skill] and after installing them change our design a little bit. The purpuse of web site should be clear and each feature detaily must showned. @[geminiImages] in that directory you have everyting you need for implementin continues scroll"

Self-authored under explicit creative delegation from the prompt above, grounded in the repository's code (`README.md`, `CHANGELOG.md`, `ui/src/app/App.tsx`, `ui/src/views/*`, `src/bilkent_asistan/interfaces/mcp_server.py`) and the owner-supplied `geminiImages` asset set.

### The eight topics

1. **Vibe:** clear, calm, architectural, tactile. References: an annotated university timetable board, a clean Swiss technical manual, dawn light across an oak study desk. (authored from prompt + v4 DNA)
2. **Journey, in order:** unmistakable purpose on screen one (what Bilkent Asistan is, who it serves, how Moodle + STARS + Bilkent Mail connect locally), the 3-source architecture map, the friction of 3 separate campus systems wiping across the desk, camera dolly into the laptop screen, the live scroll-scrubbed sync & cross-check peak, deep-dive walkthrough of all 8 product capabilities (daily timeline, snapshot diffing & 08:30 brief, smart read-only mail triage & local drafts, FTS5 search & course/TA roster, then the 4 full-screen academic calculators in a lateral pan, then the 3 interfaces: Desktop App, Claude MCP with 32 tools & 4 MCP Apps views, CLI & offline Ollama), macro laptop-edge scrub for local-first security, 3-way installation & FAQ, and sunrise campus arrival.
3. **Energy:** crisp high-clarity opening, rising tension across the three night-desk wipes, quiet anticipation during the camera dolly into the laptop, highest kinetic/informational energy on the live sync peak, measured analytical rhythm across the detailed feature chapters and horizontal academic gallery, quiet macro calm on privacy, grounded resolve on the sunrise walkway.
4. **Feeling, stage by stage, and the one moment:**
   - Act 1 (`#top`, hero): **clarity & recognition** — plain statement of purpose beside the 3-plane dawn desk (`plate` + `subject` + `fore`) where the live `Bugün` window emerges as you scroll.
   - Act 2 (`#amac`, architecture): **orientation** — seeing at a glance how Moodle, STARS and Bilkent Mail feed one local `data.db` file and three interfaces.
   - Act 3 (`#sorun`, three silos): **friction** — three full-stage `reveal` wipes (`02-moodle`, `02-stars`, `02-mail`) naming the exact student pain in each silo.
   - Act 4 (`#gecis`, turn): **anticipation** — scroll scrubs `03-turn.mp4` straight into the glowing laptop screen before the sync begins.
   - Act 5 (`#nasil`, live sync peak): **relief ("aha")** — scrolling reconciles six raw records from three systems, crosses out club spam and a cancelled 13:30 lecture, verifies `FF-B05` from mail, and locks the day's schedule and 08:30 brief into place.
   - Act 6 (`#ozellikler`, daily features): **control** — full-window, uncropped breakdowns of Today & Week, Snapshot Changes & 08:30 Brief, Read-Only Mail Triage & Drafts, and SQLite FTS5 Search & Course Roster.
   - Act 7 (`#akademik`, academic rail): **competence** — lateral `pan` across four full-size screens (Syllabus Grade Calculator, De Morgan FZ Attendance Guard, Mail-Verified Exams, Credit-Weighted GPA Simulator) with complete specs.
   - Act 8 (`#arayuzler`, Claude & CLI): **agency & trust** — `29` read/sync MCP tools, `3` user-approved local grade writes with live confirmation UI, `0` submit/send tools, plus CLI & local Ollama.
   - Act 9 (`#gizlilik`, local privacy): **safety** — scroll scrubs `07-local.mp4` along the closed brushed-aluminium laptop edge while proving passwords and `data.db` never leave the machine.
   - Act 10 (`#kurulum`, install & FAQ): **readiness** — three clear install paths (Desktop App, Claude `.mcpb`, `uv` CLI) and complete answers to student questions.
   - Act 11 (`#indir`, campus sunrise): **resolve** — pinned sunrise walkway (`09-close`) holding on the primary download CTA and project colophon.
   - **The peak:** "You push into the laptop on the desk and your scroll literally runs the sync: spam disappears, a TA's cancellation mail crosses out your 13:30 class, and your whole day snaps into order." Lives in `#nasil`.
   - **Tell someone:** "It's the site where scrolling pushes into a dorm desk laptop and reconciles Moodle, STARS and Bilkent mail into one local schedule right under your wheel."
   - **Authored silence:** Act 4 (`#gecis`, `03-turn.mp4` dolly-in) deliberately carries minimal copy so the quiet camera approach sets up the dense Live Sync peak.
5. **What no other site does:** Scroll-driven cross-source reconciliation (`src/client/sync.ts`) reading `--sc-p` directly: raw records from Moodle, STARS and Bilkent Mail pass through real Bilkent rules (List-Id spam drop, STARS/Moodle duplicate quiz suppression, mail-to-STARS lecture cancellation link, mail-to-exam room confirmation) to assemble the day's timeline and 08:30 brief.
6. **Distance from premium-minimal:** Warm architectural editorial (`#f8f6f0` paper, `#11100e` ink, `#2f6b47` Bilkent Asistan forest green) paired with deep slate-dawn photographic stages (`#0d1115` ground, `#f6f3ec` bone ink) so product specs stay razor-sharp while scroll transitions feel cinematic.
7. **One world or scenes:** Continuous scroll across alternating photographic stages and warm-paper product chapters — kept inside v4's Design DNA ("change our design a little bit") while restoring continuous scroll choreography.
8. **Assets:** All owner-supplied in `geminiImages` (`01-hero-plate`, `01-hero-subject` alpha cutout, `01-hero-fore` keyed alpha cutout, `01-hero-m`, `02-moodle`, `02-stars`, `02-mail`, `03-turn.mp4` + `-m`, `07-local.mp4` + portrait crop `-m`, `09-close` + `-m`) plus the six light-theme app screenshots (`ui-today`, `ui-changes`, `ui-grade`, `ui-attendance`, `ui-exams`, `ui-gpa`) and real SVG icons. Zero kie.ai spend.

### Grammar, fingerprint gate, score

- **Grammar:** Scroll-choreographed product dossier (warm-paper product specification spreads bridged by pinned multi-plane, wipe, pan, and video-scrub stages, navigated via a live chapter-tracking floating pill bar and top progress hairline). Why the stock eight lost on their own: pure `filmic one-shot` and `continuous world` forbid jump navigation and detailed feature specification tables, which directly violates "each feature detaily must showned"; `live surface` forbids photographic footage (`geminiImages`); `chaptered editorial` forbids two `scrub` clips and pinned wipes; `poster`, `gallery`, `split stage`, and `cutlist` do not fit a multi-capability software explainer with two camera moves.
- **Fingerprint check (must differ on >= 4 of 6 against every row):**
  - vs `bilkent-asistan` (v1): differs on all **6/6** (grammar, live chapter pill nav, 3-plane photographic pinned hero, 11-act alternating pin/scrub/pan/flow sequence at ~23vh, pinned campus sunrise close, scroll-scrubbed cross-source reconciliation with rule badges).
  - vs `bilkent-asistan v2`: differs on **6/6** (grammar allows chapter jump nav & detailed light-ground feature spreads, chapter-tracking pill nav vs minimal no-link bar, purpose-first split + 3-plane hero with live `ui-today` reveal vs corner dark kinetic hero, 11-act alternating sequence with `pan` academic screen gallery & 4-chapter daily deep-dive, campus close with 3-way quick-start dock, cross-source rule reconciliation vs v2's packet fold).
  - vs `bilkent-asistan v4`: differs on **6/6** (grammar uses pinned/scrubbed/panned scroll acts instead of flow-only, chapter-tracking progress pill nav without marquee ribbon, pinned 3-plane cutout hero vs static flat-plate hero, 11 acts with 2 scrubs + pan + wipes at ~23vh vs 11.5vh flow-only, pinned sunrise campus close vs plain text + giant footer wordmark, scroll-driven `--sc-p` 6-record cross-source engine vs IntersectionObserver timer).

| # | id | device | span | feeling | media |
|---|---|---|---|---|---|
| 1 | `#top` | `pin` + 3-plane `parallax` + pointer depth | 2.1 | clarity & recognition | `01-hero-plate`, `01-hero-subject`, `01-hero-fore`, `01-hero-m`, `ui-today` |
| 2 | `#amac` | `flow` + `in` | flow | orientation | 3-source -> `data.db` -> 3-interface diagram |
| 3 | `#sorun` | `pin` + `reveal` (3 full-bleed wipes) | 2.8 | friction | `02-moodle`, `02-stars`, `02-mail` |
| 4 | `#gecis` | `scrub` (`dwell="0.35"`) | 2.4 | anticipation | `03-turn.mp4` / `03-turn-m.mp4` |
| 5 | `#nasil` | `pin` + bespoke `--sc-p` (PEAK) | 3.5 | relief ("aha") | live 6-record reconciliation surface |
| 6 | `#ozellikler` | `flow` + `in` | flow | control | `ui-today`, `ui-changes`, Mail Triage & FTS5 Roster UI |
| 7 | `#akademik` | `pan` (4 full-window screens) | 3.3 | competence | `ui-grade`, `ui-attendance`, `ui-exams`, `ui-gpa` |
| 8 | `#arayuzler` | `flow` + `in` + `count` (29, 3, 0, 25) | flow | agency & trust | Claude MCP approval UI + CLI & Ollama terminal |
| 9 | `#gizlilik` | `scrub` (`dwell="0.35"`) | 2.4 | safety | `07-local.mp4` / `07-local-m.mp4` |
| 10 | `#kurulum` | `flow` + `in` | flow | readiness | 3 install paths + FAQ |
| 11 | `#indir` | `pin` + `parallax` + `spotlight` + `magnet` (holds) | 1.65 | resolve | `09-close` / `09-close-m` |


---

# v6 (2026-12-12): Aeruk Architectural Obsidian + Blender 3D Chrome Monograph

Self-authored under explicit creative delegation. The user asked to scan the open reference site (`https://aerukart.com/`) using `design-dna`, `design-taste-frontend`, and `scroll-craft`, redesign `site/` to match its visual DNA, and generate a bespoke 3D model in Blender.

## Design DNA & Aesthetic Range
- **Reference scanned:** `https://aerukart.com/` (measured via `design-dna/scripts/measure-colors.mjs` -> `design-dna.json`).
- **Aesthetic family:** Architectural dark editorial monograph (pure obsidian `#010307`/`#000000` with 12-column hairline grid `#ffffff0b`, electric cyan `#17c1fe` to deep cobalt `#0c477f` atmospheric light beams, strict `0px` architectural corners, `Satoshi` 400/500/700 + `Cormorant Garamond` 400 italic emphasis, `Geist Mono` for CLI & DB paths).
- **Voice card (taste-skill):** Technical-plain Turkish & English; exact, direct, zero hype, zero em dashes, every fact grounded in the repo, real Bilkent Asistan screenshots and tool counts (`29` read/compute, `4` interactive MCP Apps views, `3` local approved writes, `0` submit/send).

## The Eight Topics (v6)
1. **Vibe:** Architectural obsidian monograph, luminous cobalt studio beam, polished liquid-chrome precision. Reference: `aerukart.com` editorial rhythm meets Bilkent's cobalt **B** identity.
2. **Journey:** (1) Opening arrival + 3D chrome "B" sculptural story across 4 scroll beats -> (2) Real desktop app modules in staggered 10-col architectural gallery -> (3) Behind the architecture (3 sources -> local SQLite -> 3 doors) -> (4) Interactive 01/02/03 Approach & Live Sync reconciler -> (5) Claude MCP 32 tools + CLI & Ollama workbench -> (6) Local privacy proof ledger -> (7) 3-way Install, FAQ & Brevo Contact -> (8) Monumental italic serif colophon close.
3. **Energy:** Sweeping calm cyan-cobalt opening -> kinetic sculptural 3D chrome peak -> structured gallery cadence -> interactive analytical focus -> composed privacy proof -> resolute monumental close.
4. **Feeling curve & Peak:** See table below. Peak: dragging and scrolling around the Blender-sculpted liquid-chrome "B" emblem as its three interlocking facets catch cyan-cobalt studio light while the story chapters shift cleanly around it.
5. **Signature move:** Custom Blender-sculpted 3-plane interlocking liquid-chrome "B" GLB (`bilkent-chrome.glb`) with scroll-choreographed 4-station spatial flight + live pointer-drag/keyboard 3D orbit + studio reflection lighting, paired downstream with the interactive 01/02/03 Live Sync reconciler.
6. **Range:** High-contrast architectural dark editorial (zero rounded SaaS pills, zero warm cream/brass, zero violet).
7. **Structure:** Distinct architectural sections bound together by one continuous 12-column hairline grid and directional cobalt-cyan light washes.
8. **Assets:** Bespoke Blender 3D GLB + studio fallback poster (`bilkent-chrome.glb`, `bilkent-chrome-poster.png`) + existing real Bilkent Asistan desktop UI screenshots (`ui-today.jpg`, `ui-changes.jpg`, `ui-grade.jpg`, `ui-attendance.jpg`, `ui-exams.jpg`, `ui-gpa.jpg`) + real local brand/Lucide SVGs.

## Feeling Curve (v6)
| Act | Feeling | What causes it |
|---|---|---|
| 1 `#top` (Hero + 3D Chrome) | Awe & Clarity | Asymmetric cyan-cobalt studio light beam over obsidian grid, then the 3-plane liquid-chrome "B" orbiting across 4 editorial chapters under your scroll & pointer |
| 2 `#ozellikler` (Selected Modules) | Recognition | Real Bilkent Asistan screens in an asymmetric 10-column staggered gallery with crisp white tags |
| 3 `#amac` (Architecture) | Understanding | Spacious 3/7 editorial manifesto breaking down 3 Campus Sources -> `~/.bilkent-asistan/data.db` -> 3 Interfaces |
| 4 `#nasil` (Approach & Live Sync) | Relief / Control | Radial cyan studio wash with numbered `01 / 02 / 03` switcher driving live reconciliation of 6 raw Moodle/STARS/Mail records into Today's schedule |
| 5 `#arayuzler` (Claude MCP & CLI) | Confidence | Tabular verified counts (`29 / 4 / 3 / 0`), Claude approval card, and terminal CLI + Ollama chips |
| 6 `#gizlilik` (Local Security) | Trust | Five explicit read-only & OS Keychain boundaries over deep ocean radial wash + GitHub source badge |
| 7 `#kurulum` + `#iletisim` (Install, FAQ, Contact) | Readiness | Hairline 3-column install paths (Desktop App, Claude `.mcpb`, `uv` CLI), crisp FAQ, and architectural Brevo contact form |
| 8 `#indir` (Monumental Footer) | Resolve | Bottom-left cyan-cobalt wash, giant northeast arrow CTA, and colossal Cormorant Garamond italic `BILKENT` signature |

**The Peak:** "You scroll past the headline and a mirror-chrome 3D B emblem glides out of the cobalt beam, shifting left and right with each beat — and you can grab and spin it in your hand." Lives in `#top`.

**Tell someone:** "It's the Bilkent student app site with a floating mirror-chrome 3D B you can spin in dark studio light before stepping through real Moodle/STARS screens."

**Authored silence:** Generous negative obsidian space around the 3D chrome orbits and 130px architectural breaks between bands.

## Grammar, Fingerprint Gate & Why Other 7 Lost
- **Grammar:** Architectural Monograph Showcase (12-column obsidian hairline grid, sticky 3-column frosted header + fixed left square-glass utility rail, pinned 3D chrome sculptural prologue, asymmetric staggered 10-column UI gallery, interactive numbered approach switcher, monumental italic wordmark footer).
- **Why the other 7 lost:** Filmic one-shot forbids persistent nav & chapter indexing; Chaptered editorial forbids sticky bar & 3D pinned hero; Live surface forbids display marketing hero & editorial typography; Continuous world requires chained footage; Typographic poster forbids real product UI screenshots; Gallery/catalog forbids argument narrative; Split stage enforces 50/50 split throughout; Rhythmic cutlist forbids pinning.
- **Fingerprint Gate Check (vs all rows in `FINGERPRINTS.md`):**
  - vs `v1`: differs on 6/6 (grammar, nav, hero, act-sequence, close, signature move).
  - vs `v2`: differs on 6/6 (grammar, nav, hero, act-sequence, close, signature move).
  - vs `v4`: differs on 6/6 (grammar, nav, hero, act-sequence, close, signature move).
  - Passes cleanly (>= 4/6 against every existing row).
