import { CloudError, retryAfterMs } from '../../../cloud/helpers.js';
import { createAirthingsAuth } from './auth.js';
import type { AirthingsClientCredentials } from './auth.js';
import { airthingsCloudOrigins, int, fields } from './common.js';
import type { AirthingsCloudMode } from './common.js';
export interface AirthingsCredentialFetchOptions {
    readonly fetch?: typeof fetch;
    readonly signal?: AbortSignal;
    readonly clock?: () => number;
    readonly timeoutMs?: number;
}
/** One explicit confidential-host grant request. Fixed origin,32KiB reply limit,10s default deadline,no redirects/cookies/retries/timer left alive. Later renewal belongs to the cloud engine. */
export async function fetchAirthingsCredentials(mode: AirthingsCloudMode, credentials: AirthingsClientCredentials, options: AirthingsCredentialFetchOptions = {}) {
    const o = fields(options, ['fetch', 'signal', 'clock', 'timeoutMs']);
    if (o.clock !== undefined && typeof o.clock !== 'function' || o.signal !== undefined && !(o.signal instanceof AbortSignal))
        throw new CloudError('invalid-input');
    const auth = createAirthingsAuth(mode, credentials), fetcher = (o.fetch ?? globalThis.fetch) as typeof fetch, now = ((o.clock ?? Date.now) as () => number)(), timeout = int(o.timeoutMs ?? 10000, 1, 60000), life = new AbortController();
    int(now, 0, Number.MAX_SAFE_INTEGER - 31536000000);
    if (typeof fetcher !== 'function')
        throw new CloudError('invalid-input');
    let deadline = false;
    const cancel = () => life.abort(), timer = setTimeout(() => { deadline = true; life.abort(); }, timeout);
    options.signal?.addEventListener('abort', cancel, { once: true });
    if (options.signal?.aborted)
        cancel();
    const abortable = <T>(p: Promise<T>, dispose?: (value: T) => void) => new Promise<T>((resolve, reject) => { const aborted = () => { life.signal.removeEventListener('abort', aborted); reject(new CloudError(deadline ? 'deadline' : 'closed')); }; p.then(v => { life.signal.removeEventListener('abort', aborted); if (life.signal.aborted) {
        dispose?.(v);
        aborted();
    }
    else
        resolve(v); }, () => { life.signal.removeEventListener('abort', aborted); reject(new CloudError(life.signal.aborted ? deadline ? 'deadline' : 'closed' : 'provider-error')); }); life.signal.addEventListener('abort', aborted, { once: true }); if (life.signal.aborted)
        aborted(); });
    try {
        if (life.signal.aborted)
            throw new CloudError('closed');
        return await auth.clientCredentials(async (input) => { if (input.url !== airthingsCloudOrigins.accounts + '/v1/token' || input.method !== 'POST')
            throw new CloudError('forbidden'); const r = await abortable(fetcher(input.url, { method: 'POST', headers: input.headers, body: input.body, signal: life.signal, redirect: 'error', credentials: 'omit', cache: 'no-store' }), late => { void late.body?.cancel().catch(() => { }); }); if (!r.ok) {
            void r.body?.cancel().catch(() => { });
            throw new CloudError(r.status === 429 ? 'rate-limited' : r.status === 401 ? 'unauthorized' : r.status === 403 ? 'forbidden' : r.status >= 500 ? 'transient' : 'provider-error', r.status === 429 ? retryAfterMs(r.headers.get('retry-after'), now) : undefined, r.status);
        } const advertised = r.headers.get('content-length'); if (advertised !== null && (!/^\d+$/.test(advertised) || Number(advertised) > 32768)) {
            void r.body?.cancel().catch(() => { });
            throw new CloudError('capacity');
        } if (!r.body)
            throw new CloudError('protocol'); const reader = r.body.getReader(), parts: Uint8Array[] = []; let size = 0; try {
            for (;;) {
                const p = await abortable(reader.read());
                if (p.done)
                    break;
                if ((size += p.value.length) > 32768)
                    throw new CloudError('capacity');
                parts.push(p.value);
            }
        }
        catch (e) {
            void reader.cancel().catch(() => { });
            throw e;
        }
        finally {
            reader.releaseLock();
        } const bytes = new Uint8Array(size); let at = 0; for (const p of parts) {
            bytes.set(p, at);
            at += p.length;
        } let data; try {
            data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
        }
        catch {
            throw new CloudError('protocol');
        } return { data, headers: {} }; }, now);
    }
    finally {
        clearTimeout(timer);
        options.signal?.removeEventListener('abort', cancel);
        life.abort();
    }
}
