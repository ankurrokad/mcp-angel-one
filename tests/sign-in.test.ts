import { Client, type ElicitResult } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { afterEach, describe, expect, it } from "vitest";

const env = {
  ANGELONE_API_KEY: "secret-key",
  ANGELONE_CLIENT_CODE: "secret-code",
  ANGELONE_PIN: "secret-pin",
};
const clients: Client[] = [];

/** Connects a client that answers each request for input with the next of `answers`. */
async function connect(mode: "legacy" | "auto", ...answers: ElicitResult[]) {
  const client = new Client(
    { name: "test-client", version: "0.0.0" },
    { capabilities: { elicitation: { form: {} } }, versionNegotiation: { mode } },
  );
  const prompts: string[] = [];
  client.setRequestHandler("elicitation/create", async (request) => {
    prompts.push(request.params.message);
    return answers.shift() ?? { action: "cancel" };
  });
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: ["--import", "tsx", "tests/fixtures/fake-server.ts"],
      env,
      stderr: "ignore",
    }),
  );
  clients.push(client);
  return {
    client,
    prompts,
    getHoldings: () => client.callTool({ name: "get_holdings" }),
    getPositions: () => client.callTool({ name: "get_positions" }),
  };
}

const code = (totp: string): ElicitResult => ({ action: "accept", content: { totp } });

afterEach(async () => {
  await Promise.all(clients.splice(0).map((client) => client.close()));
});

// "legacy" is the 2025 protocol, "auto" picks the 2026-07-28 one.
describe.each(["legacy", "auto"] as const)("one-time code prompt (%s protocol)", (mode) => {
  it("asks once, then reuses the session", async () => {
    const { client, prompts, getHoldings } = await connect(mode, code("123456"));

    const first = await getHoldings();
    const second = await getHoldings();

    expect(client.getProtocolEra()).toBe(mode === "auto" ? "modern" : "legacy");
    expect(first.structuredContent).toEqual({ holdings: [] });
    expect(second.structuredContent).toEqual({ holdings: [] });
    expect(prompts).toHaveLength(1);
    expect(JSON.stringify([first, second])).not.toContain("secret-");
  });

  it("shares one sign-in between tools", async () => {
    const { prompts, getPositions, getHoldings } = await connect(mode, code("123456"));

    const positions = await getPositions();
    await getHoldings();

    expect(positions.structuredContent).toEqual({
      positions: [
        {
          symbol: "SBIN-EQ",
          exchange: "NSE",
          productType: "INTRADAY",
          netQuantity: -2,
          buyQuantity: 0,
          sellQuantity: 2,
          averageNetPrice: 550.5,
          lastPrice: null,
          profitAndLoss: null,
        },
      ],
    });
    expect(prompts).toHaveLength(1);
  });

  it("asks again after a wrong code", async () => {
    const { prompts, getHoldings } = await connect(mode, code("000000"), code("123456"));

    const wrong = await getHoldings();
    const right = await getHoldings();

    expect(wrong.isError).toBe(true);
    expect(JSON.stringify(wrong)).toContain("Invalid totp");
    expect(right.structuredContent).toEqual({ holdings: [] });
    expect(prompts).toHaveLength(2);
  });

  it("stops when the user declines", async () => {
    const { prompts, getHoldings } = await connect(mode, { action: "decline" });

    const result = await getHoldings();

    expect(result.isError).toBe(true);
    expect(prompts).toHaveLength(1);
  });
});
