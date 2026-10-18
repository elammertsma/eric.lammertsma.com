# Direction: Dusk

Concept: One evening at Kinderdijk is the page. Scrolling lowers the sun from golden hour to
night, and everything that happens in a real Dutch dusk (the light going, the starlings arriving to
roost, the farmhouse windows coming on, the stars) is a moment of Eric's life: his name at golden
hour, the murmuration writing it at dusk, the birds roosting onto the rules of his resume, lit
windows for the ways to work with him, and at night his latest product's real numbers as stars.
Emotional target: "whoa" in three seconds (the sun is half-set on a hard horizon and your first
scroll visibly moves it while a flock pours in), then awe that keeps building (each scroll stop is
the next thing that happens in the evening).
Taste anchors honored: the Kinderdijk sunset, the murmuration (his own simulation), orange and
violet on deep slate, and the printed resume's editorial precision: mono eyebrows over hairlines,
dates set in monospace on the right, the flock as dot-matrix data. | Avoids: a purple-to-blue CSS
gradient as a brand backdrop; gradient text; glass cards and blur panels; a perspective grid; a
flock that swirls while someone is reading; particles with glow trails; the sunset as a stock
"vibe" (the sky must be lit by a model of sun elevation, and the shadows must be honest).
Risk level: 4

Palette (CSS custom properties; the sky is computed from one variable `--sun` in 0..1 that scroll
drives from 1 = golden hour to 0 = night):
- sky at golden hour: horizon glow #ffb061 → #f97316 → coral #e8603a → high sky #4a2c6e
- sky at dusk (around --sun 0.4): horizon #f97316 at low intensity → a dusty, desaturated pass
  through violet #8b5cf6 mixed 60% into slate → #1a1333 above
- sky at night: #020618 with a faint band of #0f172b at the horizon; stars in #ffd8b8 and #ffa640
- land (everything below the horizon line): matte slate #020618, raised bands #0f172b, hairlines
  #1d293d at 60–80%
- ink: headings #ffffff, body #99a1af, mono metadata #99a1af at 80%
- orange #f97316 for eyebrows, bullet lead-ins, links and the one call to action; lit orange
  #ffa640 only for emissive things: dot-matrix numerals, the lit windows, the few lit birds in a
  flock, stars; violet #8b5cf6 only in the sky's dusk pass and as the second accent label color
  (coaching) in the windows section, never as a fill, rule or ring by itself (dropped after the
  Deliver gate: two critics read one grey and one violet label as inconsistent; both are grey now and
  violet lives only in the sky)
- hover and selection: #ffd8b8
- silhouettes (windmills, reeds, perched birds): #0b0a14

Type: one superfamily so the site and the printed resume read as one system. Display: IBM Plex
Sans Condensed Bold (700) at extreme scale for the name (clamp(72px, 11vw, 168px) on desktop,
15vw on mobile) and for section titles at 40–56px; text: IBM Plex Sans 400/600 at 17px/1.5 (16px
on mobile), measure 60–72 characters; metadata, eyebrows, dates, the time stamp and all numbers in
tables: IBM Plex Mono 400 at 12–13px, eyebrows in tracked caps 0.12em in orange. Tabular figures
everywhere. No other families.

Layout logic (revised after r0: a horizon fixed at 62% letterboxed every later screen): the horizon
line moves with the evening. Per moment, desktop / mobile: golden hour 62vh / 40vh; dusk 54 / 40;
roost 26 / 22; windows 26 / 22; night 62 / 56 (the constellation needs the sky); moonrise 30 / 24;
footer 26 / 22. The sky and land ease between them over ~900ms (instant under reduced motion); the
document rhythm uses the golden-hour value so the page height never changes. Above the line is
sky; it carries exactly one thing at a time (the sun; then the flock; then the stars; then the
moon) and never text except the time stamp. Where content scrolls under the sky it passes
under an opaque 48px band and dims through a 28px tonal fade below it (a feathered mask read as a
rendering bug in r2; a hard clip read as a cut in the gate). Below the line is land; it carries
all text in a left-aligned editorial grid with a 72px margin on desktop (20px on mobile), the
printed resume's rhythm: an orange mono eyebrow sitting on a full-width hairline, title left,
dates and places in mono right-aligned on the same line, 96–128px between moments, 24–32px between
entries. The page is a sequence of moments in time, not sections; the mono time stamp in the sky's
top-right corner ("17:42 · Kinderdijk") advances with scroll. Moments, in order:
1. Golden hour: the name, the role line (Head of Product · Product-led growth · AI-native) as a
   mono string right-aligned on the name's baseline like the resume header, and the summary
   sentence; the sun is half-set, left of center on the horizon.
