import test from "node:test";
import assert from "node:assert/strict";
import { Worker } from "node:worker_threads";
import { readFile } from "node:fs/promises";
import {
  createPupilCoreImageWorker,
  encodePupilCoreMessage,
  decodePupilCoreMessage,
} from "health-codec/local/pupil-core";
test("actual reusable Node image worker converts raw frames,transfers owned bytes and stays backend-free", async () => {
  let created = 0,
    worker;
  const decoder = createPupilCoreImageWorker({
    workerFactory: () => {
      created++;
      worker = new Worker(
        new URL("./fixtures/pupil-core-image-worker.mjs", import.meta.url),
      );
      const listeners = new Map();
      return {
        postMessage: (message, transfer) =>
          worker.postMessage(message, transfer),
        terminate: () => worker.terminate(),
        addEventListener(type, listener) {
          const invoke = (value) => listener({ data: value });
          const byType = listeners.get(type) ?? new Map();
          byType.set(listener, invoke);
          listeners.set(type, byType);
          worker.on(type, invoke);
        },
        removeEventListener(type, listener) {
          const byType = listeners.get(type);
          worker.off(type, byType.get(listener));
          byType.delete(listener);
        },
      };
    },
  });
  try {
    for (const transferInput of [false, true]) {
      const topic = "frame.world",
        frame = decodePupilCoreMessage(
          encodePupilCoreMessage(
            topic,
            {
              topic,
              width: 2,
              height: 1,
              index: 1,
              timestamp: 123.125,
              format: "bgr",
            },
            [Uint8Array.of(0, 1, 2, 3, 4, 5)],
          ),
          { receivedTimeMs: 99 },
        );
      const reading = await decoder.decode(frame, { transferInput });
      assert.deepEqual([...reading.data.pixels], [2, 1, 0, 255, 5, 4, 3, 255]);
      assert.equal(reading.raw.receivedTimeMs, 99);
      assert.equal(reading.data.timestamp, 123.125);
      assert.equal(frame.raw[2].byteLength, transferInput ? 0 : 6);
      assert.deepEqual([...reading.raw.attachments[0]], [0, 1, 2, 3, 4, 5]);
    }
    assert.equal(created, 1);
  } finally {
    decoder.close();
    await worker?.terminate();
  }
});

test("actual reusable Node image workers carry explicit YUV profiles,raw padding and native clocks without a backend", async () => {
  const fixture = JSON.parse(
    await readFile(
      new URL(
        "../../health-codec/tests/fixtures/pupil-core-yuv-reference.json",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  for (const subsampling of ["444", "422", "420", "gray", "440", "411"]) {
    let worker,
      created = 0;
    const decoder = createPupilCoreImageWorker({
      yuvProfile: {
        layout: "turbojpeg-planar",
        subsampling,
        rgba: {
          matrix: "jpeg-bt601",
          range: "full",
          chromaReconstruction: "nearest",
        },
      },
      workerFactory: () => {
        created++;
        worker = new Worker(
          new URL("./fixtures/pupil-core-image-worker.mjs", import.meta.url),
        );
        const listeners = new Map();
        return {
          postMessage: (m, t) => worker.postMessage(m, t),
          terminate: () => worker.terminate(),
          addEventListener(type, listener) {
            const invoke = (data) => listener({ data });
            const group = listeners.get(type) ?? new Map();
            group.set(listener, invoke);
            listeners.set(type, group);
            worker.on(type, invoke);
          },
          removeEventListener(type, listener) {
            worker.off(type, listeners.get(type).get(listener));
            listeners.get(type).delete(listener);
          },
        };
      },
    });
    try {
      const f = fixture.images.find(
        (f) => f.subsampling === subsampling && f.width === 35,
      );
      for (const transferInput of [false, true]) {
        const topic = "frame.world",
          native = decodePupilCoreMessage(
            encodePupilCoreMessage(
              topic,
              {
                topic,
                format: "yuv",
                width: f.width,
                height: f.height,
                index: 9,
                timestamp: 123.125,
              },
              [Uint8Array.from(f.bytes)],
            ),
            { receivedTimeMs: 99 },
          );
        const r = await decoder.decode(native, { transferInput });
        assert.equal(r.data.timestamp, 123.125);
        assert.equal(r.raw.receivedTimeMs, 99);
        assert.equal(r.data.yuvProfile.subsampling, subsampling);
        assert.equal(
          native.raw[2].byteLength,
          transferInput ? 0 : f.bytes.length,
        );
        assert.deepEqual([...r.raw.attachments[0]], f.bytes);
        assert.equal(r.data.pixels.length, f.rgba.length);
        r.data.pixels.forEach((v, i) =>
          assert(Math.abs(v - f.rgba[i]) <= (i % 4 === 3 ? 0 : 1)),
        );
      }
      assert.equal(created, 1);
    } finally {
      decoder.close();
      await worker?.terminate();
    }
  }
});
