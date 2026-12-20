import {
  viatomOxy2PpgRecordingDevice,
  createViatomOxy2Model,
} from "health-codec/local/viatom/oxy2-models";
import { oxy2ModelPeer } from "../../../health-codec/tests/fixtures/viatom-oxy2-models.mjs";
import {
  ppgFile,
  ppgFilePolicy,
} from "../../../health-codec/tests/fixtures/viatom-oxy2-ppg-file.mjs";
import { nativeName } from "../../../health-codec/tests/fixtures/viatom-files.mjs";
export function createDevices() {
  const peer = oxy2ModelPeer({ files: true, bytes: ppgFile(), chunkBytes: 17 });
  return {
    ring: {
      device: viatomOxy2PpgRecordingDevice(
        { ppg: true, profile: true },
        {
          ...ppgFilePolicy,
          source: peer.options.source,
          batchWords: 2,
          open: async (signal) => {
            const c = createViatomOxy2Model({ ...peer.options, signal });
            try {
              await c.ready;
              const f = await c.readFile(nativeName, { signal });
              return f.bytes;
            } finally {
              const result = await c.close();
              if (
                result.forced ||
                !result.linkClosed ||
                result.fileReadClosed !== true
              )
                throw Error("Unclean native acquisition");
            }
          },
        },
      ),
      setup: {},
    },
  };
}
