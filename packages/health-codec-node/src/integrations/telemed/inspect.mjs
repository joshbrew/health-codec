import { open } from "node:fs/promises";
import { createHash } from "node:crypto";
import {
  nativeObject,
  nativeInteger,
  nativePath,
} from "../../transports/process/native-validation.mjs";
import contract from "./wrapper-contract.json" with { type: "json" };

export class TelemedInspectionError extends Error {
  constructor(code) {
    super(`TELEMED wrapper inspection: ${code}`);
    this.name = "TelemedInspectionError";
    this.code = code;
  }
}
const E = TelemedInspectionError;
const blockers = Object.freeze([
  "implicit-scan-start",
  "unbounded-native-wait",
  "unsynchronized-global-buffers",
  "copy-time-not-acquisition-time",
  "unverified-image-buffer-layout",
  "unverified-runtime-and-shutdown",
]);
/** Bounded PE metadata parser. Does not map/execute the image, resolve imports or register COM. */
function pe(bytes) {
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
    size = bytes.length;
  const range = (at, count) => {
    if (
      !Number.isSafeInteger(at) ||
      !Number.isSafeInteger(count) ||
      at < 0 ||
      count < 0 ||
      at + count > size
    )
      throw new E("format");
    return at;
  };
  const u16 = (at) => d.getUint16(range(at, 2), true),
    u32 = (at) => d.getUint32(range(at, 4), true);
  if (u16(0) !== 0x5a4d) throw new E("format");
  const nt = u32(0x3c);
  if (u32(nt) !== 0x4550) throw new E("format");
  const coff = nt + 4,
    machine = u16(coff),
    count = u16(coff + 2),
    optionalBytes = u16(coff + 16),
    characteristics = u16(coff + 18),
    optional = coff + 20;
  if (count < 1 || count > 96 || !(characteristics & 0x2000))
    throw new E("format");
  range(optional, optionalBytes);
  const magic = u16(optional),
    plus = magic === 0x20b;
  if (!plus && magic !== 0x10b) throw new E("format");
  const directoryOffset = plus ? 112 : 96;
  if (optionalBytes < directoryOffset + 8) throw new E("format");
  if (u32(optional + (plus ? 108 : 92)) < 1) throw new E("format");
  const headers = u32(optional + 60);
  if (headers < optional + optionalBytes + count * 40 || headers > size)
    throw new E("format");
  const sections = [];
  for (let i = 0; i < count; i++) {
    const at = optional + optionalBytes + i * 40;
    range(at, 40);
    const virtualSize = u32(at + 8),
      rva = u32(at + 12),
      rawSize = u32(at + 16),
      rawOffset = u32(at + 20),
      span = Math.max(virtualSize, rawSize);
    if (rawSize) {
      range(rawOffset, rawSize);
      if (rawOffset < headers) throw new E("format");
    }
    if (rva + span > 0x100000000 || rva < headers) throw new E("format");
    for (const previous of sections)
      if (
        span &&
        previous.span &&
        rva < previous.rva + previous.span &&
        previous.rva < rva + span
      )
        throw new E("format");
    sections.push({ rva, span, rawSize, rawOffset });
  }
  const locate = (rva, n) => {
    if (rva < headers && rva + n <= headers) {
      range(rva, n);
      return { offset: rva, end: headers };
    }
    for (const s of sections)
      if (
        rva >= s.rva &&
        rva - s.rva < s.rawSize &&
        rva - s.rva + n <= s.rawSize
      ) {
        const offset = s.rawOffset + rva - s.rva;
        range(offset, n);
        return { offset, end: s.rawOffset + s.rawSize };
      }
    throw new E("format");
  };
  const ascii = (rva) => {
    const { offset, end } = locate(rva, 1);
    let s = "";
    for (let i = offset; i < end && i < offset + 256; i++) {
      const c = bytes[i];
      if (c === 0) {
        if (!s.length) throw new E("format");
        return s;
      }
      if (c < 33 || c > 126) throw new E("format");
      s += String.fromCharCode(c);
    }
    throw new E("format");
  };
  const exportRva = u32(optional + directoryOffset),
    exportBytes = u32(optional + directoryOffset + 4);
  if (!exportRva || exportBytes < 40 || exportRva + exportBytes > 0x100000000)
    throw new E("format");
  const exp = locate(exportRva, exportBytes).offset,
    functions = u32(exp + 20),
    names = u32(exp + 24);
  if (functions > 4096 || names > 4096) throw new E("capacity");
  const functionTable = functions
      ? locate(u32(exp + 28), functions * 4).offset
      : 0,
    nameTable = names ? locate(u32(exp + 32), names * 4).offset : 0,
    ordinalTable = names ? locate(u32(exp + 36), names * 2).offset : 0;
  const named = new Set(),
    ordinals = new Set(),
    exports = [],
    forwardedExports = [];
  for (let i = 0; i < names; i++) {
    const name = ascii(u32(nameTable + i * 4)),
      ordinal = u16(ordinalTable + i * 2);
    if (named.has(name) || ordinal >= functions) throw new E("format");
    named.add(name);
    ordinals.add(ordinal);
    const target = u32(functionTable + ordinal * 4);
    if (!target) continue;
    if (target >= exportRva && target < exportRva + exportBytes)
      forwardedExports.push(Object.freeze({ name, target: ascii(target) }));
    else locate(target, 1);
    exports.push(name);
  }
  let unnamedExports = 0;
  for (let i = 0; i < functions; i++)
    if (!ordinals.has(i) && u32(functionTable + i * 4)) unnamedExports++;
  const architecture =
    { 0x14c: "ia32", 0x8664: "x64", 0xaa64: "arm64" }[machine] ?? "unknown";
  if (
    (architecture === "ia32" && plus) ||
    (["x64", "arm64"].includes(architecture) && !plus)
  )
    throw new E("format");
  return {
    machine,
    architecture,
    peFormat: plus ? "PE32+" : "PE32",
    sections: count,
    exportNames: Object.freeze(exports.sort()),
    forwardedExports: Object.freeze(forwardedExports),
    unnamedExports,
  };
}
/** Read-only file inspection;never LoadLibrary,COM,spawn,install or scanner I/O. */
export async function inspectTelemedWrapper(input) {
  const o = nativeObject(
      input,
      ["libraryPath", "expectedSha256", "maxFileBytes", "signal"],
      E,
    ),
    libraryPath = nativePath(o.libraryPath, E),
    maxFileBytes = nativeInteger(
      o.maxFileBytes ?? 16 * 1024 ** 2,
      0,
      64 * 1024 ** 2,
      E,
    );
  if (
    o.expectedSha256 !== undefined &&
    (typeof o.expectedSha256 !== "string" ||
      !/^[0-9a-f]{64}$/i.test(o.expectedSha256))
  )
    throw new E("input");
  if (o.signal !== undefined && !(o.signal instanceof AbortSignal))
    throw new E("input");
  const check = () => {
    if (o.signal?.aborted) throw new E("aborted");
  };
  check();
  let file, bytes;
  try {
    file = await open(libraryPath, "r");
    check();
    const stat = await file.stat();
    if (!stat.isFile()) throw new E("input");
    if (!Number.isSafeInteger(stat.size) || stat.size > maxFileBytes)
      throw new E("capacity");
    bytes = Buffer.alloc(stat.size);
    let at = 0;
    while (at < bytes.length) {
      check();
      const { bytesRead } = await file.read(
        bytes,
        at,
        Math.min(1024 ** 2, bytes.length - at),
        at,
      );
      check();
      if (!bytesRead) throw new E("format");
      at += bytesRead;
    }
    check();
    if ((await file.stat()).size !== bytes.length) throw new E("format");
  } catch (error) {
    if (error instanceof E) throw error;
    throw new E("io");
  } finally {
    if (file)
      try {
        await file.close();
      } catch {
        throw new E("io");
      }
  }
  check();
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  if (o.expectedSha256 && sha256 !== o.expectedSha256.toLowerCase())
    throw new E("integrity");
  const info = pe(bytes),
    forwarded = new Set(info.forwardedExports.map((r) => r.name)),
    missingExports = contract.expectedExports.filter(
      (name) => !info.exportNames.includes(name) || forwarded.has(name),
    );
  return Object.freeze({
    ...info,
    fileBytes: bytes.length,
    sha256,
    expectedSha256Matched: o.expectedSha256 ? true : null,
    sourcePackageVersion: contract.wrapperVersion,
    matchedSnapshots: Object.freeze(
      contract.knownArtifacts
        .filter((a) => a.bytes === bytes.length && a.sha256 === sha256)
        .map((a) => a.id),
    ),
    missingExports: Object.freeze(missingExports),
    unexpectedExports: Object.freeze(
      info.exportNames.filter((n) => !contract.expectedExports.includes(n)),
    ),
    expectedExportsPresent: missingExports.length === 0,
    processPlatform: process.platform,
    processArchitecture: process.arch,
    architectureMatchesProcess: info.architecture === process.arch,
    platformMatches: process.platform === "win32",
    inspectionOnly: true,
    libraryLoaded: false,
    nativeDeviceAccess: false,
    runtimeCompatibilityVerified: false,
    blockers,
  });
}
