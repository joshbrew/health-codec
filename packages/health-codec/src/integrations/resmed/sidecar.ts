import type { SourceIdentity } from "../../core/index.js";
import {
  createOwnedFileSession,
  type OwnedFileInput,
} from "../../files/owned-input.js";
import {
  binaryFile,
  fileBytes,
  importInteger,
  HealthImportError,
  checkImportAbort,
  type BinaryFileSource,
} from "../../files/binary.js";
import type { ResmedCardItem } from "./card.js";
export interface ResmedChecksumOptions {
  readonly signal?: AbortSignal;
  readonly timeoutMs?: number;
  readonly closeTimeoutMs?: number;
  /** Default64KiB,hard1MiB. Opaque vendor format,not an assumed integer or checksum polynomial. */
  readonly maxBytes?: number;
}
export interface ResmedChecksumReading {
  readonly file: ResmedCardItem;
  readonly source: Readonly<SourceIdentity>;
  readonly data: {
    readonly kind: "resmed-checksum-sidecar";
    readonly verification: "unverified-vendor-format";
    readonly raw: Uint8Array;
  };
  /** Filename-related candidates only;plain/compressed counterparts are never silently preferred. */
  readonly companions: readonly ResmedCardItem[];
  readonly close: { readonly forced: boolean };
  readonly complete: boolean;
}
/** Internal bounded opaque sidecar read on the one shared owner. No vendor CRC/authentication inference. */
export async function loadResmedChecksum(
  open: (signal: AbortSignal) => OwnedFileInput | Promise<OwnedFileInput>,
  options: ResmedChecksumOptions,
) {
  const max = importInteger(options.maxBytes ?? 65536, 1, 1024 ** 2),
    signal = options.signal ?? new AbortController().signal;
  const session = createOwnedFileSession(
    undefined,
    {
      open: (_, s) => open(s),
      timeoutMs: options.timeoutMs,
      closeTimeoutMs: options.closeTimeoutMs,
      initialize: async (input, s) => {
        const source =
          input instanceof Uint8Array ||
          (typeof Blob !== "undefined" && input instanceof Blob)
            ? binaryFile(input)
            : (input as BinaryFileSource);
        if (!source || !Number.isSafeInteger(source.size) || source.size < 1)
          throw new HealthImportError("input");
        if (source.size > max) throw new HealthImportError("capacity");
        const raw = await fileBytes(source, 0, source.size, s);
        return raw.constructor === Uint8Array ? raw : new Uint8Array(raw);
      },
    },
    signal,
  );
  let raw: Uint8Array;
  try {
    await session.ready;
    raw = session.state();
  } finally {
    await session.close();
  }
  checkImportAbort(signal);
  const close = await session.close();
  return { raw, close };
}
