import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  decodeSdcMessage,
  decodeSdcElement,
  sdcUnsigned,
  sdcNamespaces as ns,
  SdcVersionTracker,
  SdcError,
  sdcDevice,
  sdcSelectStates,
} from "../dist/clinical/sdc.js";
import { createHealthApi } from "../dist/api/index.js";
const decl = `xmlns:msg="${ns.msg}" xmlns:pm="${ns.pm}" xmlns:ext="${ns.ext}" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"`;
const snapshot = (v = "0", seq = "urn:test:one", inst = "1") =>
  `<msg:GetMdibResponse ${decl} SequenceId="${seq}" InstanceId="${inst}" MdibVersion="${v}"><msg:Mdib SequenceId="${seq}" InstanceId="${inst}" MdibVersion="${v}"/></msg:GetMdibResponse>`;
const metric = (v = "1", seq = "urn:test:one", inst = "1") =>
  `<msg:EpisodicMetricReport ${decl} SequenceId="${seq}" InstanceId="${inst}" MdibVersion="${v}"><msg:ReportPart><msg:MetricState xsi:type="pm:NumericMetricState" DescriptorHandle="hr"><pm:MetricValue Value="71.000000000000000000001"><pm:MetricQuality Validity="Vld" Mode="Test"/></pm:MetricValue></msg:MetricState></msg:ReportPart></msg:EpisodicMetricReport>`;
const wave = (samples = "-0 1.234567890123456789 .5 +2.") =>
  `<msg:WaveformStream ${decl} SequenceId="urn:test:one" MdibVersion="9007199254740993"><msg:State DescriptorHandle="ecg" StateVersion="9007199254740995"><pm:MetricValue Samples="${samples}" DeterminationTime="18446744073709551615"><pm:MetricQuality Validity="Qst" Mode="Test"/><pm:Annotation><pm:Type Code="trigger"/></pm:Annotation><pm:ApplyAnnotation AnnotationIndex="0" SampleIndex="1"/></pm:MetricValue></msg:State></msg:WaveformStream>`;
const rejects = (promise, code) =>
  assert.rejects(promise, (e) => e instanceof SdcError && e.code === code);
test("upstream independent MDIB:all concrete descriptor/state types and precise native hints", async () => {
  const raw = await readFile(
    new URL(
      "../../health-codec-node/tests/fixtures/sdc/mdib.xml",
      import.meta.url,
    ),
  );
  const d = await decodeSdcMessage(raw, { expected: "GetMdibResponse" });
  assert.equal(d.name, "GetMdibResponse");
  assert.deepEqual(d.raw, new Uint8Array(raw));
  assert.ok(d.message.elements.Mdib.elements.MdDescription.elements.Mds.length);
  assert.equal(d.message.elements.Mdib.elements.MdState, undefined);
  assert.ok(Object.isFrozen(d.message));
});
test("SOAP envelope namespaces and input ownership are preserved", async () => {
  const input = new TextEncoder().encode(
      `<s:Envelope xmlns:s="http://www.w3.org/2003/05/soap-envelope"><s:Header/><s:Body>${metric()}</s:Body></s:Envelope>`,
    ),
    copy = input.slice(),
    p = decodeSdcMessage(input);
  input.fill(0);
  const d = await p;
  assert.deepEqual(d.raw, copy);
  const s = d.message.elements.ReportPart[0].elements.MetricState[0];
  assert.equal(s.type, "pm:NumericMetricState");
  assert.equal(
    s.elements.MetricValue.attributes.Value,
    "71.000000000000000000001",
  );
  assert.equal(
    s.elements.MetricValue.elements.MetricQuality.attributes.Mode,
    "Test",
  );
});
test("waveforms retain exact decimal lexemes,timestamps,quality and annotation indices", async () => {
  const d = await decodeSdcMessage(wave(), { expected: "WaveformStream" }),
    s = d.message.elements.State[0],
    v = s.elements.MetricValue;
  assert.deepEqual(v.attributes.Samples, [
    "-0",
    "1.234567890123456789",
    ".5",
    "+2.",
  ]);
  assert.equal(v.attributes.DeterminationTime, "18446744073709551615");
  assert.equal(s.attributes.StateVersion, "9007199254740995");
  assert.equal(v.elements.ApplyAnnotation[0].attributes.SampleIndex, "1");
  assert.equal(d.version.mdibVersion, 9007199254740993n);
  assert.equal(s.attributes.ActivationState, undefined);
});
for (const [s, n] of [
  ["18446744073709551615", 18446744073709551615n],
  ["+0001", 1n],
  ["-000", 0n],
])
  test(`exact unsigned lexical ${s}`, () => assert.equal(sdcUnsigned(s), n));
