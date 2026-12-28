#!/usr/bin/env node
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createServer } from "./server.js";

// stdout carries the MCP protocol, so all logging goes to stderr.
serveStdio(() => createServer(), {
  onerror: (error) => console.error("[mcp-angel-one]", error),
});
console.error("[mcp-angel-one] listening on stdio");
