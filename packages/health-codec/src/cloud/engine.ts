import type { CloudAccount, CloudContext, CloudCredential, CloudEngineOptions, CloudJob, CloudMetric, CloudProvider, CloudStore, CloudStoreOperations, CloudTarget, CloudWebhook, CloudRequest, Json } from './types.js';
import { CloudError, abortable, allowedUrl, credential, id, integer, json, oauthAuthorization, page, parseCloudJson, randomToken, ratePolicy, retryAfterMs, scopes, target, text, time } from './helpers.js';

interface Budget { count: number }
export class CloudEngine {
  private readonly providers = new Map<string, CloudProvider>();
  private readonly store: CloudStore;
  private readonly clock: () => number;
  private readonly random: () => number;
  private readonly fetcher: typeof fetch;
  private readonly maxConcurrency: number;
  private readonly timeout: number;
  private readonly maxRequests: number;
  private readonly maxRecords: number;
  private readonly maxBytes: number;
  private readonly controllers = new Set<AbortController>();
  private readonly tasks = new Set<Promise<unknown>>();
  private closed = false;
  private scheduled = false;
  private running = false;
  private timer?: ReturnType<typeof setTimeout>;
  constructor(private readonly options: CloudEngineOptions) {
    if (!options || typeof options.authorize !== 'function' || !options.store || !Array.isArray(options.providers) || !options.providers.length || options.providers.length > 128) throw new CloudError('invalid-input');
    this.store = options.store; this.clock = options.clock ?? Date.now; this.random = options.random ?? Math.random; this.fetcher = options.fetch ?? globalThis.fetch;
    if (typeof this.fetcher !== 'function') throw new CloudError('invalid-input');
    this.maxConcurrency = integer(options.maxConcurrency ?? 4, 1, 32); this.timeout = integer(options.jobTimeoutMs ?? 30000, 10, 300000);
    this.maxRequests = integer(options.maxRequestsPerJob ?? 8, 1, 64); this.maxRecords = integer(options.maxRecordsPerPage ?? 1000, 1, 10000); this.maxBytes = integer(options.maxResponseBytes ?? 1048576, 1024, 4194304);
    for (const provider of options.providers as readonly CloudProvider[]) {
      id(provider.id); if (!['sandbox', 'production'].includes(provider.environment) || this.providers.has(provider.id) || !Array.isArray(provider.origins) || !provider.origins.length || provider.origins.length > 16 || typeof provider.verify !== 'function' || typeof provider.fetchPage !== 'function') throw new CloudError('invalid-input');
      const origins = Object.freeze(provider.origins.map(origin => { const url = allowedUrl(origin, provider.allowHttpLoopback); if (url.href !== `${url.origin}/`) throw new CloudError('invalid-input'); return url.origin; }));
      if (!Array.isArray(provider.authKinds) || !provider.authKinds.length || provider.authKinds.some(kind => !['oauth2', 'api-key', 'organization-key', 'personal-token'].includes(kind))) throw new CloudError('invalid-input');
      if (provider.refreshWithoutToken !== undefined && (typeof provider.refreshWithoutToken !== 'boolean' || provider.refreshWithoutToken && (!provider.refresh || !provider.authKinds.includes('oauth2')))) throw new CloudError('invalid-input');
      const metrics: Record<string, CloudMetric> = Object.create(null);
      if (!provider.metrics || Object.keys(provider.metrics).length > 128 || !Object.keys(provider.metrics).length) throw new CloudError('invalid-input');
      for (const [metric, definition] of Object.entries(provider.metrics)) {
        if (definition.objectReconciliation !== undefined && typeof definition.objectReconciliation !== 'boolean') throw new CloudError('invalid-input');
        metrics[id(metric)] = Object.freeze({ scopes: scopes(definition.scopes), ...(definition.anyScopes ? { anyScopes: scopes(definition.anyScopes) } : {}), minIntervalMs: integer(definition.minIntervalMs, 1000, 31536000000), ...(definition.objectReconciliation === undefined ? {} : { objectReconciliation: definition.objectReconciliation }) });
      }
      this.providers.set(provider.id, Object.freeze({ ...provider, origins, metrics: Object.freeze(metrics), authKinds: Object.freeze([...provider.authKinds]), rate: ratePolicy(provider.rate), maxConcurrency: integer(provider.maxConcurrency ?? 2, 1, 32), ...(provider.oauth ? { oauth: Object.freeze({ ...provider.oauth, scopes: scopes(provider.oauth.scopes), ...(provider.oauth.authorizationParameters ? { authorizationParameters: Object.freeze({ ...provider.oauth.authorizationParameters }) } : {}), ...(typeof provider.oauth.pkce === 'object' ? { pkce: Object.freeze({ ...provider.oauth.pkce }) } : {}) }) } : {}) }));
    }
  }
  /** Declared transport capabilities, not a claim that any real provider/data type has been implemented. */
  describeProvider(providerId: string) {
    const provider = this.provider(providerId);
    return structuredClone({ id: provider.id, environment: provider.environment, authKinds: provider.authKinds, metrics: provider.metrics, oauth: Boolean(provider.oauth && provider.exchangeCode), refresh: Boolean(provider.refresh), webhook: Boolean(provider.verifyWebhook), rate: provider.rate });
  }
  private now() { return time(this.clock()); }
  private open() { if (this.closed) throw new CloudError('closed'); }
  private provider(name: string) { const value = this.providers.get(id(name)); if (!value) throw new CloudError('invalid-input'); return value; }
  private event(type: string, accountId?: string, providerId?: string, code?: string, upstreamStatus?: number, metric?: string) { try { this.options.onEvent?.({ type, accountId, providerId, code, ...(upstreamStatus === undefined ? {} : { upstreamStatus }), ...(metric === undefined ? {} : { metric }) }); } catch { /* No observer can interrupt durable work. */ } }
  private async call<K extends keyof CloudStoreOperations>(operation: K, input: CloudStoreOperations[K]['input']): Promise<CloudStoreOperations[K]['output']> {
    try { return await this.store.invoke(operation, input); } catch (error) { throw error instanceof CloudError ? error : new CloudError('store'); }
  }
  private async authorize(action: Parameters<CloudEngineOptions['authorize']>[0]['action'], binding: CloudTarget | CloudAccount, principalId?: string, metric?: string) {
    this.open();
    try { await this.options.authorize({ action, principalId: principalId === undefined ? undefined : id(principalId), target: structuredClone(binding), metric }); }
    catch { throw new CloudError('forbidden'); }
    this.open();
  }
  private async account(accountId: string) { const account = await this.call('getAccount', { id: id(accountId) }); if (!account) throw new CloudError('invalid-input'); return account; }
  private metric(account: CloudAccount, metric: string) {
    const provider = this.provider(account.providerId), definition = provider.metrics[id(metric)];
    if (account.environment !== provider.environment || account.status !== 'active' || !definition || !this.granted(definition, account.scopes)) throw new CloudError('forbidden');
    return definition;
  }
  private granted(metric: CloudMetric, scopes: readonly string[]) { return metric.scopes.every(scope => scopes.includes(scope)) && (!metric.anyScopes?.length || metric.anyScopes.some(scope => scopes.includes(scope))); }
  private async bounded<T>(work: (signal: AbortSignal) => Promise<T>): Promise<T> {
    this.open(); const controller = new AbortController(); this.controllers.add(controller); let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; controller.abort(); }, this.timeout);
    try { return await abortable(Promise.resolve().then(() => work(controller.signal)), controller.signal); }
    catch (error) { throw timedOut ? new CloudError('deadline') : error instanceof CloudError ? error : new CloudError('provider-error'); }
    finally { clearTimeout(timer); this.controllers.delete(controller); }
  }
  private context(provider: CloudProvider, binding: CloudTarget, credentials: CloudCredential, signal: AbortSignal, budget: Budget, job?: CloudJob): CloudContext {
    return Object.freeze({ target: Object.freeze({ ...binding }), credential: credentials, signal, nowMs: this.now(), ...(job?.notification ? { notification: Object.freeze({ ...job.notification }) } : {}), deferRequestsUntil: async (untilMs: number) => {
      this.open(); if (signal.aborted) throw new CloudError('closed');
      integer(untilMs, this.now(), this.now() + 31536000000);
      await this.call('deferProvider', { providerId: provider.id, untilMs });
    }, request: async (input: CloudRequest) => {
      this.open(); if (signal.aborted) throw new CloudError('closed');
      if (++budget.count > this.maxRequests) throw new CloudError('capacity');
      if (input.numericMode !== undefined && !['json', 'lossless-integers'].includes(input.numericMode)) throw new CloudError('invalid-input');
      if (input.responseFormat !== undefined && !['json', 'text'].includes(input.responseFormat)) throw new CloudError('invalid-input');
      if (input.allowEmptyResponse !== undefined && typeof input.allowEmptyResponse !== 'boolean') throw new CloudError('invalid-input');
      const url = allowedUrl(input.url, provider.allowHttpLoopback);
      if (!provider.origins.includes(url.origin) || !['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(input.method ?? 'GET')) throw new CloudError('forbidden');
      if (input.body !== undefined && (typeof input.body !== 'string' || new TextEncoder().encode(input.body).length > 65536)) throw new CloudError('invalid-input');
      const headers = new Headers({ accept: 'application/json' });
      const entries = Object.entries(input.headers ?? {}); if (entries.length > 32) throw new CloudError('invalid-input');
      for (const [key, value] of entries) {
        if (/^(cookie|host|connection|proxy-authorization|proxy-connection|set-cookie)$/i.test(key) || key.length > 128 || typeof value !== 'string' || value.length > 32768) throw new CloudError('invalid-input');
        headers.set(key, value);
      }
      let waited = 0;
      for (;;) {
        const notBefore = await this.call('reserve', { providerId: provider.id, accountId: binding.id, generation: job?.account.generation, leaseId: job?.leaseId, nowMs: this.now(), rate: provider.rate });
        if (notBefore === null) break;
        const delay = notBefore - this.now(), spacing = provider.rate.minRequestSpacingMs ?? 0;
        // Keep a short multi-request operation moving without turning long quota delays into busy waits.
        if (delay <= 0 || !spacing || delay > spacing || waited + delay > 2000) throw new CloudError('rate-limited', notBefore);
        waited += delay;
        await new Promise<void>((resolve, reject) => {
          const abort = () => { clearTimeout(timer); signal.removeEventListener('abort', abort); reject(new CloudError('closed')); };
          const timer = setTimeout(() => { signal.removeEventListener('abort', abort); resolve(); }, delay);
          if (signal.aborted) abort(); else signal.addEventListener('abort', abort, { once: true });
        });
      }
      this.open(); if (signal.aborted) throw new CloudError('closed');
      const response = await abortable(this.fetcher(url.href, { method: input.method ?? 'GET', headers, body: input.body, signal, redirect: 'error', credentials: 'omit', cache: 'no-store' }), signal);
      let retryAt = retryAfterMs(response.headers.get('retry-after'), this.now());
      if (response.status === 429 && provider.rate.resetAfterHeader) {
        const reset = response.headers.get(provider.rate.resetAfterHeader);
        if (provider.rate.resetAfterHeaderFormat === 'polar-pairs') {
          const pair = (value: string | null) => value && /^\d{1,8}\s*,\s*\d{1,8}$/.test(value) ? value.split(',').map(Number) : undefined;
          const resets = pair(reset), usage = pair(response.headers.get('ratelimit-usage')), limits = pair(response.headers.get('ratelimit-limit'));
          if (resets && resets.every(n => n <= 31536000)) {
            const exhausted = usage && limits ? resets.filter((_,i) => usage[i] >= limits[i]) : [];
            retryAt = Math.max(retryAt ?? 0, this.now() + Math.max(...(exhausted.length ? exhausted : resets)) * 1000);
          }
        } else if (reset && /^\d{1,8}$/.test(reset) && Number(reset) <= 31536000) retryAt = Math.max(retryAt ?? 0, this.now() + Number(reset) * 1000);
      }
      if (response.status === 429 || response.status === 503 && retryAt !== undefined) {
        const untilMs = retryAt ?? this.now() + 60000;
        await response.body?.cancel().catch(() => {});
        await this.call('deferProvider', { providerId: provider.id, untilMs }); throw new CloudError('rate-limited', untilMs, response.status);
      }
      if (!response.ok) {
        await response.body?.cancel().catch(() => {});
        throw new CloudError(response.status === 401 ? 'unauthorized' : response.status === 403 ? 'forbidden' : response.status >= 500 ? 'transient' : 'provider-error', undefined, response.status);
      }
      const advertised = response.headers.get('content-length');
      if (advertised !== null && (!/^\d+$/.test(advertised) || Number(advertised) > this.maxBytes)) { await response.body?.cancel().catch(() => {}); throw new CloudError('protocol'); }
      const chunks: Uint8Array[] = []; let length = 0;
      if (response.body) {
        const reader = response.body.getReader();
        try {
          for (;;) { const part = await abortable(reader.read(), signal); if (part.done) break; length += part.value.length; if (length > this.maxBytes) throw new CloudError('protocol'); chunks.push(part.value); }
        } catch (error) { await reader.cancel().catch(() => {}); throw error; }
        finally { reader.releaseLock(); }
      }
      const bytes = new Uint8Array(length); let offset = 0; for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
      let data: Json; try { const decoded = new TextDecoder('utf-8', { fatal: true }).decode(bytes); data = input.responseFormat === 'text' ? decoded : length === 0 && (response.status === 204 || input.allowEmptyResponse) ? null : json(parseCloudJson(decoded, input.numericMode), this.maxBytes); } catch { throw new CloudError('protocol'); }
      const responseHeaders: Record<string, string> = Object.create(null);
      response.headers.forEach((value, key) => { if (key === 'link') { if (value.length > 16384) throw new CloudError('protocol'); responseHeaders[key] = value; } else if (key === 'nsp_status') { if (value.length > 32) throw new CloudError('protocol'); responseHeaders[key] = value; } else if (/^(retry-after|content-type|[a-z-]*ratelimit[a-z-]*)$/.test(key) && value.length <= 4096) responseHeaders[key] = value; });
      return { data, headers: Object.freeze(responseHeaders) };
    } });
  }
  async link(input: { readonly principalId: string; readonly target: CloudTarget; readonly credential: CloudCredential; readonly replaceGeneration?: string }): Promise<CloudAccount> {
    const binding = target(input.target), principalId = id(input.principalId), provider = this.provider(binding.providerId), credentials = credential(input.credential);
    if (binding.environment !== provider.environment) throw new CloudError('forbidden');
    await this.authorize('link', binding, principalId);
    if (!provider.authKinds.includes(credentials.kind) || credentials.kind === 'organization-key' && !binding.providerUserId) throw new CloudError('invalid-input');
    return this.bounded(async signal => {
      const verified = await abortable(provider.verify(this.context(provider, binding, credentials, signal, { count: 0 })), signal);
      const providerUserId = text(verified.providerUserId, 512), granted = scopes(verified.scopes);
      if (binding.providerUserId !== undefined && binding.providerUserId !== providerUserId || granted.some(scope => !credentials.scopes.includes(scope))) throw new CloudError('forbidden');
      const account: CloudAccount = { ...binding, providerUserId, generation: randomToken(), scopes: granted, status: 'active', createdAtMs: this.now(), refreshPending: false, verificationPending: false };
      await this.authorize('link', account, principalId); if (signal.aborted) throw new CloudError('closed');
      await this.call('createAccount', { account, credential: { ...credentials, scopes: granted }, ...(input.replaceGeneration === undefined ? {} : { replaceGeneration: text(input.replaceGeneration, 128) }) }); this.event('linked', account.id, provider.id); return structuredClone(account);
    });
  }
  async beginAuthorization(input: { readonly principalId: string; readonly target: CloudTarget; readonly replaceGeneration?: string }): Promise<{ authorizationUrl: string }> {
    const binding = target(input.target), provider = this.provider(binding.providerId); await this.authorize('link', binding, input.principalId);
    if (binding.environment !== provider.environment) throw new CloudError('forbidden');
    if (!provider.oauth || !provider.exchangeCode || !provider.authKinds.includes('oauth2')) throw new CloudError('invalid-input');
    const flow = await oauthAuthorization(provider.oauth, binding, input.principalId, this.now(), Boolean(provider.allowHttpLoopback));
    if (input.replaceGeneration !== undefined) flow.transaction = { ...flow.transaction, replaceGeneration: text(input.replaceGeneration, 128) };
    this.open(); await this.call('putOAuth', { transaction: flow.transaction, nowMs: this.now() }); return { authorizationUrl: flow.url };
  }
  async completeAuthorization(input: { readonly principalId: string; readonly providerId: string; readonly state: string; readonly code: string }): Promise<CloudAccount> {
    this.open(); const principalId = id(input.principalId), provider = this.provider(input.providerId); text(input.state, 128); text(input.code, 4096);
    if (!provider.exchangeCode || !provider.oauth) throw new CloudError('invalid-input');
    const transaction = await this.call('takeOAuth', { state: input.state, providerId: provider.id, principalId, nowMs: this.now() });
    if (!transaction || transaction.clientId !== provider.oauth.clientId || transaction.redirectUri !== allowedUrl(provider.oauth.redirectUri, true).href) throw new CloudError('forbidden');
    await this.authorize('link', transaction.target, principalId);
    const credentials = await this.bounded(async signal => {
      const context = this.context(provider, transaction.target, { kind: 'oauth2', accessToken: 'pending-code-exchange', scopes: transaction.scopes }, signal, { count: 0 });
      const { credential: _, ...publicContext } = context;
      const result = credential(await abortable(provider.exchangeCode!({ ...publicContext, code: input.code, verifier: transaction.verifier, redirectUri: transaction.redirectUri, requestedScopes: transaction.scopes }), signal));
      if (result.kind !== 'oauth2' || result.scopes.some(scope => !transaction.scopes.includes(scope))) throw new CloudError('forbidden'); return result;
    });
    return this.link({ principalId, target: transaction.target, credential: credentials, replaceGeneration: transaction.replaceGeneration });
  }
  async enqueue(input: { readonly principalId: string; readonly accountId: string; readonly metric: string }): Promise<void> { await this.queue(input); }
  /** Re-read one resource through an opted-in provider. No caller payload, upstream event time or deletion claim is accepted. */
  async enqueueObject(input: { readonly principalId: string; readonly accountId: string; readonly metric: string; readonly objectId: string }): Promise<void> {
    const account = await this.account(input.accountId), metric = id(input.metric), definition = this.metric(account, metric);
    if (!definition.objectReconciliation) throw new CloudError('forbidden');
    await this.authorize('enqueue', account, input.principalId, metric);
    await this.call('enqueueObject', { accountId: account.id, generation: account.generation, metric, objectId: text(input.objectId, 512), nowMs: this.now(), minIntervalMs: definition.minIntervalMs }); this.wake();
  }
  async schedule(input: { readonly principalId: string; readonly accountId: string; readonly metric: string; readonly everyMs: number | null }): Promise<void> { await this.queue(input, input.everyMs); }
  private async queue(input: { principalId: string; accountId: string; metric: string }, everyMs?: number | null) {
    const account = await this.account(input.accountId), metric = id(input.metric), definition = this.metric(account, metric);
    await this.authorize(everyMs === undefined ? 'enqueue' : 'schedule', account, input.principalId, metric);
    if (everyMs !== undefined && everyMs !== null) integer(everyMs, definition.minIntervalMs, 31536000000);
    await this.call('enqueue', { accountId: account.id, generation: account.generation, metric, nowMs: this.now(), minIntervalMs: definition.minIntervalMs, ...(everyMs === undefined ? {} : { intervalMs: everyMs }) }); this.wake();
  }
  async ingestWebhook(providerId: string, input: CloudWebhook): Promise<{ duplicate: boolean; queued: number }> {
    this.open(); const provider = this.provider(providerId);
    if (!provider.verifyWebhook || !(input.body instanceof Uint8Array) || input.body.length > 65536 || Object.keys(input.headers).length > 64) throw new CloudError('invalid-input');
    const headers: Record<string, string> = Object.create(null);
    for (const [key, value] of Object.entries(input.headers)) { text(key, 128); if (typeof value !== 'string' || value.length > 4096) throw new CloudError('invalid-input'); headers[key.toLowerCase()] = value; }
    return this.bounded(async signal => {
      const verified = await abortable(provider.verifyWebhook!({ headers: Object.freeze(headers), body: new Uint8Array(input.body), nowMs: this.now(), signal }), signal);
      if (!Array.isArray(verified.metrics) || verified.metrics.length > 128) throw new CloudError('protocol');
      if (verified.records !== undefined && (!Array.isArray(verified.records) || verified.records.length > 100)) throw new CloudError('protocol');
      const records = (verified.records ?? []).map(item => ({ metric: id(item.metric), record: page({ records: [item.record], cursor: null, hasMore: false }, 1, 65536).records[0] }));
      if (verified.objects !== undefined && (!Array.isArray(verified.objects) || verified.objects.length > 100)) throw new CloudError('protocol');
      const objects = (verified.objects ?? []).map(item => {
        const n = item.notification;
        if (!n || typeof n.deleted !== 'boolean') throw new CloudError('protocol');
        return { metric: id(item.metric), notification: { objectId: text(n.objectId, 512), eventTimeMs: time(n.eventTimeMs), deleted: n.deleted } };
      });
      if (new Set(objects.map(item => JSON.stringify([item.metric, item.notification.objectId]))).size !== objects.length) throw new CloudError('protocol');
      if (new Set(records.map(item => JSON.stringify([item.metric, item.record.id]))).size !== records.length) throw new CloudError('protocol');
      const event = { id: text(verified.id, 512), providerUserId: text(verified.providerUserId, 512), metrics: [...new Set(verified.metrics.map(id))], records, objects };
      if (!event.metrics.length && !records.length && !objects.length || [...event.metrics, ...records.map(item => item.metric), ...objects.map(item => item.metric)].some(metric => !provider.metrics[metric])) throw new CloudError('protocol');
      json({ records, objects }, 65536);
      const candidates = await this.call('webhookAccounts', { providerId, providerUserId: event.providerUserId });
      const authorized: { accountId: string; generation: string; metrics: string[] }[] = [];
      for (const account of candidates) {
        const metrics: string[] = [];
        for (const metric of new Set([...event.metrics, ...records.map(item => item.metric), ...objects.map(item => item.metric)])) {
          if (signal.aborted) throw new CloudError('closed');
          if (!this.granted(provider.metrics[metric], account.scopes)) continue;
          try { await abortable(this.authorize('sync', account, undefined, metric), signal); metrics.push(metric); }
          catch (error) { if (!(error instanceof CloudError) || error.code !== 'forbidden') throw error; }
        }
        authorized.push({ accountId: account.id, generation: account.generation, metrics });
      }
      if (signal.aborted) throw new CloudError('closed');
      const result = await this.call('webhook', { providerId, event, nowMs: this.now(), metrics: provider.metrics, authorized }); this.wake(); return result;
    });
  }
  private async refresh(provider: CloudProvider, job: CloudJob, old: CloudCredential, signal: AbortSignal, budget: Budget): Promise<CloudCredential> {
    if (old.kind !== 'oauth2' || !old.refreshToken && provider.refreshWithoutToken !== true || !provider.refresh || job.account.refreshPending) throw new CloudError('reauthorization-required');
    await this.call('markRefreshing', { job, nowMs: this.now() });
    let next: CloudCredential;
    try {
      const refreshed = await abortable(provider.refresh(this.context(provider, job.account, old, signal, budget, job)), signal);
      // OAuth may omit refresh_token when the existing token remains valid.
      next = credential({ ...refreshed, refreshToken: refreshed.refreshToken ?? old.refreshToken });
    }
    catch (error) {
      if (error instanceof CloudError && error.code === 'rate-limited') { await this.call('cancelRefresh', { job, nowMs: this.now() }); throw error; }
      throw new CloudError('reauthorization-required');
    }
    if (next.kind !== old.kind || next.scopes.some(scope => !job.account.scopes.includes(scope)) || signal.aborted) throw new CloudError('reauthorization-required');
    // Persist rotated credentials BEFORE another network call; verification resumes durably if throttled.
    await this.call('replaceCredential', { job, credential: next, nowMs: this.now() });
    return this.verifyCredential(provider, job, next, signal, budget);
  }
  private async verifyCredential(provider: CloudProvider, job: CloudJob, credentials: CloudCredential, signal: AbortSignal, budget: Budget): Promise<CloudCredential> {
    const verified = await abortable(provider.verify(this.context(provider, job.account, credentials, signal, budget, job)), signal);
    if (verified.providerUserId !== job.account.providerUserId || scopes(verified.scopes).some(scope => !credentials.scopes.includes(scope))) throw new CloudError('reauthorization-required');
    const saved = credential({ ...credentials, scopes: verified.scopes });
    if (signal.aborted) throw new CloudError('closed');
    await this.call('confirmCredential', { job, scopes: saved.scopes, nowMs: this.now() }); return saved;
  }
  private async execute(job: CloudJob): Promise<{ accountId: string; metric: string; code: string }> {
    const provider = this.provider(job.account.providerId);
    try {
      await this.bounded(async signal => {
        await this.authorize('sync', job.account, undefined, job.metric); this.metric(job.account, job.metric);
        let credentials = await this.call('getCredential', { id: job.account.id, generation: job.account.generation });
        if (!credentials || job.account.refreshPending) throw new CloudError('reauthorization-required'); credentials = credential(credentials);
        const budget = { count: 0 }; let refreshed = false;
        if (job.account.verificationPending) credentials = await this.verifyCredential(provider, job, credentials, signal, budget);
        if (credentials.expiresAtMs !== undefined && credentials.expiresAtMs <= this.now() + 30000) { credentials = await this.refresh(provider, job, credentials, signal, budget); refreshed = true; }
        if (!this.granted(provider.metrics[job.metric], credentials.scopes)) throw new CloudError('forbidden');
        let result;
        try { result = await abortable(provider.fetchPage({ ...this.context(provider, job.account, credentials, signal, budget, job), metric: job.metric, cursor: job.cursor }), signal); }
        catch (error) {
          if (!(error instanceof CloudError) || error.code !== 'unauthorized' || refreshed) throw error;
          credentials = await this.refresh(provider, job, credentials, signal, budget);
          if (!this.granted(provider.metrics[job.metric], credentials.scopes)) throw new CloudError('forbidden');
          result = await abortable(provider.fetchPage({ ...this.context(provider, job.account, credentials, signal, budget, job), metric: job.metric, cursor: job.cursor }), signal);
        }
        const output = page(result, this.maxRecords, this.maxBytes);
        if (job.notification && (output.hasMore || output.records.length !== 1 || output.records[0].id !== job.notification.objectId || JSON.stringify(output.cursor) !== JSON.stringify(job.cursor))) throw new CloudError('protocol');
        if (output.hasMore && JSON.stringify(output.cursor) === JSON.stringify(job.cursor)) throw new CloudError('protocol');
        const current = await this.account(job.account.id); this.metric(current, job.metric);
        if (current.generation !== job.account.generation) throw new CloudError('stale');
        await this.authorize('sync', current, undefined, job.metric); if (signal.aborted) throw new CloudError('closed');
        await this.call('commitPage', { job, page: output, nowMs: this.now(), minIntervalMs: provider.metrics[job.metric].minIntervalMs });
      });
      this.event('synced', job.account.id, provider.id, undefined, undefined, job.metric); return { accountId: job.account.id, metric: job.metric, code: 'ok' };
    } catch (error) {
      const failure = error instanceof CloudError ? new CloudError(error.code, error.retryAtMs, error.upstreamStatus) : new CloudError('provider-error');
      const reauth = failure.code === 'reauthorization-required' || failure.code === 'unauthorized';
      const blocked = ['forbidden', 'protocol', 'invalid-input', 'provider-error', 'capacity'].includes(failure.code) || job.attempts >= 7 && failure.code !== 'rate-limited';
      const jitter = this.random(); if (!Number.isFinite(jitter) || jitter < 0 || jitter >= 1) throw new CloudError('invalid-input');
      const now = this.now(), backoff = Math.min(3600000, 1000 * 2 ** Math.min(job.attempts, 12)) * (1 + jitter * .25);
      try { await this.call('failJob', { job, nowMs: now, dueAtMs: Math.max(now + Math.ceil(backoff), failure.retryAtMs ?? 0), code: failure.code, state: reauth ? 'reauthorization-required' : blocked ? 'blocked' : 'retry' }); }
      catch { this.event('store-error', job.account.id, provider.id, 'store', undefined, job.metric); }
      this.event('sync-failed', job.account.id, provider.id, failure.code, failure.upstreamStatus, job.metric); return { accountId: job.account.id, metric: job.metric, code: failure.code };
    }
  }
  async runDue(options: { readonly maxJobs?: number } = {}): Promise<readonly { accountId: string; metric: string; code: string }[]> {
    this.open(); if (this.running) throw new CloudError('capacity');
    const maxJobs = integer(options.maxJobs ?? 32, 1, 256), results: { accountId: string; metric: string; code: string }[] = []; this.running = true;
    let submitted = 0;
    const work = async () => {
      while (!this.closed && submitted++ < maxJobs) {
        const now = this.now(), job = await this.call('claim', { nowMs: now, leaseId: randomToken(), leaseUntilMs: now + this.timeout + 1000, maxConcurrency: this.maxConcurrency, providers: [...this.providers.values()].map(provider => ({ providerId: provider.id, maxConcurrency: provider.maxConcurrency! })) });
        if (!job) return;
        results.push(await this.execute(job));
      }
    };
    const task = Promise.all(Array.from({ length: Math.min(maxJobs, this.maxConcurrency) }, work)); this.tasks.add(task);
    try { await task; return results; } finally { this.tasks.delete(task); this.running = false; }
  }
  /** Explicitly starts one scheduler timer for all accounts; constructing/importing the API starts nothing. */
  start(): void { this.open(); if (this.scheduled) return; this.scheduled = true; this.wake(); }
  private wake() {
    if (!this.scheduled || this.closed) return;
    clearTimeout(this.timer); this.timer = setTimeout(() => { void this.tick(); }, 0);
  }
  private async tick() {
    if (this.closed || !this.scheduled) return;
    try { if (!this.running) await this.runDue(); }
    catch { this.event('scheduler-error', undefined, undefined, 'store'); }
    if (this.closed || !this.scheduled) return;
    try {
      const now = this.now(), next = await this.call('nextDue', { nowMs: now, providers: [...this.providers.keys()] });
      if (this.closed) return;
      clearTimeout(this.timer); this.timer = setTimeout(() => { void this.tick(); }, Math.min(30000, Math.max(250, (next ?? now + 30000) - now)));
    } catch { if (!this.closed && this.scheduled) this.timer = setTimeout(() => { void this.tick(); }, 30000); }
  }
  async read(input: { readonly principalId: string; readonly accountId: string; readonly metric: string; readonly after?: number; readonly limit?: number }) {
    const account = await this.account(input.accountId); id(input.metric); await this.authorize('read', account, input.principalId, input.metric);
    return this.call('read', { accountId: account.id, metric: input.metric, after: integer(input.after ?? 0, 0, Number.MAX_SAFE_INTEGER), limit: integer(input.limit ?? 100, 1, 1000) });
  }
  async status(input: { readonly principalId: string; readonly accountId: string }) {
    const account = await this.account(input.accountId); await this.authorize('read', account, input.principalId);
    return { account, jobs: await this.call('status', { accountId: account.id }) };
  }
  async disconnect(input: { readonly principalId: string; readonly accountId: string }): Promise<void> {
    const account = await this.account(input.accountId); await this.authorize('disconnect', account, input.principalId);
    await this.call('disconnect', { id: account.id, generation: account.generation }); this.event('disconnected', account.id, account.providerId);
  }
  /** Remove the account's live credentials, data, jobs and pending authorizations. Host owns backups/WAL/other copies. */
  async purgeAccount(input: { readonly principalId: string; readonly accountId: string }): Promise<{ records: number; oauthTransactions: number }> {
    const account = await this.account(input.accountId); await this.authorize('purge', account, input.principalId);
    const result = await this.call('purgeAccount', { id: account.id, generation: account.generation });
    this.event('purged', undefined, account.providerId); return result;
  }
  async stop(): Promise<void> {
    this.closed = true; this.scheduled = false; clearTimeout(this.timer); for (const controller of this.controllers) controller.abort();
    await Promise.allSettled([...this.tasks]);
  }
}
export const createCloudEngine = (options: CloudEngineOptions) => new CloudEngine(options);
