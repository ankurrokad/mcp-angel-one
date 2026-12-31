import {
  type InputRequiredResult,
  inputRequired,
  inputResponse,
  type ServerContext,
} from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { AuthRepository } from "../angelone/auth-repository.js";
import type { ApiConfig, Fetch } from "../angelone/http.js";
import { missingCredentials } from "../config.js";
import { NotSignedInError, type SessionStore } from "../session.js";
import { signIn } from "../use-cases/sign-in.js";

const KEY = "totp";

export type AccountAccess =
  { config: ApiConfig; codeRequest?: undefined } | { codeRequest: InputRequiredResult };

/**
 * Makes sure there is a live session before a tool reads the account.
 *
 * Returns the API config once signed in. Otherwise returns a request for the one-time
 * code, which the tool must return as its own result: the client asks the user, then
 * calls the tool again with the answer. The code never passes through the model.
 */
export async function requireSignIn(
  ctx: ServerContext,
  env: NodeJS.ProcessEnv,
  sessions: SessionStore,
  fetch?: Fetch,
): Promise<AccountAccess> {
  const missing = missingCredentials(env);
  if (missing.length > 0) {
    throw new Error(`Set these environment variables first: ${missing.join(", ")}`);
  }
  const config = {
    apiKey: env.ANGELONE_API_KEY as string,
    publicIp: env.ANGELONE_PUBLIC_IP || "127.0.0.1",
    ...(fetch && { fetch }),
  };
  if (sessions.isSignedIn()) return { config };

  const answer = inputResponse(ctx.mcpReq.inputResponses, KEY);
  if (answer.kind !== "elicit") {
    return {
      codeRequest: inputRequired({
        inputRequests: {
          [KEY]: inputRequired.elicit({
            message: "Enter the 6-digit code from your authenticator app to sign in to Angel One.",
            requestedSchema: z.object({
              totp: z.string().min(6).max(6).describe("One-time code"),
            }),
          }),
        },
      }),
    };
  }
  // Declined or cancelled: stop here instead of asking again.
  if (answer.action !== "accept") throw new NotSignedInError();

  await signIn(new AuthRepository(config), sessions, {
    clientCode: env.ANGELONE_CLIENT_CODE as string,
    pin: env.ANGELONE_PIN as string,
    totp: String(answer.content?.totp ?? ""),
  });
  return { config };
}
