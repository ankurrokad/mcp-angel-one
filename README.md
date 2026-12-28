# mcp-angel-one

A [Model Context Protocol](https://modelcontextprotocol.io) (MCP) server for an
[Angel One](https://www.angelone.in/) trading account, written in TypeScript.

This is a learning project. It starts very small and grows one MCP feature at a time.

> **Status:** early scaffold. The server runs and exposes one tool. It does not
> call Angel One yet.
>
> This project is not affiliated with or endorsed by Angel One. Use it at your own risk.

## What works today

| Tool            | What it does                                                                  |
| --------------- | ----------------------------------------------------------------------------- |
| `server_status` | Returns the server version and which Angel One credential variables are unset |

## Requirements

- Node.js 22.12 or newer
- [pnpm](https://pnpm.io) 10

## Quick start

```sh
pnpm install
pnpm check    # lint, typecheck, test, build
pnpm start    # run the built server over stdio
```

`pnpm start` waits for an MCP client on stdin, so seeing no further output is expected.
To try the tool by hand, open the MCP Inspector:

```sh
pnpm inspect
```

## Configuration

`server_status` works without any configuration. For later features, copy
`.env.example` to `.env` and fill in your
[SmartAPI](https://smartapi.angelone.in/) details.

| Variable               | Meaning                       |
| ---------------------- | ----------------------------- |
| `ANGELONE_API_KEY`     | SmartAPI app key              |
| `ANGELONE_CLIENT_CODE` | Your Angel One client ID      |
| `ANGELONE_PIN`         | Your account PIN              |
| `ANGELONE_TOTP_SECRET` | Secret used to generate TOTPs |

`.env` is gitignored. These values give access to a real trading account, so never
commit or share them.

`pnpm start` and `pnpm dev` load `.env`. An MCP client that launches the server
itself does not, so set the variables in that client's configuration.

## Connect an MCP client

Run `pnpm build` first, and use the absolute path to `dist/index.js`.

Point the client at `node`, not at `pnpm start`: pnpm prints its own banner to
stdout, which is reserved for protocol messages.

**Claude Code**

```sh
claude mcp add angel-one -- node /absolute/path/to/mcp-angel-one/dist/index.js
```

**Claude Desktop** (`claude_desktop_config.json`)

```json
{
  "mcpServers": {
    "angel-one": {
      "command": "node",
      "args": ["/absolute/path/to/mcp-angel-one/dist/index.js"]
    }
  }
}
```

## Development

| Command        | What it does                        |
| -------------- | ----------------------------------- |
| `pnpm dev`     | Run from source, restart on changes |
| `pnpm build`   | Compile to `dist/`                  |
| `pnpm test`    | Run the tests                       |
| `pnpm lint`    | Check lint and formatting           |
| `pnpm format`  | Fix lint and formatting             |
| `pnpm inspect` | Build, then open the MCP Inspector  |
| `pnpm check`   | Everything CI runs                  |

`pnpm inspect` uses Inspector 1.x because Inspector 2.x needs a newer Node.js than
this project's minimum. Inspector 1.x reaches end of life on 2027-01-01. On Node.js 22.23.4 or
newer, use `pnpm dlx @modelcontextprotocol/inspector@latest node dist/index.js` instead.

## Project layout

```
src/
  index.ts              entry point: serves over stdio
  server.ts             builds the MCP server and registers features
  config.ts             environment variables
  tools/                one file per tool
tests/
  server.test.ts        end-to-end tests with a real MCP client over stdio
```

## Roadmap

Read-only features come first. The order may change.

- [x] Server scaffold and `server_status` tool
- [ ] Log in to SmartAPI and manage the session
- [ ] Read-only tools: profile, holdings, positions, quotes
- [ ] Resources and resource templates
- [ ] Prompts
- [ ] Structured errors, logging and progress notifications
- [ ] Elicitation (asking the user for input or confirmation)
- [ ] Streamable HTTP transport and authorization, for use as a remote connector
- [ ] Order placement, only with explicit user confirmation

## License

[MIT](LICENSE)
