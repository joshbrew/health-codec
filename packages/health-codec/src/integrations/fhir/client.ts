import {
  clinicalHttp,
  clinicalUrl,
  cleanText,
  jsonObject,
  boundedInteger,
  FhirError,
  type ClinicalRequest,
  type ClinicalHttpOptions,
} from "./http.js";
import {
  fhirResourceTypes,
  type FhirResourceMap,
  type FhirResourceType,
  type ResourceList,
  type Bundle,
  type CapabilityStatement,
} from "./r4.js";
export type FhirQuery = Readonly<
  Record<
    string,
    | string
    | number
    | boolean
    | readonly (string | number | boolean)[]
    | undefined
  >
>;
export interface FhirResponse<T> {
  readonly data: T;
  /** The same complete parsed resource, including extensions/native fields. No field stripping or inferred clinical normalization. */
  readonly raw: T;
  /** Exact UTF8 JSON, retaining decimal lexemes that JS numbers cannot represent exactly. Includes sensitive clinical content; never logged by the library. */
  readonly rawText: string;
  readonly status: number;
  readonly etag: string | null;
  readonly lastModified: string | null;
}
export type FhirSearchResult<K extends FhirResourceType> =
  FhirResponse<Bundle> & {
    /** Matching requested resource types only. Included resources/outcomes stay in the complete original Bundle. */
    readonly matches: readonly FhirResourceMap[K][];
  };
