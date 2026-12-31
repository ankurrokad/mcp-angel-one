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

const position = z.object({
  tradingsymbol: z.string(),
  exchange: z.string(),
  producttype: z.string(),
  netqty: z.coerce.number(),
  buyqty: z.coerce.number(),
  sellqty: z.coerce.number(),
  avgnetprice: z.coerce.number(),
  // Missing from the example in the SmartAPI docs, so not relied on.
  ltp: z.coerce.number().optional(),
  pnl: z.coerce.number().optional(),
});

// `data` is null on a day with no positions.
const positionsData = z.array(position).nullable();

export interface Position {
  symbol: string;
  exchange: string;
  productType: string;
  netQuantity: number;
  buyQuantity: number;
  sellQuantity: number;
  averageNetPrice: number;
  lastPrice: number | null;
  profitAndLoss: number | null;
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

  async getPositions(token: string): Promise<Position[]> {
    const data = await request(this.config, "/rest/secure/angelbroking/order/v1/getPosition", {
      method: "GET",
      token,
    });
    const parsed = positionsData.safeParse(data);
    if (!parsed.success) throw new AngelOneError("Positions came back in an unexpected shape.");
    return (parsed.data ?? []).map((item) => ({
      symbol: item.tradingsymbol,
      exchange: item.exchange,
      productType: item.producttype,
      netQuantity: item.netqty,
      buyQuantity: item.buyqty,
      sellQuantity: item.sellqty,
      averageNetPrice: item.avgnetprice,
      lastPrice: item.ltp ?? null,
      profitAndLoss: item.pnl ?? null,
    }));
  }
}
