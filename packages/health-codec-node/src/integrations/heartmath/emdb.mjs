import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import {
  emWaveSessionDevice,
  emWaveMetadataKinds,
  emWaveInt32Fields,
  emWaveOpaqueFields,
  emWaveBlobFields,
} from "health-codec/files/heartmath-emdb";
import {
  openNativeRequests,
  nativeObject,
  nativeInteger,
  nativePath,
  nativeList,
} from "../../transports/process/native-requests.mjs";
export class EmWaveDatabaseError extends Error {
  constructor(code, nativeStatus) {
    super(`emWave database: ${code}`);
    this.name = "EmWaveDatabaseError";
    this.code = code;
    if (nativeStatus !== undefined) this.nativeStatus = nativeStatus;
  }
}
const E = EmWaveDatabaseError,
  object = (v, k) => nativeObject(v, k, E),
  integer = (v, a, b) => nativeInteger(v, a, b, E);
const schema = Object.freeze([
    ...Object.entries(emWaveMetadataKinds),
    ["Pulse", "u16"],
    ...emWaveInt32Fields.map((f) => [f, "i32"]),
    ...emWaveOpaqueFields.map((f) => [f, "opaque"]),
  ]),
  schemaSha = createHash("sha256")
    .update(schema.map((v) => v.join(":")).join(";"))
    .digest("hex");