for (const s of ["18446744073709551616", "-1", "1e3", "NaN", "1.2"])
  test(`reject non-uint64 ${s}`, () =>
    assert.throws(
      () => sdcUnsigned(s),
      (e) => e.code === "schema",
    ));
for (const samples of ["NaN", "INF", "1e-3", "1,2", "--1"])
  test(`reject nondecimal waveform ${samples}`, () =>
    rejects(decodeSdcMessage(wave(samples)), "schema"));
for (const [name, xml] of [
  ["wrong namespace", metric().replace(ns.msg, "urn:wrong")],
  ["missing descriptor", metric().replace(' DescriptorHandle="hr"', "")],
  [
    "unknown state type",
    metric().replace("pm:NumericMetricState", "pm:UnknownState"),
  ],
  [
    "unrelated xsi substitution",
    metric().replace("pm:NumericMetricState", "pm:ClockState"),
  ],
  ["invalid quality", metric().replace('Validity="Vld"', 'Validity="Invalid"')],
  [
    "unexpected attribute",
    metric().replace(
      'DescriptorHandle="hr"',
      'DescriptorHandle="hr" Unknown="1"',
    ),
  ],
  [
    "unexpected child",
    metric().replace(
      "</msg:MetricState>",
      "<pm:Unexpected/></msg:MetricState>",
    ),
  ],
  [
    "missing metric quality",
    wave().replace('<pm:MetricQuality Validity="Qst" Mode="Test"/>', ""),
  ],
  [
    "duplicate singleton",
    wave().replace(
      '<pm:MetricQuality Validity="Qst" Mode="Test"/>',
      '<pm:MetricQuality Validity="Qst"/><pm:MetricQuality Validity="Qst"/>',
    ),
  ],
  ["truncated", metric().slice(0, -8)],
  ["doctype", '<!DOCTYPE a [<!ENTITY x "test">]>' + snapshot()],
  [
    "external entity",
    '<!DOCTYPE a SYSTEM "https://invalid.example/dtd">' + snapshot(),
  ],
  [
    "multiple SOAP bodies",
    `<s:Envelope xmlns:s="http://www.w3.org/2003/05/soap-envelope"><s:Body>${snapshot()}${metric()}</s:Body></s:Envelope>`,
  ],
])
  test(`schema rejects ${name}`, () =>
    rejects(decodeSdcMessage(xml), "schema"));
test("expected response type rejects an unrelated report", () =>
  rejects(
    decodeSdcMessage(metric(), { expected: "GetMdibResponse" }),
    "schema",
  ));
test("foreign extensions remain opaque;required interpretation is explicit", async () => {
  const extra =
      '<ext:Extension><custom:Epoch xmlns:custom="urn:custom" ext:MustUnderstand="true" Version="2"/></ext:Extension>',
    xml = wave().replace("<pm:MetricValue ", extra + "<pm:MetricValue ");
  await rejects(decodeSdcMessage(xml), "unsupported");
  const d = await decodeSdcMessage(xml, { preserveRequiredExtensions: true });
  assert.equal(d.requiredExtensions.length, 1);
  assert.equal(d.requiredExtensions[0].localName, "Epoch");
  assert.equal(
    d.message.elements.State[0].elements.Extension.extensions[0].namespaceURI,
    "urn:custom",
  );
});
test("bounded XML bytes,nodes,depth and sample lists", async () => {
  await rejects(decodeSdcMessage(wave(), { maxBytes: 128 }), "bounds");
  await rejects(decodeSdcMessage(wave(), { maxNodes: 3 }), "bounds");
  await rejects(decodeSdcMessage(wave(), { maxDepth: 2 }), "bounds");
  await rejects(decodeSdcMessage(wave(), { maxListItems: 2 }), "bounds");
});
test("abort and malformed decoder options", async () => {
  await rejects(
    decodeSdcMessage(wave(), { signal: AbortSignal.abort() }),
    "aborted",
  );
  await rejects(decodeSdcMessage(wave(), { maxListItems: 0 }), "input");
  await rejects(decodeSdcMessage(wave(), null), "input");
  await rejects(decodeSdcElement("<v/>", "invalid"), "input");
});
for (const [value, valid] of [
  ["PT0.005S", true],
  ["P1M", true],
  ["P0D", true],
  ["P", false],
  ["PT", false],
  ["PT5", false],
])
  test(`native sample period ${value}`, async () => {
    const xml = `<pm:Metric ${decl} Handle="ecg" MetricCategory="Msrmt" MetricAvailability="Cont" Resolution="0.1" SamplePeriod="${value}"><pm:Unit Code="mV"/></pm:Metric>`;
    const p = decodeSdcElement(xml, "pm:RealTimeSampleArrayMetricDescriptor");
    if (valid) {
      const d = await p;
      assert.equal(d.value.attributes.SamplePeriod, value);
    } else await rejects(p, "schema");
  });
