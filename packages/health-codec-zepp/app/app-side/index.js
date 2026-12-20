import { BaseSideService, settingsLib } from '@zeppos/zml/base-side';
import { BRIDGE } from '../lib/bridge-config';
import { createPhoneQueue } from '../lib/phone-queue';
import { createCarePhone } from '../lib/care-phone';
import { careTodayMethod, careActionMethod, careTickMethod, careReceiptMethod } from '../lib/care-protocol';
import { backgroundMethod, receiptMethod, readBackgroundPacket, receiptFor } from '../lib/background-protocol';

AppSideService(BaseSideService({
  onInit() {
    this.closed = false;
    this.queue = createPhoneQueue({ storage: settingsLib, fetch: options => this.fetch(options), fallback: BRIDGE });
    this.care = createCarePhone({ storage: settingsLib, fetch: options => this.fetch(options), publish: message => this.call(message) });
    void this.queue.flush();
  },
  onDestroy() { this.closed = true;if (this.queue) this.queue.close();this.care?.close(); },
  onRequest(request, reply) {
    if (this.closed) return reply(null, { accepted: false });
    if (request.method === careTodayMethod) { void this.care.today().then(result => reply(null, result)).catch(error => reply(null, { error: error.message }));return; }
    if (request.method === careActionMethod) {
      try { this.care.enqueue(request.params);reply(null, { accepted: true, storage: 'phone' });void this.care.sync().catch(() => {}); }
      catch (error) { reply(null, { accepted: false, error: error.message }); }return;
    }
    if (request.method !== 'HEALTH_CODEC_SNAPSHOT' && request.method !== 'HEALTH_CODEC_BATCH') return reply(null, { accepted: false });
    try {
      this.queue.enqueueBatch(request.method === 'HEALTH_CODEC_BATCH' ? request.params : [request.params]);
      reply(null, { accepted: true, storage: 'queued' });
      void this.queue.flush();
    }
    catch { reply(null, { accepted: false }); }
  },
  onCall(request) {
    if (!this.closed && request.method === careReceiptMethod) { try { this.care.notified(request.params?.key); } catch {}return; }
    if (!this.closed && request.method === careTickMethod) { void this.care.sync().catch(() => {});return; }
    if (this.closed || request.method !== backgroundMethod) return;
    try {
      const packet = readBackgroundPacket(request.params);
      this.queue.enqueue(packet.payload);
      // Receipt follows persistence; lost receipts replay the same native payload.
      try { Promise.resolve(this.call({ method: receiptMethod, params: receiptFor(packet.packetId) })).catch(() => {}); } catch (_) {}
      void this.queue.flush();
    }
    catch { try { settingsLib.setItem('hc_delivery', 'Queue unavailable · open companion'); } catch {} }
  },
  onSettingsChange({ key }) {
    if (['hc_endpoint', 'hc_pairing', 'hc_paused'].includes(key)) void this.queue.flush();
    if (['hc_care_endpoint', 'hc_care_token'].includes(key)) void this.care.sync().catch(() => {});
  },
}));