const signed64 = (v) => {
  if (
    typeof v !== "bigint" &&
    (typeof v !== "number" || !Number.isSafeInteger(v))
  )
    throw new E("format");
  const n = BigInt(v);
  if (n < -(1n << 63n) || n > (1n << 63n) - 1n) throw new E("format");
  return n;
};
function pin(input) {
  const v = object(input, [
    "source",
    "parser",
    "ibiUnit",
    "sampledIbiRateHz",
    "ppg",
    "path",
    "pythonExecutable",
    "timeoutMs",
    "closeTimeoutMs",
    "leaseMs",
    "maxDatabaseBytes",
    "maxSqlSteps",
  ]);
  const parser = { ...v.parser, expected: { ...v.parser?.expected } };
  // Keep one canonical8MiB wire envelope;raw source chunks must fit alongside metadata/base64.
  parser.maxBlockBytes = integer(parser.maxBlockBytes ?? 1048576, 1, 4194304);
  return Object.freeze({
    ...v,
    parser,
    pythonExecutable: nativePath(v.pythonExecutable, E),
    path: nativePath(v.path, E),
    timeoutMs: integer(v.timeoutMs ?? 5000, 1, 120000),
    closeTimeoutMs: integer(v.closeTimeoutMs ?? 2000, 1, 30000),
    leaseMs: integer(v.leaseMs ?? 30000, 1000, 60000),
    maxDatabaseBytes: integer(
      v.maxDatabaseBytes ?? 512 * 1024 ** 2,
      1,
      64 * 1024 ** 3,
    ),
    maxSqlSteps: integer(v.maxSqlSteps ?? 1000000, 1000, 10000000),
  });
}
async function openDatabase(o, signal) {
  const pipe = openNativeRequests(
    { ...o, signal },
    {
      helper: fileURLToPath(new URL("./emdb.py", import.meta.url)),
      Error: E,
      claim: false,
    },
  );
  const args = {
    path: o.path,
    clientRecId: o.parser.expected.clientRecId,
    testRecId: o.parser.expected.testRecId,
    schema,
    leaseMs: o.leaseMs,
    timeoutMs: o.timeoutMs,
    maxDatabaseBytes: o.maxDatabaseBytes,
    maxSqlSteps: o.maxSqlSteps,
    maxSessionBytes: o.parser.maxSessionBytes ?? 64 * 1024 ** 2,
    maxMetadataBytes: o.parser.maxMetadataBytes ?? 32768,
    maxBlockBytes: o.parser.maxBlockBytes,
  };
  let result;
  try {
    result = await pipe.initialize("manage", args, (value) => {
      const r = object(value, ["databaseVersion", "row", "info"]);
      if (signed64(r.databaseVersion) !== 9n) throw new E("unsupported");
      const info = object(r.info, [
        "profile",
        "pythonVersion",
        "sqliteVersion",
        "schemaSha256",
        "columns",
        "rowIdBits",
        "readOnly",
        "snapshot",
        "textEncoding",
        "testRecId",
        "clientRecId",
        "leaseMs",
      ]);
      if (
        info.profile !== "emwave-db9-incremental" ||
        info.schemaSha256 !== schemaSha ||
        info.columns !== 35 ||
        info.rowIdBits !== 64 ||
        info.readOnly !== true ||
        info.snapshot !== "single-read-transaction" ||
        !["utf-8", "utf-16-le", "utf-16-be"].includes(info.textEncoding) ||
        !/^\d+\.\d+\.\d+$/.test(info.pythonVersion) ||
        !/^\d+\.\d+\.\d+$/.test(info.sqliteVersion) ||
        signed64(info.testRecId) !== signed64(args.testRecId) ||
        signed64(info.clientRecId) !== signed64(args.clientRecId) ||
        info.leaseMs !== o.leaseMs
      )
        throw new E("metadata");
      return {
        databaseVersion: r.databaseVersion,
        row: object(r.row, [
          ...Object.keys(emWaveMetadataKinds),
          ...emWaveBlobFields,
        ]),
        info: Object.freeze(info),
      };
    });
  } catch (error) {
    await pipe.close();
    throw error;
  }
  const sizes = new Map(),
    row = { ...result.row };
  const read = async (requests, readSignal) => {
    if (readSignal?.aborted) throw new E("aborted");
    const list = nativeList(requests, 1, 11, E).map((r) => {
      const v = object(r, ["field", "offset", "length"]);
      if (!sizes.has(v.field)) throw new E("input");
      return {
        field: v.field,
        offset: integer(v.offset, 0, sizes.get(v.field)),
        length: integer(
          v.length,
          0,
          Math.min(o.parser.maxBlockBytes, sizes.get(v.field) - v.offset),
        ),
      };
    });
    if (
      new Set(list.map((r) => r.field)).size !== list.length ||
      list.reduce((n, r) => n + r.length, 0) > o.parser.maxBlockBytes
    )
      throw new E("capacity");
    return pipe.request(
      "ranges",
      (values) => {
        if (!Array.isArray(values) || values.length !== list.length)
          throw new E("format");
        return values.map((v, i) => {
          if (
            !(v instanceof Uint8Array) ||
            v.length !== list[i].length ||
            v.buffer.byteLength > o.parser.maxBlockBytes
          )
            throw new E("format");
          return v;
        });
      },
      { requests: list },
    );
  };
  try {
    for (const f of emWaveBlobFields) {
      const v = row[f];
      if (v !== null && typeof v === "object") {
        const d = object(v, ["bytes"]);
        const size = integer(d.bytes, 0, args.maxSessionBytes);
        sizes.set(f, size);
        row[f] = {
          size,
          read: (offset, length, readSignal) =>
            read([{ field: f, offset, length }], readSignal).then((v) => v[0]),
        };
      }
    }
    let closeReceipt;
    const database = Object.freeze({
      metadata: () => result.info,
      get closed() {
        return pipe.closed;
      },
      get lastFailure() {
        return pipe.lastFailure;
      },
      get lastCloseReceipt() {
        return closeReceipt;
      },
      stats: async () => {
        const s = await pipe.request("stats", (v) => {
          const s = object(v, [
            "rangeCalls",
            "blobBytesRead",
            "maxRangeBytes",
            "openBlobHandles",
            "sqlSteps",
            "clientReadAttempts",
            "metadataUtf8Bytes",
          ]);
          for (const n of Object.values(s))
            integer(n, 0, Number.MAX_SAFE_INTEGER);
          if (
            s.clientReadAttempts !== 0 ||
            s.openBlobHandles > 11 ||
            s.maxRangeBytes > o.parser.maxBlockBytes
          )
            throw new E("metadata");
          return s;
        });
        return Object.freeze({ ...s, transport: Object.freeze(pipe.stats()) });
      },
    });
    return {
      input: { databaseVersion: result.databaseVersion, row, readBatch: read },
      close: async () => (closeReceipt = await pipe.close()),
      database,
    };
  } catch (e) {
    await pipe.close();
    throw e;
  }
}
/** Lazy host-fixed database/session adapter. Setup is empty;no remote path,SQL,owner or interpreter selection. */
export function emWaveDatabaseDevice(options) {
  const o = pin(options);
  let current, lastFailure;
  const active = () => {
    if (!current || current.closed) throw new E("closed");
    return current;
  };
  const tools = Object.freeze({
    get closed() {
      return !current || current.closed;
    },
    get lastFailure() {
      return lastFailure ?? current?.lastFailure;
    },
    get lastCloseReceipt() {
      return current?.lastCloseReceipt;
    },
    metadata: () => active().metadata(),
    stats: () => Promise.resolve().then(() => active().stats()),
  });
  const {
    pythonExecutable,
    path,
    leaseMs,
    maxDatabaseBytes,
    maxSqlSteps,
    ...core
  } = o;
  const definition = emWaveSessionDevice({
    ...core,
    open: async (input, signal) => {
      const v = object(input, []);
      if (Object.keys(v).length) throw new E("input");
      let owned;
      try {
        owned = await openDatabase(o, signal);
        lastFailure = undefined;
      } catch (error) {
        lastFailure = error instanceof E ? error : new E("format");
        throw error;
      }
      current = owned.database;
      return owned;
    },
  });
  return {
    ...definition,
    api: Object.freeze({
      connection: () => definition.api.connection(),
      stats: () => definition.api.stats(),
      get lastCloseResult() {
        return definition.api.lastCloseResult;
      },
      database: () => tools,
    }),
  };
}
