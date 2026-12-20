import {
  WeartDecoder,
  decodeWeartMessage,
  encodeWeartCommand,
  weartCommandScope,
  weartTextures,
} from "health-codec/local/weart";
import type {
  WeartFrame,
  WeartG1Raw,
  WeartProRaw,
  WeartG1Tracking,
  WeartMiddlewareStatus,
  WeartProDevice,
  WeartCommand,
} from "health-codec/local/weart";
declare const frame: WeartFrame;
const m = frame.message;
if (m.known && m.format === "json") {
  if (m.type === "RAW_DATA") {
    const data: WeartG1Raw = m.data;
    const g: number | undefined = data.thumb?.accelerometer?.x;
    const mm: number | undefined = data.thumb?.timeOfFlight?.distance;
    void g;
    void mm;
  }
  if (m.type === "RAW_DATA_TD_PRO") {
    const data: WeartProRaw = m.data;
    const gyro: number | undefined = data.annular?.gyroscope?.z;
    void gyro;
    // @ts-expect-error Pro has no declared ToF sensor; an unknown JSON extension is not a typed measurement
    const mm: number | undefined = data.annular?.timeOfFlight?.distance;
    void mm;
  }
  if (m.type === "WA_STATUS" || m.type === "MW_STATUS") {
    const data: WeartMiddlewareStatus = m.data;
    const warning: number | undefined = data.warningCode;
    const code: string | undefined = data.status;
    void warning;
    void code;
  }
  if (m.type === "WEART_TD_PRO_STATUS") {
    const device: WeartProDevice | undefined = m.data.devices?.[0];
    const button: boolean | undefined = device?.master?.buttonPushed;
    void button;
  }
}
if (m.known && m.format === "csv" && m.type === "Tracking") {
  const data: WeartG1Tracking = m.data;
  const abduction: number | undefined = data.LEFT.thumbAbduction;
  const rightIndex: number = data.RIGHT.index;
  void rightIndex;
  void abduction;
}
const bytes: Uint8Array = encodeWeartCommand({
  type: "texture",
  index: weartTextures.SilverOak,
  velocity: [0.5, 0, 0.1],
  volume: 80,
  handSide: "LEFT",
  point: "ANNULAR",
});
const frames: readonly WeartFrame[] = new WeartDecoder().push(bytes);
const one: WeartFrame = decodeWeartMessage("StopFromClient");
void frames;
void one;
const command: WeartCommand = { type: "MW_GET_STATUS", ts: 1700000000000 };
weartCommandScope(command);
// @ts-expect-error point is the native ANNULAR token,not an alias
encodeWeartCommand({ type: "stopForce", handSide: "LEFT", point: "RING" });
encodeWeartCommand({
  type: "temperature",
  handSide: "LEFT",
  point: "THUMB",
  // @ts-expect-error a normalized control level is distinct from measured Celsius
  celsius: 30,
});
// @ts-expect-error StartFromClient WEART_HAND requires an explicit truthful client identity
encodeWeartCommand({ type: "StartFromClient", tracking: "WEART_HAND" });
encodeWeartCommand({
  type: "force",
  handSide: "RIGHT",
  point: "THUMB",
  // @ts-expect-error the wire force is a native three-component vector
  force: [1, 2],
});
encodeWeartCommand({
  type: "texture", handSide: "RIGHT", point: "THUMB", velocity: [0, 0, 0], volume: 50,
  // @ts-expect-error material22 is not a published texture ID
  index: 22,
});
