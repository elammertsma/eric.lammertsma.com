import type { Layout, Presence } from '@/scripts/dusk/evening';
import type { Moon } from '@/scripts/dusk/moon';
import { cssNum } from '@/scripts/dusk/util';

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

/** The first element under `root` matching `selector` when it is a `type`, else null. */
function find<T extends Element>(root: Element, selector: string, type: new () => T): T | null {
  const el = root.querySelector(selector);
  return el instanceof type ? el : null;
}

/** The moon's rise, 0 to 1, that the rocket waits for. */
const UP_MIN = 0.6;
/** The beat between the moon being up and the cue. */
const BEAT_MS = 700;
/** The flight is over this long after the cue (the path is redrawn while the moon still moves before then). */
const FLIGHT_MS = 6000;

/**
 * The flight path in the moon's box's pixels: from the centre of a rocket standing on the horizon
 * behind the reeds at --pad-x-frac of the width, straight up, over in one arc and straight down
 * onto the top of the disc (one cubic, its tangents vertical at both ends). The moon's centre and
 * height are read back from the properties placeMoon sets.
 */
function flightPath(sky: HTMLElement, W: number): string {
  const d = cssNum('--luna-d', 96);
  const r = d / 2;
  const cx = parseFloat(sky.style.getPropertyValue('--luna-cx')) || 0;
  const by = parseFloat(sky.style.getPropertyValue('--luna-by')) || 0;
  // the nozzle sits this far under the rocket's centre, which is what rides the path
  const hc = d * cssNum('--rocket-s', 0.2) * 0.35;
  const px = r + Math.round(W * cssNum('--pad-x-frac', 0.77)) - cx;
  const py = r + by + 1 - hc;
  const ly = 0.5 - hc;
  const f = (n: number): string => n.toFixed(1);
  const c1 = `${f(px)} ${f(py - (py - ly) * 0.9)}`;
  const c2 = `${f(r)} ${f(ly - d * 0.9)}`;
  return `M${f(px)} ${f(py)}C${c1} ${c2} ${f(r)} ${f(ly)}`;
}

/**
 * The finale over the moon: once the moonrise moment is in view and the moon is up, a beat, then
 * the rocket lifts off and the astronaut walks the limb (the figures and their keyframes are in
 * Finale.astro; this sets the cue on `.luna` and the path). The launch happens once per page
 * load. Under reduced motion the stylesheet shows the landed still and nothing is cued.
 */
export function createFinale(deps: FinaleDeps): Finale | null {
  const luna = find(deps.sky, '.luna', HTMLElement);
  const rocket = find(deps.sky, '.luna .rocket', SVGSVGElement);
  const trails = [...deps.sky.querySelectorAll('.luna .trail path')];
  if (!luna || !rocket || !trails.length) return null;
  return finaleOn(luna, rocket, trails, deps);
}

function finaleOn(
  luna: HTMLElement,
  rocket: SVGSVGElement,
  trails: Element[],
  { sky, layout, presence, rm, moon }: FinaleDeps,
): Finale {
  let beat = 0;
  let launched = false;
  let cuedAt = 0;

  const inView = (): boolean => layout.moment === 5 && presence.onscreen && !presence.hidden;
  const ready = (): boolean => inView() && moon.up() >= UP_MIN;

  function cancelBeat(): void {
    if (beat) {
      clearTimeout(beat);
      beat = 0;
    }
  }

  function layPath(): void {
    const d = flightPath(sky, layout.W);
    rocket.style.offsetPath = `path("${d}")`;
    for (const t of trails) t.setAttribute('d', d);
  }

  function launch(): void {
    launched = true;
    cuedAt = performance.now();
    layPath();
    luna.dataset.finale = 'go';
  }

  function sync(): void {
    if (rm.matches) {
      cancelBeat();
      delete luna.dataset.finale;
      luna.classList.remove('hold');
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
    if (!luna.dataset.finale) luna.dataset.finale = 'landed';
    // the moon may still be rising under a rocket in flight: keep the pad on the land
    if (luna.dataset.finale === 'go' && performance.now() - cuedAt < FLIGHT_MS) layPath();
    luna.classList.toggle('hold', !inView());
  }

  return { sync };
}

/**
 * The still night (the 404): the rocket is already on the moon and the astronaut out walking.
 * Under reduced motion nothing is cued; the stylesheet shows them standing.
 */
export function landFinale(sky: HTMLElement, rm: MediaQueryList): void {
  const luna = find(sky, '.luna', HTMLElement);
  if (!luna) return;
  if (rm.matches) delete luna.dataset.finale;
  else luna.dataset.finale = 'landed';
}
