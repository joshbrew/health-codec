import { ventilatorEventBytes } from "../../health-codec/tests/fixtures/philips-ventilator-events.mjs";
import { sessionBytes } from "../../health-codec/tests/fixtures/philips-sessions.mjs";
import { ventilatorReportBytes } from "../../health-codec/tests/fixtures/philips-ventilator-reports.mjs";
import { asvEventBytes } from "../../health-codec/tests/fixtures/philips-asv-events.mjs";
import { asvBytes } from "../../health-codec/tests/fixtures/philips-asv-reports.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import {
  prs1Vectors as vectors,
  prs1Bytes as bytes,
} from "../../health-codec/tests/fixtures/philips-prs1.mjs";
import { philipsPropertyText } from "../../health-codec/tests/fixtures/philips-properties.mjs";
import { signalBytes } from "../../health-codec/tests/fixtures/philips-signals.mjs";
import { reportBytes } from "../../health-codec/tests/fixtures/philips-reports.mjs";
import { eventBytes } from "../../health-codec/tests/fixtures/philips-events.mjs";
import { fixedReportBytes } from "../../health-codec/tests/fixtures/philips-fixed-reports.mjs";
test(
  "selected session evidence survives worker HTTP with source/raw clocks,all ambiguity candidates and clean close receipts",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/philips-prs1-server.mjs",
          import.meta.url,
        ),
        ownerId: "synthetic-owner",
        deviceIds: ["sessions", "ambiguousSessions", "corruptSessions"],
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      for (const id of ["sessions", "ambiguousSessions"]) {
        const d = await client.start(id),
          r = await d.getProfile();
        assert.equal(r.status, "ok");
        const p = r.data.profile;
        assert.equal(p.kind, "philips-session-report");
        assert.equal(p.complete, true);
        assert.equal(p.clock.epoch, null);
        assert.equal(p.source.targetUserId, "synthetic-owner");
        assert.equal(p.source.deviceId, "host-selected-pap");
        assert.equal(
          p.associations[0].status,
          id === "sessions" ? "associated" : "ambiguous",
        );
        assert.equal(p.associations[0].verifiedDurationSeconds, null);
        assert.equal(
          p.associations[0].nativeAnchorIds.length,
          id === "sessions" ? 1 : 2,
        );
        assert.deepEqual(
          p.files[1].readings[0].chunk.raw,
          sessionBytes("event"),
        );
        assert.equal(
          p.files[1].source.connectionId,
          JSON.stringify(["selected-philips-file", "P1/00000088.002"]),
        );
        assert.ok(p.files.every((f) => f.close.forced === false));
        await d.disconnect();
      }
      await assert.rejects(client.start("corruptSessions"));
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
test(
  "Philips PRS1 v2/v3/interval native bytes and integrity survive acquisition-worker HTTP;corruption never returns a successful profile",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/philips-prs1-server.mjs",
          import.meta.url,
        ),
        ownerId: "synthetic-owner",
        deviceIds: ["v2", "v3", "interval", "badHeader", "badBody"],
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      for (const [id, name] of [
        ["v2", "normal2"],
        ["v3", "normal3"],
        ["interval", "interval3"],
      ]) {
        const d = await client.start(id),
          r = await d.getProfile(),
          c = r.data.profile;
        assert.equal(r.status, "ok");
        assert.equal(c.kind, "philips-prs1-chunk");
        assert.equal(c.integrity.calculated, vectors[name].crc);
        assert.equal(c.header.timestampSeconds, vectors[name].timestampSeconds);
        assert.equal(c.header.sessionId, vectors[name].sessionId);
        assert.ok(c.raw instanceof Uint8Array);
        assert.deepEqual(c.raw, bytes(name));
        assert.ok(c.payload instanceof Uint8Array);
        assert.equal(r.raw.done, true);
        assert.equal(r.raw.source.targetUserId, "synthetic-owner");
        assert.equal(r.raw.source.deviceId, "host-selected-pap");
        if (id === "v3") {
          assert.deepEqual(c.header.duplicateHeaderCodes, [7]);
          assert.ok(c.header.headerBlock[0].raw instanceof Uint8Array);
        }
        if (id === "interval") {
          assert.equal(c.header.interval.signals[1].sampleBitsHint, 16);
          assert.equal(c.header.interval.seconds, 0);
        }
      }
      await assert.rejects(client.start("badHeader"));
      const bad = await client.start("badBody");
      assert.notEqual((await bad.getProfile()).status, "ok");
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
test(
  "older Philips fixed report kinds preserve sparse settings,actual headers,opaque bits and owner through worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    const names = [
      "f0v2-summary",
      "f0v2-compliance",
      "f0v3-summary",
      "f0v3-compliance",
      "f0v4-summary",
      "f0v4-compliance",
      "f0v5-compliance",
      "clockBarrier4",
    ];
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/philips-prs1-server.mjs",
          import.meta.url,
        ),
        ownerId: "synthetic-owner",
        deviceIds: [...names.map((n) => "fixed-" + n), "fixedCard"],
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      for (const name of names) {
        const d = await client.start("fixed-" + name),
          r = await d.getProfile();
        assert.equal(r.status, "ok");
        assert.deepEqual(r.raw.chunk.raw, fixedReportBytes(name));
        assert.equal(r.raw.chunk.header.fileVersion, 2);
        assert.equal(r.raw.source.deviceId, "host-selected-pap");
        assert.equal(r.raw.source.targetUserId, "synthetic-owner");
        if (name === "clockBarrier4") {
          assert.equal(r.data.profile.records[0].timestampWord, 0x80000000);
          assert.equal(r.data.profile.records[1].relativeSeconds, null);
          continue;
        }
        const s = r.data.profile.records[0].settings;
        assert.equal(s.layout, "fixed");
        assert.ok(s.raw instanceof Uint8Array);
        assert.equal(s.byCode, undefined);
        if (name.startsWith("f0v2") || name.startsWith("f0v3")) {
          assert.equal(s.pressure.supportMinimum, null);
          assert.equal(s.humidifier.layout, "series50");
          assert.equal(s.menu.hoseDiameterMillimeters, null);
        }
        if (name.startsWith("f0v4")) {
          assert.equal(s.autoTrialDurationRaw, 14);
          assert.equal(s.humidifier.layout, "series60");
          assert.equal(s.menu.tubingLocked, true);
        }
        if (name.startsWith("f0v5")) {
          assert.equal(s.menu, null);
          assert.equal(s.autoTrialDurationRaw, null);
          assert.equal(s.flex.mode, "flex");
        }
      }
      const card = await client.start("fixedCard"),
        r = await card.getProfile();
      assert.equal(r.status, "ok");
      assert.equal(
        r.raw.source.connectionId,
        JSON.stringify(["selected-philips-file", "P1/00000010.001"]),
      );
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
test(
  "Philips F0V2/V4/V6 canonical events,unknown/clock barriers and card source survive worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/philips-prs1-server.mjs",
          import.meta.url,
        ),
        ownerId: "synthetic-owner",
        deviceIds: [
          "eventV2",
          "eventV4",
          "eventV6",
          "eventUnknown",
          "eventAdjustment",
          "eventCard",
          "eventBadCrc",
        ],
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      for (const [id, name] of [
        ["eventV2", "f0v2"],
        ["eventV4", "f0v4"],
        ["eventV6", "f0v6"],
        ["eventUnknown", "unknownV6"],
        ["eventAdjustment", "adjustmentV2"],
        ["eventCard", "f0v6"],
      ]) {
        const d = await client.start(id),
          r = await d.getEvents();
        assert.equal(r.status, "ok");
        assert.equal(r.data.events.done, true);
        assert.deepEqual(r.raw.chunk.raw, eventBytes(name));
        assert.ok(r.raw.eventBatch.records[0].raw instanceof Uint8Array);
        assert.equal(r.raw.source.deviceId, "host-selected-pap");
        assert.equal(r.raw.source.targetUserId, "synthetic-owner");
        for (const e of r.data.events.data.events) {
          assert.equal(e.clock.kind, "device");
          assert.equal(e.clock.unit, "s");
          assert.equal(e.clock.clockId, r.raw.eventBatch.timeline.clockId);
          assert.equal(typeof e.code.value, "number");
        }
        if (id === "eventV2" || id === "eventV4" || id === "eventV6") {
          const range = r.raw.eventBatch.records.find((x) => x.code === 15);
          assert.equal(range.timing.durationSeconds, id === "eventV2" ? 7 : 14);
        }
        if (id === "eventUnknown" || id === "eventAdjustment") {
          assert.equal(
            r.raw.eventBatch.timeline.relativeOffsetsComplete,
            false,
          );
          assert.equal(r.data.events.data.events.length, 1);
          assert.equal(r.raw.eventBatch.records[2].timing.onsetSeconds, null);
        }
        if (id === "eventAdjustment")
          assert.equal(
            r.raw.eventBatch.records[1].value.candidateSignedSeconds,
            -52,
          );
        if (id === "eventCard")
          assert.equal(
            r.raw.source.connectionId,
            JSON.stringify(["selected-philips-file", "P0/00000010.002"]),
          );
      }
      const bad = await client.start("eventBadCrc");
      assert.notEqual((await bad.getEvents()).status, "ok");
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
test(
  "Philips summary/compliance settings,duplicates,opaque timing barriers and source/raw bytes survive worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/philips-prs1-server.mjs",
          import.meta.url,
        ),
        ownerId: "synthetic-owner",
        deviceIds: [
          "reportSummary",
          "reportCompliance",
          "reportUnknown",
          "reportDuplicates",
          "reportBadCrc",
        ],
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      for (const [id, name] of [
        ["reportSummary", "summary"],
        ["reportCompliance", "compliance"],
        ["reportUnknown", "unknownGap"],
        ["reportDuplicates", "duplicateModes"],
      ]) {
        const d = await client.start(id),
          r = await d.getProfile();
        assert.equal(r.status, "ok");
        assert.deepEqual(r.raw.chunk.raw, reportBytes(name));
        assert.ok(r.raw.chunk.raw instanceof Uint8Array);
        assert.equal(r.raw.source.deviceId, "host-selected-pap");
        assert.equal(r.raw.source.targetUserId, "synthetic-owner");
        assert.equal(r.raw.done, true);
        const settings = r.data.profile.records.find(
          (x) => x.kind === "settings",
        ).settings;
        assert.ok(settings.raw instanceof Uint8Array);
        if (id === "reportDuplicates") {
          assert.equal(settings.mode.state, "conflicting");
          assert.deepEqual(settings.byCode[0], [0, 1]);
          assert.equal(settings.entries[2].value.mode, null);
        } else {
          const pressure = settings.entries.find((x) => x.code === 0x0a).value
            .pressure;
          assert.equal(pressure.value, 10);
          assert.equal(pressure.unit, "cmH2O");
          assert.equal(
            settings.entries.find((x) => x.code === 0x2a).value.enabled,
            null,
          );
        }
        if (id === "reportUnknown") {
          assert.equal(r.data.profile.timeline.relativeOffsetsComplete, false);
          assert.equal(r.data.profile.records[4].relativeSeconds, null);
        }
        assert.equal(
          r.data.profile.timeline.verifiedSessionDurationSeconds,
          null,
        );
      }
      const bad = await client.start("reportBadCrc");
      assert.notEqual((await bad.getProfile()).status, "ok");
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
test(
  "Philips signal getters preserve signed bytes,calibration,NaN masks,raw/clock and pinned card ownership over worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/philips-prs1-server.mjs",
          import.meta.url,
        ),
        ownerId: "synthetic-owner",
        deviceIds: [
          "signalsFlow",
          "signalsOxy",
          "signals125",
          "signalsCard",
          "signalsBadCrc",
        ],
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      const flow = await client.start("signalsFlow"),
        f = await flow.getRespiration();
      assert.equal(f.status, "ok");
      assert.ok(f.data.respiration.digital instanceof Int8Array);
      assert.ok(f.data.respiration.values instanceof Float64Array);
      assert.equal(f.data.respiration.digital[2], -128);
      assert.equal(f.raw.signals.channels.maskPressure.values[1], 25.5);
      assert.deepEqual(f.raw.chunk.raw, signalBytes("dual3"));
      assert.equal(f.data.respiration.timing.originRawSeconds, 0x80000000);
      assert.equal(f.raw.source.deviceId, "host-selected-pap");
      const oxi = await client.start("signalsOxy"),
        o = await oxi.getHeartRate();
      assert.equal(o.status, "ok");
      assert.equal(o.data.heartRate.digital[1], 253);
      assert.ok(Number.isNaN(o.data.heartRate.values[2]));
      assert.equal(o.data.heartRate.present[2], 0);
      assert.equal(o.raw.signals.channels.oxygenSaturation.values[2], 101);
      assert.equal(
        o.raw.signals.channels.oxygenSaturation.outsideExpectedRange[2],
        1,
      );
      assert.equal(o.raw.signals.channels.oxygenSaturation.present[2], 1);
      const pressure = await client.start("signals125"),
        p = await pressure.getPressure();
      assert.equal(p.status, "ok");
      assert.equal(p.data.pressure.gain, 0.125);
      assert.equal(p.data.pressure.values[255], 31.875);
      assert.ok(p.data.pressure.digital instanceof Uint8Array);
      const card = await client.start("signalsCard"),
        c = await card.getProfile();
      assert.equal(c.status, "ok");
      assert.equal(
        c.raw.source.connectionId,
        JSON.stringify(["selected-philips-file", "P0/00000010.005"]),
      );
      assert.equal(c.raw.source.targetUserId, "synthetic-owner");
      assert.equal(c.raw.source.deviceId, "host-selected-pap");
      const bad = await client.start("signalsBadCrc");
      assert.notEqual((await bad.getHeartRate()).status, "ok");
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
test(
  "selected Philips card/properties survive worker HTTP with original fields,bytes and host ownership",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/philips-prs1-server.mjs",
          import.meta.url,
        ),
        ownerId: "synthetic-owner",
        deviceIds: ["properties", "card"],
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      const identity = await client.start("properties"),
        p = await identity.getProfile();
      assert.equal(p.status, "ok");
      assert.equal(p.data.profile.sourceText, philipsPropertyText);
      assert.equal(p.data.profile.fields.__proto__, "native-text");
      assert.equal(p.data.profile.reported.modelNumber.value, "000X-test");
      assert.equal(p.data.profile.reported.family.number, 0);
      assert.equal(p.raw.complete, true);
      assert.ok(p.raw.data.raw instanceof Uint8Array);
      assert.deepEqual(
        p.raw.data.raw,
        new TextEncoder().encode(philipsPropertyText),
      );
      assert.equal(p.raw.source.deviceId, "host-selected-pap");
      assert.equal(p.raw.source.targetUserId, "synthetic-owner");
      const device = await client.start("card"),
        c = await device.getProfile();
      assert.equal(c.status, "ok");
      assert.deepEqual(c.data.profile.raw, bytes("normal3"));
      assert.equal(c.data.profile.header.extension, 1);
      assert.equal(
        c.raw.source.connectionId,
        JSON.stringify(["selected-philips-file", "P0/00000010.001"]),
      );
      assert.equal(c.raw.source.deviceId, "host-selected-pap");
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);

