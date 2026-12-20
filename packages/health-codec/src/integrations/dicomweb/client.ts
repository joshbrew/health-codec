import { clinicalTransfer } from "../../clinical/transfer.js";
import {
  boundedInteger,
  clinicalUrl,
  cleanText,
  FhirError,
  type ClinicalHttpOptions,
  type ClinicalRequest,
} from "../fhir/http.js";
import {
  parseDicomJson,
  dicomUid,
  dicomAttribute,
  dicomTags,
  type DicomDataset,
  type DicomVr,
  type DicomJsonOptions,
} from "./model.js";
import {
  readDicomMultipart,
  dicomMultipartLimits,
  dicomMediaType,
  type DicomMultipartPart,
  type DicomMultipartOptions,
} from "./multipart.js";

export interface DicomStatusReport {
  readonly contentType: string | null;
  readonly bytes: Uint8Array;
  readonly text: string | null;
}
/** Stable data-free message; optional native status-report bytes/text must not be logged automatically. */
export class DicomWebError extends FhirError {
  constructor(
    code: FhirError["code"],
    status?: number,
    readonly report?: DicomStatusReport,
  ) {
    super(code, status);
    this.name = "DicomWebError";
  }
}
export interface DicomWebOptions extends ClinicalHttpOptions, DicomJsonOptions {
  /** DICOM JSON budget: default 1 MiB, configurable 1 KiB–64 MiB. Binary bodies use separate retrieval limits. */
  readonly maxResponseBytes?: number;
  readonly baseUrl: string;
  /** Optional only for host-approved anonymous/synthetic endpoints. Rejecting this provider never falls back to anonymous. */
  readonly getAccessToken?: (signal: AbortSignal) => Promise<string>;
  /** Additional full prefixes permitted for explicit issued BulkDataURI reads. Does not grant token forwarding. */
  readonly allowedBulkDataBases?: readonly string[];
  /** Additional prefixes permitted to receive this service's bearer token; download approval is also required. */
  readonly allowedBearerBulkDataBases?: readonly string[];
}
export interface DicomMatch {
  readonly PatientID?: string;
  readonly PatientName?: string;
  readonly StudyDate?: string;
  readonly StudyTime?: string;
  readonly AccessionNumber?: string;
  readonly ModalitiesInStudy?: string;
  readonly Modality?: string;
  readonly StudyInstanceUID?: string;
  readonly SeriesInstanceUID?: string;
  readonly SOPInstanceUID?: string;
  readonly SOPClassUID?: string;
  /** Native tag/keyword or dotted sequence path. No private dictionary or matching semantics are inferred. */
  readonly [attribute: string]: string | undefined;
}
export interface DicomSearchQuery {
  readonly match?: DicomMatch;
  readonly include?: "all" | readonly string[];
  /** Default 100; maximum 10000. One page only; offset is explicit and server warnings survive. */
  readonly limit?: number;
  readonly offset?: number;
  readonly fuzzyMatching?: boolean;
  readonly emptyValueMatching?: boolean;
  readonly multipleValueMatching?: boolean;
}
export interface DicomSeriesPath {
  readonly studyUid: string;
  readonly seriesUid: string;
}
export interface DicomInstancePath extends DicomSeriesPath {
  readonly instanceUid: string;
}
export interface DicomBulkReference {
  readonly uri: string;
  readonly vr: DicomVr;
  /** Dataset index, then tag/sequence-item path; no patient matching. */ readonly path: readonly (
    string | number
  )[];
}
export interface DicomJsonResult {
  readonly data: readonly DicomDataset[];
  readonly raw: readonly DicomDataset[];
  /** Exact original JSON; parsed numbers follow JS precision. Empty for legacy 204 responses. */
  readonly rawText: string;
  readonly status: 200 | 204 | 206;
  readonly warning: string | null;
  /** Native Fetch-exposed HTTP headers, normalized to lowercase. No report/attachment URI is followed automatically. */
  readonly responseHeaders: Readonly<Record<string, string>>;
  /** Issued references only; obtaining metadata never downloads their bodies. */
  readonly bulkData: readonly DicomBulkReference[];
}
export interface DicomRetrieveOptions
  extends ClinicalRequest, DicomMultipartOptions {
  /** Explicit syntax UID or '*'. No syntax/endianness is guessed from the requested setting. */
  readonly transferSyntax?: string;
}
export interface DicomFrameOptions extends DicomRetrieveOptions {
  /** Native media type, e.g. application/octet-stream or image/jpeg. It is a request, not an image decoder or transfer-syntax validator. */
  readonly mediaType?: string;
}
export interface DicomRetrievedPart extends DicomMultipartPart {
  readonly responseStatus: 200 | 206;
  readonly warning: string | null;
  readonly contentType: string;
  readonly transferSyntax: string | null;
  readonly contentLocation: string | null;
  readonly responseContentType: string;
  readonly responseHeaders: Readonly<Record<string, string>>;
}
export interface DicomWebClient {
  readonly search: {
    studies(
      query?: DicomSearchQuery,
      request?: ClinicalRequest,
    ): Promise<DicomJsonResult>;
    series(
      scope?: { readonly studyUid?: string },
      query?: DicomSearchQuery,
      request?: ClinicalRequest,
    ): Promise<DicomJsonResult>;
    instances(
      scope?: { readonly studyUid?: string; readonly seriesUid?: string },
      query?: DicomSearchQuery,
      request?: ClinicalRequest,
    ): Promise<DicomJsonResult>;
  };
  readonly metadata: {
    study(
      studyUid: string,
      request?: ClinicalRequest,
    ): Promise<DicomJsonResult>;
    series(
      path: DicomSeriesPath,
      request?: ClinicalRequest,
    ): Promise<DicomJsonResult>;
    instance(
      path: DicomInstancePath,
      request?: ClinicalRequest,
    ): Promise<DicomJsonResult>;
  };
  readonly retrieve: {
    study(
      studyUid: string,
      options?: DicomRetrieveOptions,
    ): AsyncGenerator<DicomRetrievedPart, void, unknown>;
    series(
      path: DicomSeriesPath,
      options?: DicomRetrieveOptions,
    ): AsyncGenerator<DicomRetrievedPart, void, unknown>;
    instance(
      path: DicomInstancePath,
      options?: DicomRetrieveOptions,
    ): AsyncGenerator<DicomRetrievedPart, void, unknown>;
    /** 1-based, strictly increasing unique frame numbers. A returned part can encode several frames; no positional part-to-frame mapping is inferred. */
    frames(
      path: DicomInstancePath,
      frames: readonly number[],
      options?: DicomFrameOptions,
    ): AsyncGenerator<DicomRetrievedPart, void, unknown>;
    /** Explicit token policy: metadata alone cannot determine whether a URI is signed or bearer-protected. Only same-client issued references are accepted. */
    bulkData(
      reference: DicomBulkReference,
      options: {
        readonly authorization: "bearer" | "none";
      } & DicomFrameOptions,
    ): AsyncGenerator<DicomRetrievedPart, void, unknown>;
  };
  close(): void;
}
const attributeName = (name: string) => {
  cleanText(name, 256);
  if (
    name.split(".").length > 16 ||
    !/^(?:[0-9A-Fa-f]{8}|[A-Za-z][A-Za-z0-9]*)(?:\.(?:[0-9A-Fa-f]{8}|[A-Za-z][A-Za-z0-9]*))*$/.test(
      name,
    )
  )
    throw new DicomWebError("input");
  return name;
};
export function dicomSearchQuery(
  query: DicomSearchQuery = {},
): URLSearchParams {
  if (!query || typeof query !== "object" || Array.isArray(query))
    throw new DicomWebError("input");
  const out = new URLSearchParams();
  if (query.match !== undefined) {
    if (
      !query.match ||
      typeof query.match !== "object" ||
      Array.isArray(query.match) ||
      Object.keys(query.match).length > 128
    )
      throw new DicomWebError("input");
    for (const [key, value] of Object.entries(query.match)) {
      if (value === undefined) continue;
      attributeName(key);
      if (
        [
          "limit",
          "offset",
          "includefield",
          "fuzzymatching",
          "emptyvaluematching",
          "multiplevaluematching",
          "accept",
          "accept-charset",
        ].includes(key.toLowerCase())
      )
        throw new DicomWebError("input");
      if (
        typeof value !== "string" ||
        value.length > 4096 ||
        /[\x00-\x1f\x7f]/.test(value)
      )
        throw new DicomWebError("input");
      out.append(key, value);
    }
  }
  if (query.include !== undefined) {
    if (query.include === "all") out.set("includefield", "all");
    else {
      if (
        !Array.isArray(query.include) ||
        !query.include.length ||
        query.include.length > 256 ||
        new Set(query.include).size !== query.include.length
      )
        throw new DicomWebError("input");
      for (const key of query.include)
        out.append("includefield", attributeName(key));
    }
  }
  out.set("limit", String(boundedInteger(query.limit ?? 100, 1, 10000)));
  if (query.offset !== undefined)
    out.set("offset", String(boundedInteger(query.offset, 0, 2147483647)));
  for (const [source, target] of [
    ["fuzzyMatching", "fuzzymatching"],
    ["emptyValueMatching", "emptyvaluematching"],
    ["multipleValueMatching", "multiplevaluematching"],
  ] as const) {
    const value = query[source];
    if (value !== undefined) {
      if (typeof value !== "boolean") throw new DicomWebError("input");
      out.set(target, String(value));
    }
  }
  if (out.toString().length > 16384) throw new DicomWebError("capacity");
  return out;
}
function approvedUrl(
  input: string,
  loopback: boolean | undefined,
  prefix = false,
) {
  const url = clinicalUrl(input, loopback);
  if (input.split("?")[0].includes("\\") || /%(?:2f|5c)/i.test(url.pathname))
    throw new DicomWebError("origin");
  if (prefix) {
    if (url.search) throw new DicomWebError("input");
    if (!url.pathname.endsWith("/")) url.pathname += "/";
  }
  return url;
}
const contains = (url: URL, bases: readonly URL[]) =>
  bases.some(
    (base) =>
      base.origin === url.origin && url.pathname.startsWith(base.pathname),
  );
