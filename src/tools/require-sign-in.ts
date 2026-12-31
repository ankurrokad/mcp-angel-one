import {
  type InputRequiredResult,
  inputRequired,
  inputResponse,
  type ServerContext,
} from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import type { AuthRepository } from "../angelone/auth-repository.js";
import { NotSignedInError, type SessionStore } from "../session.js";
import { signIn } from "../use-cases/sign-in.js";

const KEY = "totp";

/**
 * Makes sure there is a live session before a tool reads the account.
 *
 * Returns `undefined` once signed in. Otherwise returns a request for the one-time
 * code, which the tool must return as its own result: the client asks the user, then
 * calls the tool again with the answer. The code never passes through the model.
 */
export async function requireSignIn(
  ctx: ServerContext,
  sessions: SessionStore,
  auth: AuthRepository,
  login: { clientCode: string; pin: string },
): Promise<InputRequiredResult | undefined> {
  if (sessions.isSignedIn()) return undefined;

  const answer = inputResponse(ctx.mcpReq.inputResponses, KEY);
  if (answer.kind !== "elicit") {
    return inputRequired({
      inputRequests: {
        [KEY]: inputRequired.elicit({
          message: "Enter the 6-digit code from your authenticator app to sign in to Angel One.",
          requestedSchema: z.object({
            totp: z.string().min(6).max(6).describe("One-time code"),
          }),
        }),
      },
    });
  }
  // Declined or cancelled: stop here instead of asking again.
  if (answer.action !== "accept") throw new NotSignedInError();

  await signIn(auth, sessions, { ...login, totp: String(answer.content?.totp ?? "") });
  return undefined;
}