test(
  "four ASV report profiles,tagged alarms,clock barriers,raw bytes and canonical card owner survive worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/philips-prs1-server.mjs",
          import.meta.url,
        ),
        ownerId: "synthetic-owner",
        deviceIds: [
          "asv-f5v0",
          "asv-f5v1",
          "asv-f5v2",
          "asv-f5v3",
          "asv-unknown3",
          "asvCard",
          "asvBadCrc",
        ],
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      for (const name of ["f5v0", "f5v1", "f5v2", "f5v3"]) {
        const d = await client.start("asv-" + name),
          r = await d.getProfile();
        assert.equal(r.status, "ok");
        assert.equal(r.data.profile.profile, name);
        assert.equal(r.raw.chunk.header.family, 5);
        assert.deepEqual(r.raw.chunk.raw, asvBytes(name));
        assert.equal(r.raw.source.targetUserId, "synthetic-owner");
        assert.equal(r.raw.source.deviceId, "host-selected-pap");
        const s = r.data.profile.records.find(
          (x) =>
            x.kind === "settings" || (x.kind === "equipment-on" && x.settings),
        ).settings;
        if (name === "f5v3") {
          const p = s.entries[s.byCode[10][0]].value;
          assert.equal(p.maximumPressure.gain, 0.125);
          assert.equal(p.maximumPressure.value, 30);
          const alarms = r.data.profile.records.find(
            (x) => x.kind === "alarms",
          ).alarms;
          assert.deepEqual(
            alarms.entries.map((x) => x.value.seconds),
            [40, null, 60],
          );
        } else {
          assert.equal(
            s.pressure.maximumPressure.gain,
            name === "f5v2" ? 0.125 : 0.1,
          );
          assert.equal(s.mode.mode, null);
          assert.equal(s.flex.mode, name === "f5v2" ? null : "bi-flex");
          assert.ok(s.raw instanceof Uint8Array);
        }
      }
      const gap = await (await client.start("asv-unknown3")).getProfile();
      assert.equal(gap.data.profile.records.at(-1).relativeSeconds, null);
      const card = await (await client.start("asvCard")).getProfile();
      assert.equal(card.status, "ok");
      assert.equal(card.raw.chunk.header.family, 5);
      assert.equal(card.raw.source.targetUserId, "synthetic-owner");
      const bad = await client.start("asvBadCrc");
      assert.notEqual((await bad.getProfile()).status, "ok");
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);

