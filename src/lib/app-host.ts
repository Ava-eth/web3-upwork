/**
 * Host split:
 *  - Root domain (workchain.website)  -> homepage + network / protocol resources only.
 *  - App subdomain (app.workchain.website) -> the whole marketplace product.
 *
 * Previews and localhost behave like the app host so everything stays reachable
 * during development.
 */

export const APP_ORIGIN = "https://app.workchain.website";
export const SITE_ORIGIN = "https://workchain.website";

const ROOT_HOSTS = new Set(["workchain.website", "www.workchain.website"]);

/** Marketing / protocol surface that stays on the root domain. */
export const SITE_PATHS = ["/", "/network", "/chain", "/work-token", "/docs"];

export function isRootHost(hostname?: string): boolean {
  const host = hostname ?? (typeof window !== "undefined" ? window.location.hostname : "");
  return ROOT_HOSTS.has(host);
}

export function isSitePath(pathname: string): boolean {
  return SITE_PATHS.some((p) => pathname === p || (p !== "/" && pathname.startsWith(`${p}/`)));
}

/** Absolute URL for an app route, used only when we are on the root domain. */
export function appUrl(path: string): string {
  return `${APP_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Absolute URL for a marketing route, used only when we are on the app domain. */
export function siteUrl(path: string): string {
  return `${SITE_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}
