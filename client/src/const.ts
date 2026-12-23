export { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

/** Sole application login route: PGP signed-challenge authentication. */
export const LOGIN_PATH = "/login";

export const getLoginUrl = () => LOGIN_PATH;
