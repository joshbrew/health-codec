import type { DatexProfile, DatexRecord } from "./types.js";
/** Physical UART settings stated by GE Data Output Guide DOC1024106 Rev3.
 * These values configure a host port; they do not identify the attached model or start its output. */
export interface DatexSerialSettings {
  readonly baudRate: 19200;
  readonly dataBits: 8;
  readonly stopBits: 1;
  readonly parity: "even";
  readonly flowControl: "hardware";
}
/** Native9-byte physiological request body. Pure byte encoding,not a startup policy. */
export interface DatexPhysiologyRequestOptions {
  readonly profile: DatexProfile;
  /** Exact outgoing header level; no automatic negotiation/version selection. Native unsigned8-bit. */
  readonly driLevel: number;
  /** phdb_rcrd_type:1displayed,2ten-second trend,3sixty-second trend,4auxiliary. */
  readonly recordType: 1 | 2 | 3 | 4;
  /** Exact signed16-bit tx_interval seconds,including native0/-1. Special values have protocol side effects;
   * this encoder does not treat0 as a selected-stream-only stop or clamp unsupported values. */
  readonly intervalSeconds: number;
  /** Original unsigned32-bit phdb_class_bf. Basic enabled=0;denyBasic=1,ext1=2,ext2=4,ext3=8.
   * Unrecognized bits remain explicit raw bits; no model capability is asserted. */
  readonly classMask: number;
}
export interface DatexWaveformRequestOptions {
  readonly profile: DatexProfile;
  readonly driLevel: number;
  /** Native req_type:0continuous start,1continuous stop,2timed start. Encoding2 alone does not establish
   * a duration/acknowledgment contract; active orchestration is intentionally separate. */
  readonly requestType: 0 | 1 | 2;
  /** Native selected waveform IDs in order. Max8,unique0..254;0is CMD in the reference enum.
   * Empty lists are representable. A short list is terminated with0xff;inactive slots are zero.
   * This format encoder does not infer stop scope,sample rates,bandwidth or device support. */
  readonly waveformIds: readonly number[];
}
/** Independent caller-owned byte arrays. Reserved request/header fields are zeroed,never copied from a prior request. */
export interface DatexEncodedRecord {
  /** Native40..1490-byte record,without serial framing/checksum. Request encoders use49/72bytes. */
  readonly record: Uint8Array;
  /** Entire0x7e-delimited serial packet,including escaped record/checksum bytes. */
  readonly serial: Uint8Array;
  readonly checksum: number;
}
export interface DatexSerialEncodeOptions {
  readonly profile: DatexProfile;
  /** Exact envelope length only is checked; nested payload conformance is a separate decode step. Default/max1490. */
  readonly maxRecordBytes?: number;
}
interface NativeRequestBase {
  /** Original owned decoded record; its raw/subrecord views are retained without normalization. */
  readonly record: DatexRecord;
  readonly raw: Uint8Array;
}
export type DatexNativeRequest = NativeRequestBase &
  (
    | {
        readonly kind: "physiology-request";
        readonly recordType: number;
        readonly intervalSeconds: number;
        readonly classMask: number;
        readonly reserved: number;
      }
    | {
        readonly kind: "waveform-request";
        readonly requestType: number;
        readonly reservedWord: number;
        /** All8native slots,including terminator and inactive contents. */ readonly typeCodes: readonly [
          number,
          number,
          number,
          number,
          number,
          number,
          number,
          number,
        ];
        /** Exact20unassigned bytes. */ readonly reserved: Uint8Array;
      }
  );
