import { HomeAssistantRestError as E } from "./rest-types.js";
import type {
  HomeAssistantAuthClient,
  HomeAssistantHttpOptions,
  HomeAssistantTokenSet,
  HomeAssistantRefreshedToken,
} from "./rest-types.js";
import { createHomeAssistantHttp } from "./rest-http.js";
import { fields, text, object } from "./rest-validation.js";
const clientId = (value: unknown) => {
  const s = text(value),
    u = (() => {
      try {
        return new URL(s);
      } catch {
        throw new E("input");
      }
    })();
  if (
    !["https:", "http:"].includes(u.protocol) ||
    u.username ||
    u.password ||
    u.hash ||
    u.search
  )
    throw new E("input");
  return s;
};
/** Native,explicit HA grants. No SDK,browser navigation,credential persistence,automatic renewal or login UI is installed. */
export function createHomeAssistantAuthClient<
  F extends typeof fetch = typeof fetch,
>(options: HomeAssistantHttpOptions<F>): HomeAssistantAuthClient<F> {
  const http = createHomeAssistantHttp(options),
    token = (v: unknown, initial: boolean) => {
      const t = object(v),
        valid = (s: unknown) =>
          typeof s === "string" &&
          !!s.trim() &&
          s.length <= 16384 &&
          !/[\x00-\x1f\x7f]/.test(s);
      if (
        !valid(t.access_token) ||
        (initial && !valid(t.refresh_token)) ||
        t.token_type !== "Bearer" ||
        typeof t.expires_in !== "number" ||
        !Number.isSafeInteger(t.expires_in) ||
        t.expires_in <= 0
      )
        throw new E("protocol");
      if (
        t.ha_auth_provider !== undefined &&
        typeof t.ha_auth_provider !== "string"
      )
        throw new E("protocol");
    };
  return Object.freeze<HomeAssistantAuthClient<F>>({
    fetch: http.fetch,
    get closed() {
      return http.closed;
    },
    close: http.close,
    authorizationUrl(input) {
      if (http.closed) throw new E("closed");
      const o = fields(input, [
          "clientId",
          "redirectUri",
          "state",
          "codeChallenge",
        ]),
        client = clientId(o.clientId),
        redirect = text(o.redirectUri),
        state = text(o.state, 512);
      let u: URL;
      try {
        u = new URL(redirect);
      } catch {
        throw new E("input");
      }
      if (
        u.username ||
        u.password ||
        u.hash ||
        ["javascript:", "data:", "file:"].includes(u.protocol)
      )
        throw new E("input");
      const url = new URL(http.base + "/auth/authorize");
      url.searchParams.set("client_id", client);
      url.searchParams.set("redirect_uri", redirect);
      url.searchParams.set("state", state);
      if (o.codeChallenge !== undefined) {
        const c = text(o.codeChallenge, 43);
        if (!/^[A-Za-z0-9_-]{43}$/.test(c)) throw new E("input");
        url.searchParams.set("code_challenge", c);
        url.searchParams.set("code_challenge_method", "S256");
      }
      return url.href;
    },
    exchangeCode(input) {
      const o = fields(input, ["clientId", "code", "codeVerifier", "signal"]),
        form = new URLSearchParams({
          grant_type: "authorization_code",
          client_id: clientId(o.clientId),
          code: text(o.code, 8192),
        });
      if (o.codeVerifier !== undefined) {
        const v = text(o.codeVerifier, 128);
        if (!/^[A-Za-z0-9._~-]{43,128}$/.test(v)) throw new E("input");
        form.set("code_verifier", v);
      }
      return http.request<HomeAssistantTokenSet>(
        "/auth/token",
        (v) => token(v, true),
        { form, signal: o.signal as AbortSignal | undefined },
      );
    },
    refresh(input) {
      const o = fields(input, ["clientId", "refreshToken", "signal"]),
        form = new URLSearchParams({
          grant_type: "refresh_token",
          client_id: clientId(o.clientId),
          refresh_token: text(o.refreshToken, 16384),
        });
      return http.request<HomeAssistantRefreshedToken>(
        "/auth/token",
        (v) => token(v, false),
        { form, signal: o.signal as AbortSignal | undefined },
      );
    },
    revoke(input) {
      const o = fields(input, ["refreshToken", "signal"]),
        form = new URLSearchParams({ token: text(o.refreshToken, 16384) });
      return http.request<null>(
        "/auth/revoke",
        (v) => {
          if (v !== null) throw new E("protocol");
        },
        { form, empty: true, signal: o.signal as AbortSignal | undefined },
      );
    },
  });
}
