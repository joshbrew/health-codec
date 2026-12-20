import type { PcdParseOptions } from "./types.js";
import { fail, limit } from "./fields.js";
/** Snapshot and validate parser budgets before opening a feed. No I/O or backend. */
export function pcdParseOptions(
  options: PcdParseOptions = {},
): Readonly<PcdParseOptions> {
  if (
    !options ||
    typeof options !== "object" ||
    Array.isArray(options) ||
    (options.signal !== undefined &&
      !(options.signal instanceof AbortSignal)) ||
    (options.requireProfile !== undefined &&
      typeof options.requireProfile !== "boolean")
  )
    fail("input");
  if (
    (options.encoding !== undefined &&
      !["ascii", "utf-8", "iso-8859-1"].includes(options.encoding)) ||
    (options.waveforms !== undefined &&
      !["decode", "preserve"].includes(options.waveforms))
  )
    fail("input");
  const versions = options.allowedVersions ?? ["2.6"];
  if (
    !Array.isArray(versions) ||
    !versions.length ||
    versions.length > 3 ||
    new Set(versions).size !== versions.length ||
    versions.some((v) => !["2.5", "2.5.1", "2.6"].includes(v))
  )
    fail("input");
  return Object.freeze({
    ...options,
    allowedVersions: Object.freeze([...versions]),
    requireProfile: options.requireProfile ?? true,
    waveforms: options.waveforms ?? "decode",
    maxMessageBytes: limit(options.maxMessageBytes, 1048576, 16777216, 16),
    maxSegments: limit(options.maxSegments, 4096, 16384),
    maxFields: limit(options.maxFields, 65536, 1048576, 12),
    maxFieldsPerSegment: limit(options.maxFieldsPerSegment, 1024, 4096, 12),
    maxPatients: limit(options.maxPatients, 256, 1024),
    maxOrders: limit(options.maxOrders, 1024, 4096),
    maxSamples: limit(options.maxSamples, 65536, 262144),
    maxTotalSamples: limit(options.maxTotalSamples, 262144, 1048576),
  });
}
