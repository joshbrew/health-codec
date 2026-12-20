// src/api/recording.ts
import {
  createSampleBuffer
} from "./sample-buffer.js";
var asError = (e) => e instanceof Error ? e : new Error("Stream callback failed");
function checkSize(size, capacity, wait) {
  if (!Number.isSafeInteger(size) || size < 1 || size > capacity)
    throw new RangeError("Batch size must be between 1 and the recording capacity");
  if (wait !== void 0 && (!Number.isSafeInteger(wait) || wait < 1 || wait > 2147483647))
    throw new RangeError("Invalid maxWaitMs");
}
function fileSamples(record) {
  if (record.done && !record.channels.length) return;
  const rate = record.channels[0]?.signal.sampleRateHz;
  if (record.onsetSeconds === null || !rate || record.channels.some(({ signal }) => signal.sampleRateHz !== rate)) {
    throw new TypeError(
      "Use select to choose channels with one sample rate and a known onset"
    );
  }
  return {
    clockId: record.clockId,
    startTimeMs: record.onsetSeconds * 1e3,
    sampleRateHz: rate,
    channels: record.channels.map(({ signal, digital, physical }) => ({
      key: `signal:${signal.index}`,
      unit: physical ? signal.unit : "count",
      values: physical ?? digital
    }))
  };
}
function nativeSamples(metric, data) {
  if (data && typeof data === "object") {
    if ("clockId" in data && typeof data.clockId === "string" && data.clockId.startsWith("edf-recording-seconds:") && "onsetSeconds" in data)
      return fileSamples(data);
    if ("clockId" in data && ("channels" in data && Array.isArray(data.channels) && data.channels[0]?.values !== void 0 && ("timestamps" in data || "timestampsMs" in data || "startTimeMs" in data) || "timeMs" in data && "value" in data))
      return data;
    if (metric === "heartRate" && "hr" in data && typeof data.hr === "number" && "timestamp" in data && typeof data.timestamp === "number" && "source" in data && data.source?.service === "heart_rate")
      return {
        clockId: "unix:host",
        key: "heartRate",
        unit: "bpm",
        timeMs: data.timestamp,
        value: data.hr
      };
  }
  throw new TypeError("Use select to tell the recorder which values and timestamps to keep");
}
function streamControls(open) {
  function start(metric, options, request, recording) {
    const settings = options;
    const buffer = recording ? createSampleBuffer(settings) : void 0;
    const onData = options.onData;
    const { onError, onStop } = options;
    const { select, onBatch, maxWaitMs } = settings;
    if (!recording && typeof onData !== "function")
      throw new TypeError("Provide an onData callback");
    for (const fn of [onError, onStop, select, onBatch])
      if (fn !== void 0 && typeof fn !== "function")
        throw new TypeError("Expected a stream callback");
    const capacity = buffer?.stats().capacity ?? 0;
    const size = settings.batchSize ?? Math.min(capacity, 128);
    if (recording) checkSize(size, capacity, maxWaitMs);
    const controller = new AbortController();
    const external = request && typeof request === "object" && "signal" in request && request.signal instanceof AbortSignal ? request.signal : void 0;
    const cancel = () => controller.abort();
    if (external?.aborted) cancel();
    else external?.addEventListener("abort", cancel, { once: true });
    let finished = false, outcome;
    let total = 0;
    const waiters = /* @__PURE__ */ new Map();
    function wake() {
      for (const [notify, target] of waiters) if (finished || total >= target) notify();
    }
    function wait(target, signal, delay) {
      return new Promise((resolve) => {
        let timer;
        function notify() {
          waiters.delete(notify);
          if (timer !== void 0) clearTimeout(timer);
          signal?.removeEventListener("abort", notify);
          resolve();
        }
        waiters.set(notify, target);
        signal?.addEventListener("abort", notify, { once: true });
        if (delay !== void 0) timer = setTimeout(notify, delay);
      });
    }
    async function nextBatch(cursor, count, waitMs, signal) {
      let deadline;
      while (!signal?.aborted) {
        const available = total - cursor;
        if (!available && finished) return;
        if (available && waitMs && deadline === void 0)
          deadline = performance.now() + waitMs;
        const remaining = deadline === void 0 ? void 0 : deadline - performance.now();
        if (available >= count || finished || remaining !== void 0 && remaining <= 0) {
          return buffer.read({ cursor, limit: count });
        } else await wait(cursor + (!available && waitMs ? 1 : count), signal, remaining);
      }
    }
    let batchCursor = 0;
    let pending = false;
    async function getBatch(count = size, options2 = {}) {
      const { signal, maxWaitMs: waitMs = maxWaitMs } = options2;
      checkSize(count, capacity, waitMs);
      signal?.throwIfAborted();
      if (pending) throw new Error("Await the previous getBatch() or use batches() for another reader");
      pending = true;
      try {
        const batch = await nextBatch(batchCursor, count, waitMs, signal);
        signal?.throwIfAborted();
        if (batch) batchCursor = batch.nextCursor;
        else if (outcome?.reason === "error") throw outcome.error;
        return batch;
      } finally {
        pending = false;
      }
    }
    async function* batches(count, config = {}) {
      const { signal, maxWaitMs: waitMs } = config;
      checkSize(count, capacity, waitMs);
      let cursor = config.cursor ?? 0;
      if (!Number.isSafeInteger(cursor) || cursor < 0 || cursor > total)
        throw new RangeError("Invalid recording cursor");
      while (!signal?.aborted) {
        const batch = await nextBatch(cursor, count, waitMs, signal);
        if (!batch || signal?.aborted) return;
        cursor = batch.nextCursor;
        yield batch;
      }
    }
    function fail(error) {
      outcome ??= { reason: "error", error };
      cancel();
    }
    async function deliver() {
      if (!onBatch) return;
      try {
        for await (const batch of batches(size, { maxWaitMs })) {
          if (await onBatch(batch) === false) {
            cancel();
            return;
          }
        }
      } catch (e) {
        fail(asError(e));
      }
    }
    async function run() {
      const delivery = deliver();
      let burstStart = performance.now(), burstCount = 0;
      try {
        if (!controller.signal.aborted) {
          for await (const item of open(metric, request, controller.signal)) {
            if (controller.signal.aborted) break;
            const reading = item;
            if (reading.status !== "ok") {
              fail(reading);
              break;
            }
            const data = reading.data[metric];
            if (buffer) {
              const samples = select ? select(data, reading) : nativeSamples(metric, data);
              if (samples !== void 0) {
                total = buffer.push(samples);
                if (waiters.size) wake();
              }
            } else if (await onData(data, reading) === false) {
              outcome = { reason: "stopped" };
              break;
            }
            if (controller.signal.aborted) break;
            const now = performance.now();
            if (now - burstStart >= 8) {
              if (burstCount >= 32)
                await new Promise((resolve) => setTimeout(resolve, 0));
              burstStart = now;
              burstCount = 0;
              if (controller.signal.aborted) break;
            }
            burstCount++;
          }
        }
      } catch (e) {
        if (!controller.signal.aborted) fail(asError(e));
      } finally {
        finished = true;
        wake();
        external?.removeEventListener("abort", cancel);
      }
      await delivery;
      const result = outcome ?? {
        reason: controller.signal.aborted ? "stopped" : "done"
      };
      try {
        if (result.reason === "error") await onError?.(result.error);
      } catch (e) {
        outcome = { reason: "error", error: asError(e) };
      }
      try {
        await onStop?.(outcome ?? result);
      } catch (e) {
        outcome = { reason: "error", error: asError(e) };
      }
      return outcome ?? result;
    }
    const done = run();
    const stop = () => {
      cancel();
      return done;
    };
    return buffer ? { done, stop, getBatch, batches, read: buffer.read, latest: buffer.latest, stats: buffer.stats } : { done, stop };
  }
  return {
    subscribe(metric, callbacks, request) {
      return start(
        metric,
        typeof callbacks === "function" ? { onData: callbacks } : callbacks,
        request,
        false
      );
    },
    record(metric, options = {}, request) {
      return start(metric, options, request, true);
    }
  };
}
export {
  streamControls
};
