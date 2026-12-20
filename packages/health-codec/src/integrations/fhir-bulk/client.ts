import {
  boundedInteger,
  cleanText,
  clinicalUrl,
  FhirError,
  type ClinicalHttpOptions,
  type ClinicalRequest,
} from "../fhir/http.js";
import { fhirId, fhirQuery, type FhirQuery } from "../fhir/client.js";
import {
  fhirResourceTypes,
  type FhirResourceType,
  type OperationOutcome,
  type FhirResourceMap,
} from "../fhir/r4.js";
import {
  readFhirNdjson,
  type FhirNdjsonOptions,
  type FhirNdjsonRow,
} from "./ndjson.js";
import { bulkTransport, bulkRetryAfter, FhirBulkError } from "./http.js";

export type FhirBulkProfile = "fhir-stu2" | "epic-group";
export interface FhirBulkOptions<
  P extends FhirBulkProfile = FhirBulkProfile,
> extends ClinicalHttpOptions {
  readonly baseUrl: string;
  /** Same approved tenant/client/scopes for kickoff, status, cleanup and explicitly authenticated files. Host owns refresh/rotation. */
  readonly getAccessToken: (signal: AbortSignal) => Promise<string>;
  /** Default standards GET subset; epic-group restricts kickoff to approved Group IDs and documented Epic parameters. */
  readonly profile?: P;
  /** Additional full path prefixes for job status/DELETE. Needed for Epic's sibling BulkRequest route. No arbitrary origins are trusted. */
  readonly allowedStatusBases?: readonly string[];
  /** Additional full path prefixes for file retrieval. This permission alone NEVER permits forwarding a bearer token. */
  readonly allowedFileBases?: readonly string[];
  /** Additional full path prefixes allowed to receive the same EHR bearer token when requiresAccessToken=true. */
  readonly allowedBearerFileBases?: readonly string[];
  /** Default 10000 file entries across output/deleted/error; maximum 100000. */
  readonly maxFiles?: number;
}
export type FhirBulkTarget =
  | { readonly kind: "group"; readonly id: string }
  | { readonly kind: "patient" }
  | { readonly kind: "system" };
export interface FhirBulkFilter {
  readonly type: FhirResourceType;
  readonly query: FhirQuery;
}
export interface FhirBulkStart {
  /** Explicit target required: system export is never the default. Group IDs are FHIR IDs, not MRNs. */
  readonly target: FhirBulkTarget;
  readonly types?: readonly FhirResourceType[];
  /** Native FHIR instant. Not available in the Epic profile. */
  readonly since?: string;
  /** Root-element selection; not available in the Epic profile. */
  readonly elements?: readonly string[];
  /** Each query is built from native search parameters, not an interpolated URL. Optional server feature; not an authorization/patient isolation boundary. */
  readonly typeFilters?: readonly FhirBulkFilter[];
  /** Exact host-approved parameter value, e.g. LatestProvenanceResources. No unsupported default is injected. */
  readonly includeAssociatedData?: string;
}
/** Epic's documented kickoff subset. Server release, resource, filter and group permissions still need site acceptance. */
export type EpicBulkStart = Omit<
  FhirBulkStart,
  "target" | "since" | "elements"
> & {
  readonly target: { readonly kind: "group"; readonly id: string };
  readonly since?: never;
  readonly elements?: never;
};
export interface FhirBulkManifestFile<
  K extends FhirResourceType = FhirResourceType,
