import { CloudError } from '../../../cloud/helpers.js';
import type { CloudContext, CloudCredential } from '../../../cloud/types.js';
import { airthingsCloudOrigins, fields, text, int, object } from './common.js';
import type { AirthingsCloudMode } from './common.js';
export interface AirthingsClientCredentials {
    readonly clientId: string;
    readonly clientSecret: string;
}
export const airthingsCloudScopes = Object.freeze({ consumer: 'read:device:current_values', business: 'read:device' });
export interface AirthingsTokenResponse {
    readonly access_token: string;
    readonly token_type?: string;
    readonly expires_in: number;
    readonly refresh_token?: string;
    readonly scope?: string | readonly string[];
}
/** Confidential host helper. Consumer supports client credentials only;Business may renew an explicitly supplied code-flow refresh token. No token is logged or put in a status/reading. */
export function createAirthingsAuth(mode: AirthingsCloudMode, input: AirthingsClientCredentials) {
    if (!Object.hasOwn(airthingsCloudScopes, mode))
        throw new CloudError('invalid-input');
    const o = fields(input, ['clientId', 'clientSecret']), clientId = text(o.clientId, 256), clientSecret = text(o.clientSecret, 4096), scope = airthingsCloudScopes[mode];
    async function grant(request: CloudContext['request'], nowMs: number, refreshToken?: string): Promise<CloudCredential> { int(nowMs, 0, Number.MAX_SAFE_INTEGER - 31536000000); if (typeof request !== 'function')
        throw new CloudError('invalid-input'); const body = refreshToken ? { grant_type: 'refresh_token', client_id: clientId, client_secret: clientSecret, refresh_token: text(refreshToken, 16384) } : { grant_type: 'client_credentials', client_id: clientId, client_secret: clientSecret, scope: [scope] }; try {
        const r = object((await request({ url: airthingsCloudOrigins.accounts + '/v1/token', method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).data);
        const accessToken = text(r.access_token, 16384), expires = int(r.expires_in, 1, 31536000);
        if (r.token_type !== undefined && (typeof r.token_type !== 'string' || r.token_type.toLowerCase() !== 'bearer'))
            throw new CloudError('protocol');
        const scopes = r.scope === undefined ? [scope] : Array.isArray(r.scope) ? r.scope : typeof r.scope === 'string' ? r.scope.split(/\s+/).filter(Boolean) : [];
        if (!scopes.includes(scope) || scopes.some(s => s !== scope))
            throw new CloudError('forbidden');
        if (!refreshToken && r.refresh_token !== undefined || refreshToken && r.refresh_token === undefined)
            throw new CloudError('protocol');
        return { kind: 'oauth2', accessToken, expiresAtMs: nowMs + expires * 1000, scopes: [scope], ...(r.refresh_token === undefined ? {} : { refreshToken: text(r.refresh_token, 16384) }), providerData: { airthingsMode: mode, grant: refreshToken ? 'authorization_code' : 'client_credentials' } };
    }
    catch (e) {
        throw e instanceof CloudError ? e : new CloudError('provider-error');
    } }
    return Object.freeze({ clientCredentials: (request: CloudContext['request'], nowMs: number) => grant(request, nowMs),
        /** Client credentials re-grants have no refresh token. Business OAuth rotations require a replacement refresh token. */
        renew: (ctx: Pick<CloudContext, 'request' | 'credential' | 'nowMs'>) => { if (ctx.credential.kind !== 'oauth2' || !ctx.credential.scopes.includes(scope) || mode === 'consumer' && ctx.credential.refreshToken)
            throw new CloudError('forbidden'); return grant(ctx.request, ctx.nowMs, ctx.credential.refreshToken); },
    });
}
