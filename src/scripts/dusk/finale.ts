import type { Layout, Presence } from '@/scripts/dusk/evening';
import { limbFacing, type Moon } from '@/scripts/dusk/moon';
import { cssNum, find, smooth } from '@/scripts/dusk/util';

export interface FinaleDeps {
  /** `.sky`: holds `.luna`, the moon's box the figures ride in, and the moon's custom properties */
  sky: HTMLElement;
  layout: Layout;
  presence: Presence;
  rm: MediaQueryList;
  moon: Moon;
}

export interface Finale {
  /**
   * Cues the launch once the moon is up with the moonrise moment in view, keeps the pad on the land
   * while the rocket flies, and holds the figures while the moment is out of view or the tab is
   * hidden. Call on scroll, resize and visibility changes, after the moon has been placed.
   */
  sync(): void;
}

/** The moon's rise, 0 to 1, that the rocket waits for. */
const UP_MIN = 0.6;
/** The beat between the moon being up and the cue. */
const BEAT_MS = 700;
/** The flight's keyframes in Finale.astro: the path is redrawn until this animation has ended. */
const FLY = 'finale-fly';
/** The astronaut climbing out in Finale.astro: his wandering starts when it has ended. */
const APPEAR = 'finale-appear';
/** How far under the horizon the rocket's nose starts, in pixels. */
const DEEP = 2;

/** Whether the browser can fly the rocket along a motion path; without one it is shown already landed. */
const canFly = (): boolean =>
  typeof CSS !== 'undefined' && CSS.supports('offset-path', 'path("M0 0")');

/**
 * The flight path in the moon's box's pixels: from under the pad behind the reeds at --pad-x-frac
 * of the width, the rocket wholly below the horizon with its nose DEEP pixels under it (the sky
 * clips there, so it rises into view through the reed line), straight up, over in one arc and
 * straight down onto the top of the disc (one cubic, its tangents vertical at both ends). The arc's
 * control points are the ones a rocket standing on the pad would fly, so the flight above the land
 * is the one it always was. The start is held to the horizon, which sits --luna-by (read back from
 * the property placeMoon sets) under the moon's centre, so a moon still rising leaves the pad where
 * it is; the moon's x is the share of the width placeMoon uses, not --luna-cx, which parks the moon
 * off screen while it is down.
 */
function flightPath(sky: HTMLElement, W: number): string {
  const d = cssNum('--luna-d', 96);
  const r = d / 2;
  const cx = Math.round(W * cssNum('--luna-x-frac', 0.68));
  const by = parseFloat(sky.style.getPropertyValue('--luna-by')) || 0;
  const h = d * cssNum('--rocket-s', 0.2);
  // the nozzle sits this far under the rocket's centre, which is what rides the path, and the nose half the height over it
  const hc = h * 0.35;
  // the horizon, where the sky clips, and the centre of a rocket standing on the pad there
  const hy = r + by;
  const px = r + Math.round(W * cssNum('--pad-x-frac', 0.77)) - cx;
  const pad = hy + 1 - hc;
  const sy = hy + h / 2 + DEEP;
  const ly = 0.5 - hc;
  const f = (n: number): string => n.toFixed(1);
  const c1 = `${f(px)} ${f(pad - (pad - ly) * 0.9)}`;
  const c2 = `${f(r)} ${f(ly - d * 0.9)}`;
  return `M${f(px)} ${f(sy)}C${c1} ${c2} ${f(r)} ${f(ly)}`;
}

/** The walking pace in degrees of the limb a second; walks last whole seconds, one stride each. */
const PACE = 8.2;
/** A walk covers this many degrees, or up to WALK_SPAN more. */
const WALK_MIN = 20;
const WALK_SPAN = 120;
/** A stop is a wave (the raised-arm keyframes in Finale.astro, this long) about one time in three. */
const WAVE_MS = 1500;
const WAVE_ODDS = 1 / 3;
/** Otherwise a pause of PAUSE_MIN to PAUSE_MIN + PAUSE_SPAN milliseconds, standing. */
const PAUSE_MIN = 1000;
const PAUSE_SPAN = 4000;
/** The beat after he climbs out (or after a landed start) before the first walk. */
const FIRST_MS = 1000;
/** The walker's rest angle in Finale.astro: beside the rocket, where he climbs out. */
const REST = 16;
/** The astronaut's brightness deep in the moon's shadow, a slight darkening; he is at full brightness in sunlight. */
const DIM = 0.7;
/** The limb's facing (limbFacing) over which he fades from DIM to full brightness. */
const DIM_AT = -0.5;
const LIT_AT = -0.2;
/** The most degrees of a walk between two samples of his shade. */
const SAMPLE = 4;

