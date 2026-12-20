import {
  boundedInteger,
  FhirError,
  type ClinicalHttpOptions,
} from "../fhir/http.js";
import { bulkJson } from "./ndjson.js";
import type { OperationOutcome } from "../fhir/r4.js";
export class FhirBulkError extends FhirError {
  constructor(
    code: FhirError["code"],
    status?: number,
    outcome?: OperationOutcome,
    readonly retryAfterMs: number | null = null,
  ) {
    super(code, status, outcome);
    this.name = "FhirBulkError";
  }
}
/** Seconds or HTTP-date. Never shorten a server delay; impossible/invalid values fail instead of causing an immediate retry. */
export function bulkRetryAfter(
  value: string | null,
  now = Date.now(),
): number | null {
  if (value === null) return null;
  if (value.length > 128) throw new FhirBulkError("protocol");
  let n: number;
  if (/^\d+$/.test(value)) n = Number(value) * 1000;
  else {
    const date = Date.parse(value);
    if (!Number.isFinite(date) || !/^\w{3}, /.test(value))
      throw new FhirBulkError("protocol");
    n = Math.max(0, date - now);
  }
  if (!Number.isSafeInteger(n) || n < 0) throw new FhirBulkError("protocol");
  return n;
}
import { clinicalTransfer } from "../../clinical/transfer.js";
export function bulkTransport(options: ClinicalHttpOptions) {
  const transfer = clinicalTransfer(options, FhirBulkError),
    jsonMax = boundedInteger(
      options.maxResponseBytes ?? 1048576,
      1024,
      8388608,
    );
  return Object.freeze({
    signal: transfer.signal,
    close: transfer.close,
    async open(...args: Parameters<typeof transfer.open>) {
      const session = await transfer.open(...args),
        { response, read } = session;
      return {
        ...session,
        async json() {
          const declared = response.headers.get("content-length");
          if (
            declared !== null &&
            (!/^\d+$/.test(declared) || Number(declared) > jsonMax)
          )
            throw new FhirBulkError("capacity");
          let size = 0;
          const chunks: Uint8Array[] = [];
          while (true) {
            const r = await read();
            if (r.done) break;
            if (
              !(r.value instanceof Uint8Array) ||
              size + r.value.length > jsonMax
            )
              throw new FhirBulkError("capacity");
            chunks.push(r.value);
            size += r.value.length;
          }
          if (!size) return { data: null, rawText: "" };
          const type = (response.headers.get("content-type") ?? "")
            .split(";")[0]
            .trim()
            .toLowerCase();
          if (
            response.ok &&
            !["application/json", "application/fhir+json"].includes(type)
          )
            throw new FhirBulkError("protocol", response.status);
          const bytes = new Uint8Array(size);
          let offset = 0;
          for (const c of chunks) {
            bytes.set(c, offset);
            offset += c.length;
          }
          let rawText: string;
          try {
            rawText = new TextDecoder("utf-8", {
              fatal: true,
              ignoreBOM: true,
            }).decode(bytes);
          } catch {
            throw new FhirBulkError("protocol");
          }
          if (!["application/json", "application/fhir+json"].includes(type))
            return { data: null, rawText };
          return { data: bulkJson(rawText), rawText };
        },
      };
    },
  });
}
