import { createRequire } from "node:module";
import { McpServer } from "@modelcontextprotocol/server";
import { registerServerStatus } from "./tools/server-status.js";

// Resolves from both src/ and dist/, which sit one level below package.json.
const { version } = createRequire(import.meta.url)("../package.json") as { version: string };

/** Builds a fresh server instance with every tool registered. */
export function createServer(env: NodeJS.ProcessEnv = process.env): McpServer {
  const server = new McpServer({ name: "mcp-angel-one", version });
  registerServerStatus(server, version, env);
  return server;
}