test(
  "four ASV event formats,subsecond timed breaths,statistics and raw owner survive worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/philips-prs1-server.mjs",
          import.meta.url,
        ),
        ownerId: "synthetic-owner",
        deviceIds: [
          "asv-event-f5v0",
          "asv-event-f5v1",
          "asv-event-f5v2",
          "asv-event-f5v3",
          "asv-event-unknown3",
          "asv-event-candidate3",
          "asvEventCard",
          "asvEventBadCrc",
        ],
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      for (let fv = 0; fv < 4; fv++) {
        const name = "f5v" + fv,
          d = await client.start("asv-event-" + name),
          r = await d.getEvents();
        assert.equal(r.status, "ok");
        assert.equal(r.raw.chunk.header.family, 5);
        assert.equal(r.raw.chunk.header.familyVersion, fv);
        assert.deepEqual(r.raw.chunk.raw, asvEventBytes(name));
        assert.equal(r.raw.source.targetUserId, "synthetic-owner");
        assert.equal(r.raw.source.deviceId, "host-selected-pap");
        const records = r.data.events.raw,
          tb = records.find((x) => x.value.kind === "timed-breath"),
          stats = records.find((x) => x.value.kind === "asv-statistics");
        assert.equal(tb.value.durationMilliseconds, 2100);
        assert.equal(tb.timing.durationSeconds, 2.1);
        assert.equal(
          r.data.events.data.events.find((x) => x.channel === tb.index).clock
            .value,
          tb.timing.onsetSeconds,
        );
        assert.equal(stats.value.ipapAverage.gain, fv < 2 ? 0.1 : 0.125);
        assert.equal(stats.value.tidalVolume.value, 450);
        assert.equal(stats.value.patientTriggeredBreaths.value, 150);
        assert.equal(stats.value.unintentionalLeak === null, fv === 0);
        assert.equal(stats.value.interval.verifiedDurationSeconds, null);
        assert.ok(stats.data instanceof Uint8Array);
        assert.equal(
          r.data.events.data.events[0].code.system,
          "Philips-PRS1-" + name + "-record",
        );
      }
      const unknown = await (
        await client.start("asv-event-unknown3")
      ).getProfile();
      assert.equal(
        unknown.data.profile.timeline.relativeOffsetsComplete,
        false,
      );
      assert.equal(
        unknown.data.profile.records.at(-1).timing.onsetSeconds,
        null,
      );
      const candidate = await (
        await client.start("asv-event-candidate3")
      ).getProfile();
      assert.equal(
        candidate.data.profile.records[1].value.kind,
        "pressure-adjustment-candidate",
      );
      assert.equal(candidate.data.profile.records[1].timing.onsetSeconds, null);
      assert.equal(candidate.data.profile.records[2].timing.onsetSeconds, 18);
      const card = await (await client.start("asvEventCard")).getEvents();
      assert.equal(card.status, "ok");
      assert.equal(card.raw.source.targetUserId, "synthetic-owner");
      assert.equal(card.raw.chunk.header.family, 5);
      const bad = await client.start("asvEventBadCrc");
      assert.notEqual((await bad.getEvents()).status, "ok");
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);

