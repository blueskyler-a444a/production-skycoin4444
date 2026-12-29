export const ENV = {
  appId: process.env.VITE_APP_ID?.trim() || "skycoin4444",
  get cookieSecret() {
    return process.env.JWT_SECRET ?? "";
  },
  databaseUrl: process.env.DATABASE_URL ?? "",
  oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  adminPgpFingerprints: process.env.ADMIN_PGP_FINGERPRINTS ?? "",
  isProduction: process.env.NODE_ENV === "production",
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? "",
};
