import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import type { Fetch } from "../angelone/http.js";
import { PortfolioRepository } from "../angelone/portfolio-repository.js";
import type { SessionStore } from "../session.js";
import { getHoldings } from "../use-cases/get-holdings.js";
import { requireSignIn } from "./require-sign-in.js";

export function registerGetHoldings(
  server: McpServer,
  env: NodeJS.ProcessEnv,
  sessions: SessionStore,
  fetch?: Fetch,
): void {
  server.registerTool(
    "get_holdings",
    {
      title: "Get holdings",
      description:
        "List the stocks held in the user's Angel One account. Read-only. " +
        "If there is no live session, the user is asked for a one-time code directly; " +
        "never ask for the code in chat.",
      outputSchema: z.object({
        holdings: z.array(
          z.object({
            symbol: z.string(),
            exchange: z.string(),
            quantity: z.number(),
            averagePrice: z.number(),
            lastPrice: z.number(),
            profitAndLoss: z.number(),
          }),
        ),
      }),
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async (ctx) => {
      const access = await requireSignIn(ctx, env, sessions, fetch);
      if (access.codeRequest) return access.codeRequest;

      const result = {
        holdings: await getHoldings(new PortfolioRepository(access.config), sessions),
      };
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: result,
      };
    },
  );
}
