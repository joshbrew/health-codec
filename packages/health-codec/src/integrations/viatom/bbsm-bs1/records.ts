import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes, encodeViatomRequest } from "../codec.js";
import { viatomSdkText } from "../sdk-info.js";
import { viatomSdkSignedByteText } from "../sdk-text.js";
import type {
  ViatomBs1FileName,
  ViatomBs1FileEntry,
  ViatomBs1FileList,
  ViatomBs1FileData,
  ViatomBs1FileContent,
} from "./record-types.js";
const trim = (s: string) =>
  s.replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, "");
/** Internal source-specific label; do not turn SDK byte-char names into UTF8 for wire selection. */
export function bs1FileDisplayName(selection: ViatomBs1FileName): string {
  if (typeof selection === "string") return selection;
  if (!selection || typeof selection !== "object" || Array.isArray(selection))
    throw new ViatomError("input");
  return trim(viatomSdkSignedByteText(viatomBytes(selection.raw, 16, 16)));
}
/** Snapshot a source directory selector so caller mutation cannot change an awaiting transfer. */
export function snapshotBs1FileName(
  selection: ViatomBs1FileName,
): ViatomBs1FileName {
  if (typeof selection === "string") {
    bs1FileNameBody(selection);
    return selection;
  }
  if (!selection || typeof selection !== "object" || Array.isArray(selection))
    throw new ViatomError("input");
  const raw = viatomBytes(selection.raw, 16, 16),
    sdkName = trim(viatomSdkSignedByteText(raw));
  if (!sdkName) throw new ViatomError("input");
  return { raw, index: 0, sdkName, utf8: viatomSdkText(raw, true), size: null };
}
/** Source F2:16 exact name bytes + zeroLE32 initial offset. String overflow/lossy text is rejected rather than SDK truncation. */
export function bs1FileNameBody(selection: ViatomBs1FileName): Uint8Array {
  let name: Uint8Array;
  if (typeof selection === "string") {
    if (
      !selection ||
      selection === "." ||
      selection === ".." ||
      /[\u0000-\u001f\u007f/\\:*?"<>|]/.test(selection)
    )
      throw new ViatomError("input");
    name = new TextEncoder().encode(selection);
    if (name.length > 16 || new TextDecoder().decode(name) !== selection)
      throw new ViatomError("input");
  } else {
    if (!selection || typeof selection !== "object" || Array.isArray(selection))
      throw new ViatomError("input");
    name = viatomBytes(selection.raw, 16, 16);
    if (!trim(viatomSdkSignedByteText(name))) throw new ViatomError("input");
  }
  const body = new Uint8Array(20);
  body.set(name);
  return body;
}
/** Internal finite F2/F3/F4 selector only; no delete/reset/auth/clock commands. */
export function encodeBs1FileCommand(
  command: number,
  body: Uint8Array,
  counter: number,
) {
  const n =
    command === 242 ? 20 : command === 243 ? 4 : command === 244 ? 0 : -1;
  if (n < 0 || body.length !== n) throw new ViatomError("unsupported");
  return encodeViatomRequest("oxy2", command, counter, body);
}
function readList(raw: Uint8Array, maxFiles: number): ViatomBs1FileList | null {
  const count = raw[0];
  if (count > maxFiles) throw new ViatomError("capacity");
  const end = 1 + 16 * count;
  if (end > raw.length) return null;
  const files: ViatomBs1FileEntry[] = Array.from(
    { length: count },
    (_, index) => {
      const name = raw.slice(1 + index * 16, 17 + index * 16);
      return {
        raw: name,
        index,
        sdkName: trim(viatomSdkSignedByteText(name)),
        utf8: viatomSdkText(name, true),
        size: null,
      };
    },
  );
  return {
    kind: "file-list",
    raw,
    countRaw: count,
    sdkCountSigned: (count << 24) >> 24,
    sdkWouldSkipEntries: count >= 128,
    files,
    sdkFileNames: count < 128 ? files.map((f) => f.sdkName) : [],
    clockBasis: "not-established",
    extensions: raw.slice(end),
  };
}
/** Complete unsigned directory, exact source signed-byte/text views and unknown suffix. No cross-request accumulation or filename/date inference. */
export function decodeViatomBs1FileList(
  input: Uint8Array,
  maxFiles = 255,
): ViatomBs1FileList {
  const max = viatomBound(maxFiles, 1, 255),
    raw = viatomBytes(input, 1, 65535),
    result = readList(raw, max);
  if (!result) throw new ViatomError("format");
  return result;
}
/** Internal reader of validated owned plaintext body; caller owns header policy. */
export function decodeBs1FileData(
  command: number,
  raw: Uint8Array,
  maxFiles: number,
): ViatomBs1FileData | null {
  if (command === 241 && raw.length >= 1) return readList(raw, maxFiles);
  if (command === 242 && raw.length >= 4) {
    const d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
    return {
      kind: "file-start",
      raw,
      declaredBytesRaw: d.getUint32(0, true),
      sdkDeclaredBytes: d.getInt32(0, true),
      extensions: raw.slice(4),
    };
  }
  if (command === 243 || command === 244)
    return { kind: command === 243 ? "file-data" : "file-end", raw };
  return null;
}
/** Source DTO only: preserves the entire bounded opaque file; no sensor schema or integrity/clock invented. */
export function decodeViatomBs1FileContent(
  fileName: string,
  input: Uint8Array,
  maxBytes = 4194304,
): ViatomBs1FileContent {
  return bs1OwnedFileContent(
    fileName,
    viatomBytes(input, 1, viatomBound(maxBytes, 1, 67108864)),
  );
}
/** Internal owned-data path: the bounded transfer already allocated/copies exactly once. DTO and download share that authoritative buffer. */
export function bs1OwnedFileContent(
  fileName: string,
  content: Uint8Array,
): ViatomBs1FileContent {
  if (typeof fileName !== "string" || !fileName || fileName.length > 256)
    throw new ViatomError("input");
  return {
    kind: "file-content",
    fileName,
    content,
    layout: "sdk139-uninterpreted-content",
    clockBasis: "not-established",
    integrity: "not-established",
  };
}
/** Dynamic source string storage retained by a parsed directory (all typed arrays charged by the session). */
export function bs1FileStringBytes(data: unknown): number {
  const d = data as ViatomBs1FileData;
  return d.kind === "file-list"
    ? d.files.reduce(
        (n, f) =>
          n +
          2 *
            (f.sdkName.length +
              (f.utf8.value?.length ?? 0) +
              f.utf8.sdk.length),
        0,
      )
    : 0;
}
