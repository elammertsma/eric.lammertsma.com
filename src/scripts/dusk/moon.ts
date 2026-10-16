import type { Layout, Presence } from '@/scripts/dusk/evening';
import { cssNum, smooth } from '@/scripts/dusk/util';

export interface MoonDeps {
  /** `.sky`: the moon's custom properties are set on it */
  sky: HTMLElement;
  layout: Layout;
  presence: Presence;
  rm: MediaQueryList;
  horizonFor: (m: number) => number;
}

export interface Moon {
  /** how far the moon has risen for this scroll, 0 to 1 */
  up(): number;
  /** places the moon for the current scroll; true while it is on its way up */
  place(): boolean;
  /** keeps the moon following the scroll for `ms` more milliseconds */
  wake(ms: number): void;
  /** drops a pending frame (the tab hid, or the motion preference changed) */
  cancel(): void;
}

/** The moon over the last horizon: a disc whose rise is driven by the scroll through the moonrise moment. */
export function createMoon({ sky, layout, presence, rm, horizonFor }: MoonDeps): Moon {
  let raf = 0;
  let until = 0;
  let lastUp = -1;

  // how far the moon has risen for this scroll: from behind the land where the moonrise moment begins to a third of the
  // way up the last sky at the page's end. Reduced motion: up at 06, down before.
  function up(): number {
    const t5 = layout.tops[5];
    if (t5 === undefined) return 0;
    if (rm.matches) return layout.moment >= 5 ? 1 : 0;
    const stop = cssNum('--stop-pad', 72);
    const mStart = t5 - layout.landH0 * 0.45;
    const mSnap = Math.min(layout.docEnd, t5 + layout.hz0 - horizonFor(5) - stop);
    return smooth(layout.sy, mStart, Math.max(mStart + 1, mSnap));
  }

  // the moon's centre sits --luna-by above the live horizon (below it, hidden by the land, until it rises)
  function place(): boolean {
    const u = up();
    if (u !== lastUp) {
      lastUp = u;
      const r = cssNum('--luna-d', 96) / 2;
      const by = -r - 2 + u * (horizonFor(5) * cssNum('--luna-rest', 0.3333) + r + 2);
      sky.style.setProperty('--luna-up', u.toFixed(3));
      sky.style.setProperty('--luna-by', `${by.toFixed(1)}px`);
      sky.style.setProperty(
        '--luna-cx',
        u > 0 ? `${Math.round(layout.W * cssNum('--luna-x-frac', 0.68))}px` : '-999px',
      );
      sky.style.setProperty('--luna-halo', `${Math.round(r + cssNum('--luna-dim-w', 40))}px`);
    }
    return u > 0 && u < 1;
  }

  function frame(now: number): void {
    raf = 0;
    if (presence.hidden || !presence.onscreen) return;
    if (place() && now < until) raf = requestAnimationFrame(frame);
  }

  function wake(ms: number): void {
    until = Math.max(until, performance.now() + ms);
    if (!raf && !presence.hidden && presence.onscreen && !rm.matches) {
      raf = requestAnimationFrame(frame);
    }
  }

  function cancel(): void {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  return { up, place, wake, cancel };
}