/** Read-only native QIDO-RS / WADO-RS. No PACS discovery, STOW write, DIMSE connection, rendering or automatic reference traversal. */
export function createDicomWebClient(input: DicomWebOptions): DicomWebClient {
  const options = { ...input },
    base = approvedUrl(options.baseUrl, options.allowHttpLoopback, true),
    transfer = clinicalTransfer(options, DicomWebError),
    jsonMax = boundedInteger(
      options.maxResponseBytes ?? 1048576,
      1024,
      67108864,
    ),
    issued = new WeakMap<object, { uri: string; source: URL }>();
  if (
    options.getAccessToken !== undefined &&
    typeof options.getAccessToken !== "function"
  )
    throw new DicomWebError("input");
  parseDicomJson("[]", options); // Validate independent JSON structure budgets before any request.
  const prefixes = (values: readonly string[] | undefined) => {
      if (
        values !== undefined &&
        (!Array.isArray(values) || values.length > 32)
      )
        throw new DicomWebError("input");
      return (values ?? []).map((v) =>
        approvedUrl(v, options.allowHttpLoopback, true),
      );
    },
    bulkBases = [base, ...prefixes(options.allowedBulkDataBases)],
    bearerBases = [base, ...prefixes(options.allowedBearerBulkDataBases)];
  const series = (p: DicomSeriesPath) =>
      "studies/" + dicomUid(p.studyUid) + "/series/" + dicomUid(p.seriesUid),
    instance = (p: DicomInstancePath) =>
      series(p) + "/instances/" + dicomUid(p.instanceUid),
    study = (uid: string) => "studies/" + dicomUid(uid);
  type Session = Awaited<ReturnType<typeof transfer.open>>;
  async function* chunks(session: Session, max: number, maxChunk = 1048576) {
    const declared = session.response.headers.get("content-length");
    if (
      declared !== null &&
      (!/^\d+$/.test(declared) || Number(declared) > max)
    )
      throw new DicomWebError("capacity");
    let size = 0,
      empty = 0;
    while (true) {
      const r = await session.read();
      if (r.done) return;
      if (
        !(r.value instanceof Uint8Array) ||
        !(r.value.buffer instanceof ArrayBuffer) ||
        r.value.length > maxChunk ||
        size + r.value.length > max
      )
        throw new DicomWebError("capacity");
      if (!r.value.length) {
        if (++empty > 1024) throw new DicomWebError("capacity");
        continue;
      }
      empty = 0;
      size += r.value.length;
      yield r.value;
    }
  }
  async function bytes(session: Session, max: number, maxChunk = 1048576) {
    const parts: Uint8Array[] = [];
    let size = 0;
    for await (const c of chunks(session, max, maxChunk)) {
      parts.push(c);
      size += c.length;
    }
    const out = new Uint8Array(size);
    let offset = 0;
    for (const p of parts) {
      out.set(p, offset);
      offset += p.length;
    }
    return out;
  }
  async function statusError(session: Session): Promise<never> {
    const raw = await bytes(session, 16384),
      contentType = session.response.headers.get("content-type");
    let text: string | null = null;
    try {
      text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        raw,
      );
    } catch {}
    throw new DicomWebError(
      "http",
      session.response.status,
      Object.freeze({ contentType, bytes: raw, text }),
    );
  }
  function references(data: readonly DicomDataset[], source: URL) {
    const out: DicomBulkReference[] = [];
    const walk = (
      dataset: DicomDataset,
      path: readonly (string | number)[],
    ) => {
      for (const [tag, a] of Object.entries(dataset)) {
        if (!a) continue;
        const here = [...path, tag];
        if (typeof a.BulkDataURI === "string") {
          const ref = Object.freeze({
            uri: a.BulkDataURI,
            vr: a.vr,
            path: Object.freeze(here),
          });
          issued.set(ref, { uri: a.BulkDataURI, source });
          out.push(ref);
        }
        if (a.vr === "SQ" && a.Value)
          for (let i = 0; i < a.Value.length; i++)
            walk(a.Value[i], here.concat(i));
      }
    };
    data.forEach((d, i) => walk(d, [i]));
    return Object.freeze(out);
  }
  async function json(
    path: string,
    query: URLSearchParams | undefined,
    request: ClinicalRequest = {},
    expected?: { studyUid: string; seriesUid?: string; instanceUid?: string },
  ): Promise<DicomJsonResult> {
    const url = new URL(path, base);
    if (query) url.search = query.toString();
    const session = await transfer.open(
      url,
      {
        method: "GET",
        accept: "application/dicom+json",
        authorize: options.getAccessToken,
      },
      request,
    );
    try {
      const status = session.response.status,
        responseHeaders = Object.freeze(
          Object.fromEntries(session.response.headers.entries()),
        );
      if (![200, 204, 206].includes(status)) return await statusError(session);
      if (status === 204) {
        if (expected) throw new DicomWebError("protocol");
        const empty = Object.freeze([]);
        return Object.freeze({
          data: empty,
          raw: empty,
          rawText: "",
          status: 204,
          responseHeaders,
          warning: session.response.headers.get("warning"),
          bulkData: Object.freeze([]),
        });
      }
      const media = dicomMediaType(
        session.response.headers.get("content-type") ?? "",
      );
      if (
        media.type !== "application/dicom+json" ||
        (media.parameters.charset &&
          media.parameters.charset.toLowerCase() !== "utf-8")
      )
        throw new DicomWebError("protocol");
      const raw = await bytes(session, jsonMax, jsonMax);
      let text: string;
      try {
        text = new TextDecoder("utf-8", {
          fatal: true,
          ignoreBOM: true,
        }).decode(raw);
      } catch {
        throw new DicomWebError("protocol");
      }
      const data = parseDicomJson(text, options);
      if (expected)
        for (const row of data)
          for (const [key, tag] of [
            ["studyUid", dicomTags.StudyInstanceUID],
            ["seriesUid", dicomTags.SeriesInstanceUID],
            ["instanceUid", dicomTags.SOPInstanceUID],
          ] as const) {
            if (expected[key] !== undefined) {
              const a = dicomAttribute(row, tag, "UI");
              if (
                !a?.Value ||
                a.Value.length !== 1 ||
                a.Value[0] !== expected[key]
              )
                throw new DicomWebError("protocol");
            }
          }
      return Object.freeze({
        data,
        raw: data,
        rawText: text,
        status: status as 200 | 206,
        responseHeaders,
        warning: session.response.headers.get("warning"),
        bulkData: references(data, url),
      });
    } finally {
      session.dispose();
    }
  }
  function mediaRequest(media: string, syntax: string | undefined) {
    const m = dicomMediaType(media);
    if (
      Object.keys(m.parameters).length ||
      !/^(?:application\/octet-stream|application\/dicom|image\/[a-z0-9.+-]+|video\/[a-z0-9.+-]+)$/.test(
        m.type,
      )
    )
      throw new DicomWebError("input");
    if (syntax !== undefined && syntax !== "*") dicomUid(syntax);
    return {
      type: m.type,
      accept:
        'multipart/related; type="' +
        m.type +
        '"' +
        (syntax === undefined ? "" : "; transfer-syntax=" + syntax) +
        ", " +
        m.type +
        (syntax === undefined ? "" : "; transfer-syntax=" + syntax),
    };
  }
  async function* retrieve(
    url: URL,
    media: string,
    request: DicomRetrieveOptions = {},
    bearer = true,
  ): AsyncGenerator<DicomRetrievedPart, void, unknown> {
    const requested = mediaRequest(media, request.transferSyntax),
      {
        maxTotal: max,
        maxPart: partMax,
        maxChunk: chunkMax,
      } = dicomMultipartLimits(request),
      session = await transfer.open(
        url,
        {
          method: "GET",
          accept: requested.accept,
          authorize: bearer ? options.getAccessToken : undefined,
        },
        request,
        true,
      );
    try {
      if (![200, 206].includes(session.response.status))
        return await statusError(session);
      const outer = dicomMediaType(
          session.response.headers.get("content-type") ?? "",
        ),
        related = outer.type === "multipart/related"
          ? dicomMediaType(outer.parameters.type ?? "")
          : null,
        status = session.response.status as 200 | 206,
        warning = session.response.headers.get("warning"),
        responseHeaders = Object.freeze(
          Object.fromEntries(session.response.headers.entries()),
        );
      if ((related ?? outer).type !== requested.type)
        throw new DicomWebError("protocol");
      const outerSyntax = outer.parameters["transfer-syntax"];
      const relatedSyntax = related?.parameters["transfer-syntax"];
      const declaredSyntaxes = (partSyntax?: string) => {
        const declared = [partSyntax, relatedSyntax, outerSyntax].filter(
          (value): value is string => value !== undefined,
        );
        if (declared.some(value => value !== declared[0]))
          throw new DicomWebError("protocol");
        const syntax = declared[0] ?? null;
        if (syntax !== null) {
          try { dicomUid(syntax); }
          catch { throw new DicomWebError("protocol"); }
          if (request.transferSyntax !== undefined && request.transferSyntax !== "*" && syntax !== request.transferSyntax)
            throw new DicomWebError("protocol");
        }
        return syntax;
      };
      const responseSyntax = declaredSyntaxes();
      const project = (part: DicomMultipartPart): DicomRetrievedPart => {
        session.check();
        const contentType = part.headers["content-type"];
        if (!contentType) throw new DicomWebError("protocol");
        const m = dicomMediaType(contentType);
        if (m.type !== requested.type) throw new DicomWebError("protocol");
        const declared = part.headers["content-length"];
        if (
          part.rawHeaderBytes.length &&
          declared !== undefined &&
          (!/^\d+$/.test(declared) || Number(declared) !== part.body.length)
        )
          throw new DicomWebError("protocol");
        const partSyntax = m.parameters["transfer-syntax"];
        const syntax = partSyntax === undefined || partSyntax === responseSyntax
          ? responseSyntax : declaredSyntaxes(partSyntax);
        return Object.freeze({
          ...part,
          responseStatus: status,
          warning,
          contentType,
          transferSyntax: syntax,
          contentLocation: part.headers["content-location"] ?? null,
          responseContentType: session.response.headers.get("content-type")!,
          responseHeaders,
        });
      };
      if (related) {
        let count = 0;
        for await (const part of readDicomMultipart(
          chunks(session, max, chunkMax),
          session.response.headers.get("content-type")!,
          request,
        )) {
          count++;
          yield project(part);
        }
        if (!count) throw new DicomWebError("protocol");
      } else {
        const body = await bytes(session, Math.min(max, partMax), chunkMax),
          headers = Object.freeze(
            Object.fromEntries(session.response.headers.entries()),
          );
        yield project(
          Object.freeze({
            index: 1,
            body,
            headers,
            rawHeaderBytes: new Uint8Array(),
          }),
        );
      }
    } finally {
      session.dispose();
    }
  }
  return Object.freeze({
    search: Object.freeze({
      studies: (query: DicomSearchQuery = {}, request: ClinicalRequest = {}) =>
        json("studies", dicomSearchQuery(query), request),
      series: (
        scope: { readonly studyUid?: string } = {},
        query: DicomSearchQuery = {},
        request: ClinicalRequest = {},
      ) =>
        json(
          scope.studyUid === undefined
            ? "series"
            : study(scope.studyUid) + "/series",
          dicomSearchQuery(query),
          request,
        ),
      instances: (
        scope: { readonly studyUid?: string; readonly seriesUid?: string } = {},
        query: DicomSearchQuery = {},
        request: ClinicalRequest = {},
      ) => {
        if (scope.seriesUid !== undefined && scope.studyUid === undefined)
          throw new DicomWebError("input");
        return json(
          scope.studyUid === undefined
            ? "instances"
            : scope.seriesUid === undefined
              ? study(scope.studyUid) + "/instances"
              : series(scope as DicomSeriesPath) + "/instances",
          dicomSearchQuery(query),
          request,
        );
      },
    }),
    metadata: Object.freeze({
      study: (uid: string, request: ClinicalRequest = {}) =>
        json(study(uid) + "/metadata", undefined, request, { studyUid: uid }),
      series: (path: DicomSeriesPath, request: ClinicalRequest = {}) =>
        json(series(path) + "/metadata", undefined, request, { ...path }),
      instance: (path: DicomInstancePath, request: ClinicalRequest = {}) =>
        json(instance(path) + "/metadata", undefined, request, { ...path }),
    }),
    retrieve: Object.freeze({
      study: (uid: string, request: DicomRetrieveOptions = {}) =>
        retrieve(new URL(study(uid), base), "application/dicom", request),
      series: (path: DicomSeriesPath, request: DicomRetrieveOptions = {}) =>
        retrieve(new URL(series(path), base), "application/dicom", request),
      instance: (path: DicomInstancePath, request: DicomRetrieveOptions = {}) =>
        retrieve(new URL(instance(path), base), "application/dicom", request),
      frames: (
        path: DicomInstancePath,
        frames: readonly number[],
        request: DicomFrameOptions = {},
      ) => {
        if (
          !Array.isArray(frames) ||
          !frames.length ||
          frames.length > 4096 ||
          frames.some(
            (n, i) =>
              !Number.isSafeInteger(n) ||
              n < 1 ||
              n > 2147483647 ||
              (i > 0 && n <= frames[i - 1]),
          )
        )
          throw new DicomWebError("input");
        const url = new URL(
          instance(path) + "/frames/" + frames.join(","),
          base,
        );
        if (url.href.length > 16384) throw new DicomWebError("capacity");
        return retrieve(
          url,
          request.mediaType ?? "application/octet-stream",
          request,
        );
      },
      bulkData: (
        ref: DicomBulkReference,
        request: {
          readonly authorization: "bearer" | "none";
        } & DicomFrameOptions,
      ) => {
        const info = ref && issued.get(ref);
        if (!info) throw new DicomWebError("state");
        if (!request || !["bearer", "none"].includes(request.authorization))
          throw new DicomWebError("input");
        let resolved: string;
        try {
          cleanText(info.uri, 16384);
          if (/\s/.test(info.uri)) throw new DicomWebError("input");
          if (info.uri.split("?")[0].includes("\\"))
            throw new DicomWebError("origin");
          resolved = new URL(info.uri, info.source).href;
        } catch (error) {
          if (error instanceof FhirError) throw error;
          throw new DicomWebError("input");
        }
        const url = approvedUrl(resolved, options.allowHttpLoopback);
        if (
          !contains(url, bulkBases) ||
          (request.authorization === "bearer" &&
            (!contains(url, bearerBases) || !options.getAccessToken))
        )
          throw new DicomWebError("origin");
        return retrieve(
          url,
          request.mediaType ?? "application/octet-stream",
          request,
          request.authorization === "bearer",
        );
      },
    }),
    close() {
      transfer.close();
    },
  });
}
