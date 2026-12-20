import { CloudError } from "../../../cloud/helpers.js";
import type {
  CloudContext,
  CloudProvider,
  CloudProviderRecord,
  Json,
} from "../../../cloud/types.js";
import {
  createHuaweiClient,
  huaweiHealthOrigin,
  huaweiLoginOrigin,
  huaweiTokenInfoOrigin,
  huaweiNanoseconds,
  hwInteger,
  hwText,
  hwObject,
} from "./client.js";
import { createHuaweiOAuth, huaweiReadScopes } from "./auth.js";
import { createHuaweiNotificationVerifier } from "./notifications.js";
import type { HuaweiOAuthOptions } from "./auth.js";
import type { HuaweiActivityFilters } from "./requests.js";
export type HuaweiFeed = {
  readonly metric: string;
  readonly scopes: readonly string[];
} & (
  | { readonly kind: "samples"; readonly dataTypeName: string }
  | {
      readonly kind: "health-records";
      readonly dataType: string;
      readonly subDataType?: readonly string[];
    }
  | { readonly kind: "activities"; readonly filters?: HuaweiActivityFilters }
);
export interface HuaweiProviderOptions extends HuaweiOAuthOptions {
  readonly id?: string;
  readonly appVersion: string;
  readonly feeds: readonly HuaweiFeed[];
  /** Stable UTC history floor. Changing feed configuration or floor requires explicit reconciliation. */ readonly historyStartMs: number;
  readonly windowMs?: number;
  readonly overlapMs?: number;
  readonly minimumSyncIntervalMs?: number;
  readonly maxPagesPerCycle?: number;
  /** Enterprise subscription setup is external. Only signed tuples enqueue history reconciliation; metadata/deletion claims are ignored. */
  readonly notifications?: {
    readonly secretBase64: string;
    readonly events: Readonly<Record<string, readonly string[]>>;
    readonly maxAgeMs?: number;
  };
}
export interface HuaweiWindowPart {
  readonly kind: "huawei-window-part";
  readonly windowId: string;
  readonly cycle: string;
  readonly part: number;
  readonly fromMs: number;
  readonly toMs: number;
  readonly raw: Json;
  readonly privacy?: string;
}
export interface HuaweiWindowManifest {
  readonly kind: "huawei-window-manifest";
  readonly windowId: string;
  readonly cycle: string;
  readonly parts: number;
  readonly fromMs: number;
  readonly toMs: number;
  readonly semantics: "native-query-snapshot";
}
interface Cursor {
  v: 1;
  tag: string;
  subject: string;
  metric: string;
  cycle: string;
  anchor: number;
  root: number;
  end: number;
  part: number;
  pages: number;
  done: boolean;
  stack: [number, number][];
  nativeCursor: string | null;
}
const encoder = new TextEncoder(),
  day = 86400000;
