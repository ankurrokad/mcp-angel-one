const DAY_MS = 24 * 60 * 60 * 1000;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** SmartAPI sessions last until midnight, India time. */
export function nextMidnightIst(now: number): number {
  return (Math.floor((now + IST_OFFSET_MS) / DAY_MS) + 1) * DAY_MS - IST_OFFSET_MS;
}

export class NotSignedInError extends Error {
  override name = "NotSignedInError";

  constructor() {
    super("Not signed in, or the session has expired. Sign in with a new one-time code.");
  }
}

/** Keeps the token in memory only, so it is gone when the process exits. */
export class SessionStore {
  #session: { token: string; expiresAt: number } | undefined;

  constructor(private readonly now: () => number = Date.now) {}

  save(token: string): void {
    this.#session = { token, expiresAt: nextMidnightIst(this.now()) };
  }

  isSignedIn(): boolean {
    return this.#session !== undefined && this.now() < this.#session.expiresAt;
  }

  /** The current token, or a `NotSignedInError` when there is none or it has expired. */
  requireToken(): string {
    if (!this.#session || !this.isSignedIn()) {
      this.clear();
      throw new NotSignedInError();
    }
    return this.#session.token;
  }

  clear(): void {
    this.#session = undefined;
  }
}
