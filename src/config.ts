export const CREDENTIAL_VARS = [
  "ANGELONE_API_KEY",
  "ANGELONE_CLIENT_CODE",
  "ANGELONE_PIN",
  "ANGELONE_TOTP_SECRET",
] as const;

export type CredentialVar = (typeof CREDENTIAL_VARS)[number];

/** Names of the credential variables that are unset or blank. Values are never returned. */
export function missingCredentials(env: NodeJS.ProcessEnv): CredentialVar[] {
  return CREDENTIAL_VARS.filter((name) => !env[name]?.trim());
}
