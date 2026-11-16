import { drawDotMatrix } from '@/scripts/dusk/dots';
import {
  createEvening,
  createLayout,
  horizonAt,
  WAY_STEP,
  type Presence,
} from '@/scripts/dusk/evening';
import { createFinale, landFinale } from '@/scripts/dusk/finale';
import { createFlock, type RoostMill } from '@/scripts/dusk/flock';
import { watchHero } from '@/scripts/dusk/hero';
import { createMoon, drawMoon, placeMoon } from '@/scripts/dusk/moon';
import { createNight } from '@/scripts/dusk/night';
import { drawReeds } from '@/scripts/dusk/reeds';
import { createTwinkle } from '@/scripts/dusk/twinkle';
import { clamp, cssNum, cssText, find, smooth } from '@/scripts/dusk/util';

/**
 * Wires the whole evening: the sun and clock, the horizon that glides with the scroll, the flock,
 * the dot numerals, the reeds, the night sky and the moon. Queries the DOM once and does nothing
 * when a piece of the page is missing.
 */
export function initDusk(): void {
  const root = document.documentElement;
  const canvas = find('canvas#flock', HTMLCanvasElement);
  const ctx = canvas?.getContext('2d', { alpha: true });
  const clock = document.getElementById('clock');
  const clockEl = document.querySelector('.clock');
  const navEl = document.querySelector('.moments');
  const sky = find('.sky', HTMLElement);
  const footEl = document.querySelector('footer');
  const reedsEl = find('.reeds', SVGSVGElement);
  const chartSvg = find('.stars .chart', SVGSVGElement);
  const fieldSvg = find('.field', SVGSVGElement);
  const capEl = find('.stars .cap', HTMLElement);
  const firstStar = find('.sky .first-star', HTMLElement);
  const sections = [...document.querySelectorAll('section[data-moment]')];
  // the hero's height, for the dissolve of the summary while the name stays; independent of the rest of the evening
  const golden = find('#golden', HTMLElement);
  const hero = find('#golden .hero', HTMLElement);
  if (golden && hero) watchHero(golden, hero);
  const navLinks = [...document.querySelectorAll('.moments a')];
  const wires = [...document.querySelectorAll('#roost [data-wire]')];
  const dotCanvases = [...document.querySelectorAll('canvas.dots')].filter(
    (c): c is HTMLCanvasElement => c instanceof HTMLCanvasElement,
  );
  // the mills the flock roosts on, the big one first; their sails' rotations are the ones in Sky.astro
  const mills: RoostMill[] = [];
  for (const [selector, big, rot] of [
    ['.mill-big', true, 22],
    ['.mill-s1', false, -15],
    ['.mill-s2', false, 40],
  ] as const) {
    const el = document.querySelector(selector);
    if (el) mills.push({ el, big, rot });
  }
  if (
    !canvas ||
    !ctx ||
    !clock ||
    !clockEl ||
    !navEl ||
    !sky ||
    !footEl ||
    !reedsEl ||
    !chartSvg ||
    !fieldSvg ||
    !capEl ||
    sections.length < 6 ||
    wires.length === 0
  ) {
    return;
  }

  const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileQ = window.matchMedia('(max-width: 767px)');
  const presence: Presence = { hidden: document.hidden, onscreen: true };
  const layout = createLayout();
  const flock = createFlock({ ctx, layout, presence, rm, mobileQ, wires, mills });
  const ev = createEvening({
    root,
    layout,
    canvas,
    clock,
    clockEl,
    navEl,
    footEl,
    sections,
    navLinks,
    rm,
    mobileQ,
  });
  const sessCaps = find('.stars .caps-sess', HTMLElement);
  const night = createNight({
    chart: chartSvg,
    field: fieldSvg,
    cap: capEl,
    first: firstStar,
    sess: sessCaps,
  });
  const moon = createMoon({ sky, layout, presence, rm, horizonFor: ev.horizonFor });
  // the rocket and the astronaut over the moon: cued once the moon is up, held while the moment is out of view
  const finale = createFinale({ sky, layout, presence, rm, moon });
  const litColor = cssText('--color-lit', '#ffa640');
  const glow = cssText('--c-bloom', 'rgba(255,166,64,.6)');

  // the constellation draws in as the night arrives: once the moment turns and the chart fades in, it plays over
  // night.duration (the stars one by one, the line, then the axis and labels; night.ts). Scrolling back before the night
  // clears it, so it plays again on the way down. (Not scroll-driven alone: the night's stop sits so close to where the
  // moment turns, 82px at 1440x900 and 37px on a phone, that a scroll-driven play would be over before the chart was
  // visible.) The scroll helps, though: past the night's stop the play is also driven by the scroll, whole within
  // DRAW_LAND land heights, or WAY_DRAWN of the night's way if that comes sooner (the sky makes way for the text from
  // the stop, evening.ts), so a reader who keeps scrolling has the whole chart before the charts begin to fade, while
  // one who arrives by the nav (which lands at the stop) or pauses to watch sees the timed play. Whichever is further
  // ahead shows; it never runs back. Reduced motion: drawn whole from the night on, with no twinkles.
  const DRAW_LAND = 0.3;
  const WAY_DRAWN = 0.35;
  // the charts fade as the sky makes way, from WAY_DRAWN of the way to WAY_GONE, and are back when the reader scrolls up
  const WAY_GONE = 0.85;
  let drawRaf = 0;
  let drawStart = 0;
  let drawn = false;
  let drawP = 0;
  function drawMore(p: number, spark = true): void {
    if (p <= drawP) return;
    drawP = p;
    night.drawTo(p, spark);
  }
  // how far the scroll has played it: the night's way begins at its stop, where its rule sits --stop-pad under the
  // night horizon. Linear, like the timed play: the phases ease themselves
  function scrollDraw(): number {
    const [from, to] = ev.way();
    const span = Math.min(layout.landH0 * DRAW_LAND, (to - from) * WAY_DRAWN);
    return clamp((layout.sy - from) / Math.max(1, span), 0, 1);
  }
  // the charts' opacity as the sky makes way (--charts-o, Sky.astro); under reduced motion they go with the horizon's step
  function wayCharts(): void {
    const [from, to] = ev.way();
    const gone = rm.matches
      ? layout.sy >= from + (to - from) * WAY_STEP
        ? 1
        : 0
      : smooth(layout.sy, from + (to - from) * WAY_DRAWN, from + (to - from) * WAY_GONE);
    root.style.setProperty('--charts-o', (1 - gone).toFixed(3));
  }
  function drawFrame(now: number): void {
    drawRaf = 0;
    const p = clamp((now - drawStart) / night.duration, 0, 1);
    drawMore(p);
    if (p < 1) drawRaf = requestAnimationFrame(drawFrame);
  }
  // leaving the night, the chart fades out with its box (--dur-stars) and is cleared only then, so the next arrival
  // plays it again; the evening star comes back out where it fades. Coming back before then keeps it drawn
  let clearT = 0;
  function clearNight(): void {
    clearT = 0;
    drawn = false;
    drawP = 0;
    if (drawRaf) {
      cancelAnimationFrame(drawRaf);
      drawRaf = 0;
    }
    night.away(false);
    night.drawTo(0);
  }
  function drawNight(): void {
    wayCharts();
    if (layout.moment >= 4) {
      if (clearT) {
        clearTimeout(clearT);
        clearT = 0;
        night.away(false);
      }
      if (!drawn) {
        drawn = true;
        if (rm.matches) {
          drawMore(1, false);
          return;
        }
        drawStart = performance.now();
        if (!drawRaf) drawRaf = requestAnimationFrame(drawFrame);
      }
      if (!rm.matches) drawMore(scrollDraw());
    } else if (drawn && !clearT) {
      night.away(true);
      clearT = window.setTimeout(
        clearNight,
        rm.matches ? 0 : cssNum('--dur-stars', 0.5) * 1000 + 50,
      );
    }
  }

  // the twinkles and the dimming run while the stars are more than half out (the field's opacity follows --sun; the
  // moonrise counts too), the tab is visible and motion is allowed: polled on scroll, resize and visibility, not per frame
  const twinkleCanvas = find('.sky canvas.twinkles', HTMLCanvasElement);
  const twinkle = twinkleCanvas
    ? createTwinkle({ field: fieldSvg, chart: chartSvg, canvas: twinkleCanvas, mobileQ })
    : null;
  const starsOut = (): boolean => parseFloat(getComputedStyle(fieldSvg).opacity) > 0.5;
  function syncTwinkle(): void {
    if (!twinkle) return;
    if ((layout.moment === 5 || starsOut()) && !presence.hidden && !rm.matches) twinkle.start();
    else twinkle.stop();
  }

  // the evening star comes out through the experience, the roost: from its stop, where its rule sits --stop-pad under
  // its horizon, to the lights' stop. Written as the --sun range that scroll spans (the sunset runs linearly from the
  // top to the night's rule), so the sky's own scroll-driven --sun fades it in, measured for each layout
  function measure(): void {
    ev.measure();
    const stopAt = (m: number): number =>
      (layout.tops[m] ?? 0) + layout.hz0 - ev.horizonFor(m) - cssNum('--stop-pad', 72);
    const sunAt = (sy: number): number => clamp(1 - sy / layout.nightTop, 0, 1);
    const from = sunAt(stopAt(2));
    root.style.setProperty('--fs-from', from.toFixed(4));
    root.style.setProperty('--fs-to', Math.min(sunAt(stopAt(3)), from - 0.01).toFixed(4));
  }

  // what is drawn once per layout: the reeds, the numerals, the constellation, the star field and the moon's disc
  const drawStatic = (): void => {
    drawReeds(reedsEl, layout.W);
    drawDotMatrix(dotCanvases, litColor, glow);
    const nightLayout = { width: layout.W, hz4: ev.horizonFor(4), mobile: mobileQ.matches };
    night.chart(nightLayout);
    night.field(nightLayout);
    drawMoon(sky);
  };

  let prevSy = window.scrollY;
  // the mouse's last place, so the constellation's labels follow a scroll that moves the chart under a still pointer
  let mouseX = -1e4;
  let mouseY = -1e4;
  // the pointer over the sky's stars: the constellation's while the night is up; before it, through the roost and the
  // lights, the evening star's (NJT Tracker's latest day, out alone where the night will put it)
  const firstUp = (): boolean => layout.moment === 2 || layout.moment === 3;
  function starsAt(x: number, y: number): void {
    if (layout.moment === 4) night.hover(x, y);
    else if (firstUp()) night.hoverFirst(x, y);
    else night.leave();
  }
  function onScroll(): void {
    // a jump (a nav click, a dragged scrollbar): fast-forward the evening so no bird is caught mid-air over text
    const jumped = Math.abs(window.scrollY - prevSy) > layout.H * 0.6;
    prevSy = window.scrollY;
    ev.evening();
    drawNight();
    if (mouseX > -1e3) starsAt(mouseX, mouseY);
    syncTwinkle();
    if (rm.matches) {
      flock.stillSoon(() => {
        moon.place();
      });
    } else {
      if (jumped) flock.settle();
      // placed now as well, so the finale reads the moon where this scroll put it
      moon.place();
      moon.wake(300);
    }
    finale?.sync();
  }
  function onResize(): void {
    measure();
    ev.evening();
    drawStatic();
    drawNight();
    syncTwinkle();
    if (rm.matches) {
      flock.still();
      moon.place();
    } else {
      flock.seedIfFresh();
      flock.run();
      moon.place();
      moon.wake(300);
    }
    finale?.sync();
  }

  // the nav glides to a moment; the page itself scrolls freely
  for (const a of navLinks) {
    a.addEventListener('click', (e) => {
      const href = a.getAttribute('href');
      if (!href) return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: rm.matches ? 'auto' : 'smooth', block: 'start' });
      history.replaceState(null, '', href);
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  // the falcon: the pointer wherever it is; a finger where it taps or drags, for a moment. The canvas takes no events,
  // so the window is listened to, passively, and scrolling is left alone. A touch ending leaves the page too, so only
  // a mouse leaving takes the falcon away. The same events reach the stars: a pointer near the constellation's stars
  // while the night is up, or near the evening star before it, shows their labels; a tap shows them for a moment.
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') flock.tap(e.clientX, e.clientY);
      else {
        mouseX = e.clientX;
        mouseY = e.clientY;
        flock.pointer(e.clientX, e.clientY);
        starsAt(e.clientX, e.clientY);
      }
    },
    { passive: true },
  );
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'touch') {
        flock.tap(e.clientX, e.clientY);
        if (layout.moment === 4) night.tap(e.clientX, e.clientY);
        else if (firstUp()) night.tapFirst(e.clientX, e.clientY);
      }
    },
    { passive: true },
  );
  document.documentElement.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'touch') {
      mouseX = -1e4;
      flock.pointerLeft();
      night.leave();
    }
  });
  document.addEventListener('visibilitychange', () => {
    presence.hidden = document.hidden;
    if (presence.hidden) {
      flock.cancel();
      moon.cancel();
    } else {
      flock.run();
      moon.wake(300);
    }
    syncTwinkle();
    finale?.sync();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      presence.onscreen = entry.isIntersecting;
      if (presence.onscreen) {
        flock.run();
        moon.wake(300);
      }
      finale?.sync();
    }).observe(canvas);
  }
  // older MediaQueryList objects have no addEventListener; the page then keeps its first motion setting
  if (typeof rm.addEventListener === 'function') {
    rm.addEventListener('change', () => {
      flock.cancel();
      moon.cancel();
      onResize();
    });
  }

  measure();
  flock.seedIfFresh();
  ev.evening();
  drawStatic();
  moon.place();
  drawNight();
  syncTwinkle();
  finale?.sync();
  if (rm.matches) flock.still();
  else {
    flock.draw();
    flock.run();
  }
  if ('fonts' in document) {
    // the display face reflows the page when it arrives: re-measure, so the moments' rules are where the text now is
    document.fonts
      .load('700 100px "IBM Plex Sans Condensed"')
      .then(() => {
        measure();
        ev.evening();
        moon.place();
        if (rm.matches) flock.still();
      })
      .catch(() => undefined);
  }
  window.addEventListener('load', () => {
    measure();
    ev.evening();
    moon.place();
    if (rm.matches) flock.still();
  });
}

