import * as z from "zod/v4";
import { AngelOneError, type ApiConfig, request } from "./http.js";

const holding = z.object({
  tradingsymbol: z.string(),
  exchange: z.string(),
  quantity: z.coerce.number(),
  averageprice: z.coerce.number(),
  ltp: z.coerce.number(),
  profitandloss: z.coerce.number(),
});

const holdingsData = z.object({ holdings: z.array(holding).nullable() });

export interface Holding {
  symbol: string;
  exchange: string;
  quantity: number;
  averagePrice: number;
  lastPrice: number;
  profitAndLoss: number;
}

export class PortfolioRepository {
  constructor(private readonly config: ApiConfig) {}

  async getHoldings(token: string): Promise<Holding[]> {
    const data = await request(
      this.config,
      "/rest/secure/angelbroking/portfolio/v1/getAllHolding",
      { method: "GET", token },
    );
    const parsed = holdingsData.safeParse(data);
    if (!parsed.success) throw new AngelOneError("Holdings came back in an unexpected shape.");
    return (parsed.data.holdings ?? []).map((item) => ({
      symbol: item.tradingsymbol,
      exchange: item.exchange,
      quantity: item.quantity,
      averagePrice: item.averageprice,
      lastPrice: item.ltp,
      profitAndLoss: item.profitandloss,
    }));
  }
}