test("version tracker preserves equal-version reports,flags stale/reset,requires explicit new snapshot", async () => {
  const tracker = new SdcVersionTracker();
  assert.equal(
    tracker.observe(await decodeSdcMessage(metric())).status,
    "needs-snapshot",
  );
  assert.equal(
    tracker.observe(await decodeSdcMessage(snapshot())).status,
    "baseline",
  );
  assert.equal(
    tracker.observe(await decodeSdcMessage(metric())).status,
    "forward",
  );
  assert.equal(
    tracker.observe(await decodeSdcMessage(metric())).status,
    "same-version",
  );
  assert.equal(
    tracker.observe(await decodeSdcMessage(metric("0"))).status,
    "stale",
  );
  assert.equal(
    tracker.observe(await decodeSdcMessage(metric("2", "urn:new"))).status,
    "needs-snapshot",
  );
  assert.equal(tracker.baselineRequired, true);
  assert.equal(
    tracker.observe(await decodeSdcMessage(snapshot("2", "urn:new"))).status,
    "baseline",
  );
  tracker.reset();
  assert.equal(tracker.current, null);
});
test("common lifecycle,mapped getter and native api stay separate from report consumption", async () => {
  let closed = false;
  const raw = await decodeSdcMessage(
    `<msg:GetMdStateResponse ${decl} SequenceId="urn:test"><msg:MdState><pm:State xsi:type="pm:NumericMetricState" DescriptorHandle="hr"><pm:MetricValue Value="72"><pm:MetricQuality Validity="Vld"/></pm:MetricValue></pm:State></msg:MdState></msg:GetMdStateResponse>`,
  );
  const connection = {
    get closed() {
      return closed;
    },
    close: async () => {
      closed = true;
    },
    snapshot: async () => decodeSdcMessage(snapshot()),
    getMdState: async (handles) => {
      assert.deepEqual(handles, ["hr"]);
      return raw;
    },
    take: async () => [],
    getMdDescription: async () => {},
    getContextStates: async () => {},
  };
  const api = createHealthApi({
      monitor: sdcDevice({
        metrics: {
          heartRate: { handles: ["hr"], type: "pm:NumericMetricState" },
        },
        connect: async () => connection,
      }),
    }),
    device = await api.start("monitor");
  assert.equal(device.api.connection(), connection);
  assert.equal("specific" in device, false);
  const hr = await device.getHeartRate();
  assert.equal(
    hr.data.heartRate[0].elements.MetricValue.attributes.Value,
    "72",
  );
  assert.equal(hr.raw, raw);
  await device.disconnect();
  assert.equal(closed, true);
  assert.throws(
    () =>
      sdcSelectStates(raw, {
        handles: ["other"],
        type: "pm:NumericMetricState",
      }),
    (e) => e.code === "schema",
  );
});
for (const metrics of [
  { events: { handles: ["hr"], type: "pm:NumericMetricState" } },
  { heartRate: { handles: [], type: "pm:NumericMetricState" } },
  { heartRate: { handles: ["hr"], type: "pm:UnknownState" } },
])
  test("invalid common metric mappings fail early", () =>
    assert.throws(
      () => sdcDevice({ metrics, connect: async () => {} }),
      (e) => e.code === "input",
    ));
