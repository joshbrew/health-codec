import type { CloudContext, CloudCredential, CloudResponse } from "../../../cloud/types.js";
import type { HuaweiTokenInfo } from "./requests.js";
export declare const huaweiScopePrefix = "https://www.huawei.com/healthkit/";
export declare function huaweiReadScopes(values: readonly string[]): readonly string[];
export interface HuaweiOAuthOptions {
    readonly clientId: string;
    readonly clientSecret: string;
    readonly redirectUri: string;
    readonly scopes: readonly string[];
}
/** Confidential server OAuth. The CloudEngine supplies one-use, owner-bound state. No browser secret storage or undocumented PKCE downgrade is introduced. */
export declare function createHuaweiOAuth(options: HuaweiOAuthOptions): Readonly<{
    config: Readonly<{
        authorizationUrl: string;
        clientId: string;
        redirectUri: string;
        scopes: readonly string[];
        authorizationParameters: Readonly<{
            access_type: "offline";
        }>;
        pkce: Readonly<{
            unsupportedReason: "Huawei public confidential Health Service Kit authorization reference does not document S256 enforcement.";
        }>;
    }>;
    tokenInfo: (request: CloudContext["request"], accessToken: string) => Promise<CloudResponse<HuaweiTokenInfo>>;
    exchange: (ctx: Pick<CloudContext, "request" | "nowMs" | "target"> & {
        readonly code: string;
        readonly redirectUri: string;
        readonly verifier?: string;
        readonly requestedScopes: readonly string[];
    }) => Promise<CloudCredential>;
    refresh: (ctx: CloudContext) => Promise<CloudCredential>;
}>;
