import assert from "node:assert/strict";
import { writeFile, unlink } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
import { latest, xml, fault } from "../tests/fixtures/biopac.mjs";
import { layout, frames, datagram } from "../tests/fixtures/biopac-binary.mjs";
const file = join(tmpdir(), `health-codec-biopac-browser-${randomUUID()}.json`);
await writeFile(
  file,
  JSON.stringify({
    latest: xml(latest()),
    fault: fault(),
    layout: layout(),
    frames: [...frames()],
    datagram: [...datagram()],
  }),
);
try {
  await runBrowserMediaProof({
    title: "BIOPAC XML-RPC browser module worker",
    resources: { "/biopac.json": file },
    proof: async function proof() {
      const {
        createBiopacClient,
        biopacSnapshotDevice,
        decodeBiopacResponse,
        createBiopacTcpDecoder,
        decodeBiopacDatagram,
        biopacStreamDevice,
      } = await import("/core/local/biopac.js");
      const { createHealthApi } = await import("/core/api/index.js");
      const fixture = await (await fetch("/biopac.json")).json();
      let calls = 0;
      const c = createBiopacClient({
        url: "http://localhost:15010/RPC2",
        dataIntervalMs: 0,
        fetch: async (_u, i) => {
          calls++;
          if (!i.body.includes("acq.getMostRecentSampleValueArray"))
            throw Error("Unexpected command");
          return new Response(new TextEncoder().encode(fixture.latest));
        },
      });
      if (calls !== 0 || c.toggleAcquisition !== undefined)
        throw Error("Unexpected activity");
      const board = createHealthApi({
        board: biopacSnapshotDevice(
          {
            ppg: [{ type: "analog", index: 0, label: "finger" }],
            heartRate: [{ type: "calc", index: 2 }],
          },
          { connect: () => c },
        ),
      }).device("board");
      await board.start({});
      const ppg = await board.getPpg(),
        hr = await board.getHeartRate();
      if (
        ppg.status !== "ok" ||
        hr.status !== "ok" ||
        ppg.data.ppg.channels[0].value !== -0.125 ||
        hr.data.heartRate.channels[0].value !== 62.5 ||
        ppg.raw.raw.xml !== fixture.latest ||
        ppg.data.ppg.clock !== "not-provided" ||
        calls !== 2
      )
        throw Error("Source mismatch");
      const cloned = structuredClone(ppg);
      if (cloned.raw.data[1].vendor !== "retained")
        throw Error("Raw source lost");
      let capacity = false;
      try {
        await decodeBiopacResponse(fixture.latest, "acq.test", { maxNodes: 2 });
      } catch (e) {
        capacity = e.code === "capacity";
      }
      if (!capacity) throw Error("Missing budget");
      const faultClient = createBiopacClient({
        url: "http://localhost:15010/RPC2",
        fetch: async () => new Response(fixture.fault),
      });
      let fault = false;
      try {
        await faultClient.getMPUnitType();
      } catch (e) {
        fault =
          e.code === "fault" &&
          e.detail.faultCode === 42 &&
          !e.message.includes("private");
      }
      if (!fault || faultClient.closed) throw Error("Fault semantics");
      await faultClient.close();
      await board.disconnect();
      if (!c.closed) throw Error("Leaked client");
      const decoder = createBiopacTcpDecoder(fixture.layout, { startIndex: 0 });
      const native = [];
      for (const byte of fixture.frames)
        decoder.feed(new Uint8Array([byte]), (s) => {
          native.push(s);
        });
      decoder.finish();
      if (
        native.flatMap((s) => [...s.channels[0].values]).join(",") !==
        "100,101,102,103,104"
      )
        throw Error("Fragmented frames");
      const packet = decodeBiopacDatagram(
        new Uint8Array(fixture.datagram),
        fixture.layout,
        { packetBytes: 64 },
      );
      if (
        packet.raw.at(-1) !== 0xaa ||
        packet.segments[0].channels[0].values[0] !== 100
      )
        throw Error("UDP bytes");
      let binaryClosed = false;
      const binary = {
        get closed() {
          return binaryClosed;
        },
        async read() {
          return {
            streamId: "fixture",
            source: {
              targetUserId: "u",
              connectionId: "c",
              deviceId: "d",
              transport: "biopac-ndt",
            },
            packet,
          };
        },
        close() {
          binaryClosed = true;
        },
      };
      const waveform = createHealthApi({
        b: biopacStreamDevice(
          { ppg: [{ type: "analog", index: 0 }] },
          { connect: () => binary },
        ),
      }).device("b");
      await waveform.start({});
      const wave = await waveform.getPpg();
      if (
        wave.status !== "ok" ||
        !(wave.data.ppg.segments[0].channels[0].values instanceof Int16Array) ||
        !(structuredClone(wave).raw.packet.raw instanceof Uint8Array)
      )
        throw Error("Waveform projection");
      await waveform.disconnect();
      return {
        browserModuleWorker: true,
        commonSnapshots: true,
        fullNativeXml: true,
        typedNativeTree: true,
        structuredClone: true,
        boundedXml: true,
        privateFaultDetails: true,
        noAutomaticControls: true,
        binaryTcpFragments: true,
        binaryUdpPadding: true,
        commonWaveformGetters: true,
        optionalBackends: 0,
        physicalHardware: false,
        licensedAcqKnowledge: false,
      };
    },
    validate: (r) => {
      for (const key of [
        "browserModuleWorker",
        "commonSnapshots",
        "fullNativeXml",
        "typedNativeTree",
        "structuredClone",
        "boundedXml",
        "privateFaultDetails",
        "noAutomaticControls",
        "binaryTcpFragments",
        "binaryUdpPadding",
        "commonWaveformGetters",
      ])
        assert.equal(r[key], true);
      assert.equal(r.optionalBackends, 0);
    },
  });
} finally {
  await unlink(file);
}
