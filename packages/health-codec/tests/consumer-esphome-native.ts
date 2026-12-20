import {
  decodeEsphomeProtobuf,
  encodeEsphomeProtobuf,
  decodeEsphomeNativePacket,
  createEsphomeNativeFrameDecoder,
  encodeEsphomeNativeMessage,
  esphomeNativeMessageId,
  esphomeNativeEnums,
} from "health-codec/local/esphome/native";
import type {
  SensorStateResponse,
  DeviceInfoResponse,
  BluetoothLEAdvertisementResponse,
} from "health-codec/local/esphome/native";
const sensor: SensorStateResponse = {
  key: 0x89abcdef,
  state: 0,
  missing_state: false,
};
const id: 25 = esphomeNativeMessageId("SensorStateResponse");
void id;
const sensorBytes = encodeEsphomeProtobuf("SensorStateResponse", sensor),
  decoded = decodeEsphomeProtobuf("SensorStateResponse", sensorBytes),
  state: number | undefined = decoded.data.state;
void state;
const info: DeviceInfoResponse = {
  devices: [{ device_id: 1, name: "Optical" }],
};
void info;
const advertisement: BluetoothLEAdvertisementResponse = {
  address: 18446744073709551615n,
};
void advertisement;
// @ts-expect-error A uint64 cannot be represented safely by a JS number.
encodeEsphomeProtobuf("BluetoothLEAdvertisementResponse", { address: 123 });
// @ts-expect-error Native sensor states are floats,not web formatted strings.
encodeEsphomeProtobuf("SensorStateResponse", { state: "0" });
// @ts-expect-error Fields must belong to the selected concrete native message.
decodeEsphomeProtobuf("PingResponse", sensorBytes).data.state;
const d = createEsphomeNativeFrameDecoder({ format: "plaintext" });
for (const packet of d.push(
  encodeEsphomeNativeMessage("SensorStateResponse", sensor, "plaintext"),
)) {
  const event = decodeEsphomeNativePacket(packet);
  if (event.kind === "message" && event.name === "SensorStateResponse") {
    const v: number | undefined = event.message.data.state;
    void v;
  }
}
d.finish();
const knownLogLevel: number = esphomeNativeEnums.LogLevel.LOG_LEVEL_DEBUG;
void knownLogLevel;
