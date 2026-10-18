# Direction: Through the Lens

Concept: The page does not move; a lens does. A single thick, imperfect disc of glass lies over a
flat, dark, editorial page, and your scroll drags it across Eric's resume: whatever is under the
glass is magnified, sharpened and lit by sunset, with an orange fringe on one edge and a violet
fringe on the other and one warm caustic landing on the slate beside it, like evening light through
a wet window. The resume, the ways to work with him, his latest product and the personal note are
the stations the lens stops at.
Emotional target: "whoa" in three seconds (the name is enormous and a real piece of glass is
visibly bending its first letters), then awe that keeps building (each scroll notch slides the
glass and the next station comes up crisp inside it while the rest of the page stays legible).
Taste anchors honored: the refractive glass effect he built, made load-bearing instead of a card
material; the sunset as the light inside the lens; deep slate, orange and violet; the printed
resume's ruled, monospace-dated structure; starlings as flat silhouettes that cross under the lens
and bend. | Avoids: glassmorphism (frosted translucent rectangles with white borders); more than
one lens; chromatic aberration on body text at reading sizes; a glow behind the lens; a blurred
backdrop; anything else transparent on the page.
Risk level: 5

Palette:
- page: flat matte #020618; raised bands #0f172b; hairlines #1d293d at 60–80%
- ink: headings and the name #ffffff; body #99a1af; mono metadata #99a1af at 80%
- orange #f97316 for eyebrows, bullet lead-ins, links and the one call to action; lit orange
  #ffa640 for the caustic, the warm rim of the lens, dot-matrix numerals and the few lit birds;
  violet #8b5cf6 for the cool fringe of the lens and the second accent label (coaching), never as a
  fill, rule or ring by itself; hover and selection #ffd8b8
- inside the lens: the page's own content, magnified ~1.35×, slightly brighter (+8% lightness),
  with the orange fringe on the lower-left rim and the violet fringe on the upper-right rim, a thin
  specular arc of #ffd8b8 at the top-left rim, and the caustic: a soft #ffa640 ellipse at 10–14%
  opacity on the slate below-left of the lens, the only glow on the page

Type: Fraunces (variable, opsz 144, weight 500–600, soft "wonky" serifs) for the few large
statements: the name at clamp(80px, 12vw, 180px) on desktop and 16vw on mobile, one sentence of
summary at 28–36px; everything ledger-like in IBM Plex Mono 400 at 13–15px with tabular figures
(years, companies, roles, numbers, eyebrows in tracked caps 0.12em); body prose in IBM Plex Sans
400 at 17px/1.5, measure 60–72 characters. The type system is the contrast between a serif bending
through glass and a mono column that stays rigid.

Layout logic: a strict modular grid of flat, opaque typographic blocks, left-anchored on a 72px
margin (20px on mobile) with a wide right margin where the lens rests between stations. The
document is a normal, crawlable, selectable vertical page; stations are sections with scroll-snap
(proximity) so each stop lands the lens over that station's key element. The lens is a fixed
element in the viewport; scroll progress moves it along a slow path (right margin at the hero, then
sweeping left over the ledger rows, back right over the services, down the chart, finally over the
flock) and the pointer or finger nudges it; the content moves under it as the document scrolls.
Stations, in order:
1. Name: "Eric Lammertsma" set once, huge, in Fraunces, with the lens over the "E"; beneath it the
   mono role line (Head of Product · Product-led growth · AI-native), the summary sentence, the PDF
   button and the email/LinkedIn links.
2. Numbers: one rigid mono ledger row on a hairline: 15+ years · 15M+ monthly users · 2 acquired
   startups · 50+ products, that the lens bends as it passes.
3. Experience: the ledger from content-brief.md as rows (year range in mono left, company bold,
   role, one outcome line), each row on a hairline; the lens over a row magnifies it and that row's
   bullets are revealed inside the glass only (the rest stays summary).
4. Ways to work together: two columns, product leadership (orange eyebrow) and coaching and
   advisory (violet eyebrow), with the lens resting between them bending both.
5. NJT Tracker: the title line, one sentence, and Chart A (weekly visitors, 12 points) drawn as
   dot-matrix columns in #ffa640 that refract as light under the lens; the four resume bullets.
6. Personal: a short paragraph (the Netherlands, the starlings simulation, cooperative board games,
   fishing); a flock of flat starling silhouettes (dark slate, three orange) crosses the page here
   and bends under the lens; the portrait (../../assets/eric-portrait.png) small and square.