export interface FhirClientOptions extends ClinicalHttpOptions {
  /** Explicit authorized clinic/EHR FHIR R4 service base. No registry lookup, guessed tenant or account selection. */
  readonly baseUrl: string;
  /** Host-owned OAuth state/refresh. Called once per request; a rejected provider never falls back to anonymous or retries. */
  readonly getAccessToken?: (signal: AbortSignal) => Promise<string>;
}
const resourceNames = new Set<string>(fhirResourceTypes);
export function fhirId(value: string) {
  cleanText(value, 64);
  if (!/^[A-Za-z0-9.-]+$/.test(value) || value === "." || value === "..")
    throw new FhirError("input");
  return value;
}
function resourceType(value: string) {
  if (!resourceNames.has(value)) throw new FhirError("input");
  return value;
}
export function fhirQuery(input: FhirQuery = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new FhirError("input");
  const out = new URLSearchParams();
  let count = 0;
  for (const [key, value] of Object.entries(input)) {
    cleanText(key, 128);
    if (!/^[A-Za-z_][A-Za-z0-9_.:-]*$/.test(key)) throw new FhirError("input");
    if (value === undefined) continue;
    const values = Array.isArray(value) ? value : [value];
    if (values.length > 64) throw new FhirError("capacity");
    for (const v of values) {
      if (++count > 128) throw new FhirError("capacity");
      if (
        (typeof v !== "string" &&
          typeof v !== "number" &&
          typeof v !== "boolean") ||
        (typeof v === "number" && !Number.isFinite(v))
      )
        throw new FhirError("input");
      const text = String(v);
      if (text.length > 4096 || /[\x00-\x1f\x7f]/.test(text))
        throw new FhirError("input");
      out.append(key, text);
    }
  }
  if (out.toString().length > 16384) throw new FhirError("capacity");
  return out;
}
/** Independent bounded read/search/history client for R4 JSON. This is not a profile/terminology/clinical conformance validator. */
export function createFhirClient(options: FhirClientOptions) {
  options = { ...options };
  const base = clinicalUrl(options.baseUrl, options.allowHttpLoopback);
  if (base.search) throw new FhirError("input");
  if (!base.pathname.endsWith("/")) base.pathname += "/";
  const http = clinicalHttp(options),
    pages = new WeakMap<object, { url: URL; type: FhirResourceType }>();
  const baseRoot = base.pathname.slice(0, -1);
  const scoped = (value: string, current = base) => {
    const url = clinicalUrl(
      new URL(value, current).href,
      options.allowHttpLoopback,
    );
    if (
      url.origin !== base.origin ||
      (url.pathname !== baseRoot && !url.pathname.startsWith(base.pathname))
    )
      throw new FhirError("origin");
    return url;
  };
  async function readUrl<T>(
    url: URL,
    expected: string,
    request: ClinicalRequest = {},
  ): Promise<FhirResponse<T>> {
    const response = await http.request(
      url,
      { method: "GET" },
      request,
      options.getAccessToken,
    );
    if (response.data.resourceType !== expected)
      throw new FhirError("protocol", response.status);
    return Object.freeze({
      data: response.data as T,
      raw: response.data as T,
      rawText: response.rawText,
      status: response.status,
      etag: response.etag,
      lastModified: response.lastModified,
    });
  }
  function asPage<K extends FhirResourceType>(
    result: FhirResponse<Bundle>,
    url: URL,
    type: K,
  ): FhirSearchResult<K> {
    if (
      result.data.type !== "searchset" ||
      (result.data.entry !== undefined && !Array.isArray(result.data.entry)) ||
      (result.data.link !== undefined && !Array.isArray(result.data.link))
    )
      throw new FhirError("protocol");
    const matches: FhirResourceMap[K][] = [];
    for (const entry of result.data.entry ?? []) {
      jsonObject(entry);
      if (entry.resource) {
        const r = jsonObject(entry.resource);
        if (
          typeof r.resourceType !== "string" ||
          !resourceNames.has(r.resourceType)
        )
          throw new FhirError("protocol");
        if (
          r.resourceType === type &&
          entry.search?.mode !== "include" &&
          entry.search?.mode !== "outcome"
        )
          matches.push(r as FhirResourceMap[K]);
      }
    }
    const page = Object.freeze({ ...result, matches: Object.freeze(matches) });
    pages.set(page, { url, type });
    return page;
  }
  async function search<K extends FhirResourceType>(
    type: K,
    query: FhirQuery = {},
    request: ClinicalRequest = {},
  ): Promise<FhirSearchResult<K>> {
    resourceType(type);
    const url = scoped(type);
    url.search = fhirQuery(query).toString();
    return asPage(await readUrl<Bundle>(url, "Bundle", request), url, type);
  }
  function nextLocation(page: FhirSearchResult<FhirResourceType>) {
    const issued = pages.get(page);
    if (!issued) throw new FhirError("input");
    const links = (page.data.link ?? []).filter((x) => x.relation === "next");
    if (links.length > 1) throw new FhirError("protocol");
    return links.length
      ? scoped(cleanText(links[0].url, 16384), issued.url)
      : null;
  }
  async function next<K extends FhirResourceType>(
    page: FhirSearchResult<K>,
    request: ClinicalRequest = {},
  ): Promise<FhirSearchResult<K> | null> {
    const url = nextLocation(page);
    if (!url) return null;
    const issued = pages.get(page)!;
    return asPage(
      await readUrl<Bundle>(url, "Bundle", request),
      url,
      issued.type as K,
    );
  }
  return Object.freeze({
    baseUrl: base.href,
    /** GET metadata, retaining the complete CapabilityStatement. Explicitly rejects non-R4 servers rather than silently using another version. */
    async capabilities(
      request: ClinicalRequest = {},
    ): Promise<FhirResponse<CapabilityStatement>> {
      const r = await readUrl<CapabilityStatement>(
        scoped("metadata"),
        "CapabilityStatement",
        request,
      );
      if (r.data.fhirVersion !== "4.0.1" && r.data.fhirVersion !== "4.0.0")
        throw new FhirError("unsupported");
      return r;
    },
    /** Typed native resource read. Reference traversal, embedded XHTML execution and attachment downloads are never automatic. */
    read<K extends FhirResourceType>(
      type: K,
      id: string,
      request: ClinicalRequest = {},
    ): Promise<FhirResponse<FhirResourceMap[K]>> {
      return readUrl(
        scoped(resourceType(type) + "/" + fhirId(id)),
        type,
        request,
      );
    },
    /** Version-specific read; IDs are validated independently and cannot escape the service path. */
    vread<K extends FhirResourceType>(
      type: K,
      id: string,
      versionId: string,
      request: ClinicalRequest = {},
    ): Promise<FhirResponse<FhirResourceMap[K]>> {
      return readUrl(
        scoped(
          resourceType(type) +
            "/" +
            fhirId(id) +
            "/_history/" +
            fhirId(versionId),
        ),
        type,
        request,
      );
    },
    search,
    next,
    /** Demand-driven bounded pagination. Server next-links must stay within this exact service base; cycles fail instead of looping forever. */
    async *searchPages<K extends FhirResourceType>(
      type: K,
      query: FhirQuery = {},
      request: ClinicalRequest & { readonly maxPages?: number } = {},
    ): AsyncGenerator<FhirSearchResult<K>> {
      const max = boundedInteger(request.maxPages ?? 10, 1, 1000),
        seen = new Set<string>();
      let page: FhirSearchResult<K> | null = await search(type, query, request);
      for (let i = 0; page; i++) {
        const current = pages.get(page)!;
        if (seen.has(current.url.href)) throw new FhirError("protocol");
        seen.add(current.url.href);
        yield page;
        const location = nextLocation(page);
        if (!location) return;
        if (i + 1 >= max) throw new FhirError("capacity");
        if (seen.has(location.href)) throw new FhirError("protocol");
        page = await next(page, request);
      }
    },
    /** Instance/type history; complete native history Bundle, including deleted-resource response entries. */
    async history(
      type: FhirResourceType,
      id?: string,
      query: FhirQuery = {},
      request: ClinicalRequest = {},
    ): Promise<FhirResponse<Bundle>> {
      const url = scoped(
        resourceType(type) +
          (id === undefined ? "" : "/" + fhirId(id)) +
          "/_history",
      );
      url.search = fhirQuery(query).toString();
      const r = await readUrl<Bundle>(url, "Bundle", request);
      if (r.data.type !== "history") throw new FhirError("protocol");
      return r;
    },
    close: http.close,
  });
}
export type FhirClient = ReturnType<typeof createFhirClient>;
