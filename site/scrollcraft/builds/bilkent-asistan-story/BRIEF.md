# bilkent-asistan-story: Brief

Interviewed in chat on 2026-12-12. Kemal's own words are quoted; decisions he left open are marked
**authored** and follow from his answers and the existing v6 site.

## The eight topics

1. **Vibe and references.** Authored: the v6 site's obsidian/cyan system around the project's own
   illustrated film (warm, flat cel animation, Gemini TTS narration). The film is the reference.
2. **Journey, in his words.** "Projenin hikayesi olarak ayri bi pagede olsun … merak eden navbardan
   tiklayarak ya videoyu izleyerek ya da scrollayarak izlesin." / "isteyen video olarak izlesin isteyen
   de continious scroll kullansin kaydirirken ilerlesin."
3. **Energy curve.** Authored from the film's own arc: calm open, rising annoyance (mornings), a quiet
   evening turn, busy build-up (the tool grows), the loud peak on campus, honest calm, a light close.
4. **Feeling and the one moment.** Peak chosen by Kemal: "Kampüsteki herkes": the beat where the story
   turns from his problem to everyone's.
5. **The one thing no other site does.** Authored: the film's subtitles are real page text read off the
   film's own clock, and the peak scene is slowed in the scroll cut so the hand lingers there.
6. **Distance from premium-minimal.** Authored: stay inside the existing v6 system (one site, one voice).
7. **One unbroken world or distinct scenes.** Kemal: "continious scroll … kaydirirken ilerlesin": the
   film itself is one continuous journey, so this page is the rare case where one long scrub is the brief.
8. **Assets.** The Remotion project in `video/`: final film (v5), a captionless re-render, the campus
   background plate and the characters as React components (rendered to alpha layers for the hero).

Other decisions from Kemal: title "Projenin hikâyesi" (not "Kemal çok üşengeç"); scroll mode is
"Tam ekran film + altyazı" (full-screen film with subtitles), not a side transcript.

## Journey

1. Arrival: a campus where everyone is staring at a phone, and one calm student in the middle.
2. Choice: watch it with sound, or scroll through it.
3. The film, scrubbed: mornings, the empty classroom, the evening decision, the tool growing.
4. Peak: the campus, "this was never just his problem".
5. Honesty: data stays local, nothing is sent for you, it is not perfect.
6. Close: the end card, then the way to install it.

## Feeling curve (written before the acts)

| Act | Feeling | What causes it |
|---|---|---|
| Hero | curiosity, recognition | a campus of sad phone faces, and Kemal oddly calm in the middle; layers part as you scroll |
| Film: mornings | amused recognition, rising irritation | STARS code, session drops, the email pile, the empty classroom |
| Film: evening, build | quiet resolve, then momentum | the lamp scene, the tool growing piece by piece |
| Film: campus (PEAK) | warmth, "it's everyone" | the slowed campus scene, subtitles set large in display type |
| Film: honesty | trust, calm | local data, no sending, "not perfect" |
| End card | lightness, invitation | the last line held big, then the install CTA |

**Peak.** "The part where he walks onto campus and realises everyone has the same problem; the page
slows right down there." Lives in act 2, film time 98.3 to 119.1 s, slowed to 0.6x in the scroll cut so
it holds the most scroll room of any scene.

**Tell-someone sentence.** It's the site where you scroll through the story of why it was made, and
the subtitles are the actual page.

**Authored silence.** The first second of the film (dark bedroom, "Bu Kemal." handwritten in the frame)
carries no subtitle on purpose.

## Grammar and the gate

Grammar: **film reel** (one long scrub with a dual mode: a sound player in a dialog for watchers).
Filmic one-shot as a whole-site grammar lost because this is a single sub-page whose content IS a film;
the other grammars (editorial, gallery, working surface, live surface …) would chop the film into
pieces, which is the opposite of "kaydırırken ilerlesin".

| vs row | grammar | nav | hero | sequence | close | signature | differs |
|---|---|---|---|---|---|---|---|
| v1 (live surface) | yes | yes | yes | yes | yes | yes | 6/6 |
| v2 (filmic one-shot) | yes | yes | yes (illustrated alpha planes, not photo) | yes (3 acts, one 24vh scrub) | yes | yes | 6/6 |
| v4 (editorial) | yes | yes | yes | yes | yes | yes | 6/6 |
| v6 (monograph) | yes | **no** (shared site header) | yes | yes | yes (film end card) | yes | 5/6 |

## Score

| Beat | Device | Why |
|---|---|---|
| Arrival + choice | `pin` + `parallax` (4 alpha planes) | depth from the film's own world; headline greets and recedes |
| Watch with sound | pointer (`<dialog>` player) | an action, not a scroll |
| The film | `scrub` (one act, span 24) + bespoke subtitles and chapter rail | the brief is literally continuous |
| End card | `flow` + `in` | resolves and holds; credits, then the install CTA |
