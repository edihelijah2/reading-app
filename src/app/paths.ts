/** Routes whose URL is known at build time. */
const FIXED_PATHS = ['/', '/readiness', '/printables', '/privacy'] as const;

/**
 * Every URL that gets its own HTML file at build time. When lesson ids exist,
 * append them here, for example `...lessonIds.map((id) => `/lesson/${id}`)`.
 * Anything not listed is served by 404.html and rendered in the browser.
 */
export function getPrerenderPaths(): string[] {
  return [...FIXED_PATHS];
}

/** Compares URLs the way a static host does: `/a`, `/a/` and `/a/index.html` match. */
export function normalizePath(pathname: string): string {
  return pathname.replace(/\/index\.html$/, '/').replace(/(.)\/+$/, '$1');
}
