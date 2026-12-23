/** Production default is off. Staging may set ENABLE_PGP_REGISTRATION=true. */
export function isPgpRegistrationEnabled(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  const flag = env.ENABLE_PGP_REGISTRATION ?? env.PGP_REGISTRATION_ENABLED;
  return flag === "true";
}
