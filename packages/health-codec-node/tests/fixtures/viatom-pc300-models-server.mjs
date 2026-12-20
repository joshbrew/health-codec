import { viatomPc300Device } from "health-codec/local/viatom/pc300";
import {
  pc300Peer,
  pc300Ecg,
  pc300Oxygen,
} from "../../../health-codec/tests/fixtures/viatom-pc300.mjs";
export function createDevices() {
  const models = {
    ble: "PC-200-BLE",
    cmi: "CMI_PC303",
    pc: "PC-200",
    qc: "QC-200",
    dual: "DUAL-SPP",
  };
  return Object.fromEntries(
    Object.entries(models).map(([key, model]) => {
      const p = pc300Peer({
        model,
        respond: (q) => {
          if (q.command === 255 && q.parameter === 4) {
            q.emit(50, 0, pc300Ecg());
            q.emit(83, 0, pc300Oxygen());
            q.emit(226, 1, Uint8Array.of(0, 1, 35));
          }
        },
      });
      return [
        key,
        {
          device: viatomPc300Device(
            { ecg: true, oxygenSaturation: true, glucose: true, profile: true },
            {
              ...p.options,
              source: { ...p.options.source, connectionId: `fixture:${model}` },
            },
          ),
          setup: {},
        },
      ];
    }),
  );
}
