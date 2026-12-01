/// <reference types="vite/client" />
/** The deployed app may live below a path whose trailing slash is redirected. */
export function appLink(path: string, relativeRoot = './'): string {
  const base = import.meta.env.BASE_URL;
  return new URL(path, new URL(base.startsWith('/') ? base : relativeRoot, location.href)).href;
}