test(
  "three F3 report formats preserve absolute/delta clocks,16bit settings,humidity and alarms over worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/philips-prs1-server.mjs",
          import.meta.url,
        ),
        ownerId: "synthetic-owner",
        deviceIds: [
          "vent-report-f3v0",
          "vent-report-f3v3",
          "vent-report-f3v6",
          "vent-report-upper3",
          "vent-report-reverse3",
          "vent-report-unknown6",
          "ventReportCard",
          "ventReportBadCrc",
        ],
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      for (const fv of [0, 3, 6]) {
        const name = "f3v" + fv,
          r = await (await client.start("vent-report-" + name)).getProfile();
        assert.equal(r.status, "ok");
        assert.equal(r.raw.chunk.header.family, 3);
        assert.equal(r.raw.chunk.header.familyVersion, fv);
        assert.deepEqual(r.raw.chunk.raw, ventilatorReportBytes(name));
        assert.equal(r.raw.source.targetUserId, "synthetic-owner");
        assert.equal(r.raw.source.deviceId, "host-selected-pap");
        const b = r.data.profile,
          s = b.records.find(
            (x) =>
              x.kind === "settings" ||
              (x.kind === "equipment-on" && x.settings),
          ).settings;
        if (fv === 6) {
          assert.equal(b.timeline.clock, "native-chunk-relative-delta-seconds");
          assert.equal(b.timeline.knownDeltaSumSeconds, 125);
          assert.equal(s.entries[s.byCode[9][0]].value.pressure.gain, 0.125);
          const alarms = b.records.find((x) => x.kind === "alarms").alarms;
          assert.equal(alarms.entries[0].value.seconds, 20);
        } else {
          assert.equal(
            b.timeline.clock,
            "native-chunk-reported-relative-seconds",
          );
          assert.equal(b.timeline.knownDeltaSumSeconds, null);
          assert.equal(b.timeline.reportedEndSeconds, 121);
          assert.equal(s.pressure.ipapMaximumSlot.digital, 300);
          assert.equal(s.pressure.ipapMaximumSlot.gain, 0.1);
          assert.equal(s.humidifier.raw instanceof Uint8Array, true);
          assert.equal(s.humidifier.layout, fv === 0 ? "series50" : "f3v3");
          assert.equal(s.menu === null, fv === 0);
          assert.equal(s.alarms.apneaSeconds, fv === 0 ? 30 : null);
        }
      }
      const upper = await (
        await client.start("vent-report-upper3")
      ).getProfile();
      assert.equal(upper.data.profile.records[1].word24Candidate, 65538);
      assert.equal(upper.data.profile.records[1].relativeSeconds, null);
      assert.equal(upper.data.profile.timeline.reportedEndSeconds, null);
      const reverse = await (
        await client.start("vent-report-reverse3")
      ).getProfile();
      assert.equal(reverse.data.profile.records.at(-1).nonMonotonic, true);
      const unknown = await (
        await client.start("vent-report-unknown6")
      ).getProfile();
      assert.equal(unknown.data.profile.records.at(-1).relativeSeconds, null);
      const card = await (await client.start("ventReportCard")).getProfile();
      assert.equal(card.status, "ok");
      assert.equal(card.raw.source.targetUserId, "synthetic-owner");
      assert.equal(card.data.profile.profile, "f3v3");
      const bad = await client.start("ventReportBadCrc");
      assert.notEqual((await bad.getProfile()).status, "ok");
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);

