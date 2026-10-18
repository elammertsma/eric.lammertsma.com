/**
 * The hero's height, for the summary's dissolve. Golden.astro keys the dissolve to the moment the
 * pinned hero lets go, which its section's view timeline can only place when it knows how tall the
 * hero is. Measured here whenever the hero's size changes (the name scales with the viewport and
 * the summary rewraps), and written as --hero-h on the section; the stylesheet does the rest.
 */
export function watchHero(section: HTMLElement, hero: HTMLElement): void {
  new ResizeObserver(() => {
    section.style.setProperty('--hero-h', `${hero.getBoundingClientRect().height}px`);
  }).observe(hero);
}
