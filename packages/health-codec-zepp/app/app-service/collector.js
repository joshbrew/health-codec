import { Time } from '@zos/sensor';
import { exit } from '@zos/app-service';
import { readConsent, filterSnapshot } from '../lib/consent';
import { createSensors } from '../lib/sensors';
import { isPassiveMetric, phoneSnapshotLimit } from '../lib/metric-catalog';
import { splitLiveSnapshot } from '../lib/live-delivery';
import { createWatchOutbox } from '../lib/watch-outbox';
import { createWatchFileStore } from '../lib/watch-file-store';
import { backgroundMethod, receiptMethod } from '../lib/background-protocol';
import { readCareConsent } from '../lib/care-consent';
import { careTickMethod, careViewMethod, careReceiptMethod, validCareView } from '../lib/care-protocol';
import { notify } from '@zos/notification';

// Native minute wakes drive capture/retry. No global timer, high-power acquisition or watch HTTP.
AppService({
  onInit() {
    const session = {};this.session = session;this.closed = false;this.sending = false;this.lastMinute = -1;
    this.careSeen = new Set();this.careMinute = -1;
    const active = () => !this.closed && this.session === session;
    const finish = consent => {
      try { this.outbox?.clear(consent?.revision); } catch (_) {}
      this.onDestroy();exit();
    };
    const consentForSend = () => {
      const consent = readConsent(), metrics = consent.metrics.filter(isPassiveMetric);
      if (!consent.enabled || !metrics.length) { if (!readCareConsent()) finish(consent);else this.outbox.clear(consent.revision);return null; }
      this.outbox.restrict(metrics, consent.revision);
      return { consent, metrics };
    };
    const pump = messaging => {
      if (!active() || this.sending) return;
      try {
        if (!consentForSend() || !this.outbox.count || !this.outbox.checkpoint()) return;
        const packet = this.outbox.peek();
        this.sending = true;
        // Transport completion is not durable acceptance. A matching phone receipt advances the journal.
        Promise.resolve(messaging.call({ method: backgroundMethod, params: packet })).catch(() => {}).finally(() => {
          if (!active()) return;
          this.sending = false;
          if (this.outbox.peek()?.packetId !== packet.packetId) pump(messaging);
        });
      } catch (_) { this.sending = false; }
    };
    const receive = request => {
      if (active() && request?.method === careViewMethod && readCareConsent() && validCareView(request.params)) {
        const view = request.params;
        const acknowledged = new Set(Array.isArray(view.notifiedKeys) ? view.notifiedKeys.slice(-128) : []);
        const candidates = [...view.messages.map(m => ({ id: 'message_' + m.id, title: 'A message from your care team' })),
          ...view.tasks.filter(t => t.remind !== false && Date.parse(t.remindAt || t.dueAt) <= Date.now()).map(t => ({ id: 'task_' + t.id + '_' + (t.remindAt || t.dueAt), title: 'A check-in is ready' }))];
        for (const notice of candidates.filter(n => !acknowledged.has(n.id) && !this.careSeen.has(n.id)).slice(0, 3)) {
          try { const id = notify({ title: 'Task Manager', content: notice.title, actions: [{ text: 'Open Today', file: 'page/care', param: '' }] });
            if (id) { if (this.careSeen.size >= 128) this.careSeen.delete(this.careSeen.values().next().value);this.careSeen.add(notice.id);Promise.resolve(this.messaging?.call({ method: careReceiptMethod, params: { key: notice.id } })).catch(() => {}); } } catch (_) {}
        }
        return;
      }
      if (!active() || request?.method !== receiptMethod) return;
      try {
        if (!consentForSend()) return;
        if (this.outbox.acknowledge(request.params)) {
          this.outbox.checkpoint();pump(this.messaging);
        }
      } catch (_) { /* Retained records can replay after an interrupted local ACK commit. */ }
    };
    const connect = () => {
      const messaging = getApp()._options.globalData.messaging;
      if (!messaging || ['call', 'onCall', 'offOnCall'].some(key => typeof messaging[key] !== 'function')) return null;
      if (this.messaging !== messaging) {
        this.messaging?.offOnCall(this.receiptListener);
        messaging.onCall(receive);this.messaging = messaging;this.receiptListener = receive;
      }
      return messaging;
    };
    try {
      const initial = readConsent(), metrics = initial.metrics.filter(isPassiveMetric);
      if ((!initial.enabled || !metrics.length) && !readCareConsent()) { finish(initial);return; }
      this.outbox = createWatchOutbox({ store: createWatchFileStore(), metrics, revision: initial.revision });
      this.time = new Time();
      this.time.onPerMinute(() => {
        if (!active()) return;
        try {
          if (readCareConsent()) {
            const careMinute = Math.floor(this.time.getTime() / 60000);
            if (careMinute !== this.careMinute) { const messaging = connect();if (messaging) { this.careMinute = careMinute;Promise.resolve(messaging.call({ method: careTickMethod })).catch(() => {}); } }
          }
          const selected = consentForSend();if (!selected) return;
          // Persist pruning/receipts at the next legal wake, even off cadence.
          this.outbox.checkpoint();
          const now = this.time.getTime();
          if (!Number.isSafeInteger(now) || now < 0 || now > 8.64e15) return;
          const minute = Math.floor(now / 60000);
          if (this.sending || minute === this.lastMinute || minute % selected.consent.intervalMinutes !== 0) return;
          this.lastMinute = minute;
          const messaging = connect();if (!messaging) return;
          if (!this.outbox.count) {
            if (!this.sensors) this.sensors = createSensors(() => {}, () => {});
            const snapshot = filterSnapshot({ ...this.sensors.snapshot(selected.metrics), capture: 'background-passive' }, { ...selected.consent, metrics: selected.metrics });
            if (!selected.metrics.some(metric => snapshot[metric])) return;
            this.outbox.capture(splitLiveSnapshot(snapshot, phoneSnapshotLimit - 256), selected.metrics, selected.consent.revision);
          }
          pump(messaging);
        } catch (_) { /* Native/storage failures retain the window for another minute. */ }
      });
    } catch (_) { this.onDestroy();exit(); }
  },
  onDestroy() {
    this.closed = true;this.session = undefined;this.sending = false;
    const messaging = this.messaging;this.messaging = undefined;
    try { messaging?.offOnCall(this.receiptListener); } catch (_) {}
    if (this.outbox) { try { this.outbox.checkpoint(); } catch (_) {}this.outbox.close(); }
    if (this.sensors) { try { this.sensors.stop();this.sensors = undefined; } catch (_) {} }
  },
});