> {
  readonly type: K;
  readonly url: string;
  readonly count?: number;
  readonly [extension: string]: unknown;
}
export interface FhirBulkManifest {
  readonly transactionTime: string;
  readonly request: string;
  readonly requiresAccessToken: boolean;
  readonly output: readonly FhirBulkManifestFile[];
  readonly deleted?: readonly FhirBulkManifestFile<"Bundle">[];
  readonly error: readonly FhirBulkManifestFile<"OperationOutcome">[];
  readonly extension?: Readonly<Record<string, unknown>>;
  readonly [extension: string]: unknown;
}
export type FhirBulkFile<K extends FhirResourceType = FhirResourceType> = {
  [T in K]: {
    readonly type: T;
    readonly category: "output" | "deleted" | "error";
    readonly url: string;
    readonly count: number | undefined;
    /** Original manifest item; authorization uses an independent issued record, never mutated native fields. */
    readonly native: FhirBulkManifestFile<T>;
  };
}[K];
export interface FhirBulkComplete {
  readonly status: "complete";
  readonly data: FhirBulkManifest;
  readonly raw: FhirBulkManifest;
  readonly rawText: string;
  readonly expires: string | null;
  readonly files: {
    readonly output: readonly FhirBulkFile[];
    readonly deleted: readonly FhirBulkFile<"Bundle">[];
    readonly error: readonly FhirBulkFile<"OperationOutcome">[];
  };
}
export interface FhirBulkPending {
  readonly status: "pending" | "rate-limited";
  readonly retryAfterMs: number | null;
  /** Native header text, not parsed into an authoritative percentage. Can contain sensitive site context. */
  readonly progress: string | null;
  readonly outcome: OperationOutcome | undefined;
  readonly raw: Readonly<Record<string, unknown>> | null;
  readonly rawText: string;
}
export interface FhirBulkAcknowledgement {
  readonly status: number;
  readonly outcome: OperationOutcome | undefined;
  readonly raw: Readonly<Record<string, unknown>> | null;
  readonly rawText: string;
  readonly retryAfterMs: number | null;
}
export type FhirBulkStatus = FhirBulkComplete | FhirBulkPending;
export interface FhirBulkWait extends ClinicalRequest {
  /** Default 60 seconds, or 10 minutes for Epic. Inclusive range 100ms–30min; configure site-appropriate intervals. */
  readonly minPollMs?: number;
  /** Exponential backoff cap; default 30min. A longer server Retry-After is honored or fails the total deadline, never shortened. */
  readonly maxPollMs?: number;
  /** Default 100 requests; inclusive range 1–1000. No extra request or final sleep after exhaustion. */
  readonly maxPolls?: number;
  /** Default 24h; range 100ms–7 days. No automatic kickoff/restart or infinite polling. */
  readonly maxWaitMs?: number;
}
export interface FhirBulkResume {
  readonly statusUrl: string;
  readonly requestUrl: string;
}
export interface FhirBulkJob {
  readonly statusUrl: string;
  readonly requestUrl: string;
  /** Native kickoff acknowledgement; null for a trusted resumed job. */
  readonly kickoff: FhirBulkAcknowledgement | null;
  /** One explicit status request. Host scheduling should honor retryAfterMs; wait() implements bounded delay/backoff. */
  status(request?: ClinicalRequest): Promise<FhirBulkStatus>;
  /** Demand-only bounded polling with no idle timer. Aborting/closing ends the local wait, not the remote export job. */
  wait(request?: FhirBulkWait): Promise<FhirBulkComplete>;
  /** Only files issued to this job are accepted. Break/throw closes the response; resources and deletion/error files remain distinct. */
  read<K extends FhirResourceType>(
    file: FhirBulkFile<K>,
    options?: Omit<FhirNdjsonOptions, "resourceType"> & {
      readonly resourceType?: NoInfer<K>;
    } & ClinicalRequest,
  ): AsyncGenerator<FhirNdjsonRow<K>, void, unknown>;
  /** Explicit remote cancellation/cleanup at the status URL. Does not erase a chart or downloaded host copies. No automatic retry. */
  delete(request?: ClinicalRequest): Promise<FhirBulkAcknowledgement>;
  /** Abort local work and prevent new calls; no remote DELETE. */
  close(): void;
}
export interface FhirBulkClient<P extends FhirBulkProfile = FhirBulkProfile> {
  start(
    input: P extends "epic-group" ? EpicBulkStart : FhirBulkStart,
    request?: ClinicalRequest,
  ): Promise<FhirBulkJob>;
  /** Only restore a trusted host-persisted record bound to this tenant/account. This is not an untrusted-URL gateway. */
  resume(record: FhirBulkResume): FhirBulkJob;
  close(): void;
}
const names = new Set<string>(fhirResourceTypes),
  instant =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
