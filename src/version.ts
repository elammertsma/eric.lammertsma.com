import rawVersion from '../.VERSION?raw';

/** The site version from `.VERSION` (the single source of truth), inlined at build time. */
export const VERSION = rawVersion.trim();
