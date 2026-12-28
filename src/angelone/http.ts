import * as z from "zod/v4";

const BASE_URL = "https://apiconnect.angelone.in";

export type Fetch = typeof fetch;

export interface ApiConfig {
  apiKey: string;
  publicIp: string;
  fetch?: Fetch;
}

/** A failed SmartAPI call. The message never contains request values or tokens. */
export class AngelOneError extends Error {
  override name = "AngelOneError";
}

const envelope = z.object({
  status: z.boolean(),
  message: z.string().optional(),
  errorcode: z.string().optional(),
  data: z.unknown().optional(),
});

/** Sends one SmartAPI request and returns the `data` part of the response. */
export async function request(
  config: ApiConfig,
  path: string,
  options: { method: "GET" | "POST"; body?: unknown; token?: string },
): Promise<unknown> {
  const response = await (config.fetch ?? fetch)(`${BASE_URL}${path}`, {
    method: options.method,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-PrivateKey": config.apiKey,
      "X-UserType": "USER",
      "X-SourceID": "WEB",
      "X-ClientLocalIP": "127.0.0.1",
      "X-ClientPublicIP": config.publicIp,
      "X-MACAddress": "00:00:00:00:00:00",
      ...(options.token && { Authorization: `Bearer ${options.token}` }),
    },
    ...(options.body !== undefined && { body: JSON.stringify(options.body) }),
    signal: AbortSignal.timeout(15_000),
  });

  // Rate limits and gateway errors can come back as plain text instead of JSON.
  const parsed = envelope.safeParse(await response.json().catch(() => undefined));
  if (!parsed.success) {
    throw new AngelOneError(`Unexpected response from Angel One (HTTP ${response.status}).`);
  }
  const { status, message, errorcode, data } = parsed.data;
  if (!response.ok || !status) {
    const reason = [errorcode, message].filter(Boolean).join(": ");
    throw new AngelOneError(`Angel One request failed (HTTP ${response.status}). ${reason}`.trim());
  }
  return data;
}
