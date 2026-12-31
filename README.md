# mcp-angel-one

[![CI](https://github.com/ankurrokad/mcp-angel-one/actions/workflows/ci.yml/badge.svg)](https://github.com/ankurrokad/mcp-angel-one/actions/workflows/ci.yml)

**Ask an AI assistant about your [Angel One](https://www.angelone.in/) portfolio, without
giving it the power to trade.**

An [MCP](https://modelcontextprotocol.io) server, written in TypeScript, that reads your
holdings and positions.

- **Read-only.** It has no tool that places, changes or cancels an order.
- **Your one-time code stays out of the chat.** Your MCP client asks you for it and sends
  it to the server, so the model never sees it.
- **Nothing stored on disk by the server.** The session token is kept in memory until
  midnight IST or until the server stops.

Once it is connected, try asking:

- "Which of my holdings are in loss?"
- "Which three holdings are worth the most right now?"
- "What positions am I carrying today?"

> A learning project, not affiliated with or endorsed by Angel One. Your holdings and
> positions are sent to the model you use. Use it at your own risk.

## How sign-in works

```mermaid
sequenceDiagram
    actor You
    participant Model
    participant Client as MCP client
    participant Server as mcp-angel-one
    participant API as Angel One

    Model->>Client: call get_holdings
    Client->>Server: get_holdings
    Server-->>Client: I need your one-time code
    Client->>You: prompt
    You-->>Client: code
    Client->>Server: code
    Server->>API: sign in, then fetch holdings
    API-->>Server: holdings
    Server-->>Client: holdings
    Client-->>Model: holdings
```

The code goes from you to the client to the server. It never passes through the model.

## What works today

| Tool            | What it does                                                                  |
| --------------- | ----------------------------------------------------------------------------- |
| `server_status` | Returns the server version and which Angel One credential variables are unset |
| `get_holdings`  | Lists your holdings, asking for your one-time code when you are not signed in |
| `get_positions` | Lists your current positions, with the same sign-in as `get_holdings`         |

## Signing in

When a tool needs your account and there is no live session, the server asks your MCP
client for the code from your authenticator app
([elicitation](https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation)).
The client prompts you and sends your answer to the server, so the model never sees it.
The session is kept in memory until midnight IST or until the server stops.

The client must support form elicitation, otherwise the account tools fail.

The MCP specification says not to collect passwords or access credentials through form
elicitation, because the client sees what you type. A one-time code is short-lived, but
only use this with a client you trust.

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

| Variable               | Meaning                  |
| ---------------------- | ------------------------ |
| `ANGELONE_API_KEY`     | SmartAPI app key         |
| `ANGELONE_CLIENT_CODE` | Your Angel One client ID |
| `ANGELONE_PIN`         | Your account PIN         |
| `ANGELONE_PUBLIC_IP`   | Optional: your public IP |

The one-time code (TOTP) is not stored. You type it when you sign in.

`.env` is gitignored. These values give access to a real trading account, so never
commit or share them.

`pnpm start` and `pnpm dev` load `.env`. An MCP client that launches the server
itself does not, so set the variables in that client's configuration.

## Try the Angel One calls

With `.env` filled in, this signs in and prints your holdings. It asks for the
code from your authenticator app and only reads data.

```sh
pnpm holdings
```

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
  session.ts            session token, kept in memory until midnight IST
  angelone/             repositories: one SmartAPI area each
  use-cases/            what the app does, built on the repositories
  tools/                one file per tool
scripts/
  holdings.ts           manual test against the live API
tests/
  server.test.ts        end-to-end tests with a real MCP client over stdio
  sign-in.test.ts       the one-time code prompt, against a fake Angel One
```

## Roadmap

Everything is read-only. The order may change.

- [x] Server scaffold and `server_status` tool
- [x] Log in to SmartAPI and manage the session
- [x] Holdings tool, with the one-time code asked through elicitation
- [x] Positions tool
- [ ] More account data: profile, funds, order book, trade book
- [ ] Resources and resource templates
- [ ] Prompts
- [ ] Structured errors, logging and progress notifications
- [ ] Streamable HTTP transport and authorization, for use as a remote connector

## License

[MIT](LICENSE)
