import { randomUUID } from 'node:crypto';
import { snapshotWeartEndpoint, fields, failure, freezeStructure } from './options.mjs';
const reservations = new Set(), controlledReservations = new Set(), quarantines = new Map();
const recoveryObservers = new Map();
export const endpointKey = endpoint => endpoint.host + '/' + endpoint.port;
export function reserveEndpoint(endpoint, controlled) {
  const key = endpointKey(endpoint);
  if (controlled && quarantines.has(key)) throw failure('quarantined');
  if (reservations.has(key)) throw failure('busy');
  if (reservations.size >= 256 || (controlled && quarantines.size + controlledReservations.size >= 256)) throw failure('capacity');
  reservations.add(key);if (controlled) controlledReservations.add(key);
  return () => { reservations.delete(key);controlledReservations.delete(key); };
}
export function quarantineEndpoint(endpoint, reason) {
  const key = endpointKey(endpoint);
  if (!quarantines.has(key)) quarantines.set(key, freezeStructure({ id: randomUUID(), reason, observedTimeMs: Date.now(), physicalConfirmation: 'not-reported' }));
  return quarantines.get(key);
}
/** Internal lifecycle bridge. Only matching explicit recovery may clear a retained cleanup marker. */
export function onWeartRecovery(endpoint, quarantineId, callback) {
  const key = endpointKey(endpoint);
  if (quarantines.get(key)?.id !== quarantineId) throw failure('state');
  let observers = recoveryObservers.get(key);
  if (!observers) { observers = new Set();recoveryObservers.set(key, observers); }
  observers.add(callback);
}
/** Local host diagnostics,not a backend reset operation or physical observation. */
export function weartEndpointState(input = {}) {
  const endpoint = snapshotWeartEndpoint(input), key = endpointKey(endpoint);
  return freezeStructure({ endpoint, reserved: reservations.has(key), quarantine: quarantines.get(key) ?? null });
}
/** Explicit host assertion after external reset/stop verification. Never invoked by reconnect or a timer. */
export function recoverWeartEndpoint(input) {
  const o = fields(input, ['host', 'port', 'quarantineId', 'externalResetConfirmed']),
    endpoint = snapshotWeartEndpoint(Object.fromEntries(['host', 'port'].filter(k => Object.hasOwn(o, k)).map(k => [k, o[k]]))), key = endpointKey(endpoint);
  if (o.externalResetConfirmed !== true || typeof o.quarantineId !== 'string') throw failure('input');
  if (reservations.has(key)) throw failure('busy');
  const current = quarantines.get(key);
  if (!current || current.id !== o.quarantineId) throw failure('state');
  quarantines.delete(key);
  const observers = recoveryObservers.get(key);recoveryObservers.delete(key);
  for (const callback of observers ?? []) callback();
  return Object.freeze({ endpoint, recoveredQuarantineId: current.id, confirmation: 'host-asserted-external-reset' });
}
