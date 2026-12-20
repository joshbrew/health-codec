import { CloudError } from "../../../cloud/helpers.js";
import type {
  CloudContext,
  CloudCredential,
  CloudResponse,
} from "../../../cloud/types.js";
import type { HuaweiTokenInfo, HuaweiTokenResult } from "./requests.js";
import {
  hwInteger,
  hwObject,
  hwText,
  huaweiLoginOrigin,
  huaweiTokenInfoOrigin,
} from "./client.js";
export const huaweiScopePrefix = "https://www.huawei.com/healthkit/";
export function huaweiReadScopes(values: readonly string[]): readonly string[] {
  if (!Array.isArray(values) || !values.length || values.length > 64)
    throw new CloudError("invalid-input");
  const result = [
    ...new Set(
      values.map((s) => {
        hwText(s, 300);
        if (
          s !== "openid" &&
          !/^https:\/\/www\.huawei\.com\/healthkit\/[A-Za-z0-9_/.-]+\.read$/.test(
            s,
          )
        )
          throw new CloudError("invalid-input");
        return s;
      }),
    ),
  ].sort();
  return Object.freeze(result);
}
export interface HuaweiOAuthOptions {
  readonly clientId: string;
  readonly clientSecret: string;
  readonly redirectUri: string;
  readonly scopes: readonly string[];
}
/** Confidential server OAuth. The CloudEngine supplies one-use, owner-bound state. No browser secret storage or undocumented PKCE downgrade is introduced. */
export function createHuaweiOAuth(options: HuaweiOAuthOptions) {
  const clientId = hwText(options.clientId, 128),
    secret = hwText(options.clientSecret, 16384),
    redirect = hwText(options.redirectUri, 2048),
    ceiling = huaweiReadScopes(["openid", ...options.scopes]);
  const url = new URL(redirect);
  if (
    url.username ||
    url.password ||
    url.hash ||
    (url.protocol !== "https:" &&
      !(
        url.protocol === "http:" &&
        ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)
      ))
  )
    throw new CloudError("invalid-input");
  const config = Object.freeze({
    authorizationUrl: huaweiLoginOrigin + "/oauth2/v3/authorize",
    clientId,
    redirectUri: redirect,
    scopes: ceiling,
    authorizationParameters: Object.freeze({ access_type: "offline" }),
    pkce: Object.freeze({
      unsupportedReason:
        "Huawei public confidential Health Service Kit authorization reference does not document S256 enforcement.",
    }),
  });
  const info = async (
    request: CloudContext["request"],
    accessToken: string,
  ): Promise<CloudResponse<HuaweiTokenInfo>> => {
    const response = await request({
      url:
        huaweiTokenInfoOrigin +
        "/rest.php?nsp_fmt=JSON&nsp_svc=huawei.oauth2.user.getTokenInfo",
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        access_token: hwText(accessToken, 16384),
        open_id: "OPENID",
      }).toString(),
    });
    const row = hwObject(response.data);
    if (
      row.client_id !== clientId ||
      typeof row.open_id !== "string" ||
      !row.open_id ||
      row.error !== undefined ||
      row.error_code !== undefined
    )
      throw new CloudError("unauthorized");
    hwText(row.open_id, 1000);
    hwInteger(row.expire_in, 1);
    return response as unknown as CloudResponse<HuaweiTokenInfo>;
  };
  const token = async (
    ctx: Pick<CloudContext, "request" | "nowMs" | "target">,
    form: Record<string, string>,
    previous?: CloudCredential,
  ): Promise<CloudCredential> => {
    const r = await ctx.request({
      url: huaweiLoginOrigin + "/oauth2/v3/token",
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        ...form,
        client_id: clientId,
        client_secret: secret,
      }).toString(),
    });
    const raw = hwObject(r.data) as unknown as HuaweiTokenResult;
    if (raw.token_type !== "Bearer" || typeof raw.scope !== "string")
      throw new CloudError("protocol");
    const access = hwText(raw.access_token, 16384),
      grants = huaweiReadScopes(raw.scope.split(/\s+/).filter(Boolean));
    if (grants.some((s) => !ceiling.includes(s)) || !grants.includes("openid"))
      throw new CloudError("forbidden");
    if (previous && grants.some((s) => !previous.scopes.includes(s)))
      throw new CloudError("forbidden");
    // A rotating refresh token must reach durable storage before another HTTP request. CloudEngine verifies the saved grant next.
    let subject: string,
      expires = hwInteger(raw.expires_in ?? 3600, 1, 31536000);
    if (previous) {
      const p = hwObject(previous.providerData);
      if (p.clientId !== clientId || p.subject !== ctx.target.providerUserId)
        throw new CloudError("forbidden");
      subject = hwText(p.subject, 512);
    } else {
      const verified = (await info(ctx.request, access)).data,
        actual = huaweiReadScopes(
          (verified.scope ?? "").split(/\s+/).filter(Boolean),
        );
      if (
        actual.length !== grants.length ||
        actual.some((s) => !grants.includes(s)) ||
        (ctx.target.providerUserId !== undefined &&
          verified.open_id !== ctx.target.providerUserId)
      )
        throw new CloudError("forbidden");
      subject = hwText(verified.open_id, 512);
      expires = Math.min(expires, verified.expire_in);
    }
    return {
      kind: "oauth2",
      accessToken: access,
      ...(raw.refresh_token === undefined
        ? previous?.refreshToken
          ? { refreshToken: previous.refreshToken }
          : {}
        : { refreshToken: hwText(raw.refresh_token, 16384) }),
      expiresAtMs: hwInteger(ctx.nowMs) + expires * 1000,
      scopes: grants,
      providerData: { v: 1, clientId, subject },
    };
  };
  return Object.freeze({
    config,
    tokenInfo: info,
    exchange: async (
      ctx: Pick<CloudContext, "request" | "nowMs" | "target"> & {
        readonly code: string;
        readonly redirectUri: string;
        readonly verifier?: string;
        readonly requestedScopes: readonly string[];
      },
    ) => {
      if (
        ctx.redirectUri !== redirect ||
        ctx.verifier !== undefined ||
        ctx.requestedScopes.some((s) => !ceiling.includes(s))
      )
        throw new CloudError("forbidden");
      const result = await token(ctx, {
        grant_type: "authorization_code",
        code: hwText(ctx.code, 16384),
        redirect_uri: redirect,
      });
      if (result.scopes.some((s) => !ctx.requestedScopes.includes(s)))
        throw new CloudError("forbidden");
      return result;
    },
    refresh: (ctx: CloudContext) => {
      if (ctx.credential.kind !== "oauth2") throw new CloudError("forbidden");
      return token(
        ctx,
        {
          grant_type: "refresh_token",
          refresh_token: hwText(ctx.credential.refreshToken, 16384),
        },
        ctx.credential,
      );
    },
  });
}
