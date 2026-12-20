import { viatomLpm311Device } from "health-codec/local/viatom/lpm311";
import { lpm311Peer } from "../../../health-codec/tests/fixtures/viatom-lpm311.mjs";
export function createDevices() {
  const p = lpm311Peer(),
    write = p.link.write;
  p.link.write = async (b) => {
    await write(b);
    p.emit({ unit: "9", user: "def" });
    p.emit({
      unit: "0",
      cholesterol: "f0000001",
      user: Uint8Array.of(255, 65, 0),
    });
  };
  return {
    analyzer: {
      device: viatomLpm311Device(
        { lipids: true, events: true, profile: true },
        { ...p.options, startup: "request-data" },
      ),
      setup: {},
    },
  };
}
