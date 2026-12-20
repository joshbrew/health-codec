import { type PhidgetKind, type PhidgetSdk, type PhidgetOptions, type PhidgetSession } from "./types.js";
/** Inert complete option snapshot. SDK and transports are constructed only by explicit native setup/common start. */
export declare function snapshotPhidgetOptions<K extends PhidgetKind, S extends PhidgetSdk<K>>(kind: K, input: PhidgetOptions<K, S>): PhidgetOptions<K, S>;
/** One SDK channel/transport,one constant-time bounded native-event ring,and one demand cursor. SDK callbacks never await a consumer or spawn per-sample workers. */
export declare function createPhidget<K extends PhidgetKind, S extends PhidgetSdk<K>>(kind: K, input: PhidgetOptions<K, S>): PhidgetSession<K, S>;