2. Dusk: the murmuration, which arrived from the right at golden hour, swirls over the mills as a
   true murmuration (a dense core with thin edges, a slow pulse of contraction and expansion, waves
   of turning that run through the body, banking birds; the pointer or a finger is a predator it
   flees and closes around) and sinks lower as the light goes; it forms no word (decided by the
   owner 2026-10-17: the name stays in type, the roost is the signature). On the land, three
   numbers set as dot-matrix numerals (15+ years · 15M+ monthly users · 2 acquired startups) with
   mono captions.
3. Roost: the experience ledger (Independent, Tilig, Pixplicity, CrimsonBase, from
   content-brief.md), bird-free text; the flock settles onto the hairlines between entries and
   perches there as recognisable starling silhouettes, 10–14px, each its own size and facing,
   densest under the title and thinning role by role to one or two on the last rule, a few lit
   orange (revised after the Deliver gate: 7px triangles read as glyph ticks). One figure per role
   sits under its date in the right rail, 26px white display type with a mono caption; on a phone it
   closes the entry after the bullets, so the title always outranks it.
4. Lights (named Windows until the fourth owner review): the two ways to work with him (product leadership for companies; coaching and advisory
   for founders, startups and PMs) as two ruled text blocks on the shared margin (revised after
   r1: filled orange window cards read as ad units and broke the matte system); the "lights" are
   in the landscape: tiny #ffa640 windows light up in the mill silhouette at this moment, and the
   first stars come out. Both rows' labels are grey mono; the one action is "Write me →" at 17px
   semibold with the address beside it in mono.
5. Night: NJT Tracker's real weekly visitors (Chart A, 12 points, Jun 29 → Sep 14) plotted as a
   constellation of stars in the sky, star size and brightness by value, one faint baseline and no
   ticks, three stars named with value above and date below (95 · Jun 29, 968 · Aug 17, 2,964 ·
   Sep 14) and the one caption line; below the horizon, the four resume bullets.
6. Moonrise (was "Last light"): something personal in one short paragraph (the Netherlands, the
   starlings simulation at starlingsart.com, cooperative board games, fishing) with the portrait
   (../../assets/eric-portrait.png) at 160px, graded into the palette. The moon is a plain pale
   #ffd8b8 disc with a soft halo and a faint caustic on the reeds, rising behind the land at the
   right third and settling a third of the way up the 06 sky as the held final frame (decided after
   r4: the borrow from Through the Lens, a large glass-lens moon, scored 7 twice as a finale and was
   dropped). The smaller chart lens that survived into r5 was removed in the Deliver subtraction
   pass: three rounds of critics read it as a reticle in every still, and the constellation with
   its three printed values (95, 968, 2,964) and caption carries the data alone. Nothing on the
   page is translucent. The last moment is sized so its eyebrow stops 72px under the horizon at the
   page's end, with the moon up (after the gate: 150px of empty slate sat there).
7. Footer: a thin hairline, the mono wordmark "eric.lammertsma.com", version "v0.2.0", and the PDF
   resume link; the download link also appears as the one button near the name.
Mobile: horizon at 40%, the name at 15vw on three lines, the flock forms a smaller "Eric", the
ledger is one column with dates above titles in mono, windows stack, the constellation keeps its
proportions in a shorter sky.

