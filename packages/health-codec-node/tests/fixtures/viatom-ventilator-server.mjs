import {
  viatomVentilatorDevice,
  viatomVentilatorStatisticsDevice,
} from "health-codec/local/viatom/ventilator";
import { ventilatorRecordPeer } from "../../../health-codec/tests/fixtures/viatom-ventilator-records.mjs";
import {
  ventilatorPeer,
  ventilatorFrame,
  ventilatorRealtime,
  ventilatorEvent,
} from "../../../health-codec/tests/fixtures/viatom-ventilator.mjs";
import { ventilatorMetadataBodies } from "../../../health-codec/tests/fixtures/viatom-ventilator-metadata.mjs";
export function createDevices() {
  const p = ventilatorPeer(),
    subscribe = p.link.subscribe;
  p.link.subscribe = async (fn) => {
    await subscribe(fn);
    p.emitRaw(ventilatorFrame(57, ventilatorRealtime()));
    p.emitRaw(ventilatorFrame(55, ventilatorEvent()));
    p.emitRaw(ventilatorFrame(53, Uint8Array.of(4, 255, 3, 2), 9));
    for (const [command, body] of Object.entries(ventilatorMetadataBodies()))
      p.emitRaw(ventilatorFrame(Number(command), body));
  };
  return {
    summary: {
      device: viatomVentilatorStatisticsDevice(
        {
          respiration: true,
          heartRate: true,
          oxygenSaturation: true,
          profile: true,
        },
        {
          native: {
            ...ventilatorRecordPeer().options,
            model: "R21",
            fileName: "20261030_day.stat",
          },
        },
      ),
      setup: {},
    },
    vent: {
      device: viatomVentilatorDevice(
        {
          respiration: true,
          heartRate: true,
          oxygenSaturation: true,
          events: true,
          profile: true,
        },
        { ...p.options, model: "R21" },
      ),
      setup: {},
    },
  };
}
