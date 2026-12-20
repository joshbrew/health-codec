import {
  ventilatorEventBytes,
  ventilatorEventVectors,
} from "../../../health-codec/tests/fixtures/philips-ventilator-events.mjs";
import { sessionBytes } from "../../../health-codec/tests/fixtures/philips-sessions.mjs";
import { joinPrs1 } from "../../../health-codec/tests/fixtures/philips-prs1.mjs";
import {
  ventilatorReportBytes,
  ventilatorReportVectors,
} from "../../../health-codec/tests/fixtures/philips-ventilator-reports.mjs";
import {
  asvEventBytes,
  asvEventVectors,
} from "../../../health-codec/tests/fixtures/philips-asv-events.mjs";
import {
  asvBytes,
  asvVectors,
} from "../../../health-codec/tests/fixtures/philips-asv-reports.mjs";
import {
  philipsPrs1Device,
  createPhilipsCard,
  philipsSignalsDevice,
  philipsReportsDevice,
  philipsEventsDevice,
} from "health-codec/files/philips-pap";
import { reportBytes } from "../../../health-codec/tests/fixtures/philips-reports.mjs";
import {
  eventBytes,
  eventVectors,
} from "../../../health-codec/tests/fixtures/philips-events.mjs";
import {
  fixedReportBytes,
  fixedReportVectors,
} from "../../../health-codec/tests/fixtures/philips-fixed-reports.mjs";
import {
  signalBytes,
  signalVectors,
} from "../../../health-codec/tests/fixtures/philips-signals.mjs";
import { philipsPropertyBytes } from "../../../health-codec/tests/fixtures/philips-properties.mjs";
import {
  prs1Source as source,
  prs1Bytes as bytes,
} from "../../../health-codec/tests/fixtures/philips-prs1.mjs";
export function createDevices() {
  const v2 = bytes("normal2"),
    v3 = bytes("normal3"),
    interval = bytes("interval3"),
    badHeader = v3.slice(),
    badBody = v3.slice();
  badHeader[24] ^= 1;
  badBody[badBody.length - 1] ^= 1;
  const entry = (input, expected) => ({
    device: philipsPrs1Device({ source, expected, open: () => ({ input }) }),
    setup: undefined,
  });
  const properties = philipsPropertyBytes();
  const card = createPhilipsCard(
    [
      {
        path: "P2/00000010.001",
        size: asvBytes("f5v3").length,
        open: () => ({ input: asvBytes("f5v3") }),
      },
      {
        path: "P2/00000010.002",
        size: asvEventBytes("f5v3").length,
        open: () => ({ input: asvEventBytes("f5v3") }),
      },
      {
        path: "P3/00000010.001",
        size: ventilatorReportBytes("f3v3").length,
        open: () => ({ input: ventilatorReportBytes("f3v3") }),
      },
      {
        path: "P3/00000010.002",
        size: ventilatorEventBytes("f3v3").length,
        open: () => ({ input: ventilatorEventBytes("f3v3") }),
      },
      {
        path: "PROP.TXT",
        size: properties.length,
        open: () => ({ input: properties }),
      },
      { path: "P0/00000010.001", size: v3.length, open: () => ({ input: v3 }) },
      {
        path: "P0/00000010.005",
        size: signalBytes("dual3").length,
        open: () => ({ input: signalBytes("dual3") }),
      },
      {
        path: "P0/00000010.002",
        size: eventBytes("f0v6").length,
        open: () => ({ input: eventBytes("f0v6") }),
      },
      {
        path: "P1/00000010.001",
        size: fixedReportBytes("f0v4-summary").length,
        open: () => ({ input: fixedReportBytes("f0v4-summary") }),
      },
    ],
    { source },
  );
  const signals = (name, transform = (b) => b) => ({
    device: philipsSignalsDevice(
      signalVectors[name].mode,
      signalVectors[name].profile,
      { source, open: () => ({ input: transform(signalBytes(name)) }) },
    ),
    setup: undefined,
  });
  const reports = (name, transform = (b) => b) => ({
    device: philipsReportsDevice(
      name === "compliance" ? "compliance" : "summary",
      "f0v6",
      { source, open: () => ({ input: transform(reportBytes(name)) }) },
    ),
    setup: undefined,
  });
  const events = (name, transform = (b) => b) => ({
    device: philipsEventsDevice(eventVectors[name].profile, {
      source,
      open: () => ({ input: transform(eventBytes(name)) }),
    }),
    setup: undefined,
  });
  const session = (anchor, detail) => {
    const a = "P0/00000099.001",
      d = "P1/00000088.002";
    const c = createPhilipsCard(
      [
        { path: a, size: anchor.length, open: () => ({ input: anchor }) },
        { path: d, size: detail.length, open: () => ({ input: detail }) },
      ],
      { source },
    );
    return {
      device: c.sessionsDevice({
        anchorPaths: [a],
        paths: [d],
        clock: "shared-device-reported-seconds",
      }),
      setup: undefined,
    };
  };
  const corrupt = sessionBytes("event");
  corrupt[corrupt.length - 1] ^= 1;
  return {
    sessions: session(sessionBytes("anchor"), sessionBytes("event")),
    ambiguousSessions: session(
      joinPrs1(sessionBytes("anchor"), sessionBytes("anchor")),
      sessionBytes("event"),
    ),
    corruptSessions: session(sessionBytes("anchor"), corrupt),
    ...Object.fromEntries(
      ["f3v0", "f3v3", "f3v6", "unknown-14", "zeroUnknown6"].map((name) => [
        "vent-event-" + name,
        {
          device: philipsEventsDevice(ventilatorEventVectors[name].profile, {
            source,
            open: () => ({ input: ventilatorEventBytes(name) }),
          }),
          setup: undefined,
        },
      ]),
    ),
    ventEventCard: {
      device: card.eventsDevice("P3/00000010.002", "f3v3"),
      setup: undefined,
    },
    ventEventBadCrc: {
      device: philipsEventsDevice("f3v0", {
        source,
        open: () => {
          const input = ventilatorEventBytes("f3v0");
          input[input.length - 1] ^= 1;
          return { input };
        },
      }),
      setup: undefined,
    },
    ...Object.fromEntries(
      ["f3v0", "f3v3", "f3v6", "upper3", "reverse3", "unknown6"].map((name) => [
        "vent-report-" + name,
        {
          device: philipsReportsDevice(
            "summary",
            ventilatorReportVectors[name].profile,
            { source, open: () => ({ input: ventilatorReportBytes(name) }) },
          ),
          setup: undefined,
        },
      ]),
    ),
    ventReportCard: {
      device: card.reportsDevice("P3/00000010.001", "summary", "f3v3"),
      setup: undefined,
    },
    ventReportBadCrc: {
      device: philipsReportsDevice("summary", "f3v6", {
        source,
        open: () => {
          const input = ventilatorReportBytes("f3v6");
          input[input.length - 1] ^= 1;
          return { input };
        },
      }),
      setup: undefined,
    },
    ...Object.fromEntries(
      ["f5v0", "f5v1", "f5v2", "f5v3", "unknown3", "candidate3"].map((name) => [
        "asv-event-" + name,
        {
          device: philipsEventsDevice(asvEventVectors[name].profile, {
            source,
            open: () => ({ input: asvEventBytes(name) }),
          }),
          setup: undefined,
        },
      ]),
    ),
    asvEventCard: {
      device: card.eventsDevice("P2/00000010.002", "f5v3"),
      setup: undefined,
    },
    asvEventBadCrc: {
      device: philipsEventsDevice("f5v3", {
        source,
        open: () => {
          const input = asvEventBytes("f5v3");
          input[input.length - 1] ^= 1;
          return { input };
        },
      }),
      setup: undefined,
    },
    ...Object.fromEntries(
      ["f5v0", "f5v1", "f5v2", "f5v3", "unknown3"].map((name) => [
        "asv-" + name,
        {
          device: philipsReportsDevice("summary", asvVectors[name].profile, {
            source,
            open: () => ({ input: asvBytes(name) }),
          }),
          setup: undefined,
        },
      ]),
    ),
    asvCard: {
      device: card.reportsDevice("P2/00000010.001", "summary", "f5v3"),
      setup: undefined,
    },
    asvBadCrc: {
      device: philipsReportsDevice("summary", "f5v3", {
        source,
        open: () => {
          const input = asvBytes("f5v3");
          input[input.length - 1] ^= 1;
          return { input };
        },
      }),
      setup: undefined,
    },
    ...Object.fromEntries(
      [
        "f0v2-summary",
        "f0v2-compliance",
        "f0v3-summary",
        "f0v3-compliance",
        "f0v4-summary",
        "f0v4-compliance",
        "f0v5-compliance",
        "clockBarrier4",
      ].map((name) => [
        "fixed-" + name,
        {
          device: philipsReportsDevice(
            fixedReportVectors[name].reportKind,
            fixedReportVectors[name].profile,
            { source, open: () => ({ input: fixedReportBytes(name) }) },
          ),
          setup: undefined,
        },
      ]),
    ),
    fixedCard: {
      device: card.reportsDevice("P1/00000010.001", "summary", "f0v4"),
      setup: undefined,
    },
    eventV2: events("f0v2"),
    eventV4: events("f0v4"),
    eventV6: events("f0v6"),
    eventUnknown: events("unknownV6"),
    eventAdjustment: events("adjustmentV2"),
    eventCard: {
      device: card.eventsDevice("P0/00000010.002", "f0v6"),
      setup: undefined,
    },
    eventBadCrc: events("f0v6", (b) => {
      b[b.length - 1] ^= 1;
      return b;
    }),
    reportSummary: reports("summary"),
    reportCompliance: reports("compliance"),
    reportUnknown: reports("unknownGap"),
    reportDuplicates: reports("duplicateModes"),
    reportBadCrc: reports("summary", (b) => {
      b[b.length - 1] ^= 1;
      return b;
    }),
    signalsFlow: signals("dual3"),
    signalsOxy: signals("oxy3"),
    signals125: signals("f5v3Wave"),
    signalsCard: {
      device: card.signalsDevice("P0/00000010.005", "waveform", "f0v6"),
      setup: undefined,
    },
    signalsBadCrc: signals("oxy3", (b) => {
      b[b.length - 1] ^= 1;
      return b;
    }),
    properties: { device: card.propertiesDevice("PROP.TXT"), setup: undefined },
    card: {
      device: card.device("P0/00000010.001", {
        expected: { fileVersion: 3, familyVersion: 6 },
      }),
      setup: undefined,
    },
    v2: entry(v2, {
      fileVersion: 2,
      headerType: 0,
      family: 0,
      familyVersion: 3,
      extension: 1,
    }),
    v3: entry(v3, {
      fileVersion: 3,
      headerType: 0,
      family: 0,
      familyVersion: 6,
      extension: 1,
    }),
    interval: entry(interval, { fileVersion: 3, headerType: 1 }),
    badHeader: entry(badHeader),
    badBody: entry(badBody),
  };
}
