// The real server over stdio, with Angel One replaced by a fake. Nothing leaves the machine.
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createServer } from "../../src/server.js";
import { SessionStore } from "../../src/session.js";

const ok = (data: unknown) => Response.json({ status: true, data });

const fakeAngelOne: typeof fetch = async (url, init) => {
  if (String(url).endsWith("getPosition")) {
    return ok([
      {
        tradingsymbol: "SBIN-EQ",
        exchange: "NSE",
        producttype: "INTRADAY",
        netqty: "-2",
        buyqty: "0",
        sellqty: "2",
        avgnetprice: "550.50",
      },
    ]);
  }
  if (!String(url).endsWith("loginByPassword")) return ok({ holdings: [] });
  const { totp } = JSON.parse(String(init?.body)) as { totp: string };
  return totp === "123456"
    ? ok({ jwtToken: "secret-token" })
    : Response.json({ status: false, message: "Invalid totp", errorcode: "AB1050" });
};

const sessions = new SessionStore();
serveStdio(() => createServer({ sessions, fetch: fakeAngelOne }));
