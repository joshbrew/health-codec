import { readBackgroundPacket, isBackgroundReceipt } from './background-protocol.js';
import { canonicalJson, sensorMetrics } from './snapshot.js';
import { isPassiveMetric } from './metric-catalog.js';

const schema = 'health-codec.zepp.watch-outbox.v1';
export const watchOutboxLimit = 196608;
const revisionOf = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
const newId = () => Array.from({ length: 4 }, () => Math.floor(Math.random() * 4294967296).toString(16).padStart(8, '0')).join('');
const validSelection = values => Array.isArray(values) && new Set(values).size === values.length && values.every(value => sensorMetrics.includes(value) && isPassiveMetric(value));
const withinSelection = (packet, values) => sensorMetrics.every(metric => packet.payload[metric] === undefined || values.includes(metric));
/** @typedef {Exclude<import('../../lib/data.mjs').ZeppMetric, 'accelerometer' | 'gyroscope' | 'location' | 'barometer' | 'compass'>} BackgroundMetric */

/** One bounded capture window. store.save(text) returns false when a native write is currently forbidden.
 * A changed packet is never transmitted before checkpoint succeeds; transport completion is not a receipt.
 * @param {{store: {load(): string | null | undefined, save(text: string): boolean}, metrics: readonly BackgroundMetric[], revision?: number, nextId?: () => string}} options
 */
export function createWatchOutbox({ store, metrics, revision = 0, nextId = newId }) {
  if (!validSelection(metrics)) throw Error('invalid-watch-selection');
  let state = { schema, revision: revisionOf(revision), allowed: [...metrics], packets: [] }, dirty = false, closed = false;
  const saved = store.load();
  if (saved !== null && saved !== undefined) {
    if (typeof saved !== 'string' || saved.length > watchOutboxLimit) throw Error('invalid-watch-outbox');
    let value;
    try {
      value = JSON.parse(saved);
      if (!value || Object.keys(value).length !== 4 || value.schema !== schema || !Number.isSafeInteger(value.revision) || value.revision < 0 ||
          !validSelection(value.allowed) ||
          !Array.isArray(value.packets) || value.packets.length > 64) throw Error();
      const packets = value.packets.map(readBackgroundPacket);
      if (new Set(packets.map(packet => packet.packetId)).size !== packets.length || packets.some(packet => !withinSelection(packet, value.allowed))) throw Error();
      state = { ...value, packets };
    } catch { throw Error('invalid-watch-outbox'); }
    // A consent change while the service was stopped invalidates its retained window.
    if (state.revision !== revisionOf(revision)) { state = { schema, revision: revisionOf(revision), allowed: [...metrics], packets: [] };dirty = true; }
  }
  const check = () => { if (closed) throw Error('closed'); };
  const replace = next => {
    if (JSON.stringify(next).length > watchOutboxLimit) throw Error('watch-outbox-full');
    state = next;dirty = true;
  };
  return {
    get count() { return state.packets.length; },
    /** @param {readonly import('../../lib/data.mjs').ZeppSnapshot[]} parts
     * @param {readonly BackgroundMetric[]} selection @param {number} [consentRevision]
     */
    capture(parts, selection, consentRevision) {
      check();if (state.packets.length) throw Error('watch-outbox-pending');
      if (!validSelection(selection) || !Array.isArray(parts) || !parts.length || parts.length > 64) throw Error('invalid-watch-outbox');
      const packets = parts.map(payload => readBackgroundPacket({ packetId: nextId(), payload }));
      if (new Set(packets.map(packet => packet.packetId)).size !== packets.length || packets.some(packet => !withinSelection(packet, selection))) throw Error('invalid-watch-outbox');
      replace({ schema, revision: revisionOf(consentRevision), allowed: [...selection], packets });
    },
    /** Withdrawn metrics cannot return to this window; changed payloads receive new correlation IDs.
     * @param {readonly BackgroundMetric[]} selection @param {number} [consentRevision]
     */
    restrict(selection, consentRevision) {
      check();
      if (!validSelection(selection)) throw Error('invalid-watch-selection');
      const allowed = state.allowed.filter(metric => selection.includes(metric));
      if (canonicalJson(allowed) === canonicalJson(state.allowed) && state.revision === revisionOf(consentRevision)) return;
      const packets = [];
      for (const packet of state.packets) {
        const payload = { ...packet.payload };
        for (const key of state.allowed) if (!allowed.includes(key)) delete payload[key];
        if (!allowed.some(key => payload[key])) continue;
        if (canonicalJson(payload) === canonicalJson(packet.payload)) packets.push(packet);
        else {
          const replacement = readBackgroundPacket({ packetId: nextId(), payload });
          if (state.packets.some(prior => prior.packetId === replacement.packetId) || packets.some(prior => prior.packetId === replacement.packetId)) throw Error('watch-packet-id-collision');
          packets.push(replacement);
        }
      }
      replace({ schema, revision: revisionOf(consentRevision), allowed, packets });
    },
    /** @param {number} [consentRevision] */
    clear(consentRevision) { check();replace({ schema, revision: revisionOf(consentRevision), allowed: [], packets: [] }); },
    checkpoint() {
      check();if (!dirty) return true;
      if (store.save(JSON.stringify(state)) !== true) return false;
      dirty = false;return true;
    },
    /** @returns {import('./background-protocol.js').BackgroundPacket | null} Detached first packet. */
    peek() { check();return state.packets[0] ? JSON.parse(JSON.stringify(state.packets[0])) : null; },
    /** @param {unknown} receipt @returns {boolean} Only a matching first-packet durable receipt advances. */
    acknowledge(receipt) {
      check();if (!isBackgroundReceipt(receipt) || receipt.packetId !== state.packets[0]?.packetId) return false;
      replace({ ...state, packets: state.packets.slice(1) });return true;
    },
    close() { closed = true; },
  };
}
