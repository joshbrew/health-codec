/** Delsys MAN-025-3-5: modern and legacy TCP data ports are distinct protocols/layouts. */
export const trignoPorts = {
  primary: { port: 50043, channels: 16 },
  aux: { port: 50044, channels: 144 },
  legacyPrimary: { port: 50041, channels: 16 },
  legacyAux: { port: 50042, channels: 48 },
} as const;
export type TrignoPort = keyof typeof trignoPorts;
export class TrignoError extends Error {
  constructor(
    readonly code:
      | "input"
      | "bounds"
      | "protocol"
      | "closed"
      | "busy"
      | "deadline"
      | "aborted"
      | "ownership"
      | "native-rejected"
      | "transport"
      | "stopped",
    /** Original rejected command/body when the native server returned a documented rejection. */
    readonly reply?: {
      readonly command: string;
      readonly text: "INVALID COMMAND" | "CANNOT COMPLETE";
    },
  ) {
    super(`Trigno ${code}`);
    this.name = "TrignoError";
  }
}
const bound = (n: number, min: number, max: number) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new TrignoError("input");
  return n;
};
/** Bounded CRLF/CRLF command-packet framing; TCP receive boundaries are never message boundaries. */
export class TrignoReplyDecoder {
  private bytes: Uint8Array;
  private length = 0;
  private text = new TextDecoder();
  constructor(readonly maxBytes = 65536) {
    bound(maxBytes, 16, 1048576);
    this.bytes = new Uint8Array(maxBytes);
  }
  push(input: Uint8Array): readonly string[] {
    if (!(input instanceof Uint8Array) || input.length > this.maxBytes)
      throw new TrignoError("bounds");
    const out: string[] = [];
    for (const byte of input) {
      if (byte !== 10 && byte !== 13 && (byte < 32 || byte > 126))
        throw new TrignoError("protocol");
      if (this.length >= this.maxBytes) throw new TrignoError("bounds");
      this.bytes[this.length++] = byte;
      const n = this.length;
      if (
        n >= 4 &&
        this.bytes[n - 4] === 13 &&
        this.bytes[n - 3] === 10 &&
        this.bytes[n - 2] === 13 &&
        this.bytes[n - 1] === 10
      ) {
        if (n === 4 || out.length >= 32) throw new TrignoError("protocol");
        out.push(this.text.decode(this.bytes.subarray(0, n - 4)));
        this.length = 0;
      }
    }
    return out;
  }
  finish() {
    if (this.length) throw new TrignoError("protocol");
  }
}
export interface TrignoSamples {
  readonly port: TrignoPort;
  readonly sequence: number;
  /** Local received-sample counter, not a device timestamp or proof of loss-free acquisition. */
  readonly firstSampleIndex: number;
  readonly sampleRateHz: number;
  readonly samples: {
    readonly values: Float32Array;
    readonly shape: readonly [number, number];
    readonly layout: "row-major";
  };
  /** Exact owned IEEE754 wire bytes, including NaN payloads and inactive channel zeros. */
  readonly raw: Uint8Array;
  readonly nativeLoss: null;
  readonly transportLoss: null;
  readonly acquisitionTimestamps: null;
}
/** Independent float/multiplex decoder. Only a partial row is retained between calls. */
export class TrignoDataDecoder {
  private tail = new Uint8Array(0);
  private sequence = 0;
  private sampleIndex = 0;
  readonly channels: number;
  readonly rowBytes: number;
  constructor(
    readonly port: TrignoPort,
    readonly littleEndian: boolean,
    readonly sampleRateHz: number,
    readonly maxRows = 1024,
  ) {
    if (
      !Object.hasOwn(trignoPorts, port) ||
      typeof littleEndian !== "boolean" ||
      !Number.isFinite(sampleRateHz) ||
      sampleRateHz <= 0 ||
      sampleRateHz > 1000000
    )
      throw new TrignoError("input");
    bound(maxRows, 1, 65536);
    this.channels = trignoPorts[port].channels;
    this.rowBytes = this.channels * 4;
  }
  push(input: Uint8Array): readonly TrignoSamples[] {
    if (!(input instanceof Uint8Array) || input.length > 1048576)
      throw new TrignoError("bounds");
    let bytes: Uint8Array = input;
    if (this.tail.length) {
      bytes = new Uint8Array(this.tail.length + input.length);
      bytes.set(this.tail);
      bytes.set(input, this.tail.length);
    }
    const complete = Math.floor(bytes.length / this.rowBytes) * this.rowBytes,
      out: TrignoSamples[] = [];
    for (let offset = 0; offset < complete;) {
      const count = Math.min(this.maxRows, (complete - offset) / this.rowBytes),
        raw = bytes.slice(offset, offset + count * this.rowBytes),
        view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength),
        values = new Float32Array(count * this.channels);
      if (
        !Number.isSafeInteger(this.sampleIndex + count) ||
        !Number.isSafeInteger(this.sequence + 1)
      )
        throw new TrignoError("bounds");
      for (let i = 0; i < values.length; i++)
        values[i] = view.getFloat32(i * 4, this.littleEndian);
      out.push({
        port: this.port,
        sequence: this.sequence++,
        firstSampleIndex: this.sampleIndex,
        sampleRateHz: this.sampleRateHz,
        samples: { values, shape: [count, this.channels], layout: "row-major" },
        raw,
        nativeLoss: null,
        transportLoss: null,
        acquisitionTimestamps: null,
      });
      this.sampleIndex += count;
      offset += raw.length;
    }
    this.tail = bytes.slice(complete);
    return out;
  }
  finish() {
    if (this.tail.length) throw new TrignoError("protocol");
  }
  get pendingBytes() {
    return this.tail.length;
  }
  /** Exact uncompleted row bytes retained for diagnostics,never emitted as samples. */
  get pendingRaw() {
    return this.tail.slice();
  }
}
/** Canonical command names follow Appendix I; RATE? is used rather than prose's inconsistent RATES?. */
export const trignoQueries = {
  version: "VERSION?",
  master: "MASTER?",
  slave: "SLAVE?",
  triggers: "TRIGGER?",
  backwardsCompatibility: "BACKWARDS COMPATIBILITY?",
  upsampling: "UPSAMPLING?",
  frameInterval: "FRAME INTERVAL?",
  maxSamplesEmg: "MAX SAMPLES EMG?",
  maxSamplesAux: "MAX SAMPLES AUX?",
  endianness: "ENDIANNESS?",
  baseSerial: "BASE SERIAL?",
  baseFirmware: "BASE FIRMWARE?",
} as const;
export const trignoSensorQueries = {
  type: "TYPE?",
  serial: "SERIAL?",
  firmware: "FIRMWARE?",
  paired: "PAIRED?",
  active: "ACTIVE?",
  emgChannelCount: "EMGCHANNELCOUNT?",
  auxChannelCount: "AUXCHANNELCOUNT?",
  startIndex: "STARTINDEX?",
  channelCount: "CHANNELCOUNT?",
  mode: "MODE?",
} as const;
export const trignoChannelQueries = {
  gain: "GAIN?",
  samples: "SAMPLES?",
  rate: "RATE?",
  units: "UNITS?",
} as const;
export type TrignoQuery = keyof typeof trignoQueries;
export type TrignoSensorQuery = keyof typeof trignoSensorQueries;
export type TrignoChannelQuery = keyof typeof trignoChannelQueries;
export function trignoQueryCommand(query: TrignoQuery) {
  return Object.hasOwn(trignoQueries, query)
    ? trignoQueries[query]
    : (() => {
        throw new TrignoError("input");
      })();
}
export function trignoSensorCommand(slot: number, query: TrignoSensorQuery) {
  bound(slot, 1, 16);
  if (!Object.hasOwn(trignoSensorQueries, query))
    throw new TrignoError("input");
  return `SENSOR ${slot} ${trignoSensorQueries[query]}`;
}
export function trignoChannelCommand(
  slot: number,
  channel: number,
  query: TrignoChannelQuery,
) {
  bound(slot, 1, 16);
  bound(channel, 1, 16);
  if (!Object.hasOwn(trignoChannelQueries, query))
    throw new TrignoError("input");
  return `SENSOR ${slot} CHANNEL ${channel} ${trignoChannelQueries[query]}`;
}
