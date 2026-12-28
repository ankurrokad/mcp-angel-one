import type { AuthRepository, LoginInput } from "../angelone/auth-repository.js";
import type { SessionStore } from "../session.js";

/** Logs in with a one-time code and remembers the session. Never returns the token. */
export async function signIn(
  auth: AuthRepository,
  sessions: SessionStore,
  input: LoginInput,
): Promise<void> {
  const totp = input.totp.trim();
  if (!/^\d{6}$/.test(totp)) throw new Error("The one-time code must be 6 digits.");
  sessions.save(await auth.login({ ...input, totp }));
}
