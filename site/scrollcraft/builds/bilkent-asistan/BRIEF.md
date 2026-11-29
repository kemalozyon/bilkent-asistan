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