Motion motif: the evening advances only with scroll (scroll-driven; `animation-timeline: scroll()`
where supported, a passive scroll listener setting `--sun` otherwise). The sun's elevation drives
the sky colors, the length and angle of the type's long shadow (text-shadow from the name across
the land toward the right as the sun sits left of the horizon, lengthening as it sets), and the
time stamp. The flock is a real boids system on a 2D canvas (3,000–6,000 birds, separation,
alignment, cohesion, a weak attraction to a target field sampled from the rasterized word "Eric",
and the cursor or finger as a gentle repulsor), rendered as matte oriented triangles, no glow, no
trails; it forms the word once, relaxes, and then flies down to roost on the ledger's rules as the
ledger scrolls in; while the ledger is being read the birds are perched and still except for an
occasional hop. Nothing else animates: content appears, it never fades up. Reduced motion: the
page is four still states (golden hour, dusk with the word already formed, night), the flock is
drawn once and static, the sun does not move.

Imagery and texture: the Kinderdijk photograph is not used as a photo; the land is a horizon
strip of inline SVG silhouettes (the big mill left of center, two small mills far right, reeds)
drawn as simple black polygons and paths; the sky is a CSS gradient computed from `--sun` with an
SVG feTurbulence grain at 4–6% opacity over it so it never bands; the birds are triangles; the
numerals are dot-matrix (a grid of 4px dots); the constellation is inline SVG with thin #1d293d
connector lines. No stock imagery, no 3D, no blur.

Sound: none.

Signature moves (visible in the first screenshot):
1. A hard horizon line at 62% with the sun half-set on it, left of center, and the name standing on
   the land directly under the reeds (the long shadow was dropped in Deliver: on flat slate land
   it was invisible, dead code).
2. The murmuration mid-arrival in the sky, pouring in from the right in undulating lobes, with a
   few lit orange birds among the dark ones; it never spells anything.
3. The resume header rhythm on screen: the mono role line right-aligned on the name's baseline,
   an orange mono eyebrow on a hairline beneath, and the mono time stamp in the sky's corner.

Never: a purple-to-blue CSS gradient as a brand backdrop; gradient text; any glass or blur panel;
birds that swirl over text someone is reading; a flock that spells anything (the word was tried
through five rounds and dropped by the owner); scroll snapping (dropped by the owner: it landed
mid-list and made a section unreadable; the horizon follows scroll continuously instead).

Build prompt (for the implementer):
"Build the Dusk homepage for eric.lammertsma.com as one standalone HTML file. One evening at
Kinderdijk is the page: a fixed horizon line at 62% of the viewport, sky above computed from a
single --sun variable (1 golden hour → 0 night) that scroll drives, matte slate land below carrying
left-aligned editorial text in the printed resume's rhythm (IBM Plex Sans Condensed Bold display,
IBM Plex Sans text, IBM Plex Mono eyebrows and dates). Palette: horizon #ffb061/#f97316, coral
#e8603a, high sky #4a2c6e, a dusty violet #8b5cf6 pass at dusk, night #020618; land #020618/#0f172b,
hairlines #1d293d, ink #ffffff/#99a1af, orange #f97316 for eyebrows and links, lit orange #ffa640
only for dot-matrix numerals, lit windows, lit birds and stars. Moments in order: golden hour
(name at clamp(72px,11vw,168px) with a long honest shadow to the right, mono role line on its
baseline, summary, PDF button); dusk (a boids murmuration of 3,000–6,000 matte triangles arrives
from the top right and condenses into the word "Eric" over the horizon, three dot-matrix numerals on
the land: 15+ years, 15M+ monthly users, 2 acquired startups); roost (the experience ledger, birds
perched on its hairlines); windows (two lit farmhouse windows holding product leadership and
coaching/advisory, email and LinkedIn); night (NJT Tracker's real weekly visitors as a labelled
constellation, the four resume bullets below); last light (a short personal paragraph, the small
portrait, one bird); footer with mono wordmark, version and PDF link. Signature moves in the first
screen: the half-set sun on the hard horizon with the name's long shadow, the flock mid-arrival,
the resume header rhythm with a mono time stamp in the sky's corner. Avoid: purple-to-blue
gradients, gradient text, glass, grids, fade-ups, glow trails, birds over text being read.
Reduced motion: still states. Make it look great."
