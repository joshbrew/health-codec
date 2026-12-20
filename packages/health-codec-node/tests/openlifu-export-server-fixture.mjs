import { openLifuExportDevice } from "health-codec/files/openlifu";
export function createDevices() {
  return {
    run: {
      setup: {
        text: '{"success_flag":false,"note":"host-selected","counter":9007199254740993,"extra":NaN}',
      },
      device: openLifuExportDevice("run"),
    },
  };
}
