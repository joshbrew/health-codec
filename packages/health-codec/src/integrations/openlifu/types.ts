/** Selected Openwater SDK UART contract;not hardware/firmware auto-detection. */
export type OpenLifuComponent = "transmitter" | "console";
export type OpenLifuErrorCode =
  | "input"
  | "format"
  | "crc"
  | "capacity"
  | "closed"
  | "busy"
  | "aborted"
  | "deadline"
  | "transport"
  | "ownership"
  | "device"
  | "response"
  | "correlation"
  | "observer";
export class OpenLifuError extends Error {
  readonly name = "OpenLifuError";
  constructor(
    readonly code: OpenLifuErrorCode,
    /** Owned malformed prefix/frame,when available;no source I/O. */ readonly raw?: Uint8Array,
    options?: ErrorOptions,
  ) {
    super("Open-LIFU " + code, options);
  }
}
export interface OpenLifuLimits {
  /** Default4096,max4096 per pinned SDK sanity limit. Zero permits empty-payload packets only. */ readonly maxPayloadBytes?: number;
  /** Incremental feed input limit;default65536,max1MiB. */ readonly maxChunkBytes?: number;
}
/** Exact checked12-byte-overhead native UART packet. The owned raw byte snapshot
 * backs payload;mutating either is caller-owned and cannot modify decoder scratch.
 * Header integers/length/CRC are big-endian;selected payload scalars are little-endian.
 * No inferred direction,request correlation,device identity,clock or units. */
export interface OpenLifuPacket {
  readonly profile: "openlifu-uart-sdk-85240fce";
  readonly id: number;
  readonly packetType: number;
  readonly command: number;
  readonly address: number;
  readonly reserved: number;
  readonly dataLength: number;
  readonly crc: number;
  readonly raw: Uint8Array;
  readonly payload: Uint8Array;
}
export interface OpenLifuTrigger {
  /** Native hertz;no reciprocal pulse-interval conversion. */ readonly TriggerFrequencyHz?: number;
  readonly TriggerPulseCount?: number;
  /** Native microseconds;no SI rescaling. */ readonly TriggerPulseWidthUsec?: number;
  readonly TriggerPulseTrainInterval?: number;
  readonly TriggerPulseTrainCount?: number;
  /** Native0sequence/1continuous/2single;unknown integers retained. */ readonly TriggerMode?: number;
  readonly ProfileIndex?: number;
  readonly ProfileIncrement?: number | boolean;
  readonly TrainCount?: number;
  readonly TriggerStatus?: string | number;
  readonly [field: string]: unknown;
}
type SharedObservation =
  | {
      readonly kind: "device-error";
      /** Exact firmware sub-error,reserved byte;not an SDK exception code or clinical assessment. */ readonly code: number;
    }
  | { readonly kind: "acknowledgment"; readonly positive: boolean }
  | {
      readonly kind: "version";
      readonly encoding: "triplet" | "text" | "empty" | "invalid-utf8";
      readonly triplet?: readonly [number, number, number];
      /** Untrimmed text including any source NUL/padding. */ readonly text?: string;
    }
  | {
      readonly kind: "hardware-id";
      /** First12native bytes;not formatted/base58 or authenticated identity. */ readonly bytes: Uint8Array;
      readonly extra: Uint8Array;
    }
  | { readonly kind: "opaque"; readonly reason: "packet-type" | "command" }
  | { readonly kind: "malformed"; readonly expected: string };
type Temperature<S extends string> = {
  readonly kind: "temperature";
  readonly sensor: S;
  /** Exact unrounded IEEE754 binary32 decoding,including NaN,Infinity and signed zero. */ readonly value: number;
  readonly bits: number;
  readonly unit: "degC";
  readonly extra: Uint8Array;
};
type TxObservation =
  | Temperature<"core" | "ambient">
  | {
      readonly kind: "trigger";
      /** Native JSON object with expected SDK fields and unedited extensions. */ readonly native: OpenLifuTrigger;
      readonly text: string;
    }
  | {
      readonly kind:
        "module-count" | "module-mode" | "delay-profile" | "pattern-profile";
      readonly value: number;
      readonly extra: Uint8Array;
    }
  | {
      readonly kind: "preset-capacity";
      readonly slots: number;
      readonly free: number;
      readonly slotSize: number;
      readonly blobMax: number;
      readonly extra: Uint8Array;
    }
  | {
      readonly kind: "transmitter-preset";
      readonly count: number;
      readonly index: number;
      readonly chipCount: number;
      readonly profileCount: number;
      readonly settingsCrc: number;
      readonly registersCrc: number;
      readonly bakedRegistersCrc: number;
      readonly idBytes: Uint8Array;
      /** Undefined for non-ASCII bytes;raw idBytes remain. */ readonly idText:
        string | undefined;
      /** Absent on old firmware;empty means an explicitly encoded empty list. */ readonly trainCounts:
        readonly number[] | undefined;
      /** Native signed tenths-of-degree counts,not rounded floats. */ readonly thermal:
        | Readonly<{ startRaw: number; shutoffRaw: number; countsPerDegC: 10 }>
        | undefined;
      readonly modules: number | undefined;
      readonly extra: Uint8Array;
    };
type ConsoleObservation =
  | Temperature<"primary" | "secondary">
  | {
      readonly kind: "voltage";
      readonly value: number;
      readonly bits: number;
      readonly unit: "V";
    }
  | {
      readonly kind: "fan";
      readonly dutyPercent: number;
      readonly extra: Uint8Array;
    }
  | {
      readonly kind: "rail-state";
      readonly rail: "hv" | "12v";
      /** Exact reserved byte. Only0/1map to off/on;other values remain unknown. */ readonly nativeFlag: number;
      readonly state: "off" | "on" | "unknown";
    }
  | { readonly kind: "led-state"; readonly value: number }
  | {
      readonly kind: "voltage-monitor";
      readonly channels: readonly {
        readonly channel: number;
        readonly rawAdc: number;
        readonly voltage: number;
        readonly voltageBits: number;
        readonly convertedVoltage: number;
        readonly convertedVoltageBits: number;
      }[];
    }
  | {
      readonly kind: "console-preset";
      /** Empty payload reports no table;not a fabricated zero-valued preset. */ readonly entry: null | Readonly<{
        count: number;
        index: number;
        selectedRaw: number;
        selectedIndex: number | null;
        settingsCrc: number;
        voltage: number;
        sensitivity: number;
        appliedVoltage: number;
        minVoltage: number;
        maxVoltage: number;
        idBytes: Uint8Array;
        idText: string | undefined;
        extra: Uint8Array;
      }>;
    };
/** Decoded view alongside the exact packet. Component is an explicit host assertion;
 * only OW_RESP payloads receive command-specific meanings. Requests,unsolicited data
 * and unknown commands remain opaque. No normalization,actuation or I/O. */
export type OpenLifuObservation<
  C extends OpenLifuComponent = OpenLifuComponent,
> = { readonly component: C; readonly packet: OpenLifuPacket } & (
  | SharedObservation
  | (C extends "transmitter" ? TxObservation : ConsoleObservation)
);
