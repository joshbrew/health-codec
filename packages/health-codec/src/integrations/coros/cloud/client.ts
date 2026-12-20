import { CloudError, parseCloudJson, pkceChallenge } from '../../../cloud/helpers.js';
import { corosReadTools } from './tools.js';
import type { CorosReadArguments, CorosReadTool, CorosToolResult, CorosToolPage } from './tools.js';
export * from './tools.js';
export const corosIssuers = Object.freeze({
  global: 'https://mcp.coros.com',
  cn: 'https://mcpcn.coros.com',
  eu: 'https://mcpeu.coros.com',
  us: 'https://mcpus.coros.com',
} as const);
export type CorosRegion = keyof typeof corosIssuers;
export interface CorosRpc {
  request(
    method: 'tools/list' | 'tools/call',
    params: Readonly<Record<string, unknown>>,
    options?: { signal?: AbortSignal },
  ): Promise<unknown>;
  close?(): Promise<void>;
  readonly closed?: boolean;
}
type RequestArgs<K extends CorosReadTool> = {} extends CorosReadArguments[K]
  ? [input?: CorosReadArguments[K], options?: { signal?: AbortSignal }]
  : [input: CorosReadArguments[K], options?: { signal?: AbortSignal }];
export type CorosNativeTools = {
  readonly [K in CorosReadTool]: (...args: RequestArgs<K>) => Promise<CorosToolResult>;
};
function object(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new CloudError('protocol');
  return v as Record<string, unknown>;
}
function text(v: unknown, max = 16384): string {
  if (typeof v !== 'string' || !v.length || v.length > max || /[\x00-\x20\x7f]/.test(v))
    throw new CloudError('invalid-input');
  return v;
}
function integer(v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(v) || (v as number) < min || (v as number) > max)
    throw new CloudError('invalid-input');
  return v as number;
}
function date(v: unknown, empty = true) {
  const s = typeof v === 'number' ? String(v) : v;
  if (empty && s === '') return;
  if (typeof s !== 'string' || !/^\d{8}$/.test(s)) throw new CloudError('invalid-input');
  const iso = s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6);
  if (!Number.isFinite(Date.parse(iso)) || new Date(iso).toISOString().slice(0, 10) !== iso)
    throw new CloudError('invalid-input');
}
function argumentsFor<K extends CorosReadTool>(name: K, input: CorosReadArguments[K]) {
  const spec = corosReadTools[name],
    args = object(input);
  for (const key of spec.required) if (!Object.hasOwn(args, key)) throw new CloudError('invalid-input');
  for (const [key, value] of Object.entries(args)) {
    const p = (spec.properties as Record<string, { kind: string }>)[key];
    if (!p) throw new CloudError('invalid-input');
    if (p.kind === 'string') {
      if (typeof value !== 'string' || value.length > 4096 || /[\x00-\x1f\x7f]/.test(value))
        throw new CloudError('invalid-input');
    } else if (p.kind === 'integer') integer(value, -Number.MAX_SAFE_INTEGER);
    else if (p.kind === 'number' || p.kind === 'float' || p.kind === 'double') {
      if (typeof value !== 'number' || !Number.isFinite(value)) throw new CloudError('invalid-input');
    } else if (p.kind === 'boolean') {
      if (typeof value !== 'boolean') throw new CloudError('invalid-input');
    } else if (p.kind.endsWith('[]')) {
      if (
        !Array.isArray(value) ||
        value.length > 1024 ||
        value.some((x) => (p.kind === 'integer[]' ? !Number.isSafeInteger(x) : typeof x !== 'string'))
      )
        throw new CloudError('invalid-input');
    }
    if (/^(startDate|endDate)$/.test(key)) date(value);
    if (/^(startDay|endDay)$/.test(key) && value !== 0) date(value, false);
  }
  if (args.days !== undefined)
    integer(
      args.days,
      1,
      ['querySleepHrv', 'queryHealthCheckTimeSeries', 'queryStressTimeSeries'].includes(name) ? 7 : 3660,
    );
  if (args.limit !== undefined) integer(args.limit, 1, spec.exports ? 10 : 1000);
  if (spec.exports && args.labelId !== undefined && args.sportType === undefined)
    throw new CloudError('invalid-input');
  if (name === 'queryStressTimeSeries' && args.startDate && args.endDate) {
    const parse = (s: string) => Date.parse(s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6));
    if (Math.abs(parse(args.endDate as string) - parse(args.startDate as string)) > 6 * 86400000)
      throw new CloudError('invalid-input');
  }
  return { ...args };
}
/** Independent typed read-only COROS tool tree. An injected SDK MCP client can supply this structural RPC interface; no SDK is a required runtime dependency. */
export function createCorosClient(options: { readonly rpc: CorosRpc; readonly allowFiles?: boolean }) {
  const rpc = options.rpc,
    allowFiles = options.allowFiles === true;
  if (
    !rpc ||
    typeof rpc.request !== 'function' ||
    (options.allowFiles !== undefined && typeof options.allowFiles !== 'boolean')
  )
    throw new CloudError('invalid-input');
  let closed = false;
  async function call<K extends CorosReadTool>(name: K, ...args: RequestArgs<K>): Promise<CorosToolResult> {
    if (closed || rpc.closed) throw new CloudError('closed');
    if (!Object.hasOwn(corosReadTools, name) || (corosReadTools[name].exports && !allowFiles))
      throw new CloudError('forbidden');
    const input = argumentsFor(name, (args[0] ?? {}) as CorosReadArguments[K]),
      settings = args[1];
    if (settings?.signal?.aborted) throw new CloudError('closed');
    const result = object(await rpc.request('tools/call', { name, arguments: input }, settings));
    if (settings?.signal?.aborted || closed) throw new CloudError('closed');
    if (
      !Array.isArray(result.content) ||
      result.content.some((x) => typeof object(x).type !== 'string') ||
      (result.isError !== undefined && typeof result.isError !== 'boolean') ||
      (result.structuredContent !== undefined &&
        (!result.structuredContent ||
          typeof result.structuredContent !== 'object' ||
          Array.isArray(result.structuredContent)))
    )
      throw new CloudError('protocol');
    return result as unknown as CorosToolResult;
  }
  const tools = Object.fromEntries(
    Object.keys(corosReadTools).map((name) => [
      name,
      (...args: RequestArgs<CorosReadTool>) => call(name as CorosReadTool, ...args),
    ]),
  ) as CorosNativeTools;
  return Object.freeze({
    call,
    tools: Object.freeze(tools),
    /** One bounded native page. nextCursor is explicit; no hidden discovery loop, and discovered writes never enter the read allowlist. */
    async listTools(input: { cursor?: string; signal?: AbortSignal } = {}): Promise<CorosToolPage> {
      if (closed) throw new CloudError('closed');
      const result = object(
        await rpc.request('tools/list', input.cursor ? { cursor: text(input.cursor, 4096) } : {}, {
          signal: input.signal,
        }),
      );
      if (
        !Array.isArray(result.tools) ||
        result.tools.length > 512 ||
        (result.nextCursor !== undefined && typeof result.nextCursor !== 'string')
      )
        throw new CloudError('protocol');
      return result as unknown as CorosToolPage;
    },
    get closed() {
      return closed || rpc.closed === true;
    },
    async close() {
      if (closed) return;
      closed = true;
      await rpc.close?.();
    },
  });
}
export interface CorosHttpOptions {
  readonly region?: CorosRegion;
  readonly accessToken: string | (() => string | Promise<string>);
  readonly fetch?: typeof fetch;
  readonly timeoutMs?: number;
  readonly maxResponseBytes?: number;
  readonly signal?: AbortSignal;
  readonly allowFiles?: boolean;
}
/** Minimal Streamable HTTP request transport for this read-only integration. Supports JSON and bounded SSE POST responses; no background GET, resumption, server sampling/elicitation or automatic retries. */
export function createCorosHttpTransport(options: CorosHttpOptions): CorosRpc {
  const origin = corosIssuers[options.region ?? 'global'];
  if (!origin) throw new CloudError('invalid-input');
  const endpoint = origin + '/mcp',
    fetcher = options.fetch ?? globalThis.fetch,
    timeout = integer(options.timeoutMs ?? 30000, 1, 120000),
    limit = integer(options.maxResponseBytes ?? 4 * 1024 * 1024, 1, 32 * 1024 * 1024);
  let closed = false,
    closeStarted = false,
    busy = false,
    nextId = 1,
    session: string | undefined,
    initialized = false;
  const life = new AbortController();
  const abortLife = () => life.abort();
  options.signal?.addEventListener('abort', abortLife, { once: true });
  if (options.signal?.aborted) life.abort();
  async function responsePayload(response: Response, id: number, signal: AbortSignal) {
    const type = response.headers.get('content-type')?.split(';')[0].trim();
    if (type !== 'application/json' && type !== 'text/event-stream') throw new CloudError('protocol');
    const advertised = response.headers.get('content-length');
    if (advertised !== null && (!/^\d+$/.test(advertised) || Number(advertised) > limit))
      throw new CloudError('capacity');
    const reader = response.body?.getReader();
    if (!reader) throw new CloudError('protocol');
    let total = 0,
      buffer = '',
      dataLines: string[] = [];
    const decoder = new TextDecoder('utf-8', { fatal: true });
    const message = (value: unknown) => {
      const m = object(value);
      if (m.jsonrpc !== '2.0') throw new CloudError('protocol');
      if (m.id === id) {
        if (m.error !== undefined) throw new CloudError('provider-error');
        if (!Object.hasOwn(m, 'result')) throw new CloudError('protocol');
        return { found: true, value: m.result };
      }
      if (m.id !== undefined || typeof m.method !== 'string') throw new CloudError('protocol');
      return { found: false, value: undefined };
    };
    const line = (value: string) => {
      if (value.endsWith('\r')) value = value.slice(0, -1);
      if (!value) {
        if (!dataLines.length) return;
        const payload = dataLines.join('\n');
        dataLines = [];
        return message(parseCloudJson(payload, 'lossless-integers'));
      }
      if (value.startsWith('data:')) dataLines.push(value.slice(5).replace(/^ /, ''));
    };
    try {
      for (;;) {
        if (signal.aborted) throw new CloudError('closed');
        const part = await reader.read();
        if (part.done) break;
        if ((total += part.value.length) > limit) throw new CloudError('capacity');
        buffer += decoder.decode(part.value, { stream: true });
        if (type === 'text/event-stream') {
          let newline;
          while ((newline = buffer.indexOf('\n')) >= 0) {
            const result = line(buffer.slice(0, newline));
            buffer = buffer.slice(newline + 1);
            if (result?.found) return result.value;
          }
        }
      }
      buffer += decoder.decode();
      if (type === 'application/json') {
        const result = message(parseCloudJson(buffer, 'lossless-integers'));
        if (result.found) return result.value;
      } else {
        if (buffer) line(buffer);
        const result = line('');
        if (result?.found) return result.value;
      }
      throw new CloudError('protocol');
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
  }
  async function send(
    method: string,
    params: Readonly<Record<string, unknown>>,
    controller: AbortController,
    notification = false,
  ) {
    if (closed || controller.signal.aborted) throw new CloudError('closed');
    const token =
        typeof options.accessToken === 'function' ? await options.accessToken() : options.accessToken,
      id = nextId++;
    if (closed || controller.signal.aborted) throw new CloudError('closed');
    const headers: Record<string, string> = {
      authorization: 'Bearer ' + text(token, 32768),
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      ...(initialized ? { 'mcp-protocol-version': '2025-06-18' } : {}),
      ...(session ? { 'mcp-session-id': session } : {}),
    };
    const body = JSON.stringify({ jsonrpc: '2.0', ...(notification ? {} : { id }), method, params });
    if (new TextEncoder().encode(body).length > 65536) throw new CloudError('capacity');
    const response = await fetcher(endpoint, {
      method: 'POST',
      headers,
      body,
      signal: controller.signal,
      redirect: 'error',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
    if (!response.ok) {
      await response.body?.cancel().catch(() => {});
      throw new CloudError(
        response.status === 401
          ? 'unauthorized'
          : response.status === 403
            ? 'forbidden'
            : response.status === 429
              ? 'rate-limited'
              : 'provider-error',
      );
    }
    if (method === 'initialize') {
      const received = response.headers.get('mcp-session-id');
      if (received) session = text(received, 1024);
    }
    if (notification) {
      await response.body?.cancel().catch(() => {});
      if (response.status !== 202 && response.status !== 204) throw new CloudError('protocol');
      return undefined;
    }
    return responsePayload(response, id, controller.signal);
  }
  return Object.freeze({
    get closed() {
      return closed || life.signal.aborted;
    },
    async request(
      method: 'tools/list' | 'tools/call',
      params: Readonly<Record<string, unknown>>,
      settings: { signal?: AbortSignal } = {},
    ) {
      if (closed || life.signal.aborted) throw new CloudError('closed');
      if (busy) throw new CloudError('capacity');
      if (!['tools/list', 'tools/call'].includes(method)) throw new CloudError('forbidden');
      if (method === 'tools/call') {
        const name = params.name as CorosReadTool;
        if (
          !Object.hasOwn(corosReadTools, name) ||
          (corosReadTools[name].exports && options.allowFiles !== true)
        )
          throw new CloudError('forbidden');
        argumentsFor(name, params.arguments as CorosReadArguments[typeof name]);
      }
      busy = true;
      const controller = new AbortController(),
        abort = () => controller.abort();
      life.signal.addEventListener('abort', abort, { once: true });
      settings.signal?.addEventListener('abort', abort, { once: true });
      if (settings.signal?.aborted) controller.abort();
      const timer = setTimeout(abort, timeout);
      try {
        if (!initialized) {
          const result = object(
            await send(
              'initialize',
              {
                protocolVersion: '2025-06-18',
                capabilities: {},
                clientInfo: { name: 'health-codec', version: '0.1.0' },
              },
              controller,
            ),
          );
          if (result.protocolVersion !== '2025-06-18') throw new CloudError('protocol');
          initialized = true;
          await send('notifications/initialized', {}, controller, true);
        }
        return await send(method, params, controller);
      } catch (error) {
        const aborted = controller.signal.aborted;
        closed = true;
        life.abort();
        throw error instanceof CloudError ? error : new CloudError(aborted ? 'closed' : 'transient');
      } finally {
        clearTimeout(timer);
        life.signal.removeEventListener('abort', abort);
        settings.signal?.removeEventListener('abort', abort);
        busy = false;
      }
    },
    async close() {
      if (closeStarted) return;
      closeStarted = true;
      closed = true;
      life.abort();
      options.signal?.removeEventListener('abort', abortLife);
      // HTTP close cannot forcibly cancel remote work. A session DELETE requests cleanup of this owned MCP session only.
      if (session) {
        const controller = new AbortController(),
          timer = setTimeout(() => controller.abort(), Math.min(timeout, 5000));
        try {
          const token =
            typeof options.accessToken === 'function' ? await options.accessToken() : options.accessToken;
          const r = await fetcher(endpoint, {
            method: 'DELETE',
            headers: {
              authorization: 'Bearer ' + text(token, 32768),
              'mcp-session-id': session,
              'mcp-protocol-version': '2025-06-18',
            },
            signal: controller.signal,
            redirect: 'error',
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
          });
          await r.body?.cancel().catch(() => {});
          if (!r.ok && r.status !== 404 && r.status !== 405) throw new CloudError('provider-error');
        } finally {
          clearTimeout(timer);
        }
      }
    },
  });
}
export function createCorosHttpClient(options: CorosHttpOptions & { readonly allowFiles?: boolean }) {
  return createCorosClient({ rpc: createCorosHttpTransport(options), allowFiles: options.allowFiles });
}
export interface CorosOAuthToken {
  readonly accessToken: string;
  readonly refreshToken?: string;
  readonly tokenType: 'Bearer';
  readonly expiresInSeconds: number;
  readonly scope: readonly string[];
}
/** Official public-client registration + S256 code/refresh flow. No password flow, browser automation, disk cache or implicit registration. Host owns state, callback and token storage. */
export function createCorosOAuth(options: {
  readonly region?: CorosRegion;
  readonly fetch?: typeof fetch;
  readonly timeoutMs?: number;
  readonly maxResponseBytes?: number;
}) {
  const issuer = corosIssuers[options.region ?? 'global'];
  if (!issuer) throw new CloudError('invalid-input');
  const fetcher = options.fetch ?? globalThis.fetch,
    timeout = integer(options.timeoutMs ?? 30000, 1, 120000),
    max = integer(options.maxResponseBytes ?? 65536, 1, 1048576),
    scopes = ['openid', 'offline_access', 'mcp.tools'];
  function redirect(value: string) {
    const u = new URL(value);
    if (
      u.username ||
      u.password ||
      u.hash ||
      (u.protocol !== 'https:' && !(u.protocol === 'http:' && ['127.0.0.1', '[::1]'].includes(u.hostname)))
    )
      throw new CloudError('invalid-input');
    return u.href;
  }
  async function post(path: string, body: string, json = false) {
    const controller = new AbortController(),
      timer = setTimeout(() => controller.abort(), timeout);
    try {
      const r = await fetcher(issuer + path, {
        method: 'POST',
        headers: {
          'content-type': json ? 'application/json' : 'application/x-www-form-urlencoded',
          accept: 'application/json',
        },
        body,
        redirect: 'error',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
      });
      if (!r.ok) {
        await r.body?.cancel().catch(() => {});
        throw new CloudError(r.status === 401 ? 'reauthorization-required' : 'provider-error');
      }
      const reader = r.body?.getReader();
      if (!reader) throw new CloudError('protocol');
      let size = 0,
        s = '';
      const decoder = new TextDecoder('utf-8', { fatal: true });
      try {
        for (;;) {
          const p = await reader.read();
          if (p.done) break;
          if ((size += p.value.length) > max) throw new CloudError('capacity');
          s += decoder.decode(p.value, { stream: true });
        }
        s += decoder.decode();
        return object(parseCloudJson(s));
      } finally {
        await reader.cancel().catch(() => {});
        reader.releaseLock();
      }
    } finally {
      clearTimeout(timer);
    }
  }
  function tokens(raw: Record<string, unknown>, oldRefresh?: string): CorosOAuthToken {
    if (raw.error) throw new CloudError('reauthorization-required');
    if (typeof raw.token_type !== 'string' || raw.token_type.toLowerCase() !== 'bearer')
      throw new CloudError('protocol');
    const scope = typeof raw.scope === 'string' ? raw.scope.split(/\s+/).filter(Boolean) : [...scopes];
    if (scope.some((s) => !scopes.includes(s)) || !scope.includes('mcp.tools'))
      throw new CloudError('forbidden');
    return {
      accessToken: text(raw.access_token, 32768),
      ...(raw.refresh_token !== undefined
        ? { refreshToken: text(raw.refresh_token, 32768) }
        : oldRefresh
          ? { refreshToken: oldRefresh }
          : {}),
      tokenType: 'Bearer',
      expiresInSeconds: integer(raw.expires_in, 1),
      scope,
    };
  }
  return Object.freeze({
    async register(input: { clientName: string; redirectUri: string }) {
      if (
        typeof input.clientName !== 'string' ||
        !input.clientName.trim() ||
        input.clientName.length > 128 ||
        /[\x00-\x1f]/.test(input.clientName)
      )
        throw new CloudError('invalid-input');
      const raw = await post(
        '/connect/register',
        JSON.stringify({
          client_name: input.clientName,
          redirect_uris: [redirect(input.redirectUri)],
          grant_types: ['authorization_code', 'refresh_token'],
          response_types: ['code'],
          scope: scopes.join(' '),
          token_endpoint_auth_method: 'none',
        }),
        true,
      );
      return { clientId: text(raw.client_id, 1024) };
    },
    async authorizationUrl(input: {
      clientId: string;
      redirectUri: string;
      state: string;
      verifier: string;
    }) {
      if (!/^[A-Za-z0-9._~-]{43,128}$/.test(input.verifier)) throw new CloudError('invalid-input');
      return (
        issuer +
        '/oauth2/authorize?' +
        new URLSearchParams({
          response_type: 'code',
          client_id: text(input.clientId, 1024),
          redirect_uri: redirect(input.redirectUri),
          scope: scopes.join(' '),
          state: text(input.state, 256),
          code_challenge: await pkceChallenge(input.verifier),
          code_challenge_method: 'S256',
          resource: issuer + '/mcp',
        })
      );
    },
    async exchange(input: { clientId: string; code: string; redirectUri: string; verifier: string }) {
      if (!/^[A-Za-z0-9._~-]{43,128}$/.test(input.verifier)) throw new CloudError('invalid-input');
      return tokens(
        await post(
          '/oauth2/token',
          new URLSearchParams({
            grant_type: 'authorization_code',
            client_id: text(input.clientId, 1024),
            code: text(input.code, 4096),
            redirect_uri: redirect(input.redirectUri),
            code_verifier: input.verifier,
          }).toString(),
        ),
      );
    },
    async refresh(input: { clientId: string; refreshToken: string }) {
      return tokens(
        await post(
          '/oauth2/token',
          new URLSearchParams({
            grant_type: 'refresh_token',
            client_id: text(input.clientId, 1024),
            refresh_token: text(input.refreshToken, 32768),
          }).toString(),
        ),
        input.refreshToken,
      );
    },
  });
}
