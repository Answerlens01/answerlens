// Name of the cookie the API sets on login (ANS-13). The web app only checks that it
// exists, to decide redirects. The API stays the authority on every request.
export const SESSION_COOKIE = "al_session";

export const PUBLIC_PATHS = ["/login", "/signup", "/verify-email", "/reset-password"] as const;
export const DEFAULT_APP_PATH = "/dashboard";

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}
