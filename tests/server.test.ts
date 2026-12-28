import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { afterEach, describe, expect, it } from "vitest";

const clients: Client[] = [];

/** Spawns the real server over stdio, the same way an MCP host does. */
async function connect(env: Record<string, string> = {}): Promise<Client> {
  const client = new Client({ name: "test-client", version: "0.0.0" });
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: ["--import", "tsx", "src/index.ts"],
      env,
      stderr: "ignore",
    }),
  );
  clients.push(client);
  return client;
}

afterEach(async () => {
  await Promise.all(clients.splice(0).map((client) => client.close()));
});

describe("server_status", () => {
  it("is listed as a read-only tool", async () => {
    const client = await connect();

    const { tools } = await client.listTools();

    expect(tools.map((tool) => tool.name)).toEqual(["server_status"]);
    expect(tools[0]?.annotations?.readOnlyHint).toBe(true);
  });

  it("reports which credentials are missing", async () => {
    const client = await connect({ ANGELONE_API_KEY: "test-key" });

    const result = await client.callTool({ name: "server_status" });

    expect(result.structuredContent).toMatchObject({
      credentialsConfigured: false,
      missingVariables: ["ANGELONE_CLIENT_CODE", "ANGELONE_PIN", "ANGELONE_TOTP_SECRET"],
    });
  });

  it("never returns credential values", async () => {
    const client = await connect({
      ANGELONE_API_KEY: "secret-key",
      ANGELONE_CLIENT_CODE: "secret-code",
      ANGELONE_PIN: "secret-pin",
      ANGELONE_TOTP_SECRET: "secret-totp",
    });

    const result = await client.callTool({ name: "server_status" });

    expect(result.structuredContent).toMatchObject({ credentialsConfigured: true });
    expect(JSON.stringify(result)).not.toContain("secret-");
  });
});
