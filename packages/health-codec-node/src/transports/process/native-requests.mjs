import { openWireProcess } from "./wire-process.mjs";
export {
  nativeObject,
  nativeInteger,
  nativeList,
  nativePath,
} from "./native-validation.mjs";
const leases = new Set();
/** Shared bounded process/request coordinator;protocol adapters own selection and I/O semantics. */
export function openNativeRequests(
  o,
  { helper, Error, leaseKey, claim = true },
) {
  if (o.signal?.aborted) throw new Error("aborted");
  if (claim && leases.has(leaseKey)) throw new Error("ownership");
  if (claim) leases.add(leaseKey);
  let pipe;
  try {
    pipe = openWireProcess({
      executable: o.pythonExecutable,
      args: ["-u", "-B", o.bridgePath ?? helper],
      signal: o.signal,
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      maxBytes: 8388608,
      Error,
      onExit: () => {
        if (claim) leases.delete(leaseKey);
      },
    });
  } catch (e) {
    if (claim) leases.delete(leaseKey);
    throw e;
  }
  return coordinateNativeRequests(pipe, Error);
}
/** Bounded coordinator can also wrap an existing model-owned process/lease. */
export function coordinateNativeRequests(pipe, Error) {
  let ready,
    tail = Promise.resolve(),
    pending = 0,
    reading = false,
    lastFailure;
  const fault = (e) => {
    const error =
      e instanceof Error ? e : new Error(e?.code ?? "format", e?.nativeStatus);
    lastFailure ??= error;
    void pipe.close();
    throw error;
  };
  const request = (method, check = (v) => v, args = {}) => {
    if (pending >= 16) return Promise.reject(new Error("busy"));
    pending++;
    const task = tail.then(async () => {
      await ready;
      try {
        return check(await pipe.request(method, args));
      } catch (e) {
        return fault(e);
      }
    });
    tail = task.catch(() => {});
    return task.finally(() => pending--);
  };
  return {
    get closed() {
      return pipe.closed;
    },
    get lastFailure() {
      return lastFailure ?? pipe.lastFailure;
    },
    initialize(method, args, check) {
      if (ready) throw new Error("busy");
      ready = pipe.request(method, args).then(check).catch(fault);
      void ready.catch(() => {});
      return ready;
    },
    probe: (method, args) => pipe.request(method, args),
    request,
    async read(check) {
      if (reading) throw new Error("busy");
      reading = true;
      try {
        return await request("read", check);
      } finally {
        reading = false;
      }
    },
    stats: () => ({
      ...pipe.stats(),
      pendingOperations: pending,
      maxPendingOperations: 16,
    }),
    close: () => pipe.close(),
  };
}
