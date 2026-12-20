import { phidgetDevice, PhidgetError } from "health-codec/local/phidgets";

const number = (name) => {
  const text = process.env[name];
  if (
    typeof text !== "string" ||
    !text.trim() ||
    !Number.isFinite(Number(text))
  )
    throw new PhidgetError("input");
  return Number(text);
};
function environment() {
  return {
    address: {
      deviceSerialNumber: number("HEALTH_CODEC_EMBD_DAQ_SERIAL"),
      hubPort: number("HEALTH_CODEC_EMBD_DAQ_HUB_PORT"),
      channel: number("HEALTH_CODEC_EMBD_DAQ_CHANNEL"),
      isHubPortDevice: false,
    },
    connection: { kind: "network", uri: process.env.HEALTH_CODEC_EMBD_DAQ_URI },
    dataIntervalMs: number("HEALTH_CODEC_EMBD_DAQ_INTERVAL_MS"),
    calibration: {
      zero: number("HEALTH_CODEC_EMBD_ZERO_VOLTS"),
      scale: number("HEALTH_CODEC_EMBD_NEWTONS_PER_VOLT"),
    },
    // Host installs the audited network-only SDK explicitly. No import at registration.
    sdk: () => import("phidget22-net"),
  };
}
/** Trusted application recipe,not a new sensor protocol. One selected loadsol
 * embd analog zone feeds one host-addressed Phidget VoltageInput. Calibration
 * is host-confirmed (volts -> N),never inferred from a device name. Supply host
 * explicitly when embedding;the canonical demo server uses environment config.
 * Native Phidget API,metadata,clock limitations and close receipts stay intact.
 * @param {{source(id:string,transport:string):import('health-codec').SourceIdentity}} context Authorized server/application source factory.
 * @param {{address:import('health-codec/local/phidgets').PhidgetAddress,connection:import('health-codec/local/phidgets').PhidgetOptions<'VoltageInput',import('health-codec/local/phidgets').PhidgetSdk<'VoltageInput'>>['connection'],dataIntervalMs:number,calibration:{zero:number,scale:number},sdk:()=>import('health-codec/local/phidgets').PhidgetSdk<'VoltageInput'>|Promise<import('health-codec/local/phidgets').PhidgetSdk<'VoltageInput'>>,maxQueuedEvents?:number,batchEvents?:number,timeoutMs?:number,closeTimeoutMs?:number}} [host] Trusted ADC address/transport/loader,interval and explicit volts-to-newtons calibration. Omit only to use the documented host environment.
 */
export function createDevices(context, host = environment()) {
  if (
    !host?.calibration ||
    !Number.isFinite(host.calibration.zero) ||
    !Number.isFinite(host.calibration.scale) ||
    host.calibration.scale <= 0
  )
    throw new PhidgetError("input");
  return {
    embd: {
      device: phidgetDevice(
        "VoltageInput",
        {
          activity: true,
          profile: true,
          force: { from: "voltage", unit: "N", calibration: host.calibration },
        },
        {
          profile: "phidget22-js-3.26.1",
          source: context.source("embd", "phidgets-network"),
          address: host.address,
          connection: host.connection,
          sdk: host.sdk,
          configuration: {
            dataIntervalMs: host.dataIntervalMs,
            sensorType: 0,
            changeTrigger: 0,
          },
          maxQueuedEvents: host.maxQueuedEvents ?? 64,
          batchEvents: host.batchEvents ?? 32,
          timeoutMs: host.timeoutMs ?? 15000,
          closeTimeoutMs: host.closeTimeoutMs ?? 2000,
        },
      ),
      setup: {},
    },
  };
}
