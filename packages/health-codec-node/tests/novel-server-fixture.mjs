import { novelAsciiDevice } from "health-codec/local/novel";
import {
  source,
  pedarBytes,
  loadsolBytes,
  loadsolColumns,
} from "./fixtures/novel.mjs";
export function createDevices() {
  return {
    pedar: {
      device: novelAsciiDevice(
        "pedar-asc-99",
        { pressure: true, profile: true },
        { source, open: pedarBytes },
      ),
      setup: {},
    },
    loadsol: {
      device: novelAsciiDevice(
        "loadsol-ios-ascii",
        { force: true, accelerometer: true, profile: true },
        { source, columns: loadsolColumns, batchRows: 1, open: loadsolBytes },
      ),
      setup: {},
    },
  };
}
