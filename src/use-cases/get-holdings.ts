import type { Holding, PortfolioRepository } from "../angelone/portfolio-repository.js";
import type { SessionStore } from "../session.js";

export async function getHoldings(
  portfolio: PortfolioRepository,
  sessions: SessionStore,
): Promise<Holding[]> {
  return portfolio.getHoldings(sessions.requireToken());
}
