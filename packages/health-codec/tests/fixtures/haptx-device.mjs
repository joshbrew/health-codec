import { fixtures } from "./haptx.mjs";
export const pose = {
  id: "poses",
  type: "HaptxState",
  topic: "/test/poses",
  publisherId: "publisher-A",
  frames: "preserve",
};
export const bio = {
  id: "bio",
  type: "BiotacNormalized",
  topic: "/test/biotac",
  publisherId: "publisher-B",
};
export function hostFixture(options = {}) {
  const state = {
    opens: 0,
    closes: 0,
    callbacks: undefined,
    signal: undefined,
    request: undefined,
    connection: undefined,
    sequence: 0,
    time: 0n,
  };
  const host = {
    api: { inspect: () => ({ original: true }) },
    async open(request, callbacks, signal) {
      state.opens++;
      state.request = request;
      state.callbacks = callbacks;
      state.signal = signal;
      state.sequence = 0;
      state.time = 0n;
      if (options.openError) throw options.openError;
      let closed = false;
      const descriptor = {
        sourceId: request.sourceId,
        subscriptionId: "subscription-" + state.opens,
        bindings: structuredClone(request.bindings),
      };
      options.describe?.(descriptor);
      const connection = {
        descriptor,
        get closed() {
          return closed;
        },
        nativeMethod: () => ({ native: true }),
        async close() {
          state.closes++;
          closed = true;
          if (options.closeWait) await options.closeWait;
          return (
            options.closeReceipt ?? {
              sourceId: request.sourceId,
              subscriptionId: descriptor.subscriptionId,
              subscriptionsClosed: true,
              forced: false,
            }
          );
        },
      };
      state.connection = connection;
      if (options.beforeOpen)
        await options.beforeOpen({ connection, callbacks, request, signal });
      return connection;
    },
  };
  function envelope(binding = pose, extra = {}) {
    return {
      sourceId: state.request.sourceId,
      subscriptionId: state.connection.descriptor.subscriptionId,
      bindingId: binding.id,
      topic: binding.topic,
      publisherId: binding.publisherId,
      messageType: "haptx_interfaces/msg/" + binding.type,
      sequence: ++state.sequence,
      receivedMonotonicNs: ++state.time,
      message: fixtures()[binding.type],
      ...extra,
    };
  }
  return {
    host,
    state,
    envelope,
    emit(binding = pose, extra = {}) {
      return state.callbacks.push(envelope(binding, extra));
    },
  };
}
