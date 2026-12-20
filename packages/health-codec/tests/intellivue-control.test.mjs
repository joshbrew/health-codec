import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as api from "../dist/clinical/intellivue.js";
import { options, numeric } from "./fixtures/intellivue.mjs";
import {
  offer,
  accepted,
  mdsPacket,
  join,
  u16,
  u32,
  list,
  attr,
} from "./fixtures/intellivue-control.mjs";
const decode = (b) =>
  api.decodeIntellivueAssociation(b, { profile: offer.profile });
const mds = () =>
  api.decodeIntellivueMdsCreate(
    api.decodeIntellivueDataExport(
      mdsPacket([attr(0x0950, numeric())]),
      options,
    ),
  );
const poll = (extra = {}) => ({
  profile: offer.profile,
  mds: mds(),
  invokeId: 65535,
  pollNumber: 0,
  objectType: "numerics",
  attributeGroup: 0x0803,
  kind: "single",
  ...extra,
});
const error = (fn, code = "format") =>
  assert.throws(fn, (e) => e instanceof api.IntellivueError && e.code === code);

test("request encodes context2 and nested LI/ASN/native profile lengths", () => {
  const bytes = api.encodeIntellivueAssociationRequest(offer);
  assert.equal(bytes[0], 13);
  assert.equal(bytes[1], bytes.length - 2);
  assert.deepEqual(
    [...bytes.subarray(2, 16)],
    [5, 8, 19, 1, 0, 22, 1, 2, 128, 0, 20, 2, 0, 2],
  );
  assert.equal(bytes[16], 0xc1);
  assert.equal(bytes[17], bytes.length - 18);
  assert.equal(
    createHash("sha256").update(bytes.subarray(18, 149)).digest("hex"),
    "a121d18ded47c53c7dff6745af1287349d39c5877042bda6d4c564f617ec6455",
  );
  // The presentation header's final81 precedes the ASN user-info length.
  const final81 = bytes.length - 16 - 72 - 2;
  assert.equal(bytes[final81], 0x81);
  assert.equal(bytes[final81 + 1], 72);
  const info = bytes.subarray(final81 + 2, bytes.length - 16);
  assert.deepEqual(
    [...info.subarray(0, 20)],
    [
      ...join(
        u32(0x80000000),
        u32(0x40000000),
        u32(0),
        u32(0x80000000),
        u32(0x20000000),
      ),
    ],
  );
  assert.equal(
    new DataView(info.buffer, info.byteOffset).getUint32(28 + 4 + 4),
    8000,
  );
  assert.ok(bytes.subarray(-16).every((v) => v === 0));
});
test("both documented response markers preserve the original native user info and raw allocation", () => {
  for (const shortMarker of [false, true]) {
    const input = accepted({ shortMarker }),
      r = decode(input);
    assert.equal(r.kind, "accepted");
    assert.equal(r.userInfo.protocolVersion, 0x80000000);
    assert.equal(r.userInfo.startupMode, 0x40000000);
    const p = r.userInfo.profiles[0];
    assert.equal(p.kind, "poll-profile");
    assert.equal(p.packages[0].kind, "poll-extension");
    assert.equal(p.packages[0].options, 0x8d000000);
    assert.strictEqual(p.raw.buffer, r.raw.buffer);
    assert.strictEqual(r.userInfo.raw.buffer, r.raw.buffer);
    input.fill(0);
    assert.equal(r.raw[0], 14);
    assert.ok(Object.isFrozen(r.userInfo.profiles));
  }
});
test("negotiation uses accepted capabilities,MTUs and numeric source rather than the offer", () => {
  const r = decode(
    accepted({ bits: 0x80000000, rx: 500, tx: 700, period: 16000 }),
  );
  const n = api.negotiateIntellivueAssociation(offer, r);
  assert.deepEqual(n.extension, {
    numericPeriod: "realtime",
    waveforms: false,
    enumerations: false,
    dynamicModalities: false,
  });
  assert.equal(n.receiveMtu, 500);
  assert.equal(n.transmitMtu, 700);
  assert.equal(n.minPollPeriodTicks125us, 16000);
  assert.equal(n.associationTimeoutMs, 10000);
  assert.equal(
    api.negotiateIntellivueAssociation(
      offer,
      decode(accepted({ extension: false })),
    ).extension,
    null,
  );
  for (const [period, timeout] of [
    [26400, 10000],
    [344000, 129000],
    [344001, 130000],
  ])
    assert.equal(
      api.negotiateIntellivueAssociation(offer, decode(accepted({ period })))
        .associationTimeoutMs,
      timeout,
    );
});
test("negotiation rejects unknown/unoffered versions,duplicate profiles/extensions and impossible limits", () => {
  for (const changes of [
    { protocol: 1 },
    { nomenclature: 1 },
    { system: 0x80000000 },
    { revision: 1 },
    { period: 0 },
    { period: 7999 },
    { rx: 299 },
    { rx: 1365 },
    { tx: 299 },
    { tx: 1365 },
    { bits: 0xc8000000 },
    { bits: 0x08000000 },
    { bits: 0x82000000 },
    { options: [attr(9, u16(0))] },
    { extraProfiles: [attr(9, u16(0))] },
    { extraPackages: [attr(0xf001, join(u32(0x80000000), list()))] },
    { extAttrs: [attr(1, u16(0))] },
  ])
    error(() =>
      api.negotiateIntellivueAssociation(offer, decode(accepted(changes))),
    );
  error(() =>
    api.negotiateIntellivueAssociation(
      { ...offer, extension: undefined },
      decode(accepted()),
    ),
  );
  const r = decode(accepted());
  error(() => api.negotiateIntellivueAssociation(offer, { ...r }));
});
test("unknown AVAs preserve ordered raw native values without recursive interpretation", () => {
  const raw = Uint8Array.of(1, 2, 3),
    r = decode(
      accepted({ extraPackages: [attr(0xfaaa, raw), attr(0xfaaa, raw)] }),
    );
  const p = r.userInfo.profiles[0];
  assert.deepEqual(
    p.packages.slice(1).map((a) => a.id),
    [0xfaaa, 0xfaaa],
  );
  assert.equal(p.packages[1].kind, "opaque");
  assert.deepEqual(p.packages[1].valueBytes, raw);
  assert.strictEqual(p.packages[1].valueBytes.buffer, r.raw.buffer);
});
test("LI and ASN lengths support the documented long forms without unbounded nesting", () => {
  for (const size of [40, 128, 255, 512]) {
    const r = api.decodeIntellivueAssociation(
      accepted({ extraPackages: [attr(0xfaaa, new Uint8Array(size))] }),
      { profile: offer.profile, maxPacketBytes: 2048 },
    );
    assert.equal(r.userInfo.profiles[0].packages[1].valueBytes.length, size);
  }
  const r = decode(accepted({ padding: 250 }));
  assert.equal(r.kind, "accepted");
});
test("malformed lengths,indefinite ASN,trailing packets,bad trailers and item limits fail closed", () => {
  const raw = accepted();
  for (let n = 0; n < raw.length; n++) error(() => decode(raw.subarray(0, n)));
  error(() => decode(join(raw, raw)));
  const trailer = raw.slice();
  trailer[trailer.length - 1] = 1;
  error(() => decode(trailer));
  const invalid = raw.slice();
  invalid[10] = 128;
  error(() => decode(invalid));
  error(
    () =>
      api.decodeIntellivueAssociation(raw, {
        profile: offer.profile,
        maxItems: 1,
      }),
    "capacity",
  );
  error(
    () =>
      api.decodeIntellivueAssociation(raw, {
        profile: offer.profile,
        maxPacketBytes: 32,
      }),
    "capacity",
  );
  error(() => decode(new Uint8Array(new ArrayBuffer(1048577), 0, 20)), "input");
  if (typeof SharedArrayBuffer !== "undefined")
    error(() => decode(new Uint8Array(new SharedArrayBuffer(40))), "input");
});
test("fixed release/abort/refuse headers are distinct and preserve opaque native control bodies", () => {
  for (const kind of ["release-request", "release-response", "abort"]) {
    const b = api.encodeIntellivueAssociationControl(kind);
    assert.equal(b[1], b.length - 2);
    const r = decode(b);
    assert.equal(r.kind, kind);
    assert.strictEqual(r.body.buffer, r.raw.buffer);
  }
  assert.equal(decode(Uint8Array.of(12, 3, 50, 1, 0)).kind, "refused");
  assert.equal(decode(Uint8Array.of(0xaa, 0)).kind, "unknown");
  error(() => api.encodeIntellivueAssociationControl("set"), "input");
});
test("offer snapshots reject getters/unknown controls and invalid fields before encoding", () => {
  let called = 0;
  const bad = {
    ...offer,
    get receiveMtu() {
      called++;
      return 1364;
    },
  };
  error(() => api.encodeIntellivueAssociationRequest(bad), "input");
  assert.equal(called, 0);
  for (const change of [
    { receiveMtu: 299 },
    { transmitMtu: 1365 },
    { minPollPeriodTicks125us: 0 },
    { extension: { numericPeriod: "5s" } },
    { extension: { numericPeriod: "realtime", waveforms: 1 } },
    { extension: { numericPeriod: "realtime", priorityList: true } },
    { set: true },
  ])
    error(
      () => api.encodeIntellivueAssociationRequest({ ...offer, ...change }),
      "input",
    );
});
test("MDS Create preserves original clocks,attributes and full packet with no second byte copy", () => {
  const r = mds();
  assert.deepEqual(r.object, { objectClass: 33, contextId: 0, handle: 0 });
  assert.equal(r.attributes[0].kind, "numeric");
  assert.strictEqual(r.attributes[0].raw.buffer, r.frame.raw.buffer);
  assert.equal(r.frame.command.relativeTicks125us, 0x12345678);
});
test("MDS Create checks command/event/object agreement,AVA lengths and native budgets", () => {
  for (const change of [
    { eventType: 1 },
    { commandType: 0 },
    { innerObject: join(u16(33), u16(0), u16(1)) },
    { eventObject: join(u16(35), u16(0), u16(0)) },
  ])
    error(() =>
      api.decodeIntellivueMdsCreate(
        api.decodeIntellivueDataExport(mdsPacket([], change), options),
      ),
    );
  error(() => api.decodeIntellivueMdsCreate({ ...mds().frame }));
  const f = api.decodeIntellivueDataExport(
    mdsPacket([attr(0xabcd, u16(1)), attr(0xabcd, u16(2))]),
    options,
  );
  error(() => api.decodeIntellivueMdsCreate(f, { maxItems: 1 }), "capacity");
  error(() => api.encodeIntellivueMdsCreateResult({ ...mds() }, 0), "input");
});
test("Create acknowledgment mirrors invoke/object/event with explicit current native time", () => {
  const m = mds(),
    b = api.encodeIntellivueMdsCreateResult(m, 0xffffffff),
    r = api.decodeIntellivueDataExport(b, options);
  assert.equal(b.length, 28);
  assert.equal(r.kind, "result");
  assert.equal(r.invokeId, m.frame.invokeId);
  assert.equal(r.commandType, 1);
  assert.deepEqual(r.command.object, m.object);
  assert.equal(r.command.eventType, 3334);
  assert.equal(r.command.relativeTicks125us, 0xffffffff);
  assert.equal(r.command.payload.length, 0);
});
test("single poll encodes source MDS,read-only action,explicit object/group and counters", () => {
  for (const [objectType, code] of [
    ["numerics", 6],
    ["alerts", 54],
    ["patient-demographics", 42],
    ["mds", 33],
  ]) {
    const r = api.decodeIntellivueDataExport(
      api.encodeIntellivuePollRequest(poll({ objectType })),
      options,
    );
    assert.equal(r.kind, "invoke");
    assert.equal(r.invokeId, 65535);
    assert.equal(r.commandType, 7);
    assert.equal(r.command.actionType, 3094);
    assert.equal(r.command.scope, 0);
    assert.deepEqual(
      [...r.command.payload],
      [...join(u16(0), u16(1), u16(code), u16(0x0803))],
    );
  }
});
test("extended requests require actual negotiation and preserve periodic/object-count options", () => {
  const negotiated = api.negotiateIntellivueAssociation(
    offer,
    decode(accepted()),
  );
  const r = api.decodeIntellivueDataExport(
    api.encodeIntellivuePollRequest(
      poll({
        kind: "extended",
        objectType: "waves",
        negotiated,
        activePeriodTicks125us: 80000,
        maximumObjects: 8,
      }),
    ),
    options,
  );
  assert.equal(r.command.actionType, 61755);
  assert.deepEqual(
    [...r.command.payload],
    [
      ...join(
        u16(0),
        u16(1),
        u16(9),
        u16(0x0803),
        list(attr(61758, u32(80000)), attr(61992, u16(8))),
      ),
    ],
  );
  error(
    () => api.encodeIntellivuePollRequest(poll({ kind: "extended" })),
    "input",
  );
  error(
    () =>
      api.encodeIntellivuePollRequest(
        poll({ kind: "extended", negotiated: { ...negotiated } }),
      ),
    "input",
  );
  for (const changes of [
    { kind: "extended", objectType: "mds", negotiated },
    { maximumObjects: 1 },
    { activePeriodTicks125us: 1 },
    { objectType: "waves" },
    { kind: "set" },
    { invokeId: 65536 },
    { pollNumber: -1 },
    { attributeGroup: 65536 },
  ])
    error(() => api.encodeIntellivuePollRequest(poll(changes)), "input");
  const noWaves = api.negotiateIntellivueAssociation(
    offer,
    decode(accepted({ bits: 0x80000000 })),
  );
  error(
    () =>
      api.encodeIntellivuePollRequest(
        poll({ kind: "extended", objectType: "waves", negotiated: noWaves }),
      ),
    "input",
  );
});
