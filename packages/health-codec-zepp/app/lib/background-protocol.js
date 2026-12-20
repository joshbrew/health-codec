import { phoneSnapshotLimit } from './metric-catalog.js';
import { validateSnapshot } from './snapshot.js';

/** @typedef {{readonly packetId: string, readonly payload: import('../../lib/data.mjs').ZeppSnapshot}} BackgroundPacket */
/** @typedef {{readonly packetId: string, readonly accepted: true, readonly storage: 'queued'}} BackgroundReceipt */

export const backgroundMethod = 'HEALTH_CODEC_BACKGROUND';
export const receiptMethod = 'HEALTH_CODEC_RECEIPT';
export const validPacketId = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(value);

/** Correlation IDs identify this exact payload; BLE pairing owns channel authentication.
 * @param {unknown} value
 * @returns {BackgroundPacket} Detached canonical background snapshot and its opaque ID.
 */
export function readBackgroundPacket(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length !== 2 ||
      !validPacketId(value.packetId) || !Object.prototype.hasOwnProperty.call(value, 'payload')) throw Error('invalid-background-packet');
  const packet = { packetId: value.packetId, payload: validateSnapshot(value.payload) };
  if (packet.payload.capture !== 'background-passive' || JSON.stringify(packet).length > phoneSnapshotLimit) throw Error('invalid-background-packet');
  return packet;
}

/** @param {string} packetId @returns {BackgroundReceipt} Phone receipt after outbox persistence. */
export function receiptFor(packetId) {
  if (!validPacketId(packetId)) throw Error('invalid-background-receipt');
  return { packetId, accepted: true, storage: 'queued' };
}

/** @param {unknown} value @returns {value is BackgroundReceipt} */
export function isBackgroundReceipt(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === 3 &&
    validPacketId(value.packetId) && value.accepted === true && value.storage === 'queued';
}
