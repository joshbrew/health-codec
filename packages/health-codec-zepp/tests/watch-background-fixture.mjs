import { createWatchOutbox } from '../app/lib/watch-outbox.js';
import { backgroundMethod, receiptMethod, receiptFor } from '../app/lib/background-protocol.js';
import { phoneSnapshotLimit } from '../app/lib/metric-catalog.js';
import * as careProtocol from '../app/lib/care-protocol.js';

/** Native/transport boundary for actual-source collector lifecycle tests. Successful mock sends earn a phone receipt. */
export function watchContext(context) {
  let saved = null;const buses = new WeakMap();
  return { ...careProtocol, readCareConsent: () => false, ...context, backgroundMethod, receiptMethod, phoneSnapshotLimit,
    createWatchFileStore: () => ({ load: () => saved, save: value => { saved = value;return true; } }),
    createWatchOutbox(options) {
      const queue = createWatchOutbox({ ...options, metrics: [...options.metrics] });
      return { get count() { return queue.count; },
        capture: (parts, metrics, revision) => queue.capture(JSON.parse(JSON.stringify(parts)), [...metrics], revision),
        restrict: (metrics, revision) => queue.restrict([...metrics], revision),
        clear: revision => queue.clear(revision), checkpoint: () => queue.checkpoint(), peek: () => queue.peek(),
        acknowledge: receipt => queue.acknowledge(receipt), close: () => queue.close() };
    },
    getApp() {
      const app = context.getApp();const bus = app._options.globalData.messaging;
      if (!bus || typeof bus.call !== 'function') return app;
      if (!buses.has(bus)) {
        const listeners = new Set();
        buses.set(bus, { onCall: listener => listeners.add(listener), offOnCall: listener => listeners.delete(listener),
          async call({ method, params }) {
            await bus.call({ method, params: params.payload });
            for (const listener of listeners) listener({ method: receiptMethod, params: receiptFor(params.packetId) });
          } });
      }
      return { _options: { globalData: { messaging: buses.get(bus) } } };
    },
  };
}
