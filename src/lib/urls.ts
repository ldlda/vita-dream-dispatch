export const DEFAULT_REPO = 'ldlda/vita-dream-dispatch';

/** Normalized site base path with a guaranteed trailing slash (e.g. `/vita-dream-dispatch/`). */
export const SITE_BASE = (import.meta.env.BASE_URL || '/vita-dream-dispatch/').replace(/\/?$/, '/');

/**
 * Build an internal site URL respecting Astro's configured `base` path.
 * Examples:
 * - `siteUrl()` -> `/vita-dream-dispatch/`
 * - `siteUrl('eval')` -> `/vita-dream-dispatch/eval/`
 * - `siteUrl('/repair/#bench')` -> `/vita-dream-dispatch/repair/#bench`
 */
export function siteUrl(path = ''): string {
  if (/^https?:\/\//i.test(path)) return path;
  let stripped = path;
  const baseNoTrailing = SITE_BASE.replace(/\/$/, '');
  if (stripped === baseNoTrailing || stripped.startsWith(SITE_BASE)) {
    stripped = stripped.slice(baseNoTrailing.length);
  }
  const trimmed = stripped.replace(/^\/+/, '');
  if (!trimmed) return SITE_BASE;

  const [rawPathname, hash] = trimmed.split('#', 2);
  const normalizedPath = rawPathname.replace(/\/+$/, '');
  const withSlash = normalizedPath ? `${normalizedPath}/` : '';
  return hash ? `${SITE_BASE}${withSlash}#${hash}` : `${SITE_BASE}${withSlash}`;
}

/**
 * Build a direct download URL for a media asset hosted on a GitHub Release.
 */
export function releaseAssetUrl(
  tag: string,
  filename: string,
  repo: string = DEFAULT_REPO,
): string {
  return `https://github.com/${repo}/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(filename)}`;
}
