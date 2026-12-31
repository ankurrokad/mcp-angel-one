import { createRequire } from "node:module";
import { McpServer } from "@modelcontextprotocol/server";
import type { Fetch } from "./angelone/http.js";
import { SessionStore } from "./session.js";
import { registerGetHoldings } from "./tools/get-holdings.js";
import { registerGetPositions } from "./tools/get-positions.js";
import { registerServerStatus } from "./tools/server-status.js";

// Resolves from both src/ and dist/, which sit one level below package.json.
const { version } = createRequire(import.meta.url)("../package.json") as { version: string };

export interface ServerDeps {
  env?: NodeJS.ProcessEnv;
  /** Pass the same store to every instance, so one sign-in covers all of them. */
  sessions?: SessionStore;
  /** Replaces the network in tests. */
  fetch?: Fetch;
}

/** Builds a fresh server instance with every tool registered. */
export function createServer({
  env = process.env,
  sessions = new SessionStore(),
  fetch,
}: ServerDeps = {}): McpServer {
  const server = new McpServer({ name: "mcp-angel-one", version });
  registerServerStatus(server, version, env);
  registerGetHoldings(server, env, sessions, fetch);
  registerGetPositions(server, env, sessions, fetch);
  return server;
}
