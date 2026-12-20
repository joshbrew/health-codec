// src/integrations/empatica/store.ts
var EmpaticaStoreError = class extends Error {
  constructor(code) {
    super(`Empatica data access: ${code}`);
    this.code = code;
    this.name = "EmpaticaStoreError";
  }
  code;
};
var integer = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new EmpaticaStoreError("input");
  return n;
};
var text = (s, max) => typeof s === "string" && s.length > 0 && s.length <= max && !/[\x00-\x1f\x7f]/.test(s);
function createEmpaticaDataAccess(options) {
  if (!options || typeof options.authorize !== "function" || !options.driver || typeof options.driver.list !== "function" || typeof options.driver.read !== "function") throw new EmpaticaStoreError("input");
  const b = options.binding;
  const binding = Object.freeze({ bucket: b?.bucket, prefix: b?.prefix, ownerId: b?.ownerId, targetUserId: b?.targetUserId }), driver = { list: options.driver.list.bind(options.driver), read: options.driver.read.bind(options.driver) }, authorize = options.authorize;
  if (!text(binding.bucket, 255) || !/^[a-z0-9][a-z0-9.-]*[a-z0-9]$/.test(binding.bucket) || !text(binding.prefix, 1024) || !binding.prefix.endsWith("/") || binding.prefix.startsWith("/") || binding.prefix.split("/").some((x) => x === "." || x === "..") || !text(binding.ownerId, 512) || !text(binding.targetUserId, 512)) throw new EmpaticaStoreError("input");
  const pageSize = integer(options.maxPageSize ?? 100, 1, 1e3), maxObject = integer(options.maxObjectBytes ?? 1024 ** 3, 1, Number.MAX_SAFE_INTEGER), maxRange = integer(options.maxRangeBytes ?? 64 * 1024 ** 2, 1, 256 * 1024 ** 2);
  let busy = false;
  const check = (signal) => {
    if (signal?.aborted) throw new EmpaticaStoreError("aborted");
  };
  async function auth(operation, object, signal) {
    check(signal);
    try {
      await authorize(binding, operation, object);
    } catch {
      throw new EmpaticaStoreError("ownership");
    }
    check(signal);
  }
  function reference(value) {
    if (!value || !text(value.key, 1024) || !text(value.etag, 1024) || !Number.isSafeInteger(value.size) || value.size < 0 || value.size > maxObject || value.lastModifiedMs !== void 0 && (!Number.isSafeInteger(value.lastModifiedMs) || value.lastModifiedMs < 0)) throw new EmpaticaStoreError("input");
    if (!value.key.startsWith(binding.prefix) || value.key === binding.prefix || value.key.split("/").some((k) => k === "." || k === "..")) throw new EmpaticaStoreError("ownership");
    return Object.freeze({ key: value.key, etag: value.etag, size: value.size, ...value.lastModifiedMs === void 0 ? {} : { lastModifiedMs: value.lastModifiedMs } });
  }
  async function list(request = {}) {
    const { continuation, signal } = request;
    if (continuation !== void 0 && !text(continuation, 8192)) throw new EmpaticaStoreError("input");
    await auth("list", void 0, signal);
    let response;
    try {
      response = await driver.list({ bucket: binding.bucket, prefix: binding.prefix, continuation, maxKeys: pageSize, signal });
    } catch {
      check(signal);
      throw new EmpaticaStoreError("source");
    }
    await auth("list", void 0, signal);
    if (!response || !Array.isArray(response.objects) || response.objects.length > pageSize || response.continuation !== void 0 && !text(response.continuation, 8192)) throw new EmpaticaStoreError("source");
    const objects = response.objects.map(reference);
    if (new Set(objects.map((x) => x.key)).size !== objects.length) throw new EmpaticaStoreError("source");
    return Object.freeze({ objects: Object.freeze(objects), continuation: response.continuation });
  }
  function file(value) {
    const ref = reference(value);
    return Object.freeze({ size: ref.size, async read(offset, length, signal) {
      integer(offset, 0, ref.size);
      integer(length, 0, Math.min(ref.size - offset, maxRange));
      await auth("read", ref, signal);
      if (!length) return new Uint8Array(0);
      let result;
      try {
        result = await driver.read({ bucket: binding.bucket, key: ref.key, etag: ref.etag, offset, length, signal });
      } catch {
        check(signal);
        throw new EmpaticaStoreError("source");
      }
      await auth("read", ref, signal);
      if (!result || result.etag !== ref.etag) throw new EmpaticaStoreError("version");
      if (!(result.bytes instanceof Uint8Array) || result.bytes.length !== length || typeof SharedArrayBuffer !== "undefined" && result.bytes.buffer instanceof SharedArrayBuffer) throw new EmpaticaStoreError("source");
      return new Uint8Array(result.bytes);
    } });
  }
  async function poll(request) {
    if (busy) throw new EmpaticaStoreError("busy");
    if (!request || typeof request.onObject !== "function") throw new EmpaticaStoreError("input");
    const maxPages = integer(request.maxPages ?? 32, 1, 1e4), maxObjects = integer(request.maxObjects ?? 1e4, 1, 1e5);
    if (request.checkpoint !== void 0 && (!Array.isArray(request.checkpoint) || request.checkpoint.length > maxObjects)) throw new EmpaticaStoreError("capacity");
    const prior = /* @__PURE__ */ new Map();
    for (const p of request.checkpoint ?? []) {
      reference({ ...p, size: 0 });
      if (prior.has(p.key)) throw new EmpaticaStoreError("input");
      prior.set(p.key, p.etag);
    }
    busy = true;
    try {
      let continuation, pages = 0, ingested = 0;
      const seen = /* @__PURE__ */ new Set(), tokens = /* @__PURE__ */ new Set(), next = new Map(prior);
      do {
        if (++pages > maxPages) throw new EmpaticaStoreError("capacity");
        const page = await list({ continuation, signal: request.signal });
        for (const ref of page.objects) {
          if (seen.has(ref.key)) throw new EmpaticaStoreError("source");
          seen.add(ref.key);
          if (seen.size > maxObjects) throw new EmpaticaStoreError("capacity");
          if (prior.get(ref.key) !== ref.etag) {
            await auth("ingest", ref, request.signal);
            await request.onObject(ref, file(ref));
            await auth("ingest", ref, request.signal);
            next.set(ref.key, ref.etag);
            ingested++;
            if (next.size > maxObjects) throw new EmpaticaStoreError("capacity");
          }
        }
        continuation = page.continuation;
        if (continuation) {
          if (tokens.has(continuation)) throw new EmpaticaStoreError("source");
          tokens.add(continuation);
        }
      } while (continuation);
      check(request.signal);
      return Object.freeze({ complete: true, pages, listed: seen.size, ingested, checkpoint: Object.freeze([...next].map(([key, etag]) => Object.freeze({ key, etag }))) });
    } finally {
      busy = false;
    }
  }
  return Object.freeze({ binding, list, file, poll });
}
export {
  EmpaticaStoreError,
  createEmpaticaDataAccess
};
