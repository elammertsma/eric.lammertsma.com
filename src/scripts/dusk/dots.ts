import { GLYPH } from '@/scripts/dusk/glyphs';
import { cssNum } from '@/scripts/dusk/util';

const ROWS = 7;

type Glyph = readonly string[];

/** The glyphs of a numeral's text; characters the font lacks are skipped. */
function glyphsOf(text: string): Glyph[] {
  const out: Glyph[] = [];
  for (const ch of text) {
    const g = GLYPH[ch];
    if (g) out.push(g);
  }
  return out;
}

const glyphWidth = (gl: Glyph): number => gl[0]?.length ?? 0;

/** The dot columns a run of glyphs takes, with one empty column between glyphs. */
function columns(glyphs: readonly Glyph[]): number {
  let n = 0;
  glyphs.forEach((gl, i) => {
    n += glyphWidth(gl) + (i ? 1 : 0);
  });
  return n;
}

/**
 * Draws the dot-matrix numerals, each canvas reading its text from `data-text`. All three share one
 * dot, pitch and bloom; when the widest would not fit its column, all of them scale down together so
 * the panel keeps one dot size. `lit` is the dot colour, `glow` the colour of the LED halo.
 */
export function drawDotMatrix(canvases: HTMLCanvasElement[], lit: string, glow: string): void {
  const dot0 = cssNum('--dot', 5);
  const pitch0 = cssNum('--dot-pitch', 11);
  const bloom0 = cssNum('--dot-bloom', 8);
  let scale = 1;
  for (const c of canvases) {
    const colsN = columns(glyphsOf(c.dataset.text ?? ''));
    const need = colsN * pitch0 - (pitch0 - dot0);
    const avail = (c.parentElement?.clientWidth || need) + bloom0 * 3 - 2;
    if (need > avail) scale = Math.min(scale, avail / need);
  }
  for (const c of canvases) {
    const dot = dot0 * scale;
    const pitch = pitch0 * scale;
    const bloom = bloom0 * scale;
    const padding = Math.ceil(bloom * 1.5); // room for the bloom; the canvas sits on a matching negative margin
    const glyphs = glyphsOf(c.dataset.text ?? '');
    const colsN = columns(glyphs);
    const w = colsN * pitch - (pitch - dot) + padding * 2;
    const h = ROWS * pitch - (pitch - dot) + padding * 2;
    const r = Math.min(window.devicePixelRatio || 1, 3);
    c.width = Math.round(w * r);
    c.height = Math.round(h * r);
    c.style.width = `${w}px`;
    c.style.height = `${h}px`;
    c.style.margin = `${-bloom * 1.5}px`; // the halo's padding, taken back
    const g = c.getContext('2d');
    if (!g) continue;
    g.scale(r, r);
    g.translate(padding, padding);
    g.fillStyle = lit;
    const dots = (): void => {
      g.beginPath();
      let x0 = 0;
      for (const gl of glyphs) {
        gl.forEach((row, y) => {
          let x = 0;
          for (const ch of row) {
            if (ch === '#') {
              const cx = (x0 + x) * pitch + dot / 2;
              const cy = y * pitch + dot / 2;
              g.moveTo(cx + dot / 2, cy);
              g.arc(cx, cy, dot / 2, 0, Math.PI * 2);
            }
            x++;
          }
        });
        x0 += glyphWidth(gl) + 1;
      }
      g.fill();
    };
    // the LED halo, under the crisp pass
    g.shadowColor = glow;
    g.shadowBlur = bloom * r;
    dots();
    dots();
    // then crisp
    g.shadowColor = 'transparent';
    g.shadowBlur = 0;
    dots();
  }
}