/**
 * The astronaut's filter standing `deg` round the limb: full brightness where the limb faces the sun,
 * DIM where it lies deep in the night, and a smooth fade between, by the facing the disc itself is
 * shaded by. The fade sits where the disc visibly darkens, from about 18 to 50 degrees round from a
 * pole: near the poles the night side is only a sliver, so he stays bright there, as at his rest
 * spot beside the rocket, and the fade spreads over a few seconds of walking.
 */
function shade(deg: number): string {
  const b = DIM + (1 - DIM) * smooth(limbFacing(deg), DIM_AT, LIT_AT);
  return `brightness(${b.toFixed(3)})`;
}

interface Walk {
  /** Starts the wandering after `ms`, from the rest angle. */
  start(ms: number): void;
  /** Holds or releases the walk and the stop's clock. */
  hold(on: boolean): void;
  /** Stops and puts him back at rest, standing beside the rocket. */
  stop(): void;
}

/**
 * The astronaut's wandering: walks of a random length in a random direction round the limb, each a
 * Web Animation of the walker box's rotation, then a stop that is either a pause of 1 to 5 s or a
 * wave. Classes on the walker swap the striding legs and the waving arm in, and mirror him to face
 * the way he walks; between walks only a timeout is pending, so nothing runs while he stands. His
 * shade rides along as a second Web Animation of the same length on the figure, its filter sampled
 * along the walk's angles; standing, he keeps the shade of his spot (from the start, so the climb-out
 * and the reduced-motion still have the shade of the rest spot too).
 */
function walkOn(walker: HTMLElement, astro: SVGSVGElement): Walk {
  let angle = REST;
  let anim: Animation | null = null;
  let dim: Animation | null = null;
  let timer = 0;
  let due = 0;
  let left = 0;
  let next: (() => void) | null = null;
  let held = false;

  function fire(): void {
    timer = 0;
    const f = next;
    next = null;
    f?.();
  }
  function arm(): void {
    due = performance.now() + left;
    timer = window.setTimeout(fire, left);
  }
  function wait(ms: number, f: () => void): void {
    next = f;
    left = ms;
    if (!held) arm();
  }

  function stand(): void {
    anim = null;
    dim = null;
    walker.classList.remove('walking');
    if (Math.random() < WAVE_ODDS) {
      walker.classList.add('waving');
      wait(WAVE_MS, () => {
        walker.classList.remove('waving');
        walk();
      });
    } else wait(PAUSE_MIN + Math.random() * PAUSE_SPAN, walk);
  }

  function walk(): void {
    const dir = Math.random() < 0.5 ? -1 : 1;
    const deg = WALK_MIN + Math.random() * WALK_SPAN;
    const ms = Math.max(2, Math.round(deg / PACE)) * 1000;
    const from = angle;
    angle += dir * deg;
    // the walk's end is set underneath the animation, so the figure stays there when it finishes
    walker.style.transform = `rotate(${angle.toFixed(2)}deg)`;
    walker.classList.toggle('left', dir < 0);
    walker.classList.add('walking');
    anim = walker.animate(
      [{ transform: `rotate(${from.toFixed(2)}deg)` }, { transform: walker.style.transform }],
      { duration: ms, easing: 'linear' },
    );
    // the shade along the walk, set underneath too; a walk that stays in sunlight or in deep shadow needs no track
    const n = Math.ceil(deg / SAMPLE);
    const track = Array.from({ length: n + 1 }, (_, i) => ({
      filter: shade(from + ((angle - from) * i) / n),
    }));
    const end = shade(angle);
    astro.style.filter = end;
    dim = track.some((k) => k.filter !== end)
      ? astro.animate(track, { duration: ms, easing: 'linear' })
      : null;
    if (held) {
      anim.pause();
      dim?.pause();
    }
    anim.onfinish = stand;
  }

  function clear(): void {
    if (timer) clearTimeout(timer);
    timer = 0;
    next = null;
    anim?.cancel();
    anim = null;
    dim?.cancel();
    dim = null;
  }

  function stop(): void {
    clear();
    angle = REST;
    walker.style.transform = '';
    astro.style.filter = shade(REST);
    walker.classList.remove('walking', 'waving', 'left');
  }

  function hold(on: boolean): void {
    if (on === held) return;
    held = on;
    if (on) {
      anim?.pause();
      dim?.pause();
      if (timer) {
        clearTimeout(timer);
        timer = 0;
        left = Math.max(0, due - performance.now());
      }
    } else {
      anim?.play();
      dim?.play();
      if (next && !timer) arm();
    }
  }

  astro.style.filter = shade(REST);
  return {
    start(ms) {
      stop();
      wait(ms, walk);
    },
    hold,
    stop,
  };
}

