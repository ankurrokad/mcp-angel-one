import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import type { Fetch } from "../angelone/http.js";
import { PortfolioRepository } from "../angelone/portfolio-repository.js";
import type { SessionStore } from "../session.js";
import { getPositions } from "../use-cases/get-positions.js";
import { requireSignIn } from "./require-sign-in.js";

export function registerGetPositions(
  server: McpServer,
  env: NodeJS.ProcessEnv,
  sessions: SessionStore,
  fetch?: Fetch,
): void {
  server.registerTool(
    "get_positions",
    {
      title: "Get positions",
      description:
        "List the current trading positions in the user's Angel One account, including " +
        "today's trades. For long-term holdings use get_holdings. Read-only. " +
        "If there is no live session, the user is asked for a one-time code directly; " +
        "never ask for the code in chat.",
      outputSchema: z.object({
        positions: z.array(
          z.object({
            symbol: z.string(),
            exchange: z.string(),
            productType: z.string(),
            netQuantity: z.number(),
            buyQuantity: z.number(),
            sellQuantity: z.number(),
            averageNetPrice: z.number(),
            lastPrice: z.number().nullable(),
            profitAndLoss: z.number().nullable(),
          }),
        ),
      }),
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async (ctx) => {
      const access = await requireSignIn(ctx, env, sessions, fetch);
      if (access.codeRequest) return access.codeRequest;

      const portfolio = new PortfolioRepository(access.config);
      const result = { positions: await getPositions(portfolio, sessions) };
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: result,
      };
    },
  );
}
