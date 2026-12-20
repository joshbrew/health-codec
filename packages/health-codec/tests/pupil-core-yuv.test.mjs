import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  readPupilCoreImage,
  pupilCoreImageToRgba,
  createPupilCoreImageDecoder,
  createPupilCoreImageWorker,
  encodePupilCoreMessage,
  decodePupilCoreMessage,
  PupilCoreError,
} from "../dist/local/pupil-core.js";
import { encodeHealthWire, decodeHealthWire } from "../dist/rpc/wire.js";
const fixture = JSON.parse(
  await readFile(
    new URL("./fixtures/pupil-core-yuv-reference.json", import.meta.url),
    "utf8",
  ),
);
const rgba = {
  matrix: "jpeg-bt601",
  range: "full",
  chromaReconstruction: "nearest",
};
const profile = (f) => ({
  layout: "turbojpeg-planar",
  subsampling: f.subsampling,
  rgba,
});
const is = (code) => (e) => e instanceof PupilCoreError && e.code === code;
function message(f, bytes = f.bytes, patch = {}) {
  const topic = "frame.eye.0";
  const native = decodePupilCoreMessage(
    encodePupilCoreMessage(
      topic,
      {
        topic,
        format: "yuv",
        width: f.width,
        height: f.height,
        timestamp: 535741.715303987,
        index: 12,
        ...patch,
      },
      [Uint8Array.from(bytes)],
    ),
    { receivedTimeMs: 123 },
  );
  return {
    ...native,
    source: Object.freeze({
      targetUserId: "owner",
      connectionId: "core",
      deviceId: "eyes",
      transport: "native-zmq",
    }),
  };
}
function compare(actual, expected) {
  assert.equal(actual.length, expected.length);
  actual.forEach((v, i) =>
    assert(
      Math.abs(v - expected[i]) <= (i % 4 === 3 ? 0 : 1),
      `pixel/channel ${i}:${v} vs ${expected[i]}`,
    ),
  );
}
test("42 independent vectors expose exact native Y/Cb/Cr planes,odd dimensions and4-byte padding", () => {
  assert.equal(fixture.images.length, 42);
  for (const f of fixture.images) {
    const m = message(f),
      r = readPupilCoreImage(m, { yuvProfile: profile(f) });
    assert.equal(r.data.format, "yuv-planar8");
    assert.equal(r.data.timestamp, 535741.715303987);
    assert.equal(r.raw.receivedTimeMs, 123);
    assert.equal(r.raw.source.targetUserId, "owner");
    assert.deepEqual(
      r.data.planes.map(({ bytes, ...p }) => p),
      f.planes,
    );
    for (const p of r.data.planes) {
      assert.equal(p.bytes.buffer, r.raw.attachments[0].buffer);
      assert.deepEqual(
        [...p.bytes],
        f.bytes.slice(p.offset, p.offset + p.stride * p.codedHeight),
      );
    }
    assert.deepEqual([...r.raw.attachments[0]], f.bytes);
    assert.notEqual(r.raw.attachments[0].buffer, m.attachments[0].buffer);
  }
});
test("all42 display vectors match independent rational BT.601 within1level and never expose padding", () => {
  for (const f of fixture.images) {
    const r = pupilCoreImageToRgba(message(f), { yuvProfile: profile(f) });
    assert.equal(r.data.conversion, "yuv-jpeg-bt601-nearest");
    assert.equal(r.data.stride, f.width * 4);
    compare(r.data.pixels, f.rgba);
    assert.equal(r.data.yuvProfile.rgba.chromaReconstruction, "nearest");
    assert.deepEqual([...r.raw.attachments[0]], f.bytes);
  }
});
test("unknown YUV remains opaque;plane inspection requires a profile and RGBA additionally requires color policy", () => {
  const f = fixture.images[0],
    m = message(f);
  assert.equal(readPupilCoreImage(m).data.format, "opaque");
  assert.throws(() => pupilCoreImageToRgba(m), is("unsupported"));
  const { rgba: _, ...layout } = profile(f);
  assert.equal(
    readPupilCoreImage(m, { yuvProfile: layout }).data.format,
    "yuv-planar8",
  );
  assert.throws(
    () => pupilCoreImageToRgba(m, { yuvProfile: layout }),
    is("unsupported"),
  );
  assert.equal(
    readPupilCoreImage(message(f, f.bytes, { format: "vendor-custom" }), {
      yuvProfile: profile(f),
    }).data.format,
    "opaque",
  );
});
test("profile shapes,wrong formats,range/matrix/interpolation and unknown fields reject explicitly", () => {
  const f = fixture.images[0];
  for (const p of [
    null,
    { layout: "nv12", subsampling: "420" },
    {layout:'turbojpeg-planar',subsampling:{toString(){throw Error('Should not coerce a subsampling object');}}},
    { layout: "turbojpeg-planar", subsampling: "441" },
    { ...profile(f), alignment: 1 },
    { ...profile(f), rgba: { ...rgba, range: "limited" } },
    { ...profile(f), rgba: { ...rgba, matrix: "bt709" } },
    { ...profile(f), rgba: { ...rgba, chromaReconstruction: "bilinear" } },
    { ...profile(f), rgba: { ...rgba, guess: true } },
  ]) {
    assert.throws(
      () => readPupilCoreImage(message(f), { yuvProfile: p }),
      is("input"),
    );
    assert.throws(
      () => createPupilCoreImageWorker({ yuvProfile: p }),
      is("input"),
    );
  }
});
test("truncated/extra bytes and extra attachments reject;equal lengths cannot establish source subsampling", () => {
  const f = fixture.images.find((f) => f.name === "422-4x4");
  for (const bytes of [f.bytes.slice(1), [...f.bytes, 0]])
    assert.throws(
      () => readPupilCoreImage(message(f, bytes), { yuvProfile: profile(f) }),
      is("format"),
    );
  const m = message(f);
  m.raw.push(Uint8Array.of(1));
  assert.throws(
    () => readPupilCoreImage(m, { yuvProfile: profile(f) }),
    is("format"),
  );
  const other = fixture.images.find((f) => f.name === "444-4x4");
  assert.equal(f.bytes.length, other.bytes.length);
  // Caller must select from source evidence;byte length alone demonstrably cannot choose the profile.
  assert.equal(
    readPupilCoreImage(message(f), { yuvProfile: profile(other) }).data.profile
      .subsampling,
    "444",
  );
});
test("native raw metadata remains authoritative and budgets reject before output allocation", () => {
  const f = fixture.images.find((f) => f.name === "420-35x35"),
    m = message(f);
  m.data.width = 1;
  m.data.format = "gray";
  assert.equal(
    readPupilCoreImage(m, { yuvProfile: profile(f) }).data.width,
    35,
  );
  assert.throws(
    () => readPupilCoreImage(m, { yuvProfile: profile(f), maxPixels: 1 }),
    is("capacity"),
  );
  assert.throws(
    () =>
      readPupilCoreImage(m, { yuvProfile: profile(f), maxMessageBytes: 16 }),
    is("capacity"),
  );
  assert.throws(
    () =>
      pupilCoreImageToRgba(m, { yuvProfile: profile(f), maxOutputBytes: 4 }),
    is("capacity"),
  );
});
test("source profile is snapshotted at construction;direct decode never touches an optional image backend", async () => {
  const f = fixture.images.find((f) => f.name === "422-3x3"),
    selected = profile(f);
  class Unused {
    constructor() {
      throw Error("JPEG backend must remain untouched");
    }
  }
  const d = createPupilCoreImageDecoder({
    yuvProfile: selected,
    ImageDecoder: Unused,
  });
  selected.subsampling = "gray";
  selected.rgba = { matrix: "bad" };
  try {
    for (let i = 0; i < 3; i++) {
      const r = await d.decode(message(f));
      compare(r.data.pixels, f.rgba);
      assert.equal(r.data.yuvProfile.subsampling, "422");
    }
  } finally {
    d.close();
  }
  assert(d.closed);
});
test("canonical wire retains plane views,selected policy,raw source clocks and bytes", () => {
  const f = fixture.images.find((f) => f.name === "440-5x2"),
    r = readPupilCoreImage(message(f), { yuvProfile: profile(f) }),
    copy = decodeHealthWire(encodeHealthWire(r));
  assert.equal(copy.data.timestamp, r.data.timestamp);
  assert.equal(copy.raw.data.format, "yuv");
  assert.deepEqual(copy.data.profile, profile(f));
  assert(copy.data.planes[0].bytes instanceof Uint8Array);
  assert.deepEqual([...copy.data.planes[2].bytes], [...r.data.planes[2].bytes]);
});