7. Footer: hairline, mono wordmark "eric.lammertsma.com", version "v0.2.0", PDF link.
Mobile: the same document in one column; the lens is smaller (about 56vw) and sits in the lower
right at rest, follows the thumb while touching, and moves along its path with scroll; refraction
and the fringes stay on, tested, not removed.

Motion motif: cinematic and slow. The lens drifts with scroll inertia (a damped spring with slight
overshoot, 300–500ms settle), the caustic swings with it, the fringe widens slightly while the lens
is moving and tightens when it settles. Hover or touch on a ledger row thickens the glass locally
(magnification 1.35 → 1.5 over 200ms). Nothing else animates; content appears, it never fades up.
Reduced motion: the lens is fixed over the hero and does not follow scroll or pointer, no spring,
refraction and fringes static.

Imagery and texture: no photographs; the light inside the lens is the sunset (orange one side,
violet the other); the starlings in station 6 are inline SVG silhouettes; the NJT chart is
dot-matrix; a 4px dot-grid at 5% white on the raised bands is the only texture. Everything outside
the lens is opaque and matte; nothing else on the page is transparent.

How to build the lens without WebGL (works on mobile): the lens is a fixed, circular element
(clip-path: circle) containing a live clone of the page's content (`main` cloned into the lens and
kept in sync; the clone is `aria-hidden` and `inert`), translated to counteract the lens's position
and the scroll offset and scaled 1.35× about the lens center, so the same pixels appear magnified
inside the glass. Two extra clones, tinted orange and violet, offset by 3–5px in opposite
directions and masked to the rim with `mask-image: radial-gradient(circle, transparent 68%, black
100%)`, blended with `mix-blend-mode: screen`, give the chromatic fringe only at the edge. A
subtle radial `backdrop-filter: brightness(1.08)` inside the clip, a 1px rim with an inset shadow,
the specular arc and the caustic complete it. Keep the clone in sync by cloning once and updating
transforms every frame; the clone must reflect the current scroll.

Sound: none.

Signature moves (visible in the first screenshot):
1. The name typeset once, enormous, in Fraunces, with a single thick lens over the "E": the letter
   visibly magnified and fringed orange below-left and violet above-right while the rest of the
   word is crisp.
2. The caustic: one soft orange patch of light on the slate beside the lens, the only glow on the
   page.
3. The rigid mono ledger row of numbers on a hairline beneath the name, the opposite of the bending
   serif.

Never: frosted translucent panels; a second lens; fringe on body text; a glow behind the lens;
anything transparent other than the lens.

Build prompt (for the implementer):
"Build the Through-the-Lens homepage for eric.lammertsma.com as one standalone HTML file. A flat,
matte, dark editorial page (#020618, raised bands #0f172b, hairlines #1d293d, ink #ffffff/#99a1af,
orange #f97316 eyebrows and links, violet #8b5cf6 only as the second label color and the cool
fringe) with one thick refractive glass lens fixed in the viewport that scroll moves along a path
and the pointer or finger nudges. Build the lens with DOM clones: a live clone of main inside a
clip-path circle, counter-translated and scaled 1.35× about the lens center; two tinted clones
offset ±4px masked to the rim for an orange and violet chromatic fringe; a specular arc; one
#ffa640 caustic on the slate beside it, the only glow on the page. Type: Fraunces for the name at
clamp(80px,12vw,180px) and one summary sentence; IBM Plex Mono for every ledger-like line (role
line, numbers row, dates, eyebrows in tracked caps); IBM Plex Sans for prose. Stations with
scroll-snap proximity: the name with the lens over the E; one rigid mono row of numbers (15+
years, 15M+ monthly users, 2 acquired startups, 50+ products); the experience ledger as rows on
hairlines, a row's bullets revealed only inside the glass; two columns for product leadership and
coaching/advisory with the lens between them; NJT Tracker with Chart A as dot-matrix columns in
#ffa640 and the four bullets; a personal note with a flock of flat starlings crossing under the
lens and the small portrait; footer with mono wordmark, version and PDF link. Mobile keeps the lens
(about 56vw, lower right, follows the thumb) with refraction on. Signature moves in the first
screen: the magnified fringed E, the caustic, the rigid numbers row. Avoid glassmorphism, blur
panels, a second lens, fringe on body text, glow behind the lens, fade-ups. Reduced motion: lens
fixed over the hero. Make it look great."
