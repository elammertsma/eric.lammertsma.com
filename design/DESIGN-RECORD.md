# Design record: eric.lammertsma.com

Status: delivered
Next step: the owner's judgment on PR #3 (the preview channel shows the built site), then the
next iteration from the Open questions below. Gate: 8 (7–8); built site: 7 (7–8), 5/5 rules,
Lighthouse 100 ×4.
Last updated: 2026-10-16

## Brief

Product and audience: the personal website, resume and portfolio of Eric Lammertsma (Head of
Product, product coach, builder of AI apps). Audience: recruiters and companies, founders and
startups seeking coaching or advisory, and peers. Replaces unleashing.tech, which the owner says
"doesn't really knock people's socks off".
Surfaces: homepage (`src/pages/index.astro`); 404 page (`src/pages/404.astro`).
Emotional target: "whoa, I have never seen this before" (owner's words: "draws eyeballs and really
amazes people", "striking visuals, both natural and interactive, deliberate motion and elements
rarely seen elsewhere").
Taste anchors: proud of the starlings murmuration background and the refractive glass effect on
unleashing.tech; keeping either is "entirely optional, only doing so if it truly helps achieve the
goals and improves the design". Interview (2026-10-16): after the "whoa", "awe that keeps
building: every scroll brings another surprise; the page is the portfolio piece"; taste: "current
identity, improved" (keep unleashing.tech's world: Dutch sunset, starlings, orange and violet,
glass, as the anchor and level it up). Loves / tacky: not listed beyond that.
Risk dial: 4–5 ("break the rules, make it look good").
Content: must carry resume and experience, services (coaching and advisory), something personal.
Projects are optional ("Including NJT Tracker is optional. I have interesting metrics to pull from
for it that show strong growth and product market fit"). The owner will supply a recently updated
resume PDF "including the orange and purple starlings theme"; until then the resume text comes
from unleashing.tech/files/Eric_Lammertsma_Resume.pdf (scratchpad `unleashing/resume.txt`).
Constraints: must port into this repository (Astro 7, React 19 islands, Tailwind 4, static output,
Lighthouse 100 target, `prefers-reduced-motion`). Stack detected from `package.json`.

## Reference brief

Inspiration set: `design/shots/current-unleashing/r0-*` (the current unleashing.tech, captured
2026-10-16; hero is a sunset photo of Kinderdijk windmills with a starlings murmuration iframe from
starlingsart.com, glass-refraction cards, orange #f97316 and violet #8b5cf6 accents on slate
#020618 dark).
Added 2026-10-16: the owner's 2026 resume (`design/references/resume-2026-page1.png`,
`-page2.png`, PDF alongside): white editorial paper, mono eyebrows over hairlines, a dark stat panel
whose bar charts are flocks of orange dots, starling marginalia. The most refined expression of the
identity so far; the site should feel like that resume's world, not the old site's template body.
Brief: three were written; C is canonical.
- A `design/briefs/a-current-site-only.md` · source: current page only · hash ad4fbcc78654 ·
  superseded (resolves the site into a conventional 12-column page).
- B `design/briefs/b-with-resume.md` · source: current page + resume · hash df4f304f79d5 ·
  superseded (good identity read: flock-as-data, lit orange #ffa640, eyebrows on hairlines; but its
  composition translation is an editorial document page and its rule 1 fails both chosen
  directions by construction).
- C `design/briefs/c-canonical.md` · source: current page + resume, composition and motion left to
  the direction · hash 885a0856ac68 · CANONICAL (rules: hues rationed to orange/violet/#ffd8b8 and
  slate; nothing centered; the resume section in the printed resume's grammar; the starling in two
  forms, live flock and dot-matrix data; no translucency except a direction's single lens).
Source: current page + resume · palette: code (unleashing.tech `main.css`: primary `#f97316`,
secondary `#8b5cf6`, sunset `#ffd8b8`, background `#020618`/`#0f172b`, surface `#1d293d`) plus
sampled resume values (panel `#252a33`, lit orange `#ffa640`, ink `#17181c`) · model: fable ·
date: 2026-10-16
Kept elements (confirmed by the owner): the orange and violet pair; the starling murmuration as
the living motif (live flock, dot-matrix data, marginalia); the Dutch landscape at sunset
(Kinderdijk) as the place; the printed resume's ruled, mono-dated structure for the resume section.
Optional, not kept: the refractive glass (a direction-level material; one direction uses it as a
single lens); the frosted white card.
(Regenerating the brief starts a new baseline; no baseline exists yet for the new design, so A and
B cost nothing to supersede.)

## Seed

String: hPuAAJVaBgPRSaFcYEe7hvitypwtATaUy6nWWt7q4AMpZPM8DkypRYzvBZn8kJeGJvIMwrhMyCBWGysK0LB3BEXvxhZBQCox
Rolls: era 6 present-day craft · material 2 glass or liquid · color 1 warm earth · type 6
blackletter or unusual revival · layout 2 radical asymmetry · motion 5 physics, things fall and
settle · imagery 6 collage · density 3 maximal, deliberately overwhelming · wildcard 2 everything is
a list
Neighbor 1: era medieval or manuscript; wildcard the layout breaks at one scroll point
Neighbor 2: type monospace or technical; wildcard the layout breaks at one scroll point
Seeded direction: pending (brainstorm running)

## Directions considered

Brainstorm: four lenses in parallel (seed world, identity anchors, ideas that sound like they can't
work, rare web technology), 16 raw directions in `design/references/brainstorm-2026-10-16.txt`,
curated to 14 (three flock-as-typesetter ideas merged; Molen and Millwork merged; one collision
added). Shown to the owner 2026-10-16 with Dusk, Ebb, Through the Lens and Glasraam as the
recommended four.
| # | Name | One line | Source (anchor / seed / terrible / collision) | Built? | Median score | Status (chosen / parked / rejected) | Why (the user's words) |
|---|------|----------|-------------------------------------------------|--------|--------------|--------------------------------------|------------------------|
| 1 | Inventaris | the career poured onto a Dutch still-life table as a numbered estate inventory, 60+ items dropping with physics, blackletter numerals, one refracting goblet | seed (the rolled row) | no | | parked | not shortlisted |
| 2 | Glasraam | a stained-glass lancet window of his work that shatters at one scroll point into a plain resume table | seed neighbor 1 | no | | parked (offered, not chosen) | |
| 3 | Benchwork | a lab bench from above, liquids as live NJT data, the bench tilts and the protocol sheet is the resume | seed neighbor 2 | no | | parked | |
| 4 | Roost | the flock is the typesetter: birds land on a wire, sag it, and are the letters of the name; at rest the most conservative resume | anchor + terrible + tech (merged) | folded into Dusk | | folded | |
| 5 | Polder | a top-down cadastral map at golden hour, plots per role, ditches of mirrored sky | anchor | no | | parked | |
| 6 | Millwork | scroll is wind; a windmill's gear train drives every number at labelled ratios; the resume winds off a roller | anchor + terrible (merged) | no | | parked | |
| 7 | Blue Hour | the page is ninety minutes of light; honest long shadows; night stars are NJT metrics | anchor | folded into Dusk | | folded | |
| 8 | Field Station | a scientist's observation log; Fig. 1 a live murmuration with sliders; Table 1 the resume | anchor | no | | parked | |
| 9 | Ebb | the tide goes out as you scroll; work stands by elevation, read through refraction until it surfaces; "drain" for the recruiter | terrible | no | | parked (offered, not chosen) | |
| 10 | Plate | one photograph read with a loupe: 1x landscape, 10x the CV, 100x the birds are projects | terrible | no | | parked | |
| 11 | Through the Lens | the page never scrolls, a single refractive lens does; chromatic fringe, caustic, serif bending through glass | tech | yes (POC) | 6 (6–7) | shortlisted; lost the shoot-out by a point | "refraction works on mobile too, so don't necessarily exclude it without testing" |
| 12 | The Staging Floor | the resume as heavy machined tiles that topple into a timeline | tech | no | | parked | |
| 13 | Sunset Timelines | pure-CSS scroll timelines reorganize the page as the light drops; numbers dock into the ledger | tech | folded into Dusk | | folded | |
| 14 | Dusk | one evening at Kinderdijk is the page: sun lowers on scroll, the murmuration writes the name and roosts into the resume, metrics become stars, services are lit windows | collision (Blue Hour × Roost × Sunset Timelines) | yes (POC) | 7 (7–7) | shortlisted; won the shoot-out | chosen from the recommended four |

## Chosen direction

Decision (2026-10-16): the owner chose "Dusk, borrowing from Lens" after seeing both shot sets with
their medians (Dusk 7, spread 0; Lens 6). The borrow, to be tested in r3 and kept only if the
median holds: the last moment becomes Moonrise, and the moon rises as one thick glass disc over the
night sky that magnifies the constellation beneath it (the Lens hero move, one object, Dusk's
evening). Through the Lens is parked with its POC and critiques.

Shoot-out between two, both built as proof-of-concepts 2026-10-16 (standalone HTML in
`design/explorations/dusk/` and `design/explorations/through-the-lens/`), one scored round each,
the owner chooses. Direction Briefs: `design/briefs/direction-dusk.md`,
`design/briefs/direction-through-the-lens.md` (each ends with its build prompt).

Aesthetic statements (given to every critic for that direction's rounds):
- Dusk: "One evening at Kinderdijk is the page: a fixed horizon, a scroll-driven sunset sky above
  it that goes from golden hour to night, matte slate land below carrying the resume with the
  printed resume's editorial precision, and a real starling murmuration that writes the name and
  roosts into the resume; bold, precise, warm."
- Through the Lens: "A flat, matte, dark editorial resume page with one thick refractive glass lens
  moving over it, magnifying and bending what it covers with an orange and a violet fringe and one
  caustic; nothing else transparent; the serif bends, the mono ledger stays rigid; bold, precise,
  cool."
Emotional target (both): "whoa, I have never seen this before" in the first three seconds, then
awe that keeps building, a new surprise on every scroll. Audience: recruiters and companies,
founders and startups seeking coaching, peers. Surface: personal portfolio and resume site, one
long landing page.

## Baseline

One row per surface: the median of the last accepted scored round, valid only for that configuration.
Configuration: critics run as `world-class-designer:design-critic` (model fable, effort high) through
the Workflow tool with a structured-output schema (score, verdict, critique); three per round.
| Surface | Baseline (median) | Rules passed | Brief hash | Critic model | Date | Set by (round) |
|---------|-------------------|--------------|------------|--------------|------|----------------|
| unleashing.tech (current site) | 4 | n/a | none | fable | 2026-10-16 | r0 |
| Dusk homepage (design/explorations/dusk) | 8 | 5/5 | 885a0856ac68 (brief C) | fable | 2026-10-16 | r2 |

## Critic rounds

Score is the median of three critics; spread is min-max; rules passed is the brief's tally and never feeds the score.
| Round | Date | Screenshots | Median (spread) | Rules passed | Verdict | Top gaps | What changed after |
|-------|------|-------------|-----------------|--------------|---------|----------|--------------------|
| r0 (current site) | 2026-10-16 | design/shots/current-unleashing/r0-* | 4 (4–5) | n/a | RETHINK: structure (3 of 3) | hero is a slogan, not a person (no name, role or action above the fold); gradient words vanish into the sunset (contrast fails); warm photographic hero vs. cold dark SaaS template body (grid wallpaper, glass, pills, orange/violet everywhere); seven identical problem/solution cards and orphaned grid cells; mobile hero is eight lines of headline; dark bar artifact behind the external-link icons | baseline; nothing changed. KEEP from all three: the Kinderdijk sunset as the one asset nobody else has, orange as the warm accent, the timeline rail with dates, the problem/solution framing used once |

| dusk r0 | 2026-10-16 | design/shots/dusk/r0-* | not scored (my own check) | | | fixed horizon at 62vh letterboxes every later screen (ledger scrolls under an empty sky, clipped at the land edge, both viewports); dusk sky reads purple-to-indigo; dot-matrix numerals small and dim; flock not yet condensed into "Eric" at capture time | fix pass before scoring: horizon per moment (62/54/26/26/62/30/26 vh), dusty dusk colors (#d9636a, #9c4a52, #5a4a7a, #2b2140), numerals bigger with bloom on a #0f172b panel, word condenses within 2s, shots with --delay 3000 |
| lens r0 | 2026-10-16 | design/shots/through-the-lens/r0-* | not scored (my own check) | | | experience bullets only inside the glass (unscannable sparse ledger); lens rests over empty slate between the service columns; lens occludes the role line in the hero; fringe and caustic too faint to read in a still | fix pass before scoring: bullets in flow as a third column, lens rest anchors over real content per station, role line moved, hero dead space tightened, fringe/specular/caustic stronger; mobile lens kept |
| dusk r1 (shoot-out) | 2026-10-16 | design/shots/dusk/r1b-* (+ r1b-*-night) | 7 (7–7) | 2/5, 3/5, 3/5 | POLISH ×3 | "The lights are on": two orange-filled framed glowing cards abandon the matte system (fails rules 1, 4, 5); roosting birds stray over body copy and litter the empty column; mobile constellation is the desktop chart scaled (5px labels); hero carries eight text elements where name + one line would do; resume column uses ~55% of the width (narrow blog column; print's bold orange lead-ins missing in Experience); ending stalls (dead space, stranded portrait); sky is a flat two-stop gradient with no air; bird shadow muddies the name's counters | winner of the shoot-out; the critic loop continues on this direction (full critiques in design/references/shootout-critiques-2026-10-16.txt) |
| dusk r2 | 2026-10-16 | design/shots/dusk/r2-* (+ r2-*-night) | 8 (7–8) | 5/5 ×3 | POLISH ×3 | text ghosts under the feathered horizon (reads as a rendering bug, all three); "06 · Moonrise" has no moon (all three); body measure ~95 characters; the flock-written "E" collides with the big mill; the runway between hero and 02 is empty land on the full page and 02 is the only rule without a right meta; star-chart labels collide with the line and background stars, axis not on the margin; LED halo not visible on the numerals; nav is bare numbers; mobile clock swallowed by the flock, "AI-native" orphaned; portrait is an ungraded daytime photo | r3: the moon as a single glass lens rising through the constellation (the Lens borrow), solid 48px land base with hard clip, measure 680px, word moved off the mill, runway shortened + 02 meta, chart labels offset and axis on the margin, halo, nav words on active/hover, mobile clock zone and two-line subtitle, portrait graded (critiques in design/references/dusk-r2-critiques-2026-10-16.txt) |
| dusk r3 | 2026-10-16 | design/shots/dusk/r3-* (+ night, mobile-late) | 7 (7–7) | 4/5, 5/5, 5/5 | POLISH ×3 | the moon lens is under-rendered: a grey filled coin over empty sky, magnified labels clipped at its rim, "Aug 24" painted over it, and the page ends on the portrait rather than the moon (two of three still KEEP "the stars chart with the moon as a lens"); horizon still ghosts half-faded lines (gradient band); section 04 columns stop at 1192 on a 1368 grid with contact given three times; roost rules too dense (dashed border); numerals too small for "the one data monument"; dead slate between chapters; chart labels 11px; the "whoa" arrives one scroll late (first-screen flock is a generic cloud) | r4 keeps the moon but makes it real: no fill, 1.6x magnification of the real sky, fringe at the rim only, it travels the chart line during the night (other value labels only inside the lens) and ends the page large at 300px over a 52vh sky; crisp opaque horizon band; 04 columns 6/6 to the margin; sparse roost clusters; 126px numerals; the E forming at scroll 0; chart line slate. Fallback written before scoring: if r4's median is below 8 the moon reverts to the r2 ending and the rest of r4 stays, scored as r5 (critiques in design/references/dusk-r3-critiques-2026-10-16.txt) |
| dusk r4 | 2026-10-16 | design/shots/dusk/r4-* (+ dusk, night, late) | 7 (7–8) | 5/5 ×3 | POLISH ×3 | the 300px moon-lens finale reads as a thin ring, nothing visibly magnified in a still (all three; critic 2 keeps "the lens magnifying one data point" on the chart); landscape at placeholder fidelity (four-rectangle mill, barcode reeds, flat sun; critics 2 and 3); land under the name is a brown-grey wash, not matte slate (critics 1 and 3); resume column leaves the right 45% empty for four screens, the flock-as-data idea used once (critics 1 and 3); roosting birds invisible at 3–4px (all three); letter murmuration has ruler-straight edges (critic 1); five orange links per screen dilute the CTA (critic 3); mobile eyebrow metas collide; "15M+" read as "1.5M+" | plateau (r3 and r4 both 7 after r2's 8), attributable to the lens finale; r5 applies the written fallback with one adjustment: the lens stays only on the chart (the one place a critic keeps it), the finale is the plain pale moon the r2 critics prescribed; plus the shared gaps: redrawn mill, generated irregular reeds, hot-core sun, flat #020618 land, a lit dot-matrix figure per role in the right rail (7x, 99.5%, 50+, 200+), 7px roost clusters, jittered letter edges with strays, one orange CTA per screen, mobile metas stacked. r5 is round 5 of 6; the Deliver gate follows regardless (critiques in design/references/dusk-r4-critiques-2026-10-16.txt) |
| dusk r5 | 2026-10-16 | design/shots/dusk/r5-* (+ dusk, night, late) | 7 (7–7.5) | 5/5 ×3 | POLISH ×3 (desktop 8, 8, 8; mobile 7, 7, 7) | the chart lens is a reticle, not glass (all three; the one place the Lens borrow survived still does not read in a still); the per-role dot figures dilute the panel as the single data moment (critics 1 and 2); mobile: the "02 · Dusk" eyebrow sits under the sticky sky, the bird word has no side margin, eyebrow/meta pairs zigzag (all three); the moon is a flat disc (all three); two CTAs in 04 ("Email"/"Write me"); 11px rail captions below AA; ending peters out into 130px of slate; first static frame is a smooth gradient | loop stopped: three rounds without a full point (r3, r4, r5 all 7 after r2's 8); the plateau is the direction's devices in stills (lens, moon). Deliver takes the subtraction pass as the fix: the chart lens goes (two borrows tried, neither read; the constellation stands alone), the per-role dot figures become plain bold orange numerals in the resume voice, 04 collapses to two ruled rows with one CTA, mobile headers get the sticky-sky offset, the moon gets limb darkening, captions 13px #99a1af, the footer rule 64px under the bio (critiques in design/references/dusk-r5-critiques-2026-10-16.txt) |
| dusk gate 1 (Deliver) | 2026-10-16 | design/shots/dusk/d1-* (+ dusk, windows, night, late) | 7 (7–8) | 5/5 ×3 | POLISH ×3 (desktop 8, 8, 8; mobile 7, 7, 7) | roosting birds are 6–8px glyph ticks, not a flock settling (critics 1 and 3); the solid orange rail figures are a second display-data voice beside the dot numerals (all three); on mobile the rail figure sits between the date and the description and outranks the title, with an orphaned "·" (all three); ~150px of empty slate between the land and "06 · Moonrise", the moon's maria read as a blur (all three); the two Windows labels are grey and violet with no logic to recover (critics 1 and 3); the one conversion "Write me →" is 13px mono (critic 1); the dusk panel's columns are set to content, not thirds (critics 1 and 2); the chart's baseline ticks and six dates are axis furniture (critic 1); a flat violet stripe across the top of the sky (critic 1); text hard-clipped under the land (critic 2) | the gate failed the 9 target; the shared gaps applied as d2: perched birds drawn as 10–14px starling silhouettes with varied size and facing, thinning role by role (one or two on the last rule); rail figures 26px white with mono captions, the dot numerals the only lit data; on a phone the figure closes its entry after the bullets as one line; the last moment sized so its eyebrow stops 72px under the horizon with the moon up at the page's end, three crisp maria, a tighter halo; both Windows labels grey, "Write me →" at 17px semibold with the address in mono; panel on thirds (the three numerals scale together when the widest would not fit); one baseline, no ticks, three named stars with value and date, star brightness by value; clouds as four separate bodies; a 28px tonal fade under the land's band; first stars during Windows; lit windows a little larger (critiques in design/references/dusk-gate1-critiques-2026-10-16.txt) |
| dusk gate 2 (Deliver) | 2026-10-16 | design/shots/dusk/d2-* (+ dusk, windows, night, late) | 8 (7–8) | 4/5, 5/5, 5/5 | POLISH ×3 (desktop 8, 8, 8; mobile 8, 7, 8) | the 12px-to-28px tonal fade under the land reads as a rendering artefact (all three; the hard clip was the gate-1 ask); the moon is a flat cookie with three dark craters and a wide bloom (critics 1 and 3); the rail figures, even white, are a second display-data voice, and their captions rag (critics 1, 2 and 3); the Moonrise ending is underweight, ~125px of slate between the bio and the footer rule (all three); the hero is overloaded or the name duplicated by the bird word (critics 2 and 3, opposite asks; gate-1 critics called the hero exactly right); mobile nav targets under 44px (all three); the nav's poetic words give a recruiter no wayfinding (critic 1); critic 1 fails rule 4 on the cratered moon and the lit mill as illustration, the other two count them as the direction's sky device | gate passed the loop's peak (8, as r2) but not the 9 target; one more pass (d3) carried into the port, no third gate: land edge 12px with the name's caps clear of it; halo 1.6x and maria at 5% contrast; rail figures as a mono margin note (value white, source on its own line, captions trimmed); "Write me →" closes the evening under the bio; nav links carry the function in their accessible name and 40px targets on a phone; low-value stars 2.6px (critiques in design/references/dusk-gate2-critiques-2026-10-16.txt) |
| built site, final round | 2026-10-16 | design/shots/site/s2-* (+ dusk, windows, night, late; the built dist served locally) | 7 (7–8) | 5/5 ×3 | POLISH ×3 (desktop 7, 8, 8; mobile 7, 7, 7) | the resume's right column is empty for four screens (all three; the mono margin notes read as footnotes); the moon is a flat disc with three blots (all three); the first screen's flock is caught mid-formation so the signature move lands on the second screen (all three; the shot is taken three seconds after load, mid-arrival); the resume link at the fold (critics 1 and 2; fixed in the same build, after the shots); birds on the wing are triangles while the perched ones are silhouettes (critic 1); three contact prompts (critic 1); the portrait missing from the full-page capture (critic 1: lazy-loaded; fixed); mobile nav targets (critics 2 and 3); the nav clock and the section metas show different times (critic 2) | the port's record round, not a loop round: the site ships at the prototype's level (gate 8, here 7 with a spread of 1). Fixed in the build: the portrait loads eagerly, the link clears the fold. The rest is the next iteration's list under Open questions (critiques in design/references/site-final-critiques-2026-10-16.txt) |
| lens r1 (shoot-out) | 2026-10-16 | design/shots/through-the-lens/r1-* | 6 (6–7) | 2/5, 3/5, 2/5 | POLISH ×3 | the lens is convincing only in the hero: elsewhere a milky blue-grey interior, ghost doubled text and axis labels, a dark halo under it; it magnifies the mono ledger instead of leaving it rigid; hero overload (four alignment axes, triple CTA, four-up stat band with dividers); no new surprise after the hero (flock hidden in the footer); mobile lens covers the text being read; two stat grammars, neither dot-matrix | lost by a point; parked with its POC and critiques |

Stopped because: two rounds without a full point after the r2 peak (r3 7, r4 7, r5 7; r2 8). The
desktop score sat at 8 in r4 and r5 from most critics; mobile at 7 is what holds the median. The
remaining gaps are device fidelity in stills (the chart lens, the moon) and mobile layout, which
the Deliver pass takes as subtraction and states work rather than another scored iteration.
Gate: 7 (7–8), then 8 (7–8) after the shared gaps, on 2026-10-16; below the 9 target, at the loop's peak, spread 1. Reported to the owner; the port proceeds with the d3 pass.

## Spot log

| Date | Surface | Pair verdict (better / same / worse, margin) | Rules passed | Top nudge | Applied? | Screenshot |
|------|---------|-----------------------------------------------|--------------|-----------|----------|------------|
| 2026-10-16 | Port: prototype d2 vs built site s2, four pairs (desktop first, fourth and last screens; mobile third) | first screen better (slight: the name's caps clear of the land edge, the E more legible); last screen better (slight: the closing action under the bio); fourth screen and mobile third worse (slight: the rail figures as mono notes read as whisper-weight, the gate critics' own ask); net the same | 4/5 (rule 4 "half fail": no dot-matrix figure visible in the resume screens shown; the panel is on the second screen, which the pair set did not include) | restore display-size dot-matrix figures in the rail; the resume link touches the fold at 1440×900 | nudge 1 declined: five of six gate critics read any display figure in the rail as a second data voice; the notes stay. Nudge 2 applied: the hero's inner rhythm tightened by 8px so the link clears the fold | design/shots/site/s2-desktop-top.png |

## Media

| File | Kind | Model | Prompt (verbatim) | Refs | Notes |
|------|------|-------|-------------------|------|-------|

Video: skipped: no FAL_KEY (checked 2026-10-16)

## Subtraction log

Pass done 2026-10-16 on design/explorations/dusk/index.html (r5 → d1); what each removal would have
broken if it stayed is noted.
- The chart lens (the last of the Through-the-Lens borrow): three DOM clones of the sky, ~120
  lines of JS, three tokens. Three rounds read it as a reticle in stills. Nothing broke; the
  constellation prints 95, 968 and 2,964 and the caption carries the span.
- The per-role LED dot figures in the resume rail: replaced by bold orange numerals in the keyword
  voice (34px Plex Sans Condensed) so the dusk panel is the only lit data moment.
- Section 04's two mirrored columns (eyebrow + rule + title + paragraph + link, twice; two CTAs):
  recomposed as two ruled rows in the ledger grammar with one action, "Write me →". The violet
  label survives as the second row's mono meta.
- The hero name's long shadow: drawn in the land's own colour on flat land, invisible since r5's
  flat slate; dead code and three tokens.
- The moonrise section's min-height (130px of empty slate before the footer): the footer rule now
  sits 64px under the bio and the moon reaches full rise at the document's end.
- Mobile: the bird word at 50vw so it clears the edges; stacked rule metas left-aligned, no zigzag;
  rail captions 13px; under 360px the nav drops the active word and the role line wraps.
- Kept after consideration: the clock-and-numbers nav (every critic kept it), the footer version
  string (the repo shows the version by rule; 11px, dim), the sun (small by design: the horizon
  band is the light), the grain and cloud band (the atmosphere critics asked for).
- Tells checklist: no gradient text, glass, blur, cards, pills, badges, icons-in-circles, stock
  imagery, fade-ups, buzzwords or invented numbers; one accent plus violet once; one motion motif;
  sections vary in composition; native links and controls throughout.

## States

A static personal site: no empty, loading or error data states. The states that exist:
| State | Screenshot | Notes |
|-------|------------|-------|
| Default, desktop 1440 and mobile 390 | design/shots/dusk/d2-* (prototype), design/shots/site/s2-* (built site) | the second gate set, then the port's final-round set |
| Reduced motion | design/shots/site-states/rm-* | still frames: the word already written at the dusk stop, birds roosted, the sky fixed per moment, the moon up at 06; no loops run |
| Very wide (1920) | design/shots/site-states/wide-1920x1080-* | composition holds; the name at the 168px clamp, measure capped |
| Tablet (834) | design/shots/site-states/wide-834x1112-* | the desktop composition at 834; nav and clock clear |
| Laptop (1024) | design/shots/dusk/.. (checked by script) | the three numerals scale together so the panel keeps one dot size |
| Narrowest (320) | design/shots/site-states/narrow-320x568-* | the nav drops the active word, the role line wraps |
| 404 | design/shots/site/s2-404-* | the same evening after dark: the night sky, the moon up, the lights on, one line on the land, the wordmark and clock in the corners |

## Lighthouse

| Surface | Date | Perf | A11y | Best practices | SEO | Fixed after run | Report |
|---------|------|------|------|----------------|-----|-----------------|--------|
| Dusk prototype (desktop preset, served locally) | 2026-10-16 | 98 | 100 | 96 | 100 | nothing to fix: the two console errors are the prototype's `../../assets` path escaping the audit's served root and a missing favicon, both gone in the port; LCP 0.9 s, CLS 0.002, TBT 0 ms | design/audits/dusk/lighthouse.html (local, ignored by git) |
| Built homepage (`dist/index.html`, desktop preset, served locally) | 2026-10-16 | 100 | 100 | 100 | 100 | nothing to fix; LCP 0.5 s, CLS 0.002, TBT 50 ms; no console errors on 1440, 1024, 390 and 320 | design/audits/site/lighthouse.html (local, ignored by git) |
| Built 404 (`dist/404.html`, desktop preset, served locally) | 2026-10-16 | 100 | 100 | 100 | 100 | nothing to fix; LCP 0.4 s, CLS 0.006, TBT 0 ms | design/audits/site-404/lighthouse.html (local, ignored by git) |

## Rejected prompts to retry with a future model

| Prompt (short) | Model tried | Date | What went wrong | Retry when |
|----------------|-------------|------|-----------------|------------|
| Ebb: "Build a resume site that starts underwater: the water level is the scroll position, content stands at elevations above a NAP datum and emerges by importance, text under water is read through a thin refraction layer, a 'drain' button shows everything; hydrographic chart typography; windmills as far silhouettes that turn only while the water moves." | not built (owner chose Dusk and Through the Lens) | 2026-10-16 | unbuilt | when a direction shoot-out has budget for a third POC |
| Plate: "Build the site as one gigapixel photograph of Kinderdijk read with a loupe: 1x landscape, 10x the inscription on the mill is a conventional two-column CV, 100x the sky resolves into starlings, each a project; three magnification presets; museum specimen-label typography; no scroll, only magnification." | not built | 2026-10-16 | unbuilt | same |
| Glasraam: "Build a stained-glass lancet window pinned left whose panes are tinted screenshots of his work lit by a drifting sunset, dense rubricated glosses right; at one scroll point the lead gives way and the panes fall with physics into a plain mono-dated resume table." | not built | 2026-10-16 | unbuilt | same |

## Owner review of the built site (2026-10-17)

The owner's judgment on the preview of PR #3, verbatim in substance, and what each became:
1. Scroll snapping is aggressive and lands mid-list; "The lights are on" cannot be read. → Snapping
   removed; the horizon now follows scroll continuously instead of stepping per moment.
2. The birds read as paper planes in a diagonal line, not a murmuration; the owner offers the real
   starlings sim (starlingsart.com, Three.js with GPU compute, 888 KB page) with its background
   removed. → The 2D birds get wingbeat silhouettes and depth tiers now; the sim is a decision put to
   the owner (see the questions below).
3. Is the flock writing the first name the best use of it? Suggest alternatives. → Put to the owner.
4. An invisible rectangle top right that birds fly behind. → The clock's draw exclusion is gone; a
   gentle repulsor stays.
5. Birds leave to a point top right. They should descend into reeds, the mill's sails, where real
   starlings roost; the ones that go to the dividers keep doing so. → Landscape roosts: the reed
   line, the big mill's sails and cap, the small mills.
6. Transitions should be gradual; snapping gone. → Same as 1.
7. The birds stop animating after a few seconds. → The loop runs continuously while visible.
8. The night should arrive gradually: the chart line draws left to right star by star; chart stars
   vary in size like the others but slightly larger; stars twinkle (about one per two seconds, any
   number at once). → Field opacity driven by the sun model; the constellation draws in with scroll;
   seeded star sizes; a twinkle loop.
9. The stars jump downward at the end of the page. → The night sky was anchored to the top of a sky
   that shrinks at the last moment; it is anchored to the horizon now.
10. Make the moon better. → A canvas moon: gibbous, lit from the left, limb darkening, noise maria,
    a crisp limb, a tighter halo.
11. The second mill gets lights too. → Both small mills have windows.
12. Better lighting: a soft warm rim on the mill's left as the sun sets, a thin hard rim on its
    right that follows the moon. → Two rim layers on the big mill driven by --lit and --luna-up; a
    warm backlight on the reed tips at golden hour; the lit windows glow faintly on the body.

Owner's decisions on the two questions (2026-10-17): keep the 2D flock and iterate on it (banking
turns, a dense core with thin edges, a murmuration pulse) rather than embed the Three.js sim; and
the flock forms nothing: a true murmuration that reacts to the pointer as to a predator, then the
roost is the signature. The name stays in type. The word-writing machinery is removed.
Done the same day: the word machinery removed; the murmuration choreography built and verified
(frame cost 1.9 ms mean at 3,000 birds); the flying silhouette redrawn after the owner noted the
birds flew backwards (a long point forward): now a short head and bill forward, triangular wings
as the dominant shape, a short square tail behind. Frames in design/shots/murmur2/ (local).

Owner review, round 2 (2026-10-17), and what each point became:
1. The chart runs Jul 1 to Oct 16 on monthly active users per day (the owner's PostHog export,
   108 points), labelled at each month's first day and the last point; the same series comes
   back identically from PostHog's query API (`$pageview`, `monthly_active`, test accounts
   filtered), so `scripts/fetch-mau.mjs` refreshes `src/data/njt-mau.json` before every build when
   the `POSTHOG_API_KEY` secret is set and keeps the snapshot otherwise.
2. A clearer title ("NJT Tracker · monthly active users", 600 weight, white, 17px) with the date
   range and growth in a mono subtitle under it.
3. Twinkles are plus sprites on a canvas behind the stars, mills, moon and birds: random start
   rotation, 50% to 100% size and 0 to 70% opacity and back while spinning a quarter turn
   clockwise over two seconds; they run whenever the stars are more than half visible, so also at
   moonrise.
4. Stars dim at random by up to half over one second, four times as often as twinkles.
5. The flock follows a target with a constant speed and a smoothly random turn rate that never
   reverses, across the whole width (full width on a phone, where it used to orbit a point); birds
   may fly off the sides and the top and come back.
6. The falcon is weaker and shorter (70 px flee, 140 px alarm, a third of the force).
7. Roosting birds fly to their perches at 170 px/s (130 on a phone), no longer teleporting.
8. The clouds are four lit SVG banks (a vertical gradient from a violet-grey body to a lit
   underside that is yellow-orange at golden hour and a darker peach as the sun goes, plus a thin
   rim); they part toward the sides and fade with the scroll as the stars come out.
9. The summary copy is the owner's new wording.
Also: on a phone the chart's stars are smaller so 108 of them read as a line; the nav's corner is
kept mostly clear of birds like the clock's.

Owner review, round 3 (2026-10-17), and what each point became:
1. Fewer chart points, so the constellation reads as one: the chart now plots one star per
   half-month (the 1st and 16th of each month) and the last day, eight stars from Jul 1 to Oct 16,
   on the same daily series; the labels stay at the month starts and the last point.
2. The roost is twice as fast: 340 px/s (260 on a phone).
3. The murmuration moves 50% faster: a cruise of 140 px/s (105 on a phone) that the speed is pulled
   toward each frame, a cap of 165 and a floor of 45; the target it follows flies at 122 (72).
4. The body kept collapsing in on itself because cohesion, the edge pull and the target's pull all
   acted on birds behind a bird, turning it round to join them. All three now lose their backward
   component along the bird's heading (the target's keeps 40% of it, so a bird that has overrun the
   body slows and arcs round rather than braking); alignment is stronger (2.6) and cohesion weaker
   (1.0), so the birds hold a common heading and the body rolls as a whole.
5. With the faster body the flock then spent seconds off the screen. The target's range is inset by
   the body's half-width (9% of the width on a desktop, 15% on a phone; a quarter of the sky from
   the top, 15% from the horizon) and its corners are cut, and a bound is met with a look-ahead:
   from the heading and the distance the turn rate that arcs the target to run along the bound just
   before it, up to 1 rad/s (1.4 on a phone), toward the side the heading leans to unless that side
   has no room; a steer keeps its sense until the heading points inward, turns somewhat harder than
   it must by a share drawn when it starts, and flips sense after most of a loop when there is room,
   so the target traces figures rather than circles. The target also idles while the stream pours in
   and moves off over 8 s. Measured on the built page over 60 s: the painted share of the flock on
   screen never fell under 35% of its peak on a desktop and did so for 3 s on a phone (before: 19 of
   45 s on a desktop, with two stretches of an empty sky).

Owner review, round 4 (2026-10-17 to 18), and what each point became. Built as five tracks in
parallel worktrees (the flock; the sky; the chart; the finale; the land), each verified by a fresh
agent against the owner's words and fixed once where the verifier found a blocker, then integrated:
1. The birds flew one big loop. The target's turn rate is now a jump process (every 1.5 to 5 s a
   new aim: a straight run with probability 0.35, else a firm turn of 0.2 to 0.45 rad/s, usually
   in the other sense than the last), with a wider random walk around it and a flip after 3 rad
   wheeled one way; the bound steer scores both turning senses, holds one for 0.7 s and switches
   when the other is clearly easier; the range holds the body's centre as well as the target, and
   a leash slackens the target's pace when the body lags. Kicks hit a 120 px disk of birds every
   1.5 to 4 s. Measured: 35 to 44 sense changes a minute (was 7), the path a set of sweeps across
   the width with loops at the ends, the body's centre covering 89% of the width.
2. The birds bounced off the ground. The two stiff springs at 14 and 4 px are gone; a push starts
   a fifth of the sky above the horizon and grows with the square of the overshoot to firm at the
   reed tips, and the target's range ends at 78% of the sky. Zero frames with a flying bird within
   6 px of the horizon over a minute (was 634 of 3,402).
3. When the sky resizes with the scroll, every flying bird (and the target, the body's centre and
   the stream's entry) scales its height by the new sky over the old, so a bird keeps its place
   between the top of the screen and the ground.
4. The name stays in view while the first sky resizes: the hero holds under the live horizon as
   one block while the section has room, then the summary and the resume link dissolve where they
   stand and the name, hairline and role line hold alone until the second moment's rule comes up
   under them. Desktop and tall screens only (at least 768 px wide and 900 px tall; on a phone the
   first two skies are the same height, and on short laptops the block could never be read whole).
5. Empty viewports on tall screens: measured in 10% steps at 1080x1920 and 1200x1600 before and
   after; none left. The finale's rule and content centre in the moonrise box from 1200 px tall;
   the night's text holds under the horizon through the chart's rest from 1400 px tall. The sky
   above the finale: the rocket and the astronaut (below). For the finale's land the owner asked
   for suggestions; three are in the round's reply (a ruled strip of outbound project links,
   recommended; a photo strip graded like the portrait; pull-quotes from references).
6. The slim clouds hang low now, anchored to the live horizon just above the big mill's sails, so
   they ride with the sky and stay in view when it shrinks; three cumulus banks sit above them,
   bigger and more towering the higher they are, placed as shares of the golden-hour sky so a
   portrait screen fills its upper sky; they fade out under the nav's band.
7. The chart holds in full view for 1.2 land heights of scroll (1 on a phone) after it has drawn
   before the horizon glides on to the moonrise; the night section is tall enough for it, and past
   the stop the line also draws by scroll, so a fast reader never sees it half-drawn.
8. Every star carries a value and a date on demand: within 36 px of the pointer (44 px of a tap, for
   2 s), placed like the standing labels and never over one; they follow a scroll under a still
   pointer and drop their fade under reduced motion.
9. The mills vanished at the night: the phone rule that hid them at moment 05 is gone, and on every
   size the silhouettes go from black to a moonlit navy as the sky darkens under them, so they read
   against the starfield.
10. and 11. Flutters: a perched bird beats a side-view wing through four phases for a second and
    hops (a fifth of its height on a hairline, more in the reeds and on a sail, where it must clear
    its neighbours). The pointer within 40 px (a tap within 44) sets off up to eight at once with a
    1.5 s cooldown each; at random one every 1.5 to 4.5 s somewhere, a hairline bird seven times
    in ten. None under reduced motion.
12. The sun is twice as big (128 px, 88 on a phone) and the moon a fifth bigger (115 px, 77).
Also in the round: the wingbeat slowed from 9 to 13 beats a second to 4.5 to 6.5, so it reads as a
flap rather than a strobe; the fourth moment renamed Lights (Windows carried a Microsoft feel); the
personal note in the owner's new words; the finale: once the moonrise moment is in view and the
moon up, a rocket lifts off from behind the reeds, arcs over and lands upright on the top of the
disc, and a tiny astronaut climbs out and walks the limb, stopping every few seconds to wave. The
rocket is the one from the owner's unleashing.tech badge (design/references/unleashing-tech-rocket-
logo.svg), in its colours, a quarter of the moon tall; its view box had to start at 0 0, since a
negative origin put the hull's percentage transform origin in the wrong place and the landed rocket
hung half a moon above the disc. Reduced motion shows the rocket landed and the astronaut standing.
The finale's sky is 44vh on a desktop (was 40). Known limits: the sticky hero is off on viewports
under 900 px tall; on a phone the target still mostly circulates one way in a sky only a few turning
radii wide; the on-screen share measure is noisy run to run (desktop 0 to 3 of 60 s under 35% of
peak, phone 2).

Owner review, round 5 (2026-10-18), and what each point became. Two tracks in parallel worktrees
(the chart and the night's gap; the finale), each verified by a fresh agent, plus three small
changes made directly; about 40 minutes in all, against more than four hours for round 4:
1. The constellation plays in three phases from one progress value: the eight stars light one at a
   time in a fresh random order, 220 ms apart, each with a quick plus-shaped spark like the sky's
   twinkles; then the line draws left to right (1.2 s); then the axis, the dates and the values fade
   in together (0.5 s). The timed play and the scroll past the night's stop still race, whichever is
   ahead winning, and a scroll back above the night resets it; reduced motion shows it all at once.
2. Zero sits exactly on the axis, which is drawn first so the star and the line paint over it; a
   tapped low star's value and date stay together, clear of the line.
3. The rocket's flight starts 100 px past the screen's right edge, already burning, level with a
   point a third of a moon above the disc, and flies one arc left to turn over above the moon and
   land as before; the first visible frame is always the hull crossing the right edge.
4. The astronaut wanders: each walk a fresh direction and 20 to 140 degrees of the limb at the old
   pace, then a pause of 1 to 5 s or a wave, about one stop in three; a Web Animation per walk,
   paused while the moment is out of view, nothing per frame while he stands.
5. The astronaut is drawn in front of the rocket.
6. A roosting bird grows from its size on the wing to its perched size, eased over its whole flight,
   so the landing changes only its pose; leaving the roost it shrinks back over 0.8 s.
7. The gap between the night and the moonrise was round 4's room for the chart's hold (1.2 land
   heights of rest plus the glide), which grew with the screen while the night's text did not: 172
   px at 1440x900, 309 at 1920x1080, 738 at 2560x1440, 1,269 on a 1080x1920 portrait. The night now
   has its natural height and every section-to-section gap is 96 px; the moonrise's rule sits over
   its content like the others (the tall-screen centring is gone). The hold now comes from a shorter
   glide into the moonrise where the section has no room, never faster than twice the scroll.
   Measured hold after the play: 0.26 of the viewport at 1440x900, 0.24 at 1920x1080, 0.39 on a
   phone, but only 0.10 at 2560x1440 and 0.03 on a portrait screen; and tall screens end with bare
   land under the moonrise's content (about 580 px on a portrait screen, 310 at 2560x1440). Both are
   the price of matching gaps; a strip of project links under the note would fill the second.
8. "Two ways to work with me", capitalised.
9. The moonrise rule's note is "Off the clock": the person outside work, at the end of the evening
   the corner clock has been counting (alternatives offered: "After hours", "Under the same moon",
   "21:44 · off the clock").

Owner review, round 6 (2026-10-18), and what each point became (two tracks in parallel worktrees,
each verified by a fresh agent, then tuned on integration):
1. The rocket takes off from its original pad (0.77 of the width, 0.82 on a phone) but starts wholly
   below the horizon, nose 2 px under it, so it rises into view through the reeds; the start is
   anchored to the horizon and the pad, the path re-laid on scroll while the moon still rises. Its
   ease-in is a little gentler than the original's: cubic-bezier(0.65, 0, 0.35, 1) over 6 s, found
   by a search over the real path, about 0.7 of the original's speed at the same distance from the
   start, the same top speed (162 px/s on a 1440 desktop against 161), a landing within 2%. The
   turn-over, flames, trail, puff and climb-out are retimed so the arc's top falls inside the turn.
2. The land's text sits in one block, left-aligned at the margin and capped at --content-max 1232
   px (set by the name at full size and the panel's thirds); everything that sat at the right edge
   lines up at its right edge instead (x 1304 on wide screens), the panel's lit band still running
   full width with an opaque hairline. Below 1376 px of width nothing changes. The field to the
   right stays empty for now; the recommendation is field-guide plates of a starling from the
   starlingsart.com model in a pose per section (gliding, climbing, flaring to land, perched, tucked
   in, wings spread) with a naturalist's caption, pinned in the margin on wide screens.
3. The astronaut dims slightly on the moon's night side (brightness 0.7), fading where the disc
   visibly darkens, by the same facing the moon's canvas is shaded with, on a Web Animation track
   that follows each walk; at his rest spot beside the rocket he is at full brightness.
4. Alternatives offered for "The lights are on": "On your team, or in your corner" (recommended),
   "In-house or alongside", "Leading and coaching", "Where I can help", "The door is open".
5. The night's title reads "Personal Project: NJT Tracker".

Field-guide plates (2026-10-18), round 6's recommendation for the margin, built as its own PR to
preview:
- One plate per moment in the land's right margin from 1700 px wide, so the 16-inch MacBook Pro's
  1728 and the 15-inch Air's 1710 get them; 1440 and phones never show or fetch them. The bird is
  the starling of starlingsart.com: its shipped mesh (L5, 76 triangles) copied from the sim's page
  (reformatted only) and posed by a line-by-line port of its vertex shader's wing rig
  (scripts/plates/starling.mjs). scripts/plates/build.mjs draws each pose into a static SVG:
  orthographic, back faces culled, painted far to near, each facet flat-shaded by a key light from
  its moment's side of the sky (the setting sun's upper left; the moon's upper right for the last)
  with a faint fill from below, between a shadow a step above the land and a lit grey at about two
  thirds of the body text's value that takes its moment's sky hue without brightening, edged with a
  hairline a little lighter than the facet so it reads as an engraving. 3 to 16 KB each, lazy; the
  drawings are decorative (an empty alt), the captions read as margin notes.
- The six: Glide beside the name; One wingbeat, a five-frame chronophotograph on the dusk panel,
  as tall as the numerals' glyphs, its caption on their grey caption line; Flare, braking for the
  roost; Point and wing, a pair in fast glide in echelon, beside "Flying point or on your wing";
  Climb, seen from behind, under the users' curve; Banked turn, heading home. Single birds share
  one scale (44 px per model unit, a starling about 220 px across); the pair is drawn at 32, as a
  guide draws a flock smaller. Each caption reads name · note ("Glide · Sturnus vulgaris, after my
  starlingsart.com model: …", the model's name a link), quotes figures measured on the posed model
  and sits a step under the copy: the name in the body grey, the note in --plate-ink.
- Placement: a 400 px column centred in the margin, at least 64 px past the text's right edge. Each
  plate stops where its moment's rule stops and rides along under the horizon while the moment's
  text scrolls past, so the roost's ledger keeps its flare in view all the way down; on a short
  screen a plate shrinks to keep its caption in the land at its moment's horizon. The golden plate
  belongs to the hero: it holds beside the name and dissolves with the summary, and where the hero
  scrolls freely, so does the plate. The dusk plate sits level with the numerals and does not ride.
- Tried and dropped: the roost dive (span 72%, the tail furled to a spike) read as a dart from every
  angle; the flare seen from below read as a dark kite; a wings-down climb lost the bird's shape;
  the first pair, a length apart, was too tall for the lights' room.
- A spot check (with plates over without, by a slight margin) found the first set as light as the
  body text over a larger area, so competing with it, and the captions not one system (the dusk
  plate's label in the numerals' bold sans; the roost's caption reading on from the rail). Answered
  by the darker, sky-hued lit tone, the smaller scale, a shorter banked turn (coming on rather than
  across), the captions a step under the copy and the dusk caption in the plates' voice on the
  numerals' lines.
- Owner review of the preview (2026-10-18): the plate numbers ("Pl. 1" to "Pl. 6") are gone; they
  meant nothing to a reader and doubled the moments' own numbers ("02 · Dusk" beside "Pl. 2").
  Every caption now reads name · note, and the glide's says "my starlingsart.com model" with the
  name linked. A link cannot sit inside aria-hidden, so the plates are no longer hidden from
  assistive tech (the drawings keep an empty alt); the plate still lets the pointer through to the
  land's birds, all but its link. The dusk caption is one line, on the numerals' grey caption
  line.

Headlining NJT Tracker (2026-10-21). The owner asked how to headline NJT Tracker's numbers while
keeping the evening's progression; the constellation, its real users, can only come out at night,
five moments in. The answer keeps the chart as the night's payoff and says the number earlier where
the hour does not matter, and lets the sky tease it as the hour allows:
- The dusk panel, the page's only display figures and the second thing anyone reads, holds 15+
  years in product, 15M+ monthly users and now 11K+ monthly riders in 3½ months (NJT Tracker,
  built solo, $0 on marketing). The owner chose to drop "2 acquired startups", which the opening
  summary already names. "0→11K" would sell the speed better, but five glyphs overflow a third of
  the panel; the label's "in 3½ months" and the caption's "built solo" carry the speed instead,
  since a bare 11K reads small beside 15M.
- The evening star: NJT Tracker's latest day is the first star out. Through the roost and the
  lights (the moments 2 and 3) one star shines, with a soft halo and a slow glint, where the
  constellation will put its newest point at night: placed by night.ts from the chart's own layout
  and anchored to the sky's top, so it holds its place while the horizon rises over the roost and
  the lights (the chart, anchored to the horizon, would carry it off the top). It fades in through
  the experience: the sky's own --sun carries it from none at the roost's stop to full at the
  lights' stop, a --sun range index.ts measures for each layout (a quarter, a half and three
  quarters of the way through the roost at 1440x900, 1920x1080 and on a phone; a step at the roost
  under reduced motion). A pointer within 36 px, or a tap within 44, shows its figure, "11,384
  monthly riders / NJT Tracker · Oct 16", light on a dark halo for the roost's still-light sky. At
  the night the draw-in lights the latest day's star first, beneath it at the same pixel, with its
  twinkle, and the evening star fades once that star is wholly in; the rest come in around it in a
  random order.
- Every NJT figure the page writes (the panel's, the night's rule and summary, the chart's
  subtitle) is derived from src/data/njt-mau.json, so a snapshot refreshed from PostHog at build
  time moves the words with the chart; the dot font gained the digits it lacked (3, 4, 6, 8) and a
  K, since it skips a glyph it lacks and a 13K+ would have read 1K+.
- Offered and not taken: a "Now" sentence in the hero's summary (direct, but weight on a quiet
  first screen); moving the night earlier (the chart needs the dark); swapping the lights and the
  night (one section gained for the lit windows' meaning lost).
- Owner review of the preview (2026-10-21): the star came out at the dusk, alone on a bright sky,
  and read as a fault rather than a teaser; it now fades in through the experience, as the sky
  darkens toward the first field stars. The years in product no longer read "biomedical scientist
  first", nearly twenty years past, but "two-time founder, then Head of Product".
- Owner review of the preview, on a phone (2026-10-22): the star did not stand where the chart's
  latest star appears; it faded early, lower, and the point lit above where it had been. The chart
  box is sized in CSS vh, which on a phone with its toolbar showing is taller than the script's
  horizon (from innerHeight), and the star was measured down from the box's top, so it sat 0.56 of
  the toolbar's height too low (33.6 px for a 60 px toolbar). It is now measured up from the box's
  bottom, where the stars are anchored: the same pixel with a toolbar or without (checked with
  innerHeight 60 and 90 px short of 100vh). And at the night it holds until the chart's star is
  wholly in beneath it, about 0.65 s into the draw-in, then fades over 0.5 s (night.ts marks it
  handed), so one or the other is always at full brightness.

A murmuration with depth (2026-10-29). The owner asked for fewer birds and a better-looking
murmuration: "It looks a bit like cloth now." The cause was the 2D separation. It spaced every one
of 3,000 identical silhouettes about 8 px from its neighbours on the screen, so the body was an even
weave with smooth edges that folded like a sheet. What changed:
- The flock flies in three dimensions, seen from the side. Every bird has a depth, and separation,
  alignment, cohesion, the fringe pull and the target's pull all act in depth too. Birds in front
  and behind now cross over one another instead of spacing out evenly. A neighbour more than 60 px
  in front or behind is in another layer and is ignored.
- Depth shows in size: a bird is drawn 420 / (420 − z) times its size at the perches (300 on a
  phone). The random size tiers are gone, so the near side of the body is visibly larger. A bird
  flying toward or away from the viewer is also foreshortened, down to 35% of its length.
- The target dives: every 2 to 5 s it aims its heading up to 1 rad toward or away from the viewer
  (level 30% of the time), within 90 px of depth (60 on a phone). While it dives it crosses the
  screen more slowly, and the body strung out behind it foreshortens into a dark knot. Kicks also
  tip birds in depth, by up to 90 px/s.
- The crowd packs: the more birds a 26 px cell holds on the screen, the closer a bird lets its
  neighbours come, down to 0.35 of its room (squared) at 24 birds. Dense parts grow into a
  near-solid core and the body thins quickly to ragged edges. The old rule did the opposite: it
  gave the core more room, which kept the density even.
- Fewer birds: 1,500 on a desktop (from 3,000) and 550 on a phone (from 900). The separation
  reaches 24 px in three dimensions (16 on a phone), weighted 1,800, so the body keeps about its
  old size on the screen. Lit birds are 1.2% of the flock (from 2.5%), because with overlap
  allowed they all show on top and read as confetti.
- Checked in Chromium:
  - Frame cost at 1440×900 is 1.96 ms mean (2.65 before) and 0.76 ms on a phone (0.87).
  - The roost lands 1,496 of 1,500 birds within 6 s, all at depth 0, and they take off again when
    scrolling back up.
  - The reduced-motion frame is a still murmuration with a dense core.
  - A pointer in the body opens a hole the flock parts around.
- Two screenshot-only spot checks compared the old and new flocks. The first, at 1,200 birds
  with a soft separation, preferred the old flock: the new one was an even scatter with no core.
  That led to the crowd packing and 1,500 birds. The second preferred the new flock clearly: a
  ragged outline and varied density, no longer cloth. Its remaining nudges were a blacker core
  and more size variation within a frame, which led to the tighter packing (0.35) and the
  stronger perspective above.
- Owner review, the same day: "Maybe cloth isn't quite right but it definitely has a flatness to
  it." Two things still kept it flat:
  - The target looped in the plane of the screen, like vertical loops seen from the side, while a
    real murmuration mostly turns about the vertical.
  - Near birds were drawn larger but kept their screen spacing, so the body seemed to swell
    rather than come closer.
- What changed for the flatness:
  - **Yaw.** The plane the target loops in now turns about the vertical, up to 0.75 rad, with a
    new aim every 3 to 7 s, bent back near either end of the depth. A run across the sky comes
    toward or goes away from the viewer, and loops are seen at a slant.
  - **Smaller dive.** The dive is cut to 0.5 rad and is level 40% of the time. The depth range
    is ±160 px (±90 on a phone).
  - **Perspective in positions too.** A bird's depth now scales where it is seen, about the
    body's centre, as well as its size. A near part of the body is wider, the whole body grows
    as it comes closer and shrinks as it recedes, and a slanted body has a near end larger and
    wider than its far end. The falcon, the corners, the ground and the screen's edges all act
    on that seen position.
  - **Haze.** Birds on the wing are painted far to near in three opaque shades. Below 0.92 of
    their perched scale they are mixed 30% toward the clouds' violet-grey (#7a4f6e), up to 1.06
    15%, and nearer ones are the full silhouette.
- A third spot check, comparing frames at the same times, clearly preferred this version over
  the one before it:
  - It found a real size gradient from near to far, and the flock swung from a large near
    sprawl to a small far cluster.
  - The body read as a fat, irregular volume rather than a ribbon.
  - It flagged two things: the far cluster could read as a round ball, and the nearest birds
    were large and scattered. These led to the smaller dive and the trimmed depth (scale 0.77×
    to 1.44×).
- Checked in Chromium on this version:
  - Frame cost is 1.95 ms mean at 1440×900 and 0.86 ms on a phone.
  - The roost lands 1,495 of 1,500 birds (542 of 550 on a phone) within 6 s, all at depth 0.
  - The reduced-motion frame shows the depth.
- Owner review (2026-10-30): "Remove the sudden shifts (probably imitated from the distracted
  bird functionality from starlings art) from the flock movement and slow the flock down."
  - **The shifts were the kicks.** Every 1.5 to 4 s, every bird within 120 px of a core bird got
    an instant shove of up to 130 px/s sideways and 90 px/s in depth. They are gone. Over 40 s on
    the built page, frames that change 30 or more birds' velocity by over 25 px/s at once fell
    from 15 to 0 on a desktop and on a phone. The largest per-frame jump fell from 146 to about
    40 px/s.
  - **One pace for the flight (`PACE`, 0.7).** The flock and its target fly on a clock of their
    own at 0.7 of real time, so they fly the same figures more slowly. Every flight speed, turn
    rate and timing below is in that clock's seconds. Wingbeats, flutters, the falcon's alarm
    and the roost's flight to the perches keep real time. Banking is judged at the same pace,
    so a turn as sharp banks as far.
    - The owner asked whether one global speed could be turned down. There was none, since
      speeds, turn rates and forces were separate constants, so this clock is it.
    - Across the screen the flock now averages about 97 px/s on a desktop (148 before) and 68 on
      a phone (103). The arrival takes about 9 s instead of 6.
    - The reduced-motion frame still flies seven seconds of the flock's time.
  - **A visible wingbeat.** The owner then said: "Reduce the flapping speed. I can't see it at all."
    At 4.5 to 6.5 beats a second, each of the four wing phases held for 40 to 55 ms, 2 or 3 frames,
    on a bird a few px long, so it blurred into a glide. It is now 2 to 3 beats a second, each
    phase 80 to 125 ms. A perched bird's flutter uses the same rate.
  - **The production deploy is pinned too.** `firebase deploy` in 15.34.1 makes the same Service
    Usage check, so `deploy.yml` now pins 15.34.0 like the preview. Both can be unpinned once the
    deploy account has the Service Usage Consumer role.

Form over function (2026-11-03 to 04). The owner: "In multiple sections, the sky takes up far more
space than the text below, making it difficult to read/peruse the content, for example when showing
the graph/stars. Unfortunately, flattening the graph would also make it look less impressive."
- Measured at each moment's stop (where the nav lands):
  - The night was the outlier. Its sky took 62% of the screen, so its 546 px of text got 270 px at
    1440×900, 202 at 1280×720 and 315 of 886 on a phone.
  - Short laptops (720 px tall) cut the golden hour's summary, and a phone cut the dusk's third
    figure. The other moments fit.
- Offered and decided:
  - Beside the constellation on a wide screen, the project's caption (the recommendation), an app
    screenshot, or milestones on the curve. The owner chose the resume's session chart, also in
    stars, with the growth chart at a maximum landscape aspect of 3:2.
  - On phones, a shorter night sky or "the sky makes way". The owner chose the sky making way, and
    it applies at every size, since with the session chart beside the constellation the text stays
    under the sky.
- What changed:
  - **The constellation at 3:2.** Its plot (first to last star, axis to the highest star) is at
    most 1.5 times as wide as it is tall, left-aligned, never narrower than 440 px (a short
    screen). Where the plot ends short of the subtitle, the highest star clears the whole title
    block, not just the title.
  - **The session chart.** NJT Tracker's average session (6m 10s) and transit sites' (1m 45s),
    from the resume: two columns of stars, six across and 8 px apart, on the constellation's
    baseline, 112 px to its right. The first column is in the constellation's star colour, the
    second dimmer, each with its length over it and its name under the axis, under the title
    "Average session · 3.5× longer than transit sites". Its rows light from the axis up while
    the line draws, so the short column is done first. It shows only where it fits (not on a
    phone). Twinkles stay on the constellation's own stars.
  - **The sky makes way.** From the night's stop the horizon rises exactly as fast as the text
    does, so the night's rule keeps its place under it and the sky seems to scroll with the
    page, until it reaches `--hz-read` (26vh, 22 on a phone). An eased rise let the rule slip into
    the land's fade under the horizon at the start, so it is linear.
    - The chart box now hangs from the sky's top, `--chart-h` tall in the script's own pixels, so
      the land rises over the charts instead of carrying them up under the nav.
    - The charts fade from 35% to 85% of the way, and the scroll-driven draw-in is whole by 35%.
    - The night's rest (`--hold-4`) is gone: the glide to the moonrise starts where the way ends.
    - Under reduced motion the horizon and the charts step together, 30% of the way in.
    - Measured at 1440×900, the night's text shown was 270 px at the stop, 390 after 120 px of
      scroll and all 546 after 300 px. On a phone it was 315, 435 and 615 of 886.
    - The evening star still meets the chart's latest star exactly, at 1440, 1920 and 390 wide,
      with a simulated 60 px phone toolbar too.
  - **Short screens.** `--land-min` (380 px; none on a phone) holds the golden hour's, the dusk's
    and the moonrise's horizons (the `-fit` tokens, which `evening.ts` matches), so their text
    fits at 1280×720. The golden hour at 1440×900 goes from 62% to 58% of the screen.
  - **The phone dusk** is 30vh (was 40), its dot numerals 4 px dots at a 10 px pitch (5 and 12),
    with tighter rows, so all three figures fit at the stop on a 390×844 phone.
  - **The 01 link.** It landed on the dusk: the golden section starts under the first sky, so
    scrolling its top to the top of the screen scrolled 62vh. `#golden` now has the first sky
    as its scroll margin, which fixes the nav and a shared `#golden` link alike.
- Owner review of the preview (2026-11-04):
  - "The bar chart should only have a few stars: on the four corners of the bars and one or two
    randomly placed on the sides of the larger bar." The session chart is now drawn like the
    constellation.
    - Each bar has a star at each corner and a faint line up from the axis, across and back down,
      44 px wide and 64 px apart. The taller bar has one or two more stars on its sides, clear of
      its corners, with the second on the other side.
    - Its stars are the constellation's size, with the same sparks.
    - The stars come out at random through the constellation's stars' part of the play. Both
      outlines draw at the same pace while the constellation's line draws, so the short one is
      done first.
    - Transit sites' stars and line are dimmer. 18 stars in all at 1440×900.
  - "The graph should fade out when being removed instead of instantly disappearing, for example
    when scrolling back up after it has appeared." Leaving the night used to clear the drawn
    chart at once (the play resets so the next arrival plays again), before the box could fade.
    - Now the box fades over `--dur-stars` (0.5 s) and the chart is cleared only after that.
      Coming back sooner keeps it drawn.
    - The evening star comes back out at once, so it fades in where the latest day's star fades
      out.
    - Reduced motion clears at once, as before.

The forces in the flock, for tuning (src/scripts/dusk/flock.ts, desktop values; px/s² unless said).
All of them are in the flock's own clock, which runs at `PACE` (0.7) of real time:
- Separation, in three dimensions: 1,800 / d² from each of up to 11 neighbours inside the
  separation radius. The radius is 24 px (16 on a phone), breathing ±30% on the 8.5 s pulse; a
  crowded cell shrinks it, down to 0.59 of itself at 24 birds. Neighbours are birds of the same
  26 px screen cell within 60 px in depth.
- Depth: a bird is seen at 650 / (650 − z) times its size and its offset from the body's centre
  (380 on a phone), and foreshortened by its share of speed across the screen. On the way to a
  perch that perspective fades with its growth to its perched size.
  - The target ranges ±160 px in depth (±90 on a phone). It yaws the plane it loops in by up to
    0.75 rad every 3 to 7 s, and dives up to 0.5 rad every 2 to 5 s.
  - Birds are pushed back beyond ±200 px, as at the screen's edges, and settle to depth 0 on the
    way to their perches.
  - Haze: three opaque shades, far to near, mixed 30% and 15% toward #7a4f6e.
- Alignment: 2.6 × (mean neighbour velocity − own velocity); +50% under alarm.
- Cohesion: 1.0 × the mean offset to the neighbours, scaled by the pulse (±30%), the dusk (+20%)
  and the alarm (+40%), forward-only.
- Fringe pull: a bird with 3 or fewer in its cell is pulled to the body's centroid at 0.2 × the
  offset, forward-only.
- Target pull: 120 (156 on a phone) toward the target, easing off inside 40 px, mostly forward
  (40% of any backward component kept). The target flies at 122 px/s (72), slackening to 0.35 of
  that when the body's centre lags more than 160 px; its turn rate is an aim redrawn every 1.5 to
  5 s (straight with p 0.35, else 0.2 to 0.45 rad/s, 0.25 to 0.6 on a phone, the other sense than
  the last with p 0.75), reached over 0.35 s, with a random walk of ±0.55/√s around it, capped at
  0.6 (0.7). Its range is inset 14% at the sides (22%), a third of the sky from the top (sinking to
  45% as the sun sets) and 22% from the horizon (18%), corners cut at 0.9 turning radii; a bound is
  measured from the target or the body's centre, whichever is nearer, and met with a look-ahead
  that turns up to 1.2 rad/s, scoring both senses, holding one 0.7 s and flipping after 3 rad.
- Kicks: none since 2026-10-30. Until then, every 1.5 to 4 s, every flying bird within 120 px
  of a core bird veered sideways by up to 130 px/s, most at the centre, in a random sense.
- Falcon (the pointer, sky phase): flee inside 70 px; inside 140 px the flock closes and aligns
  for a second (alignment +50%, cohesion +40%, speed cap +25%).
- Repulsors: the clock's corner and the nav, (1 − d/r) × 300 / d.
- Wander: ±30 on each axis every frame.
- Ground: a push from a fifth of the sky above the horizon, growing with the square of the
  overshoot to 1,500 at the reed tips; a hard stop 2 px above the horizon as a last resort, never
  a bounce.
- Edges: the top and the sides stay open, but a bird beyond them is pushed back by 700 × (how far
  out / 150 px)², up to four times that (100 px on a phone); the arriving stream is exempt.
- Speed: pulled toward the cruise of 140 (105) at 1.5/s; capped at 165 (125), +25% under alarm;
  floored at 45 (35). Wingbeat 2 to 3 a second in real time (4.5 to 6.5 until 2026-10-30, which
  the owner could not see at all), with glides of 0.3 to 0.8 s.
- Scroll: when the sky's height changes between steps, every flying bird's y, the target's, the
  body's centre and the stream's entry scale by the new height over the old.
- The arriving stream, for the first 6 s: a spring of 0.45 to 1.75 per px toward the bird's place
  in the band, which rides toward the target at up to 135 px/s above the cap.
- Flutters (perched birds): 1 s, the pointer within 40 px or a tap within 44, at most 8 at once,
  1.5 s cooldown each; at random every 1.5 to 4.5 s, a hairline bird with p 0.7; a hop of 0.2
  heights on a hairline, 1.1 in the reeds, 2.2 on a mill.

NJT Tracker's figures, kept current (2026-11-16). The owner: "Update the NJT Tracker numbers with
the latest numbers from PostHog and make them stay up to date. It should be over 40k users total
now."
- **Why they were stale.** `scripts/fetch-mau.mjs` refreshes the data at build time, but the
  `POSTHOG_API_KEY` secret was never added (the build logs say "POSTHOG_API_KEY not set"), and a
  build only ran on a push. So the site kept the Oct 16 snapshot: 11,384.
- **What "over 40k users total" counts.** Queried in PostHog (project 485182, test accounts
  filtered), Jul 1 to Nov 15:
  - Unique `$pageview` visitors since launch: 37,526. Web pageviews alone fall short of 40k.
  - NJT Tracker's SEO station and route pages send `seo_page_viewed`, which reaches 38,235 people,
    6,833 of whom never sent a `$pageview`. The same web SDK sends it under the same IDs, so the
    union does not double-count.
  - People who viewed a page of either kind: 44,359, or 44,110 with bots, crawlers and automation
    excluded (`$virt_traffic_type` Regular). That is the figure the owner meant.
  - The native app adds 82 people; any event at all, 47,187, mostly people seen only through
    background events. Neither is counted.
- **What the page shows.**
  - The dusk panel headlines riders since launch: 44K+ in 4½ months, the 44,110 above, in place of
    monthly riders, now 18K+. It is the larger and steadier figure, and the one the owner quoted.
  - The night's chart keeps its definition (monthly active `$pageview` users, as the owner's
    PostHog export), now to 18,732 on Nov 15, ten stars.
  - Not counted in the chart: with SEO pages included, monthly actives are 19,172 on Nov 15, but
    that series plateaus from late September to late October while `$pageview` keeps rising. That
    looks like a change in how the SEO pages were tracked, so the chart keeps the series the owner
    approved.
  - The average session (6m 10s, from the resume) is 5m 58s over the last 30 days; left as it is.
- **Kept current.**
  - The build fetches both numbers, the monthly series and the total, and writes the file only if
    both look right: the total must be at least the latest monthly figure. Checked against a
    stand-in for PostHog's query endpoint (success, a bad total, a 503).
  - `.github/workflows/refresh.yml` starts the Deploy workflow on `main` every day at 09:17 UTC.
    The repository's default branch is `dev`, and a schedule runs only from the default branch,
    so a cron in `deploy.yml` would have deployed `dev`. Without the secret it skips with a
    warning.
  - As the last day moves on daily, a 1st or 16th less than six days before it gives way, so the
    constellation's last star never sits on top of another.

## The resume, rebuilt nightly (2026-11-18)

The owner's request: regenerate the resume every night, updating only NJT Tracker's numbers from
PostHog in the slate-and-orange banner and the bullets, charts unchanged; keep the latest and
Sunday night's of each week; name each `Eric-Lammertsma-<date>.pdf`. Also a new portrait, cropped
less closely, and the Waddenzee beach in "off the clock".

- **No source, so a template.** The resume is a Chrome print of a page that isn't in the
  repository. `scripts/resume/make-template.py` cuts the changing text out of the PDF's own page
  stream, leaving a named slot inside each marked-content block (tags and reading order kept), and
  clears the two numerals' glow in the banner's glow image. `scripts/build-resume.mjs` fills the
  slots with pdf-lib: IBM Plex text placed glyph by glyph with kerning as Chrome does, the dot
  numerals as circles with unseen text over them, and a new glow image (dots widened by half,
  blurred 4 px, alpha 104, fitted to the designed glow: mean error 0.6 of 255). Fed the designed
  resume's own figures it reproduces the page: the replaced lines land within 0.06 pt, nothing
  else differs.
- **The dot font** in the PDF holds only 1, 2, 3, 5, 8, the period, % and ×. 0, 4, 6, 7 and 9 are
  drawn to match on its 9 by 11 grid.
- **Which figures, and their definitions**, each checked against what the designed resume says:
  - Session tile: web analytics' average session and bounce rate. Sep 21 to Oct 2 gives 369.5 s
    and 25.8%, the resume's 6m 10s and 26%. Now the last 30 days: 5m 57s, 3.4×, 27%.
  - Visitors tile: the resume's "weekly visitors" are visits (sessions with a page view), Monday
    to Sunday: 2,964 in the week of Sep 14 exactly. Now the best full week over the first week's
    95: 7,233, so 76× in 19 weeks, 26% a week compounded. "Every week" became "on average": the
    week of Sep 21 dipped. The best week, not the latest, so a holiday week doesn't shrink it.
  - Growth & SEO bullet: users since launch as the homepage counts them (44,110, shown as 44,000)
    and months since launch to the nearest half.
  - Left as designed: the model tile (82%, 46%, 99.5%: the production database, not PostHog), the
    return rates and feature actions (80 to 2,603 could not be reproduced), releases and cost.
  - The visitors chart's right-hand date follows the figure under it (owner, 2026-11-18): the
    Sunday that ends the counted week, "Nov 15" where the designed resume had "Sep 14". Its bars
    are a stylised approximation and stay as drawn, like the other charts.
  - A resume's file name keeps the day it is made and served: Sunday night's is dated Monday.
- **The archive is the live site.** A deploy replaces every file, so a build reads
  `/files/resumes.json` from the live site, keeps the first resume of each week (the refresh runs
  at 4:17 on Monday morning in New York, so that is Sunday night's) and today's, and downloads the
  kept ones. The production deploy fails rather than lose them. No commits to `main`, no branch
  of binaries.
- **The old address** `/files/Eric-Lammertsma-Resume-2026.pdf` forwards to `/resume`, which
  forwards to the latest.
- **The portrait** is the owner's new photo at dusk, with its own mill and starlings. Shown at
  112% (was 180%, cropped to the face) and in its own colours, a touch dimmed: the old duotone
  grade flattened the sunset that makes it belong here.
- **The night's session chart follows the resume** (owner, 2026-11-18): its figure is the same
  field of `src/data/njt-mau.json` the resume's session tile reads, so the nightly refresh moves
  both together (5m 57s, 3.4×; it was fixed at the designed resume's 6m 10s, 3.5×). Its bar
  heights already came from the two durations.
- Not changed: the night's bullets, which still quote the designed resume (13,000 users).

## Total users redefined (2026-12-11)

The owner expected 71,000 users where the site said 66,000. Their figure is PostHog's "Total unique
users": unique people who sent any event, all time, test accounts excluded (71,140 to Dec 10). The
site counted people who viewed a page (`$pageview` or `seo_page_viewed`) since Jul 1 with bots
excluded (65,605). `scripts/fetch-mau.mjs` now asks for the owner's definition, so the Growth & SEO
line (homepage and resume) and the dusk panel's numeral all follow it. Months since launch stay
counted from Jul 1, to the nearest half.

## Private references removed (2026-12-11)

Before the repository could be made public, the owner had the references that should not be public
deleted from `design/references/`: the content brief (with a phone number meant only for the
resume), the NJT Tracker data pack (internal analytics and notes on how the resume's figures were
chosen), and the 2026 resume as text, page images and the original PDF. Earlier sections of this
record and the briefs still name them; they remain in the git history. The prototypes in
`design/explorations/` now link to the live resume.

## Open questions

Next iteration, from the final round on the built site (three fresh critics, 2026-10-16), in the
order the critics shared them:
- The resume's right column: four screens leave the right 45% of the desktop width to a mono date
  block and a margin note. Two critics propose a 7/5 grid with the role's figure as a small
  dot-matrix numeral on a #0f172b strip beside the date, the perched birds landing on the hairline
  above it; the gate critics read a display figure there as a second data voice, so if this is
  tried it must be the panel's own material (lit dots), not type.
- The moon: a flat disc with three faint maria reads as drawn, not observed, next to the reeds and
  the flock. Options named: a limb-darkened disc with fine-noise maria and a thin bright edge; a
  crescent rising behind the mill; the moon drawn from #ffd8b8 dots on the numerals' grid.
- The opening frame: the flock is mid-arrival when the page loads (a quarter of it already in the
  E). The critics want a legible letter in the first two seconds; the obvious move is a larger
  share of early birds (`--early`) or a tighter arrival ribbon from the top right.
- Birds on the wing are 7px triangles; perched birds are starling silhouettes. One critic wants one
  species: three or four wingbeat frames at two or three size tiers.
- Mobile nav: six numbers at 40px hit width; two critics want 44px and a darker scrim or a white
  state over the bright sky.
- Two clocks: the nav clock advances with scroll while section metas carry a fixed time ("18:21 ·
  sun down"); one critic wants the metas to carry a non-time fact.
- Three contact prompts on the page (Windows, Moonrise, footer); one critic wants one.

- Screenshots of the live site: Playwright's `page.screenshot` times out on unleashing.tech (the
  WebGL hero never settles), so the baseline was shot with a custom script
  (`scratchpad/tools/scrollshots.mjs`, viewport clips with animations disabled). Two frames came out
  black or mid-paint (`r0-desktop-scroll2`, `r0-mobile-scroll2`) and were withheld from the critics.

## Handoff

Direction: Dusk (design/briefs/direction-dusk.md). Prototype: design/explorations/dusk/index.html
(the d3 state, the one the port reproduces). Port: src/pages/index.astro, src/pages/404.astro,
src/components/dusk/*, src/scripts/dusk/*, src/data/profile.ts, src/styles/global.css.

Tokens (Tailwind theme, src/styles/global.css): land #020618, band #0f172b, hair #1d293d (rules at
72% alpha), link #334155 (the chart's line and a perched bird), head #ffffff, body and mono
#99a1af, orange #f97316 (eyebrows, lead-ins, the one action), lit #ffa640 (dot numerals, lit
windows, lit birds, named stars), violet #8b5cf6 (the dusk sky only), hover and highlight #ffd8b8
(the moon, the sun's core, stars), silhouette #0b0a14. The sky is not a token: it is computed from
`--sun` (1 golden hour → 0 night) through three stop sets (golden, dusk, night) in Evening.astro.

Type: IBM Plex Sans Condensed 700 for display (the name clamp(72px, 11vw, 168px), titles
clamp(40px, 3.4vw, 56px), entry titles 26px); IBM Plex Sans 400/600 at 17px/1.5 for text (16px on
a phone), measure 680px, hero lede 860px; IBM Plex Mono 400 at 14px for meta, 13px for rail notes
and chart labels, 12.5px tracked caps for eyebrows, 11px for the version. Tabular figures. Latin
subsets self-hosted from @fontsource (5.3.0).

Signature moves (keep, in this order of importance): the murmuration that pours in at golden hour,
swirls as one body over the mills (a dense core, a slow pulse, loops toward and away, birds banking,
the pointer as a falcon it flees and closes around) and at dusk roosts into the reeds, the mills'
sails and the resume's hairlines; the horizon that follows the scroll with the sun setting and the
clock advancing; the three dot-matrix numerals on the one lit panel; the windows that light in the
mills at 04; the constellation of real weekly visitors that draws itself in under twinkling
stars; the gibbous moon rising to end the page. One orange action per screen. The flock never
spells anything (the owner's decision after five rounds of the word).

Motion rules: the evening advances only with scroll (`animation-timeline: scroll()` sets `--sun`
where supported; a passive scroll listener everywhere, and it also drives the clock, the moments
and the horizon, which blends between moments' heights over 0.9 of the land's height before each
moment flips; no snapping). Nothing fades up. The flock is a boids system in three dimensions seen
from the side (1,500 birds desktop, 550 mobile; 3,000 and 900 in 2D until 2026-10-29), flying at
0.7 of real time (`PACE`), that runs every frame while the tab is visible: a steering target at constant speed
with a smoothly random turn rate across the whole width, a pulse on separation and cohesion
(8.5 s), a dense core with a thin fringe, no sudden shifts, banking, a gentle falcon pointer, birds
free to leave the sides and the top; from the roost phase it flies to its perches at 170 px/s
(hairlines, reeds, sails) and is still except an occasional hop. The star field's opacity follows
`--sun`; the constellation draws itself in over 1.8 s when the night arrives, and from the night's
stop the sky makes way for its text, rising with it to the reading horizon; plus-shaped twinkles
every 1.2–2.5 s and random dims four times as often while the stars are more than half visible;
the clouds part and fade with `--sun`. Reduced motion: still states (one
computed murmuration frame at 01–02, every bird perched from 03, the sky fixed per moment, the
constellation drawn, no twinkle, the moon up at 06), no loops run, the nav glides instantly.

Never clean up: the reeds are generated with a fixed seed so the line is irregular and identical
on every load (a tile would repeat); the land's base band is opaque with a 12px fade (a feathered
mask read as a rendering bug in r2, a 28px fade as an artefact in gate 2, a hard clip as a cut in
gate 1); the "1" in the dot font has no base bar (with one, "15M+" read as "1.5M+"); the clock's
corner is a repulsor so the time stays bird-free; the chart is drawn in page pixels so its
baseline shares the hairline width; the per-role figures are mono margin notes, not display type
(five of six gate critics read any larger figure as a second data voice); both Windows labels are
grey (one violet label read as inconsistent); the Moonrise section is sized by script so its
eyebrow stops 72px under the horizon at the page's end with the moon up; the big mill sits at
36.5% so the flock's E clears it; the footer's birds are the same silhouettes as the roost.

Port notes: static Astro, no React island (nothing needs client state; the one script is a plain
module hydrated once). The data lives in src/data/profile.ts; the chart reads `njt.weekly`. The
palette and families are theme tokens; the page's own tokens (horizon per moment, type scale,
rhythm, sun model) are `:root` custom properties in Evening.astro, shared by the homepage and the
404. The portrait goes through `astro:assets`; the resume PDF is in public/files; the share image
public/og.jpg is the first screen. Scripts are strictest TypeScript with no `any`, no non-null
assertions; typed-array reads use a 0 fallback. Firebase caches /_astro/* for a year; fonts and
the portrait hash. Lighthouse and the final scored round are below in their sections.
