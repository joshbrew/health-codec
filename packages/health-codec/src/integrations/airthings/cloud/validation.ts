import { CloudError } from '../../../cloud/helpers.js';
import type { Json, CloudRatePolicy } from '../../../cloud/types.js';
/** Bounded native JSON copy. Rejects executable/accessor values before serialization;no schema payload is loaded. */
export function json(input: unknown): Json { let count = 0, chars = 0; function visit(v: unknown, depth: number): Json { if (++count > 65536 || depth > 32)
    throw new CloudError('capacity'); if (v === null || typeof v === 'boolean')
    return v; if (typeof v === 'number' && Number.isFinite(v))
    return v; if (typeof v === 'string') {
    chars += v.length;
    if (chars > 1048576)
        throw new CloudError('capacity');
    return v;
} if (!v || typeof v !== 'object')
    throw new CloudError('protocol'); if (Array.isArray(v)) {
    if (v.length > 65536)
        throw new CloudError('capacity');
    const out: Json[] = [];
    for (let i = 0; i < v.length; i++) {
        const d = Object.getOwnPropertyDescriptor(v, String(i));
        if (!d || !('value' in d))
            throw new CloudError('protocol');
        out.push(visit(d.value, depth + 1));
    }
    return out;
} if (![Object.prototype, null].includes(Object.getPrototypeOf(v)))
    throw new CloudError('protocol'); const out: Record<string, Json> = Object.create(null); for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k)!;
    if (typeof k !== 'string' || !d.enumerable || !('value' in d))
        throw new CloudError('protocol');
    chars += k.length;
    if (chars > 1048576)
        throw new CloudError('capacity');
    out[k] = visit(d.value, depth + 1);
} return out; } const out = visit(input, 0); if (new TextEncoder().encode(JSON.stringify(out)).length > 1048576)
    throw new CloudError('capacity'); return out; }
export function ratePolicy(input: CloudRatePolicy): CloudRatePolicy { const v = json(input) as unknown as CloudRatePolicy; const windows = (a: readonly {
    limit: number;
    windowMs: number;
}[]) => { if (!Array.isArray(a) || a.length > 8)
    throw new CloudError('invalid-input'); return a.map(w => { if (!Number.isSafeInteger(w.limit) || w.limit < 1 || w.limit > 1000000 || !Number.isSafeInteger(w.windowMs) || w.windowMs < 100 || w.windowMs > 2678400000)
    throw new CloudError('invalid-input'); return Object.freeze({ limit: w.limit, windowMs: w.windowMs }); }); }; const app = windows(v.app); if (!app.length || v.minRequestSpacingMs !== undefined && (!Number.isSafeInteger(v.minRequestSpacingMs) || v.minRequestSpacingMs < 0 || v.minRequestSpacingMs > 86400000) || v.resetAfterHeader !== undefined && !/^(?:x-)?ratelimit-[a-z-]{1,96}$/i.test(v.resetAfterHeader))
    throw new CloudError('invalid-input'); return Object.freeze({ app: Object.freeze(app), account: Object.freeze(windows(v.account ?? [])), minRequestSpacingMs: v.minRequestSpacingMs ?? 0, ...(v.resetAfterHeader ? { resetAfterHeader: v.resetAfterHeader.toLowerCase() } : {}) }); }
