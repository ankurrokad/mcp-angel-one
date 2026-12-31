import { describe, expect, it, vi } from "vitest";
import { AuthRepository } from "../src/angelone/auth-repository.js";
import { type AllowedPath, request } from "../src/angelone/http.js";
import { PortfolioRepository } from "../src/angelone/portfolio-repository.js";
import { NotSignedInError, nextMidnightIst, SessionStore } from "../src/session.js";
import { getHoldings } from "../src/use-cases/get-holdings.js";
import { signIn } from "../src/use-cases/sign-in.js";

const input = { clientCode: "test-code", pin: "test-pin", totp: "123456" };

/** A stand-in for `fetch` that answers in order and records what was sent. */
function fakeApi(...responses: Response[]) {
  const fetch = vi.fn<typeof globalThis.fetch>();
  for (const response of responses) fetch.mockResolvedValueOnce(response);
  return { fetch, config: { apiKey: "test-key", publicIp: "127.0.0.1", fetch } };
}

const ok = (data: unknown) => Response.json({ status: true, data });

describe("sign in and get holdings", () => {
  it("sends the session token and maps the holdings", async () => {
    const api = fakeApi(
      ok({ jwtToken: "test-token" }),
      ok({
        holdings: [
          {
            tradingsymbol: "SBIN-EQ",
            exchange: "NSE",
            quantity: 2,
            averageprice: 500,
            ltp: 550,
            profitandloss: 100,
          },
        ],
      }),
    );
    const sessions = new SessionStore();

    await signIn(new AuthRepository(api.config), sessions, input);
    const holdings = await getHoldings(new PortfolioRepository(api.config), sessions);

    expect(holdings).toEqual([
      {
        symbol: "SBIN-EQ",
        exchange: "NSE",
        quantity: 2,
        averagePrice: 500,
        lastPrice: 550,
        profitAndLoss: 100,
      },
    ]);
    expect(api.fetch.mock.calls[1]?.[1]?.headers).toMatchObject({
      Authorization: "Bearer test-token",
    });
  });

  it("rejects a malformed one-time code without calling the API", async () => {
    const api = fakeApi();

    const attempt = signIn(new AuthRepository(api.config), new SessionStore(), {
      ...input,
      totp: "12ab",
    });

    await expect(attempt).rejects.toThrow("6 digits");
    expect(api.fetch).not.toHaveBeenCalled();
  });

  it("reports a failed login without echoing the request", async () => {
    const api = fakeApi(
      Response.json({ status: false, message: "Invalid totp", errorcode: "AB1050" }),
    );

    const error = await signIn(new AuthRepository(api.config), new SessionStore(), input).catch(
      (reason: Error) => reason.message,
    );

    expect(error).toContain("AB1050: Invalid totp");
    expect(error).not.toContain("test-");
  });

  it("asks for a new sign-in after midnight in India", async () => {
    // 23:00 IST
    let now = Date.parse("2026-01-01T17:30:00Z");
    const sessions = new SessionStore(() => now);
    sessions.save("test-token");
    expect(nextMidnightIst(now)).toBe(Date.parse("2026-01-01T18:30:00Z"));

    now = Date.parse("2026-01-01T18:30:00Z");

    expect(() => sessions.requireToken()).toThrow(NotSignedInError);
  });
});

describe("positions", () => {
  it("returns an empty list when Angel One sends no data", async () => {
    const api = fakeApi(ok(null));

    await expect(new PortfolioRepository(api.config).getPositions("test-token")).resolves.toEqual(
      [],
    );
  });
});

describe("read-only", () => {
  it("refuses a call that would act on the account", async () => {
    const api = fakeApi();
    const path = "/rest/secure/angelbroking/order/v1/placeOrder" as AllowedPath;

    await expect(request(api.config, path, { method: "POST" })).rejects.toThrow("read-only");
    expect(api.fetch).not.toHaveBeenCalled();
  });
});