/**
 * The finale over the moon: once the moonrise moment is in view and the moon is up, a beat, then
 * the rocket rises from under the horizon behind the reeds, arcs over and lands on the moon, and
 * the astronaut climbs out and wanders the limb (the figures and their keyframes are in
 * Finale.astro; this sets the cue on `.luna`, the path and the walks). The launch happens once per
 * page load. Under reduced motion the stylesheet shows the landed still and nothing is cued.
 */
export function createFinale(deps: FinaleDeps): Finale | null {
  const luna = find('.luna', HTMLElement, deps.sky);
  const rocket = find('.luna .rocket', SVGSVGElement, deps.sky);
  const walker = find('.luna .walker', HTMLElement, deps.sky);
  const astro = find('.luna .astro', SVGSVGElement, deps.sky);
  const trails = [...deps.sky.querySelectorAll('.luna .trail path')];
  if (!luna || !rocket || !walker || !astro || !trails.length) return null;
  return finaleOn(luna, rocket, walker, astro, trails, deps);
}

function finaleOn(
  luna: HTMLElement,
  rocket: SVGSVGElement,
  walker: HTMLElement,
  astro: SVGSVGElement,
  trails: Element[],
  { sky, layout, presence, rm, moon }: FinaleDeps,
): Finale {
  let beat = 0;
  let launched = false;
  // from the cue until the flight's animation has ended (a held flight pauses, so its own clock is the one to go by)
  let flying = false;
  let laid = '';
  const walk = walkOn(walker, astro);

  const inView = (): boolean => layout.moment === 5 && presence.onscreen && !presence.hidden;
  const ready = (): boolean => inView() && moon.up() >= UP_MIN;

  function flightOver(e: AnimationEvent): void {
    if (e.animationName === FLY) flying = false;
  }
  rocket.addEventListener('animationend', flightOver);
  rocket.addEventListener('animationcancel', flightOver);
  astro.addEventListener('animationend', (e) => {
    if (e.animationName === APPEAR && !rm.matches) walk.start(FIRST_MS);
  });

  function cancelBeat(): void {
    if (beat) {
      clearTimeout(beat);
      beat = 0;
    }
  }

  function layPath(): void {
    const d = flightPath(sky, layout.W);
    if (d === laid) return;
    laid = d;
    rocket.style.offsetPath = `path("${d}")`;
    for (const t of trails) t.setAttribute('d', d);
  }

  function land(): void {
    luna.dataset.finale = 'landed';
    flying = false;
    laid = '';
    rocket.style.offsetPath = '';
    walk.start(FIRST_MS);
  }

  function launch(): void {
    launched = true;
    if (!canFly()) {
      land();
      return;
    }
    flying = true;
    layPath();
    luna.dataset.finale = 'go';
  }

  function sync(): void {
    if (rm.matches) {
      cancelBeat();
      walk.stop();
      delete luna.dataset.finale;
      luna.classList.remove('hold');
      // the still shows the rocket landed: the flight's path would otherwise hold it where the launch left it
      laid = '';
      rocket.style.offsetPath = '';
      return;
    }
    if (!launched) {
      if (!ready()) {
        cancelBeat();
        return;
      }
      if (!beat) {
        beat = window.setTimeout(() => {
          beat = 0;
          if (ready()) launch();
        }, BEAT_MS);
      }
      return;
    }
    // motion came back after a spell of reduced motion: the rocket is already there
    if (!luna.dataset.finale) land();
    const shown = inView();
    // the moon may still be rising under a rocket in flight: keep the pad on the land. Only while the moonrise is in
    // view, where the moon is placed for it; away from it the hold keeps the flight where it was, on the path it had.
    if (shown && flying && luna.dataset.finale === 'go') layPath();
    luna.classList.toggle('hold', !shown);
    walk.hold(!shown);
  }

  return { sync };
}

/**
 * The still night (the 404): the rocket is already on the moon and the astronaut out wandering, held
 * while the tab is hidden. Under reduced motion nothing is cued; the stylesheet shows him standing.
 */
export function landFinale(sky: HTMLElement, rm: MediaQueryList): void {
  const luna = find('.luna', HTMLElement, sky);
  const walker = find('.luna .walker', HTMLElement, sky);
  const astro = find('.luna .astro', SVGSVGElement, sky);
  if (!luna || !walker || !astro) return;
  const walk = walkOn(walker, astro);
  if (rm.matches) {
    delete luna.dataset.finale;
    return;
  }
  luna.dataset.finale = 'landed';
  walk.start(FIRST_MS);
  document.addEventListener('visibilitychange', () => {
    walk.hold(document.hidden);
  });
}
