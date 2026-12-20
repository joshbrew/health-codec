import test from "node:test";
import assert from "node:assert/strict";
import { nirxDevice } from "health-codec-node/nirx";
import { artinisDevice } from "health-codec-node/artinis";
const libraryPath =
    process.platform === "win32" ? "C:/not-loaded.dll" : "/not-loaded.so",
  source = {
    targetUserId: "authorized",
    connectionId: "host",
    deviceId: "observed",
    transport: "lsl",
  },
  config = () => ({
    uid: "observed",
    channels: [{ key: "channel:0", quantity: "intensity", unit: "counts" }],
  });
test("both native family openers reject accessor/inherited UID pins without evaluating getters or loading libraries", () => {
  for (const define of [nirxDevice, artinisDevice]) {
    let calls = 0;
    const c = config();
    Object.defineProperty(c, "uid", {
      enumerable: true,
      get() {
        calls++;
        return "other";
      },
    });
    assert.throws(() => define(c, { native: { libraryPath, source } }));
    assert.equal(calls, 0);
    const inherited = Object.assign(Object.create({ uid: "observed" }), {
      channels: config().channels,
    });
    assert.throws(() => define(inherited, { native: { libraryPath, source } }));
  }
});
test("both native family openers reject non-data setup/source fields and invalid limits before native startup", () => {
  for (const define of [nirxDevice, artinisDevice]) {
    let calls = 0;
    const s = { ...source };
    Object.defineProperty(s, "targetUserId", {
      enumerable: true,
      get() {
        calls++;
        return "other";
      },
    });
    assert.throws(() =>
      define(config(), { native: { libraryPath, source: s } }),
    );
    assert.throws(() =>
      define(config(), {
        get native() {
          calls++;
          return { libraryPath, source };
        },
      }),
    );
    assert.equal(calls, 0);
    for (const extra of [
      { batchSamples: 2049 },
      { capacitySamples: 65537 },
      { leaseMs: 999 },
      { resolveTimeoutMs: 0 },
      { includeXml: false },
      { selector: { property: "name", value: "other" } },
    ])
      assert.throws(() =>
        define(config(), { native: { libraryPath, source, ...extra } }),
      );
  }
});
