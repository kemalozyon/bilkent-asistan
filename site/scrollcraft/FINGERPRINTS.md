# Fingerprints

Every site you build with **scroll-craft** gets one row here, appended after it
ships. The registry exists so your next build can prove it is a different page
rather than a re-skin of one you already made.

This file is **yours**. It starts empty on purpose: the gate is about not
repeating *yourself*, so it has nothing to say until you have built something.

The rules and the gate live in the skill's
`references/uniqueness.md`. Short version:

**A new build must differ from EVERY row below on at least 4 of the 6
dimensions.** Four against each row individually, not four on average across the
table. If a planned build fails, change the plan. Never edit a row to make room
for it.

The six dimensions are: **grammar**, **nav treatment**, **hero device**,
**act-sequence shape**, **close pattern**, **signature move**.

Dimension 6 is free, because a signature move is unique by definition. So the
gate really asks for three more out of the remaining five, and a build that
changes only grammar and world will fail it.

---

## The registry

| Build | Grammar | Nav treatment | Hero device | Act-sequence shape | Close pattern | Signature move | World | Port |
|---|---|---|---|---|---|---|---|---|
| bilkent-asistan (2026-11-29) | live surface, peak act only; taste-skill system elsewhere | nav-mega bar, wordmark + dots mark, one CTA | UI collage cut by its frame (app window + steps card) | 9 sections, one screen each (Claude two), no pin; 10 screens at 1440 | close-word: h2 + button, name set across the wrap, on the lit sand ground | the fold: scroll scrubs a real diff of sample records into the brief, packets carry rows | product UI on a lit sand ground, no photographs | site/ (Vite, prerendered TR + EN) |
| bilkent-asistan v2 (2026-11-29) | filmic one-shot | fixed minimal bar, mark + one CTA + language, engine progress hairline | layered photographic pin: plate, laptop on its contact point, plant on its own rate | 9 acts, 7 pinned (6 on a phone), ~20 viewport-heights, two scrubs | held pin over a photograph, CTA with magnet, footer inside the stage | the fold (shared with v1): a scroll-scrubbed diff of source rows into one brief | dawn study, low-key cinematic, owner-generated (Gemini) | site/ (Vite, prerendered TR + EN) |
| bilkent-asistan v4 (2026-11-29) | editorial product page, flow only | floating pill + facts ribbon that hides on scroll | centred type over the real app window on a framed photograph, two notifications on their own parallax plane | 11 sections, no pin or scrub, ~11.5 viewport-heights | promise + button, footer, the name set across the page | "Sort it": scattered source notes straighten and light their key words while rows drop into the day's list in matching colours | light paper ground, real light-theme app screenshots, the dawn photographs as framed grounds | site/ (Vite, prerendered TR + EN) |
| bilkent-asistan v6 (2026-12-12) | architectural obsidian monograph | sticky 3-column frosted-glass header (brand + centered uppercase nav + gradient CTA) plus fixed left 52px square-glass utility rail | 460svh pinned obsidian stage with left cyan-cobalt studio beam, marquee, and Blender-sculpted interactive 3D mirror-chrome "B" orbiting across 4 editorial chapters | 8 acts (~17.2vh desktop), single pinned 3D hero followed by asymmetric 10-col staggered UI gallery, 3/7 manifesto, interactive 01/02/03 Live Sync switcher, MCP/CLI workbench, privacy ledger, install/contact | monumental bottom-left cyan-cobalt wash footer with giant northeast arrow CTA and colossal Cormorant Garamond italic BILKENT wordmark | Blender-sculpted 3-plane interlocking liquid-chrome "B" GLB with scroll-choreographed 4-station flight and live drag/arrow-key 3D orbit, paired with 01/02/03 Live Sync switcher | Aeruk architectural obsidian (#010307) 12-col hairline grid, cobalt-cyan (#0c477f/#17c1fe) light ramps, Satoshi + Cormorant Garamond Italic, Blender GLB chrome, real desktop UI screens | site/ (Vite, prerendered TR + EN) |
| bilkent-asistan-story (2026-12-12) | film reel: one sub-page, one long scrub, plus a sound player in a dialog | shared v6 site header with an active "Hikâye/Story" item; in-film chapter rail (ticks, current name) | pinned 4-plane alpha hero cut from the film's own campus world (plate, back students, Kemal on his contact point, near students), planes part at different rates, headline in a scrimmed sky band | 3 acts: 1.6vh layered pin, 24vh scrub of the 2:37 retimed film, flow end card; ~27.8 viewport-heights | film end card: last narration line set huge, credits row, install CTA + watch-with-sound, then the site footer | page-text subtitles read off the clip's own clock (filmTime maps back through a 0.6x slowed peak scene, where the subtitle turns into display type) + chapter rail that inverts the engine's full-life clip mapping to jump | warm flat cel animation (Remotion, owner's film) inside the v6 obsidian/cyan site | site/ (Vite, prerendered /hikaye/ + /en/story/) |

---

## What is taken

Add a bullet here whenever a build claims something a later build should avoid
reusing: a grammar, a nav treatment, a close pattern, a signature move, an
act-count-and-length band. The shared columns are what the next build inherits
as a constraint, so writing them down is the whole point.

- **The fold** (bilkent-asistan): a scroll-scrubbed diff of source rows folding into one summary. A later build
  needs its own signature move.
- **UI collage hero on a lit sand ground** with a steps card (bilkent-asistan).
- **Dawn-study world with a three-plane desk hero** (bilkent-asistan v2). v2 differs from v1 on 5 of 6 dimensions (all but the signature move).
- **Aeruk obsidian 12-column architectural monograph + Blender 3D liquid-chrome B orbit** (bilkent-asistan v6). Differs from v1, v2, and v4 on 6 of 6 dimensions.

---

## Appending a row

After shipping, add one line to the table and one bullet to **What is taken** if
the build claimed something new. Fill every column. Say what the build shares
with existing rows.

Rows are append-only. A build that has been superseded stays in the table,
because the space it occupies is still occupied.

---

## Worked example

The skill's author kept a registry of twelve builds across eight page grammars.
If you want to see what a filled-in table looks like, and which shapes tend to
collide, read `EXAMPLES.md` in the scroll-craft repository. Treat it as
illustration only: those rows are somebody else's builds and they do **not**
constrain yours.