function type(value: unknown): FhirResourceType {
  if (typeof value !== "string" || !names.has(value))
    throw new FhirBulkError("protocol");
  return value as FhirResourceType;
}
function scope(input: string, loopback: boolean | undefined, base = false) {
  const url = clinicalUrl(input, loopback);
  if (input.split("?")[0].includes("\\") || /%(?:2f|5c)/i.test(url.pathname))
    throw new FhirBulkError("origin");
  if (base) {
    if (url.search) throw new FhirBulkError("input");
    if (!url.pathname.endsWith("/")) url.pathname += "/";
  }
  return url;
}
function within(url: URL, bases: readonly URL[]) {
  return bases.some(
    (base) =>
      url.origin === base.origin && url.pathname.startsWith(base.pathname),
  );
}
function delay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const abort = () => {
        clearTimeout(timer);
        signal.removeEventListener("abort", abort);
        reject(signal.reason);
      },
      timer = setTimeout(() => {
        signal.removeEventListener("abort", abort);
        resolve();
      }, ms);
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) abort();
  });
}

/** Independent R4 Bulk Data STU2 GET workflow and explicit Epic Group profile. No account/endpoint discovery, upload, hidden polling or file download starts at construction. */
export function createFhirBulkClient<P extends FhirBulkProfile = "fhir-stu2">(
  input: FhirBulkOptions<P>,
): FhirBulkClient<P> {
  const options = { ...input },
    base = scope(options.baseUrl, options.allowHttpLoopback, true),
    transport = bulkTransport(options),
    profile = options.profile ?? "fhir-stu2",
    maxFiles = boundedInteger(options.maxFiles ?? 10000, 1, 100000);
  if (
    !["fhir-stu2", "epic-group"].includes(profile) ||
    typeof options.getAccessToken !== "function"
  )
    throw new FhirBulkError("input");
  const bases = (values: readonly string[] | undefined) => {
      if (
        values !== undefined &&
        (!Array.isArray(values) || values.length > 32)
      )
        throw new FhirBulkError("input");
      return (values ?? []).map((v) =>
        scope(v, options.allowHttpLoopback, true),
      );
    },
    statusBases = [base, ...bases(options.allowedStatusBases)],
    fileBases = [...statusBases, ...bases(options.allowedFileBases)],
    bearerBases = [...statusBases, ...bases(options.allowedBearerFileBases)],
    authorize = options.getAccessToken;
  const statusUrl = (s: string) => {
    const u = scope(s, options.allowHttpLoopback);
    if (!within(u, statusBases)) throw new FhirBulkError("origin");
    return u;
  };
  const targetUrl = (target: FhirBulkTarget) => {
    if (
      !target ||
      !["group", "patient", "system"].includes(target.kind) ||
      (profile === "epic-group" && target.kind !== "group")
    )
      throw new FhirBulkError("input");
    return new URL(
      target.kind === "group"
        ? "Group/" + fhirId(target.id) + "/$export"
        : target.kind === "patient"
          ? "Patient/$export"
          : "$export",
      base,
    );
  };
  const original = (s: string) => {
    const u = scope(s, options.allowHttpLoopback);
    if (u.origin !== base.origin || !u.pathname.startsWith(base.pathname))
      throw new FhirBulkError("origin");
    const path = u.pathname.slice(base.pathname.length);
    if (
      !(
        path === "$export" ||
        path === "Patient/$export" ||
        /^Group\/[A-Za-z0-9.-]{1,64}\/\$export$/.test(path)
      ) ||
      (profile === "epic-group" && !path.startsWith("Group/"))
    )
      throw new FhirBulkError("input");
    return u;
  };
  async function management(
    url: URL,
    method: string,
    request: ClinicalRequest,
    prefer?: string,
  ) {
    const session = await transport.open(
      url,
      {
        method,
        authorize,
        prefer,
        accept:
          method === "GET" && url.pathname.endsWith("/$export")
            ? "application/fhir+json"
            : "application/json, application/fhir+json",
      },
      request,
    );
    try {
      let parsed: { data: Record<string, unknown> | null; rawText: string };
      try {
        parsed = await session.json();
      } catch (error) {
        if (
          !session.response.ok &&
          session.response.status !== 429 &&
          error instanceof FhirError &&
          error.code === "protocol"
        )
          throw new FhirBulkError(
            "http",
            session.response.status,
            undefined,
            bulkRetryAfter(session.response.headers.get("retry-after")),
          );
        throw error;
      }
      const { response } = session,
        retryAfterMs = bulkRetryAfter(response.headers.get("retry-after")),
        outcome =
          parsed.data?.resourceType === "OperationOutcome"
            ? (parsed.data as unknown as OperationOutcome)
            : undefined;
      if (!response.ok && response.status !== 429)
        throw new FhirBulkError("http", response.status, outcome, retryAfterMs);
      return { response, ...parsed, retryAfterMs, outcome };
    } finally {
      session.dispose();
    }
  }
  function job(
    location: URL,
    requestUrl: URL,
    initialRetry: number | null,
    kickoff: FhirBulkAcknowledgement | null,
  ): FhirBulkJob {
    const life = new AbortController(),
      issued = new WeakMap<
        object,
        {
          url: URL;
          type: FhirResourceType;
          category: string;
          authorize: boolean;
        }
      >();
    let deleted = false,
      waiting = false,
      pollNotBefore = performance.now() + (initialRetry ?? 0);
    function operation(request: ClinicalRequest = {}) {
      if (life.signal.aborted || transport.signal.aborted)
        throw new FhirBulkError("closed");
      if (deleted) throw new FhirBulkError("state");
      if (
        !request ||
        (request.signal !== undefined &&
          !(request.signal instanceof AbortSignal))
      )
        throw new FhirBulkError("input");
      const c = new AbortController(),
        abort = () => c.abort(new FhirBulkError("aborted")),
        close = () => c.abort(new FhirBulkError("closed"));
      request.signal?.addEventListener("abort", abort, { once: true });
      life.signal.addEventListener("abort", close, { once: true });
      transport.signal.addEventListener("abort", close, { once: true });
      if (request.signal?.aborted) abort();
      return {
        signal: c.signal,
        dispose() {
          request.signal?.removeEventListener("abort", abort);
          life.signal.removeEventListener("abort", close);
          transport.signal.removeEventListener("abort", close);
        },
      };
    }
    function complete(
      data: Record<string, unknown> | null,
      rawText: string,
      expires: string | null,
    ): FhirBulkComplete {
      if (
        !data ||
        typeof data.transactionTime !== "string" ||
        !instant.test(data.transactionTime) ||
        !Number.isFinite(Date.parse(data.transactionTime)) ||
        typeof data.request !== "string" ||
        typeof data.requiresAccessToken !== "boolean"
      )
        throw new FhirBulkError("protocol");
      const requested = original(data.request);
      if (requested.pathname !== requestUrl.pathname)
        throw new FhirBulkError("protocol");
      let total = 0;
      const files = (key: "output" | "error" | "deleted"): FhirBulkFile[] => {
        const list = data[key];
        if (key === "deleted" && list === undefined) return [];
        if (!Array.isArray(list) || total + list.length > maxFiles)
          throw new FhirBulkError(
            Array.isArray(list) ? "capacity" : "protocol",
          );
        total += list.length;
        return list.map((item) => {
          if (!item || typeof item !== "object" || Array.isArray(item))
            throw new FhirBulkError("protocol");
          const typeName = type(item.type);
          if (
            (key === "deleted" && typeName !== "Bundle") ||
            (key === "error" && typeName !== "OperationOutcome") ||
            (item.count !== undefined &&
              (!Number.isSafeInteger(item.count) || item.count < 0))
          )
            throw new FhirBulkError("protocol");
          const url = scope(item.url, options.allowHttpLoopback);
          if (
            !within(url, fileBases) ||
            (data.requiresAccessToken && !within(url, bearerBases))
          )
            throw new FhirBulkError("origin");
          const file = Object.freeze({
            type: typeName,
            category: key,
            url: url.href,
            count: item.count,
            native: item,
          }) as FhirBulkFile;
          issued.set(file, {
            url,
            type: typeName,
            category: key,
            authorize: data.requiresAccessToken as boolean,
          });
          return file;
        });
      };
      const output = files("output"),
        errors = files("error"),
        removed = files("deleted");
      return Object.freeze({
        status: "complete",
        data: data as unknown as FhirBulkManifest,
        raw: data as unknown as FhirBulkManifest,
        rawText,
        expires,
        files: Object.freeze({
          output: Object.freeze(output),
          error: Object.freeze(
            errors,
          ) as readonly FhirBulkFile<"OperationOutcome">[],
          deleted: Object.freeze(removed) as readonly FhirBulkFile<"Bundle">[],
        }),
      });
    }
    const handle: FhirBulkJob = {
      statusUrl: location.href,
      requestUrl: requestUrl.href,
      kickoff,
      async status(request = {}) {
        const op = operation(request);
        try {
          const r = await management(location, "GET", op);
          if (r.response.status === 200)
            return complete(
              r.data,
              r.rawText,
              r.response.headers.get("expires"),
            );
          if (![202, 429].includes(r.response.status))
            throw new FhirBulkError(
              "http",
              r.response.status,
              r.outcome,
              r.retryAfterMs,
            );
          pollNotBefore = performance.now() + (r.retryAfterMs ?? 0);
          return Object.freeze({
            status: r.response.status === 429 ? "rate-limited" : "pending",
            retryAfterMs: r.retryAfterMs,
            progress: r.response.headers.get("x-progress"),
            outcome: r.outcome,
            raw: r.data,
            rawText: r.rawText,
          });
        } finally {
          op.dispose();
        }
      },
      async wait(request = {}) {
        if (waiting) throw new FhirBulkError("state");
        const minimum = boundedInteger(
            request.minPollMs ?? (profile === "epic-group" ? 600000 : 60000),
            100,
            1800000,
          ),
          maximum = boundedInteger(
            request.maxPollMs ?? 1800000,
            minimum,
            86400000,
          ),
          count = boundedInteger(request.maxPolls ?? 100, 1, 1000),
          budget = boundedInteger(
            request.maxWaitMs ?? 86400000,
            100,
            604800000,
          ),
          op = operation(request),
          started = performance.now();
        waiting = true;
        let backoff = minimum,
          pause = Math.max(minimum, pollNotBefore - performance.now());
        try {
          for (let i = 0; i < count; i++) {
            const remaining = budget - (performance.now() - started);
            if (pause >= remaining) throw new FhirBulkError("deadline");
            await delay(pause, op.signal);
            while (pollNotBefore > performance.now()) {
              const advised = pollNotBefore - performance.now();
              if (advised >= budget - (performance.now() - started))
                throw new FhirBulkError("deadline");
              await delay(advised, op.signal);
            }
            const remainingAfter = budget - (performance.now() - started);
            if (remainingAfter <= 0) throw new FhirBulkError("deadline");
            const deadline = new AbortController(),
              abort = () => deadline.abort(op.signal.reason),
              timer = setTimeout(
                () => deadline.abort(new FhirBulkError("deadline")),
                remainingAfter,
              );
            op.signal.addEventListener("abort", abort, { once: true });
            if (op.signal.aborted) abort();
            let r: FhirBulkStatus;
            try {
              r = await handle.status({ signal: deadline.signal });
            } catch (error) {
              if (deadline.signal.aborted && !op.signal.aborted)
                throw new FhirBulkError("deadline");
              throw error;
            } finally {
              clearTimeout(timer);
              op.signal.removeEventListener("abort", abort);
            }
            if (r.status === "complete") return r;
            if (i + 1 >= count) throw new FhirBulkError("capacity");
            backoff = Math.min(maximum, backoff * 2);
            pause = Math.max(backoff, r.retryAfterMs ?? 0);
          }
          throw new FhirBulkError("capacity");
        } finally {
          waiting = false;
          op.dispose();
        }
      },
      async *read<K extends FhirResourceType>(
        file: FhirBulkFile<K>,
        readOptions: FhirNdjsonOptions & ClinicalRequest = {},
      ) {
        const info = file && issued.get(file);
        if (!info) throw new FhirBulkError("state");
        if (
          readOptions.resourceType !== undefined &&
          readOptions.resourceType !== info.type
        )
          throw new FhirBulkError("input");
        const op = operation(readOptions);
        let session: Awaited<ReturnType<typeof transport.open>> | undefined;
        try {
          session = await transport.open(
            info.url,
            {
              method: "GET",
              accept:
                "application/fhir+ndjson, application/ndjson, application/x-ndjson",
              authorize: info.authorize ? authorize : undefined,
            },
            op,
            true,
          );
          if (session.response.status !== 200)
            throw new FhirBulkError("http", session.response.status);
          const media = (session.response.headers.get("content-type") ?? "")
            .split(";")[0]
            .trim()
            .toLowerCase();
          if (
            ![
              "application/fhir+ndjson",
              "application/ndjson",
              "application/x-ndjson",
            ].includes(media)
          )
            throw new FhirBulkError("protocol");
          const max = boundedInteger(
              readOptions.maxBytes ?? 268435456,
              16,
              1099511627776,
            ),
            length = session.response.headers.get("content-length");
          if (
            length !== null &&
            (!/^\d+$/.test(length) || Number(length) > max)
          )
            throw new FhirBulkError("capacity");
          const current = session;
          const chunks = (async function* () {
            while (true) {
              const r = await current.read();
              if (r.done) break;
              yield r.value;
            }
          })();
          for await (const row of readFhirNdjson<K>(chunks, {
            ...readOptions,
            resourceType: info.type as K,
          })) {
            current.check();
            if (info.category === "deleted") {
              const b = row.data as FhirResourceMap["Bundle"];
              if (
                b.type !== "transaction" ||
                !Array.isArray(b.entry) ||
                !b.entry.length ||
                b.entry.some(
                  (e) =>
                    !e ||
                    typeof e !== "object" ||
                    e.request?.method !== "DELETE" ||
                    typeof e.request.url !== "string",
                )
              )
                throw new FhirBulkError("protocol");
            }
            yield row;
          }
        } finally {
          session?.dispose();
          op.dispose();
        }
      },
      async delete(request = {}) {
        const op = operation(request);
        try {
          const r = await management(location, "DELETE", op);
          if (![200, 202, 204].includes(r.response.status))
            throw new FhirBulkError(
              "http",
              r.response.status,
              r.outcome,
              r.retryAfterMs,
            );
          deleted = true;
          life.abort(new FhirBulkError("closed"));
          return Object.freeze({
            status: r.response.status,
            outcome: r.outcome,
            raw: r.data,
            rawText: r.rawText,
            retryAfterMs: r.retryAfterMs,
          });
        } finally {
          op.dispose();
        }
      },
      close() {
        life.abort(new FhirBulkError("closed"));
      },
    };
    return Object.freeze(handle);
  }
  return Object.freeze({
    async start(request: FhirBulkStart, signal: ClinicalRequest = {}) {
      if (!request || typeof request !== "object")
        throw new FhirBulkError("input");
      const url = targetUrl(request.target),
        query = url.searchParams;
      if (
        profile === "epic-group" &&
        (request.since !== undefined || request.elements !== undefined)
      )
        throw new FhirBulkError("unsupported");
      if (request.types !== undefined) {
        if (
          !Array.isArray(request.types) ||
          !request.types.length ||
          request.types.length > 146 ||
          new Set(request.types).size !== request.types.length
        )
          throw new FhirBulkError("input");
        for (const t of request.types)
          if (!names.has(t)) throw new FhirBulkError("input");
        query.set("_type", request.types.join(","));
      }
      if (request.since !== undefined) {
        if (
          typeof request.since !== "string" ||
          !instant.test(request.since) ||
          !Number.isFinite(Date.parse(request.since))
        )
          throw new FhirBulkError("input");
        query.set("_since", request.since);
      }
      if (request.elements !== undefined) {
        if (
          !Array.isArray(request.elements) ||
          !request.elements.length ||
          request.elements.length > 256 ||
          request.elements.some(
            (v) =>
              typeof v !== "string" ||
              !/^(?:[A-Z][A-Za-z]+\.)?[a-z][A-Za-z0-9]*$/.test(v),
          )
        )
          throw new FhirBulkError("input");
        query.set("_elements", request.elements.join(","));
      }
      if (request.includeAssociatedData !== undefined)
        query.set(
          "includeAssociatedData",
          cleanText(request.includeAssociatedData, 256),
        );
      if (request.typeFilters !== undefined) {
        if (
          !Array.isArray(request.typeFilters) ||
          !request.typeFilters.length ||
          request.typeFilters.length > 64 ||
          !request.types?.length
        )
          throw new FhirBulkError("input");
        const filters = request.typeFilters.map((f) => {
          if (
            !f ||
            !request.types!.includes(f.type) ||
            (profile === "epic-group" && f.type === "Patient")
          )
            throw new FhirBulkError("input");
          const q = fhirQuery(f.query);
          if (!q.size) throw new FhirBulkError("input");
          for (const key of q.keys())
            if (
              [
                "_sort",
                "_count",
                "_include",
                "_revinclude",
                "_summary",
                "_elements",
                "_total",
                "_contained",
                "_containedtype",
                "_offset",
                "_page",
                "_format",
                "_pretty",
              ].includes(key.split(":")[0].toLowerCase()) ||
              (profile === "epic-group" &&
                ["patient", "subject", "_id"].includes(
                  key.split(/[.:]/)[0].toLowerCase(),
                ))
            )
              throw new FhirBulkError("unsupported");
          let encoded = q.toString();
          if (profile === "epic-group")
            encoded = encoded.replace(/%2C/gi, "\\,");
          return f.type + "?" + encoded;
        });
        query.set("_typeFilter", filters.join(","));
      }
      // Epic selects NDJSON by default and documents no _outputFormat parameter.
      if (profile !== "epic-group")
        query.set("_outputFormat", "application/fhir+ndjson");
      if (url.href.length > 16384) throw new FhirBulkError("capacity");
      const r = await management(url, "GET", signal, "respond-async");
      if (r.response.status !== 202)
        throw new FhirBulkError(
          "http",
          r.response.status,
          r.outcome,
          r.retryAfterMs,
        );
      const location = r.response.headers.get("content-location");
      if (!location) throw new FhirBulkError("protocol");
      return job(
        statusUrl(location),
        url,
        r.retryAfterMs,
        Object.freeze({
          status: r.response.status,
          outcome: r.outcome,
          raw: r.data,
          rawText: r.rawText,
          retryAfterMs: r.retryAfterMs,
        }),
      );
    },
    resume(record: FhirBulkResume) {
      if (transport.signal.aborted) throw new FhirBulkError("closed");
      if (!record || typeof record !== "object")
        throw new FhirBulkError("input");
      return job(
        statusUrl(record.statusUrl),
        original(record.requestUrl),
        null,
        null,
      );
    },
    close() {
      transport.close();
    },
  });
}