async function hash(value: unknown) {
  const bytes = new Uint8Array(
    await crypto.subtle.digest(
      "SHA-256",
      encoder.encode(JSON.stringify(value)),
    ),
  );
  return Array.from(bytes, (x) => x.toString(16).padStart(2, "0")).join("");
}
/** Owner-scoped, demand-driven window snapshots on the shared encrypted CloudEngine. No timer starts at construction. Native deletion lists stay raw; manifests identify complete query snapshots without inventing stable sample IDs. */
export function createHuaweiProvider(
  options: HuaweiProviderOptions,
): CloudProvider {
  const oauth = createHuaweiOAuth(options),
    clientId = hwText(options.clientId, 128),
    id = hwText(options.id ?? "huawei", 128),
    version = hwText(options.appVersion, 128),
    floor = hwInteger(options.historyStartMs, 1388505600000),
    window = hwInteger(options.windowMs ?? day, 60000, 30 * day),
    overlap = hwInteger(
      options.overlapMs ?? Math.max(window, 7 * day),
      window,
      365 * day,
    ),
    interval = hwInteger(
      options.minimumSyncIntervalMs ?? 900000,
      60000,
      7 * day,
    ),
    maxPages = hwInteger(options.maxPagesPerCycle ?? 10000, 1, 100000);
  if (
    !Array.isArray(options.feeds) ||
    !options.feeds.length ||
    options.feeds.length > 64
  )
    throw new CloudError("invalid-input");
  const feeds = new Map<string, HuaweiFeed>();
  for (const f of options.feeds) {
    const metric = hwText(f.metric, 128);
    if (
      !/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/.test(metric) ||
      feeds.has(metric) ||
      !["samples", "health-records", "activities"].includes(f.kind)
    )
      throw new CloudError("invalid-input");
    const scopes = huaweiReadScopes(f.scopes);
    if (scopes.some((s) => !oauth.config.scopes.includes(s)))
      throw new CloudError("forbidden");
    if (f.kind === "samples") hwText(f.dataTypeName, 300);
    if (f.kind === "health-records") {
      hwText(f.dataType, 300);
      if (
        f.subDataType !== undefined &&
        (!Array.isArray(f.subDataType) || f.subDataType.length > 20)
      )
        throw new CloudError("invalid-input");
    }
    feeds.set(
      metric,
      Object.freeze(structuredClone({ ...f, scopes: [...scopes] })),
    );
  }
  const configuration = {
    id,
    clientId,
    version,
    floor,
    window,
    overlap,
    feeds: [...feeds.values()],
  };
  let tagPromise: Promise<string> | undefined;
  const tag = () => (tagPromise ??= hash(configuration));
  const valid = (ctx: CloudContext) => {
    const subject = hwText(ctx.target.providerUserId, 512);
    if (ctx.credential.kind !== "oauth2") throw new CloudError("forbidden");
    if (ctx.credential.providerData !== undefined) {
      const p = hwObject(ctx.credential.providerData);
      if (p.v !== 1 || p.clientId !== clientId || p.subject !== subject)
        throw new CloudError("forbidden");
    }
    return subject;
  };
  const client = (ctx: CloudContext) =>
    createHuaweiClient({
      request: ctx.request,
      accessToken: ctx.credential.accessToken,
      clientId,
      appVersion: version,
      signal: ctx.signal,
    });
  const eventMap = options.notifications
    ? structuredClone(options.notifications.events)
    : undefined;
  if (eventMap)
    for (const metrics of Object.values(eventMap))
      if (
        !Array.isArray(metrics) ||
        !metrics.length ||
        metrics.some((m) => !feeds.has(m))
      )
        throw new CloudError("invalid-input");
  const verifyEvent = options.notifications
    ? createHuaweiNotificationVerifier({
        secretBase64: options.notifications.secretBase64,
        allowedEventTypes: Object.keys(eventMap!),
        maxAgeMs: options.notifications.maxAgeMs,
      })
    : undefined;
  return Object.freeze({
    id,
    environment: "production",
    origins: [huaweiHealthOrigin, huaweiLoginOrigin, huaweiTokenInfoOrigin],
    authKinds: ["oauth2"],
    oauth: oauth.config,
    metrics: Object.fromEntries(
      [...feeds].map(([metric, f]) => [
        metric,
        { scopes: f.scopes, minIntervalMs: interval },
      ]),
    ),
    // Host safety budget, not a claim about a published Huawei quota. The transport also honors 429/Retry-After.
    rate: {
      app: [{ limit: 60, windowMs: 60000 }],
      account: [{ limit: 30, windowMs: 60000 }],
      minRequestSpacingMs: 1000,
    },
    maxConcurrency: 2,
    exchangeCode: oauth.exchange,
    refresh: oauth.refresh,
    async verify(ctx) {
      const info = (
          await oauth.tokenInfo(ctx.request, ctx.credential.accessToken)
        ).data,
        subject = hwText(info.open_id, 512);
      if (
        ctx.target.providerUserId !== undefined &&
        ctx.target.providerUserId !== subject
      )
        throw new CloudError("forbidden");
      if (ctx.credential.providerData !== undefined) {
        const p = hwObject(ctx.credential.providerData);
        if (p.clientId !== clientId || p.subject !== subject)
          throw new CloudError("forbidden");
      }
      const scopes = huaweiReadScopes(
        (info.scope ?? "").split(/\s+/).filter(Boolean),
      );
      if (
        scopes.some(
          (s) =>
            !ctx.credential.scopes.includes(s) ||
            !oauth.config.scopes.includes(s),
        )
      )
        throw new CloudError("forbidden");
      if ((await client(ctx).profile.privacy()).data.opinion !== 1)
        throw new CloudError("forbidden");
      return { providerUserId: subject, scopes };
    },
    async fetchPage(ctx) {
      const subject = valid(ctx),
        feed = feeds.get(ctx.metric),
        fingerprint = await tag();
      if (
        !feed ||
        feed.scopes.some((s) => !ctx.credential.scopes.includes(s)) ||
        ctx.notification ||
        ctx.nowMs <= floor
      )
        throw new CloudError("forbidden");
      const fresh = (from: number): Cursor => ({
        v: 1,
        tag: fingerprint,
        subject,
        metric: ctx.metric,
        cycle: "",
        anchor: ctx.nowMs,
        root: from,
        end: Math.min(from + window, ctx.nowMs),
        part: 0,
        pages: 0,
        done: false,
        stack: [[from, Math.min(from + window, ctx.nowMs)]],
        nativeCursor: null,
      });
      let c: Cursor;
      if (ctx.cursor === null) c = fresh(floor);
      else {
        const v = hwObject(ctx.cursor);
        if (
          v.v !== 1 ||
          v.tag !== fingerprint ||
          v.subject !== subject ||
          v.metric !== ctx.metric ||
          typeof v.done !== "boolean" ||
          !Array.isArray(v.stack) ||
          v.stack.length > 32 ||
          typeof v.cycle !== "string" ||
          !/^[a-f0-9]{64}$/.test(v.cycle) ||
          (v.nativeCursor !== null &&
            (typeof v.nativeCursor !== "string" ||
              !v.nativeCursor.length ||
              v.nativeCursor.length > 1000))
        )
          throw new CloudError("protocol");
        for (const k of ["anchor", "root", "end", "part", "pages"])
          hwInteger(
            v[k],
            0,
            k === "pages" ? maxPages : Number.MAX_SAFE_INTEGER,
          );
        if (
          Number(v.root) < floor ||
          Number(v.end) <= Number(v.root) ||
          Number(v.end) - Number(v.root) > window ||
          Number(v.end) > Number(v.anchor) ||
          Number(v.anchor) > ctx.nowMs
        )
          throw new CloudError("protocol");
        for (const pair of v.stack) {
          if (!Array.isArray(pair) || pair.length !== 2)
            throw new CloudError("protocol");
          hwInteger(pair[0], Number(v.root), Number(v.end) - 1);
          hwInteger(pair[1], pair[0] + 1, Number(v.end));
        }
        c = structuredClone(v) as unknown as Cursor;
        if (c.done) c = fresh(Math.max(floor, c.anchor - overlap));
      }
      if (!c.cycle)
        c.cycle = await hash([fingerprint, subject, ctx.metric, c.anchor]);
      if (!c.stack.length || c.pages >= maxPages)
        throw new CloudError("capacity");
      const [from, to] = c.stack.at(-1)!,
        api = client(ctx);
      let response;
      try {
        response =
          feed.kind === "samples"
            ? await api.samples.details({
                fromMs: from,
                toMs: to,
                polymerizeWith: [{ dataTypeName: feed.dataTypeName }],
              })
            : feed.kind === "health-records"
              ? await api.healthRecords.list({
                  startTime: huaweiNanoseconds(from),
                  endTime: huaweiNanoseconds(to),
                  dataType: feed.dataType,
                  subDataType: feed.subDataType,
                })
              : await api.activities.list({
                  ...feed.filters,
                  ...(c.nativeCursor
                    ? { cursor: c.nativeCursor }
                    : { fromMs: from, toMs: to }),
                });
        if (encoder.encode(JSON.stringify(response.data)).length > 512 * 1024)
          throw new CloudError("capacity");
      } catch (error) {
        if (
          c.nativeCursor ||
          !(error instanceof CloudError) ||
          (error.code !== "capacity" && error.upstreamStatus !== 413) ||
          to - from <= 1000
        )
          throw error;
        const middle = Math.floor((from + to) / 2);
        c.stack.pop();
        c.stack.push([middle, to], [from, middle]);
        c.pages++;
        return { records: [], cursor: c as unknown as Json, hasMore: true };
      }
      const raw = response.data as unknown as Json,
        row = hwObject(raw),
        more = feed.kind === "activities" && row.hasMoreData === true;
      if (feed.kind !== "activities" && (row.cursor || row.hasMoreData))
        throw new CloudError("protocol");
      // A hidden nested page cursor cannot be treated as a completed converged sample window.
      if (feed.kind === "samples")
        for (const group of row.group as unknown[]) {
          const sets = hwObject(group).sampleSet;
          if (!Array.isArray(sets) || sets.length > 20)
            throw new CloudError("protocol");
          for (const set of sets)
            if (hwObject(set).cursor) throw new CloudError("protocol");
        }
      const next = more ? hwText(row.cursor, 1000) : null;
      if (more && next === c.nativeCursor) throw new CloudError("protocol");
      const windowId = await hash([
          fingerprint,
          subject,
          ctx.metric,
          c.root,
          c.end,
        ]),
        part: HuaweiWindowPart = {
          kind: "huawei-window-part",
          windowId,
          cycle: c.cycle,
          part: c.part,
          fromMs: from,
          toMs: to,
          raw,
          ...(response.headers["x-health-app-privacy"] === undefined
            ? {}
            : { privacy: response.headers["x-health-app-privacy"] }),
        };
      const record = async (
        key: string,
        data: unknown,
      ): Promise<CloudProviderRecord> => ({
        id: key,
        revision: await hash(data),
        data: data as Json,
      });
      const records = [await record(windowId + ":" + c.part, part)];
      c.part++;
      c.pages++;
      c.nativeCursor = next;
      if (!more) c.stack.pop();
      if (!c.stack.length) {
        const manifest: HuaweiWindowManifest = {
          kind: "huawei-window-manifest",
          windowId,
          cycle: c.cycle,
          parts: c.part,
          fromMs: c.root,
          toMs: c.end,
          semantics: "native-query-snapshot",
        };
        records.push(await record(windowId + ":manifest", manifest));
        if (c.end >= c.anchor) c.done = true;
        else {
          c.root = c.end;
          c.end = Math.min(c.root + window, c.anchor);
          c.part = 0;
          c.stack = [[c.root, c.end]];
        }
      }
      return { records, cursor: c as unknown as Json, hasMore: !c.done };
    },
    ...(verifyEvent
      ? {
          async verifyWebhook(
            input: Parameters<NonNullable<CloudProvider["verifyWebhook"]>>[0],
          ) {
            const event = await verifyEvent({
              body: input.body,
              signatureBase64: input.headers["x-notification-signature"],
              nowMs: input.nowMs,
            });
            return {
              id: await hash(event),
              providerUserId: event.openId,
              metrics: [...eventMap![event.eventType]],
            };
          },
        }
      : {}),
  } as CloudProvider);
}
/** Select only parts matching a completed manifest. Native samples, deletion lists, source clocks and boundary overlaps remain unchanged. */
export function assembleHuaweiWindows(records: readonly CloudProviderRecord[]) {
  if (!Array.isArray(records) || records.length > 100000)
    throw new CloudError("capacity");
  const parts = new Map<string, Map<number, HuaweiWindowPart>>(),
    manifests: HuaweiWindowManifest[] = [];
  for (const record of records) {
    if (
      record.deleted ||
      !record.data ||
      typeof record.data !== "object" ||
      Array.isArray(record.data)
    )
      continue;
    const value = record.data as unknown as
      HuaweiWindowPart | HuaweiWindowManifest;
    if (value.kind === "huawei-window-part") {
      let set = parts.get(value.windowId);
      if (!set) {
        set = new Map();
        parts.set(value.windowId, set);
      }
      set.set(hwInteger(value.part, 0, 100000), value);
    } else if (value.kind === "huawei-window-manifest") manifests.push(value);
  }
  return manifests.map((m) => {
    const count = hwInteger(m.parts, 1, 100000),
      p = parts.get(m.windowId),
      active: HuaweiWindowPart[] = [];
    for (let i = 0; i < count; i++) {
      const value = p?.get(i);
      if (!value || value.cycle !== m.cycle)
        return {
          ...m,
          status: "updating" as const,
          parts: [] as HuaweiWindowPart[],
        };
      active.push(value);
    }
    return { ...m, status: "complete" as const, parts: active };
  });
}
