import { createHealthApi } from "../dist/api/index.js";
import {
  phidgetDevice,
  type PhidgetChannel,
  type PhidgetTransport,
  type PhidgetMapping,
} from "../dist/local/phidgets.js";
declare class Channel implements PhidgetChannel {
  attached: boolean;
  isOpen: boolean;
  connection: object | null;
  channelClassName: string;
  deviceID: number;
  deviceVersion: number;
  deviceName: string;
  channelName: string;
  deviceSerialNumber: number;
  hubPort: number;
  channel: number;
  isHubPortDevice: boolean;
  setDeviceSerialNumber(v: number): void;
  setHubPort(v: number): void;
  setChannel(v: number): void;
  setIsHubPortDevice(v: boolean): void;
  open(t: number): Promise<void>;
  close(): Promise<void>;
  setBridgeGain(gain: number): Promise<void>;
}
declare const transport: PhidgetTransport;
const sdk = { VoltageRatioInput: Channel },
  options = {
    profile: "phidget22-js-3.26.1" as const,
    source: {
      targetUserId: "owner",
      connectionId: "bridge",
      deviceId: "load-cell",
      transport: "phidgets-usb",
    },
    address: {
      deviceSerialNumber: 123456,
      hubPort: 0,
      channel: 0,
      isHubPortDevice: false,
    },
    sdk: () => sdk,
    connection: { kind: "usb" as const, create: () => transport },
    configuration: { dataIntervalMs: 8 },
  };
const d = createHealthApi({
  d: phidgetDevice(
    "VoltageRatioInput",
    {
      force: {
        from: "voltageRatio",
        unit: "N",
        calibration: { zero: 0.001, scale: 1000 },
      },
      profile: true,
    },
    options,
  ),
}).device("d");
const f = await d.getForce();
if (f.status === "ok") {
  const values: Float64Array = f.data.force.values,
    nativeValues: Float64Array = f.data.force.nativeValues;
  void [values, nativeValues];
}
// Concrete native type is inferred,including a method outside our structural boundary.
await d.api.connection().nativeChannel().setBridgeGain(8);
// @ts-expect-error Wrong native method argument.
d.api.connection().nativeChannel().setBridgeGain("128x");
// @ts-expect-error Unselected method.
d.getEeg();
// @ts-expect-error One canonical native API.
d.specific;
declare const dynamic: PhidgetMapping;
const u = createHealthApi({
  u: phidgetDevice("VoltageRatioInput", dynamic, options),
}).device("u");
// @ts-expect-error Optional mapping does not promise force.
u.getForce();
