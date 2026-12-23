export { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

// Legacy OAuth login is gone. Sign-in stays on the local PGP login route.
export const getLoginUrl = (_provider?: "google" | "github" | "email") => "/login";

export const getGoogleLoginUrl = () => getLoginUrl("google");