test(
  "F3 interval aggregates and V6timed/statistical/alarm events preserve canonical clocks,raw data and owner over worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/philips-prs1-server.mjs",
          import.meta.url,
        ),
        ownerId: "synthetic-owner",
        deviceIds: [
          "vent-event-f3v0",
          "vent-event-f3v3",
          "vent-event-f3v6",
          "vent-event-unknown-14",
          "vent-event-zeroUnknown6",
          "ventEventCard",
          "ventEventBadCrc",
        ],
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      for (const fv of [0, 3, 6]) {
        const name = "f3v" + fv,
          r = await (await client.start("vent-event-" + name)).getEvents();
        assert.equal(r.status, "ok");
        assert.equal(r.raw.chunk.header.family, 3);
        assert.equal(r.raw.chunk.header.familyVersion, fv);
        assert.deepEqual(r.raw.chunk.raw, ventilatorEventBytes(name));
        assert.equal(r.raw.source.targetUserId, "synthetic-owner");
        assert.equal(r.raw.source.deviceId, "host-selected-pap");
        if (fv === 6) {
          const tb = r.data.events.raw[0],
            stats = r.data.events.raw[1].value;
          assert.equal(tb.value.durationMilliseconds, 2100);
          assert.equal(r.data.events.data.events[0].clock.value, 7.9);
          assert.equal(stats.epapAverage.digital, 49);
          assert.equal(stats.ipapAverage.gain, 0.125);
          assert.equal(stats.flowCandidateDigital, 0xc1);
          assert.equal(
            r.data.events.raw.at(-1).value.name,
            "low-minute-ventilation",
          );
        } else {
          assert.equal(r.raw.chunk.header.headerType, 1);
          assert.deepEqual(r.data.events.data.events, []);
          const rec = r.data.events.raw[0],
            stats = rec.value;
          assert.equal(rec.code, null);
          assert.equal(rec.timing.onsetSeconds, null);
          assert.equal(rec.interval.verifiedDurationSeconds, null);
          assert.equal(stats.ipapAverage.digital, 300);
          assert.equal(stats.ipapAverage.gain, 0.1);
          assert.equal(stats.counts.hypopnea, fv === 0 ? 3 : 0xa7);
          assert.equal(stats.unintentionalLeak === null, fv === 0);
          assert.equal(stats.alarms.apnea, fv === 0 ? true : null);
          assert.ok(rec.raw instanceof Uint8Array);
          assert.equal(r.raw.eventBatch.timeline.knownDeltaSumSeconds, null);
        }
      }
      for (const name of ["unknown-14", "zeroUnknown6"]) {
        const r = await (await client.start("vent-event-" + name)).getProfile();
        assert.equal(r.data.profile.timeline.relativeOffsetsComplete, false);
        assert.equal(r.data.profile.records.at(-1).timing.onsetSeconds, null);
      }
      const card = await (await client.start("ventEventCard")).getEvents();
      assert.equal(card.status, "ok");
      assert.equal(card.raw.source.targetUserId, "synthetic-owner");
      assert.equal(card.data.events.raw[0].code, null);
      const bad = await client.start("ventEventBadCrc");
      assert.notEqual((await bad.getEvents()).status, "ok");
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
