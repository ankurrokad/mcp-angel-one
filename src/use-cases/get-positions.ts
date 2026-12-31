import type { PortfolioRepository, Position } from "../angelone/portfolio-repository.js";
import type { SessionStore } from "../session.js";

export async function getPositions(
  portfolio: PortfolioRepository,
  sessions: SessionStore,
): Promise<Position[]> {
  return portfolio.getPositions(sessions.requireToken());
}
