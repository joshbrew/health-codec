import assert from "node:assert/strict";
import { writeFile, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { headers } from "../tests/fixtures/noraxon.mjs";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
const h = join(tmpdir(), `noraxon-headers-${randomUUID()}.json`),
  s = join(tmpdir(), `noraxon-samples-${randomUUID()}.json`);
await writeFile(h, JSON.stringify(headers()));
await writeFile(
  s,
  '{"channels":[{"index":0,"sampleindex":9,"samples":[-0,1.2500]},{"index":1,"sampleindex":1,"samples":[1,2,3]}],"vendorExtra":"retained"}',
);
try {
  await runBrowserMediaProof({
    title: "Noraxon browser module worker HTTP acquisition",
    resources: { "/noraxon-headers.json": h, "/noraxon-samples.json": s },
    proof: async function proof() {
      const { noraxonDevice } = await import("/core/local/noraxon.js"),
        { createHealthApi } = await import("/core/api/index.js");
      const calls = [];
      const fetcher = (url, options) => {
        const path = new URL(url).pathname;
        calls.push(path);
        return fetch(
          path === "/headers"
            ? "/noraxon-headers.json"
            : "/noraxon-samples.json",
          options,
        );
      };
      const b = createHealthApi({
        b: noraxonDevice(
          {
            emg: [{ index: 0, id: "sensor-0", type: "real.emg" }],
            accelerometer: [
              { index: 1, id: "sensor-1", type: "vector3.accel" },
            ],
          },
          {
            url: location.origin,
            fetch: fetcher,
            channelControl: "external",
            source: {
              targetUserId: "browser-owner",
              connectionId: "worker",
              deviceId: "MR",
              transport: "http",
            },
          },
        ),
      }).device("b");
      await b.start({});
      const r = await b.getEmg();
      if (
        r.status !== "ok" ||
        !(r.data.emg.channels[0].values instanceof Float64Array) ||
        !Object.is(r.data.emg.channels[0].values[0], -0) ||
        !r.raw.samples.raw.text.includes("1.2500") ||
        r.raw.channels.length !== 2 ||
        r.raw.channels[1].components !== 3 ||
        r.data.emg.channels[0].timing.timestamp0_pc_us !== 123456789
      )
        throw Error("Native HTTP values/model lost");
      const c = structuredClone(r);
      if (!(c.raw.channels[1].values instanceof Float64Array))
        throw Error("Clone loss");
      await b.disconnect();
      if (calls.some((p) => p.includes("enable") || p.includes("disable")))
        throw Error("Implicit global control");
      return {
        actualModuleWorker: true,
        actualBrowserFetch: true,
        scalarVector: true,
        exactResponseText: true,
        nativeQpcModel: true,
        structuredClone: true,
        noImplicitControls: true,
        optionalBackends: 0,
        physicalHardware: false,
      };
    },
    validate(r) {
      for (const k of [
        "actualModuleWorker",
        "actualBrowserFetch",
        "scalarVector",
        "exactResponseText",
        "nativeQpcModel",
        "structuredClone",
        "noImplicitControls",
      ])
        assert.equal(r[k], true);
      assert.equal(r.optionalBackends, 0);
    },
  });
} finally {
  await Promise.all([unlink(h), unlink(s)]);
}