/**
 * The 404's still night: the same sky after dark, with nothing moving. Draws the reeds, the field of
 * stars and the constellation they keep clear of, puts the moon at rest over the last horizon with
 * the rocket landed on it, and measures the footer, then again on resize. The page itself holds
 * the sun down and the moonrise horizon in CSS; there is no flock, no clock and no scroll to follow.
 */
export function initNight(): void {
  const root = document.documentElement;
  const sky = find('.sky', HTMLElement);
  const footEl = document.querySelector('footer');
  const reedsEl = find('.reeds', SVGSVGElement);
  const chartSvg = find('.stars .chart', SVGSVGElement);
  const fieldSvg = find('.field', SVGSVGElement);
  const capEl = find('.stars .cap', HTMLElement);
  if (!sky || !footEl || !reedsEl || !chartSvg || !fieldSvg || !capEl) return;

  const mobileQ = window.matchMedia('(max-width: 767px)');
  const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const night = createNight({ chart: chartSvg, field: fieldSvg, cap: capEl });
  const draw = (): void => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const mobile = mobileQ.matches;
    root.style.setProperty('--foot-h', `${footEl.offsetHeight}px`);
    drawReeds(reedsEl, W);
    const nightLayout = { width: W, hz4: horizonAt(4, H, mobile), mobile };
    night.chart(nightLayout);
    night.field(nightLayout);
    night.drawTo(1, false);
    placeMoon(sky, 1, W, horizonAt(5, H, mobile));
    drawMoon(sky);
  };
  draw();
  // the rocket is already on the moon after dark, the astronaut out
  landFinale(sky, rm);
  window.addEventListener('resize', draw, { passive: true });
  window.addEventListener('load', draw);
}
