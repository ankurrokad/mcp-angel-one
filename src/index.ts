#!/usr/bin/env node
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createServer } from "./server.js";

// stdout carries the MCP protocol, so all logging goes to stderr.
serveStdio(() => createServer(), {
  onerror: (error) => console.error("[angle-one-mcp]", error),
});
console.error("[angle-one-mcp] listening on stdio");
