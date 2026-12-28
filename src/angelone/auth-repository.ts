import * as z from "zod/v4";
import { AngelOneError, type ApiConfig, request } from "./http.js";

const loginData = z.object({ jwtToken: z.string().min(1) });

export interface LoginInput {
  clientCode: string;
  pin: string;
  /** The 6-digit code from the user's authenticator app. */
  totp: string;
}

export class AuthRepository {
  constructor(private readonly config: ApiConfig) {}

  /** Exchanges the login details for a session token. */
  async login({ clientCode, pin, totp }: LoginInput): Promise<string> {
    const data = await request(this.config, "/rest/auth/angelbroking/user/v1/loginByPassword", {
      method: "POST",
      body: { clientcode: clientCode, password: pin, totp },
    });
    const parsed = loginData.safeParse(data);
    if (!parsed.success) throw new AngelOneError("Login succeeded but returned no token.");
    return parsed.data.jwtToken.replace(/^Bearer /, "");
  }
}
