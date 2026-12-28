# angle-one-mcp

Learning project: an MCP server for an Angel One account. The owner is learning how
to build MCP servers, so work in small steps and explain the MCP concept each one uses.

## Commands

Use pnpm, never npm or yarn.

- `pnpm check` runs lint, typecheck, tests and build. Run it before every commit.
- `pnpm dev` runs from source; `pnpm start` runs the build.
- `pnpm format` fixes lint and formatting.

## Conventions

- TypeScript, ES modules. Relative imports end in `.js`.
- MCP SDK v2 (`@modelcontextprotocol/server`), not the v1 `@modelcontextprotocol/sdk`.
  Docs: https://ts.sdk.modelcontextprotocol.io/v2/
- One tool per file in `src/tools/`, registered in `src/server.ts`.
- Every tool has a description, annotations, and an output schema, plus a test in `tests/`.
- stdout carries the protocol. Log with `console.error` only.

## Git

- Commit at every checkpoint (a working, checked step), using Conventional Commits.
- Update the README's tool table and roadmap when a feature lands.

## Safety

This talks to a real trading account.

- Never commit `.env` or print, log or return credential or token values.
- Build read-only features first. Anything that places, changes or cancels an order
  needs explicit user confirmation and must be discussed before it is built.
- Tests must not call the live Angel One API.
