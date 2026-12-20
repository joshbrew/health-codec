import { parentPort, workerData as config } from "node:worker_threads";
import { open, stat } from "node:fs/promises";
import {
  openWfdb,
  openWfdbAnnotations,
  WfdbError,
} from "health-codec/files/wfdb";
const handles = new Map(),
  sources = new Map(),
  annotations = new Map();
const sourcePaths = new WeakMap();
let codecId = 0;
const codecRequests = new Map();
parentPort.on("message", (m) => {
  if (m.type !== "flac-reply") return;
  const p = codecRequests.get(m.id);
  if (!p) return;
  codecRequests.delete(m.id);
  if (m.code) p.reject(new WfdbError(m.code));
  else p.resolve(m);
});
const codecRequest = (method, path, data = {}) =>
  new Promise((resolve, reject) => {
    const id = ++codecId;
    codecRequests.set(id, { resolve, reject });
    parentPort.postMessage({ type: "flac", id, method, path, data });
  });
const flac = {
  async open({ source, info }) {
    const path = sourcePaths.get(source);
    if (!path) throw new WfdbError("input");
    const opened = await codecRequest("open", path),
      v = opened.value;
    if (
      v.channels !== info.channels ||
      v.bits !== info.bitsPerSample ||
      (info.samples !== null && BigInt(v.samples) !== info.samples)
    )
      throw new WfdbError("format");
    let closed = false;
    return {
      async close() {
        closed = true;
      },
      async read(start, count) {
        if (closed) throw new WfdbError("closed");
        const { bytes } = await codecRequest("read", path, {
          start: start.toString(),
          count,
        });
        if (
          !(bytes instanceof Uint8Array) ||
          bytes.length !== count * info.channels * 4
        )
          throw new WfdbError("io");
        if (new Uint8Array(new Uint32Array([1]).buffer)[0] !== 1)
          for (let i = 0; i < bytes.length; i += 4) {
            const a = bytes[i],
              b = bytes[i + 1];
            bytes[i] = bytes[i + 3];
            bytes[i + 1] = bytes[i + 2];
            bytes[i + 2] = b;
            bytes[i + 3] = a;
          }
        return new Int32Array(
          bytes.buffer,
          bytes.byteOffset,
          bytes.byteLength / 4,
        );
      },
    };
  },
};
let recording,
  busy = false;
const code = (e) => (e instanceof WfdbError ? e.code : "io");
async function file(path) {
  if (sources.has(path)) return sources.get(path);
  const info = await stat(path);
  if (
    !info.isFile() ||
    !Number.isSafeInteger(info.size) ||
    info.size > config.options.maxFileBytes
  )
    throw new WfdbError("bounds");
  const source = {
    size: info.size,
    async read(offset, length) {
      let handle = handles.get(path);
      if (handle) handles.delete(path);
      else {
        if (handles.size >= 16) {
          const [p, h] = handles.entries().next().value;
          handles.delete(p);
          await h.close();
        }
        handle = await open(path, "r");
        const current = await handle.stat();
        if (!current.isFile() || current.size !== info.size) {
          await handle.close();
          throw new WfdbError("io");
        }
      }
      handles.set(path, handle);
      const bytes = new Uint8Array(length);
      let done = 0;
      while (done < length) {
        const { bytesRead } = await handle.read(
          bytes,
          done,
          length - done,
          offset + done,
        );
        if (!bytesRead) throw new WfdbError("truncated");
        done += bytesRead;
      }
      return bytes;
    },
  };
  sources.set(path, source);
  sourcePaths.set(source, path);
  return source;
}
async function input(r) {
  const files = {};
  for (const [name, path] of Object.entries(r.signalFiles))
    Object.defineProperty(files, name, {
      value: await file(path),
      enumerable: true,
    });
  const segments = {};
  for (const [name, value] of Object.entries(r.segments))
    Object.defineProperty(segments, name, {
      value: await input(value),
      enumerable: true,
    });
  return {
    header: await file(r.headerPath),
    files,
    segments,
    frames: r.frames,
    ...(config.flac ? { flac } : {}),
  };
}
async function close() {
  await recording?.close();
  for (const i of annotations.values()) await i.close();
  await Promise.allSettled([...handles.values()].map((h) => h.close()));
  handles.clear();
}
function transfers(v, seen = new Set(), buffers = new Set()) {
  if (!v || typeof v !== "object" || seen.has(v)) return;
  seen.add(v);
  if (ArrayBuffer.isView(v)) {
    if (v.buffer instanceof ArrayBuffer) buffers.add(v.buffer);
  } else if (v instanceof ArrayBuffer) buffers.add(v);
  else for (const q of Object.values(v)) transfers(q, seen, buffers);
  return buffers;
}
try {
  recording = await openWfdb(await input(config.record), config.options);
  parentPort.postMessage({
    type: "ready",
    manifest: {
      ...recording.manifest,
      annotators: Object.keys(config.annotations),
    },
  });
  parentPort.on("message", async (m) => {
    if (m.type === "flac-reply") return;
    if (busy) {
      parentPort.postMessage({ type: "reply", id: m.id, code: "busy" });
      return;
    }
    busy = true;
    try {
      let value;
      if (m.method === "signals") value = await recording.readSignals(m.data);
      else if (m.method === "checksums")
        value = await recording.verifyChecksums();
      else if (m.method === "annotations") {
        const name = m.data.annotator;
        if (!Object.hasOwn(config.annotations, name))
          throw new WfdbError("input");
        let cursor = annotations.get(name);
        if (!cursor) {
          const binding = config.annotations[name];
          cursor = openWfdbAnnotations(await file(binding.path), {
            ...config.options,
            format: binding.format,
            clockId:
              binding.clockId ??
              "wfdb:" + recording.manifest.header.recordName + ":" + name,
            sampleRateHz: binding.sampleRateHz,
          });
          annotations.set(name, cursor);
        }
        value = await cursor.read({ limit: m.data.limit });
      } else throw new WfdbError("input");
      // Header raw buffers belong to the persistent manifest and must not be detached by replies.
      if (m.method === "signals") {
        const owned = new Set();
        const parts = value.parts.map((part) => {
          if (part.kind !== "signals") return part;
          for (const c of part.channels) {
            owned.add(c.digital.buffer);
            owned.add(c.valid.buffer);
          }
          for (const r of part.raw) owned.add(r.bytes.buffer);
          return {
            ...part,
            header: undefined,
            channels: part.channels.map((c) => ({
              ...c,
              signal: undefined,
              signalIndex: c.signal.index,
            })),
          };
        });
        parentPort.postMessage(
          { type: "reply", id: m.id, value: { ...value, parts } },
          [...owned],
        );
      } else
        parentPort.postMessage(
          { type: "reply", id: m.id, value },
          m.method === "annotations" ? [...(transfers(value) ?? [])] : [],
        );
    } catch (e) {
      parentPort.postMessage({ type: "reply", id: m.id, code: code(e) });
    } finally {
      busy = false;
    }
  });
} catch (e) {
  await close();
  parentPort.postMessage({ type: "failed", code: code(e) });
}
