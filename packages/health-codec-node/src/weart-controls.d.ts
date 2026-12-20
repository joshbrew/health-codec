import type { WeartModel, WeartPoint, WeartHand, WeartTextureId, WeartCommand } from 'health-codec/local/weart';
export type WeartGlobalCommand = Extract<WeartCommand, { readonly type: 'StartFromClient' | 'StopFromClient' | 'StartCalibration' | 'StopCalibration' | 'exit' | 'disconnect' }> | { readonly type: 'RAW_DATA_ON' | 'RAW_DATA_OFF'; readonly ts: number };
export type WeartGlobalType = WeartGlobalCommand['type'];
export interface WeartControlPolicy {
  /** Host attests exclusive writer/actuator ownership of the entire expected endpoint inventory.
   * Not a cross-process lock,remote permission grant or cryptographic device attestation.
   */ readonly exclusiveEndpoint: true;
  /** Latest worker-observed middleware and all model-status report age. Default2000ms;100..60000. */ readonly maxStatusAgeMs?: number;
  /** Poll all required status IDs only while owned output/global state exists. Default500ms;25..10000,<=maxStatusAgeMs/2. */ readonly statusPollMs?: number;
  /** Worker watchdog for parent keepalives,default5000ms;100..60000. Does not extend an output's hold. */ readonly keepaliveTimeoutMs?: number;
  readonly output?: {
    /** Required finite ceiling,1..60000ms. A cue also supplies its own holdMs. */ readonly maxHoldMs: number;
    /** Native full-vector component budgets,not an assertion of newtons/calibration/exposure safety. */ readonly force?: { readonly maxAbs: readonly [number, number, number] };
    /** SDK level0..1,not Celsius. No default thermal authorization. */ readonly temperature?: { readonly minLevel: number; readonly maxLevel: number };
    readonly texture?: { readonly materials: readonly WeartTextureId[]; readonly maxAbsVelocity: readonly [number, number, number]; readonly maxVolume: number };
  };
  /** Explicit native global allowlist. Enabling start/calibration/raw implies its paired cleanup/stop only.
   * No implicit startup/calibration/feed switch;all operations are explicit.
   */ readonly globalCommands?: readonly WeartGlobalType[];
}
export type WeartOutputPoint<M extends WeartModel> = M extends 'g1' ? Exclude<WeartPoint, 'ANNULAR' | 'PINKY'> : WeartPoint;
export type WeartOutputCommand<M extends WeartModel> = { readonly point: WeartOutputPoint<M> } & (
  | { readonly type: 'force'; readonly force: readonly [number, number, number] }
  | { readonly type: 'temperature'; readonly level: number }
  | { readonly type: 'texture'; readonly index: WeartTextureId; readonly velocity: readonly [number, number, number]; readonly volume: number }
);
export interface WeartOutput<M extends WeartModel> {
  /** Positive integer<=host maxHoldMs. Hold begins before the first positive socket write. */ readonly holdMs: number;
  /** One command per point/channel;no caller-supplied hand/MAC or implicit vector axis.1..12 G1 /1..18 Pro. */ readonly commands: readonly WeartOutputCommand<M>[];
}
export interface WeartLocalWriteReceipt {
  readonly bytes: number;
  readonly writtenTimeMs: number;
  readonly acknowledgement: 'local-tcp-write-only';
  /** No documented physical/native output or stop acknowledgement is inferred. */ readonly physicalConfirmation: 'not-reported';
}
export interface WeartOutputReceipt<M extends WeartModel> extends WeartLocalWriteReceipt {
  /** Local worker cue counter only;not a native protocol correlation ID. */ readonly cueId: number;
  readonly holdMs: number;
  readonly startedMonotonicMs: number;
  readonly commands: readonly (WeartOutputCommand<M> & { readonly handSide: WeartHand })[];
}
export type WeartStopReceipt = {
  readonly outcome: 'not-needed'; readonly reason: string; readonly physicalConfirmation: 'not-reported';
} | WeartLocalWriteReceipt & {
  readonly outcome: 'local-stop-written'; readonly reason: string; readonly cueId: number; readonly stoppedMonotonicMs: number;
  readonly commands: readonly { readonly type: 'stopForce' | 'stopTemperature' | 'stopTexture'; readonly handSide: WeartHand; readonly point: WeartPoint }[];
};
export interface WeartGlobalReceipt extends WeartLocalWriteReceipt { readonly command: WeartGlobalCommand; }
export interface WeartControlState {
  /** Owned intent/software cleanup status,not sensed physical output. */ readonly outputOwned: boolean;
  readonly activeCue?: { readonly cueId: number; readonly holdMs: number; readonly startedMonotonicMs: number };
  readonly globalOwned: readonly WeartGlobalType[];
  readonly uncertain: boolean;
  readonly physicalConfirmation: 'not-reported';
  /** Historical most recent stop;check cueId/outputOwned when another cue is active. */ readonly lastStop?: WeartStopReceipt;
}
export interface WeartEndpointQuarantine { readonly id: string; readonly reason: string; readonly observedTimeMs: number; readonly physicalConfirmation: 'not-reported'; }
export interface WeartEndpointSelection { readonly host?: string; readonly port?: number; }
export function weartEndpointState(endpoint?: WeartEndpointSelection): { readonly endpoint: { readonly host: string; readonly port: number }; readonly reserved: boolean; readonly quarantine: WeartEndpointQuarantine | null };
/** Call locally only after external reset/stop verification. Incident ID must match;owner must have exited.
 * This records a host assertion and sends no device reset/stop/network request. Never an automatic retry step.
 */
export function recoverWeartEndpoint(input: WeartEndpointSelection & { readonly quarantineId: string; readonly externalResetConfirmed: true }): { readonly endpoint: { readonly host: string; readonly port: number }; readonly recoveredQuarantineId: string; readonly confirmation: 'host-asserted-external-reset' };
