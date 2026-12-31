#!/usr/bin/env node
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createServer } from "./server.js";
import { SessionStore } from "./session.js";

// stdout carries the MCP protocol, so all logging goes to stderr.
const sessions = new SessionStore();
serveStdio(() => createServer({ sessions }), {
  onerror: (error) => console.error("[mcp-angel-one]", error),
});
console.error("[mcp-angel-one] listening on stdio");
