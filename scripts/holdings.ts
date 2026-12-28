// Manual test against the live API: sign in, then print your holdings. Read-only.
import { createInterface } from "node:readline/promises";
import { AuthRepository } from "../src/angelone/auth-repository.js";
import { PortfolioRepository } from "../src/angelone/portfolio-repository.js";
import { missingCredentials } from "../src/config.js";
import { SessionStore } from "../src/session.js";
import { getHoldings } from "../src/use-cases/get-holdings.js";
import { signIn } from "../src/use-cases/sign-in.js";

async function main(): Promise<void> {
  const missing = missingCredentials(process.env);
  if (missing.length > 0) throw new Error(`Set these in .env first: ${missing.join(", ")}`);
  const env = process.env as Record<string, string>;
  const config = {
    apiKey: env.ANGELONE_API_KEY as string,
    publicIp: env.ANGELONE_PUBLIC_IP || "127.0.0.1",
  };

  const prompt = createInterface({ input: process.stdin, output: process.stderr });
  const totp = await prompt.question("One-time code from your authenticator app: ");
  prompt.close();

  const sessions = new SessionStore();
  await signIn(new AuthRepository(config), sessions, {
    clientCode: env.ANGELONE_CLIENT_CODE as string,
    pin: env.ANGELONE_PIN as string,
    totp,
  });
  const holdings = await getHoldings(new PortfolioRepository(config), sessions);
  process.stdout.write(`${JSON.stringify(holdings, null, 2)}\n${holdings.length} holdings\n`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
