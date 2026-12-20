import { CloudError } from '../../../cloud/helpers.js';
import { json } from './validation.js';
import type { CloudContext, Json } from '../../../cloud/types.js';
export const airthingsCloudOrigins = Object.freeze({ consumer: 'https://consumer-api.airthings.com', business: 'https://ext-api.airthings.com', accounts: 'https://accounts-api.airthings.com' });
export type AirthingsCloudMode = 'consumer' | 'business';
export interface AirthingsCloudClientOptions {
    readonly request: CloudContext['request'];
    /** Pinned upstream account. This is separate from your app owner/targetUserId. */
    readonly accountId: string;
    /** Host-owned token source supports renewal without rebuilding the common handle. Secrets never belong in browser bundles. */
    readonly accessToken: string | (() => string | Promise<string>);
}
/** Discovery can list memberships before a pinned account client is constructed. */
export type AirthingsCloudDiscoveryOptions = Omit<AirthingsCloudClientOptions,'accountId'> & {readonly accountId?:never};
export const text = (v: unknown, max = 2048) => { if (typeof v !== 'string' || /[\x00-\x1f\x7f]/.test(v))
    throw new CloudError('invalid-input'); if (!v.length || v.length > max)
    throw new CloudError('invalid-input'); return v; };
export const int = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER) => { if (!Number.isSafeInteger(v) || (v as number) < min || (v as number) > max)
    throw new CloudError('invalid-input'); return v as number; };
export function object(v: unknown): Record<string, unknown> { if (!v || typeof v !== 'object' || Array.isArray(v) || ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
    throw new CloudError('protocol'); return v as Record<string, unknown>; }
export function fields(v: unknown, allowed: readonly string[]): Record<string, unknown> { const o = object(v), out: Record<string, unknown> = Object.create(null); for (const k of Reflect.ownKeys(o)) {
    const d = Object.getOwnPropertyDescriptor(o, k)!;
    if (typeof k !== 'string' || !allowed.includes(k) || !d.enumerable || !('value' in d))
        throw new CloudError('invalid-input');
    out[k] = d.value;
} return out; }
export const sha = async (v: unknown) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(v))))].map(n => n.toString(16).padStart(2, '0')).join('');
interface Param {
    readonly name: string;
    readonly in: string;
    readonly required?: boolean;
    readonly schema: {
        readonly type: string;
        readonly enum?: readonly unknown[];
        readonly minimum?: number;
        readonly maximum?: number;
        readonly format?: string;
    };
}
export interface AirthingsCloudRoute {
    readonly path: string;
    readonly params: readonly Param[];
}
/** Shared bounded route mechanics. Only selected native route tables are included by each public entry. */
export function airthingsCloudRead(options: AirthingsCloudClientOptions|AirthingsCloudDiscoveryOptions, mode: AirthingsCloudMode) {
    const o = fields(options, ['request', 'accountId', 'accessToken']), request = o.request as CloudContext['request'], accountId = o.accountId===undefined?undefined:text(o.accountId, 128), token = o.accessToken;
    if (typeof request !== 'function' || typeof token !== 'string' && typeof token !== 'function')
        throw new CloudError('invalid-input');
    if (typeof token === 'string')
        text(token, 16384);
    return async (route: AirthingsCloudRoute, input: unknown = {}) => {
        const requiresAccount=mode==='consumer'?route.path.includes('{accountId}'):!['/v1/accounts','/v1/organizations'].includes(route.path);
        if(requiresAccount&&accountId===undefined)throw new CloudError('invalid-input');
        const q = fields(input, route.params.map(p => p.name)), url = new URL(airthingsCloudOrigins[mode] + route.path.replace('{accountId}', encodeURIComponent(accountId??'')));
        if (mode === 'business' && route.path !== '/v1/accounts' && route.path !== '/v1/organizations')
            url.searchParams.set('accountId', accountId!);
        for (const p of route.params) {
            const value = q[p.name];
            if (value === undefined) {
                if (p.required)
                    throw new CloudError('invalid-input');
                continue;
            }
            const schema = p.schema;
            let values: readonly unknown[];
            if (schema.type === 'array') {
                if (!Array.isArray(value) || value.length > 50 || !value.length)
                    throw new CloudError('invalid-input');
                values = value;
            }
            else
                values = [value];
            for (const v of values) {
                if(schema.format === 'date-time' && typeof v === 'number') int(v,0,Number.MAX_SAFE_INTEGER);
                else if (schema.type === 'boolean') {
                    if (typeof v !== 'boolean')
                        throw new CloudError('invalid-input');
                }
                else if (['integer', 'number'].includes(schema.type))
                    int(v, schema.minimum ?? 0, schema.maximum ?? 1000000);
                else {
                    text(v);
                    if (p.in === 'path' && (v === '.' || v === '..'))
                        throw new CloudError('invalid-input');
                    if (schema.format === 'date-time' && !/^\d+$/.test(v as string) && (!/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(v as string) || !Number.isFinite(Date.parse(v as string))))
                        throw new CloudError('invalid-input');
                }
                if (schema.enum && !schema.enum.includes(v))
                    throw new CloudError('invalid-input');
                if (p.in === 'query')
                    url.searchParams.append(p.name, String(v));
            }
        }
        // URL encodes braces in pathname;substitute path parameters before constructing the final URL.
        let path = route.path.replace('{accountId}', encodeURIComponent(accountId??''));
        for (const p of route.params)
            if (p.in === 'path' && q[p.name] !== undefined)
                path = path.replace('{' + p.name + '}', encodeURIComponent(String(q[p.name])));
        if (path.includes('{'))
            throw new CloudError('invalid-input');
        const destination = new URL(airthingsCloudOrigins[mode] + path);
        destination.search = url.search;
        try {
            const access = text(typeof token === 'function' ? await token() : token, 16384);
            const r = await request({ url: destination.href, headers: { authorization: 'Bearer ' + access }, method: 'GET' });
            json(r.data);
            object(r.data);
            return r.data;
        }
        catch (e) {
            throw e instanceof CloudError ? e : new CloudError('provider-error');
        }
    };
}
export function array(v: unknown, max = 10000): unknown[] { if (!Array.isArray(v) || v.length > max)
    throw new CloudError('protocol'); return v; }
export function nativeDate(v: unknown): number | undefined { if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(v))
    return; const t = Date.parse(v); return Number.isSafeInteger(t) && t >= 0 ? t : undefined; }
export type AirthingsJson = Json;
