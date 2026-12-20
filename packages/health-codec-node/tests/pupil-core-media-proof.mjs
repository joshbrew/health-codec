import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { pupilCoreImageToRgba } from "health-codec/local/pupil-core";
import { encodeHealthWire } from "health-codec/rpc/wire";
/** Actual worker/HTTP proof,also run against an isolated offline package install. No optional backend. */
export async function verifyPupilCoreMedia() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL(
      "./pupil-core-media-server-fixture.mjs",
      import.meta.url,
    ),
    ownerId: "fixture-owner",
    deviceIds: ["eye", "yuvEye"],
    allowedOrigins: [],
    sockets: false,
  });
  let client;
  try {
    assert.equal(
      (
        await fetch(host.url, {
          method: "POST",
          body: encodeHealthWire({ operation: "describe" }),
        })
      ).status,
      401,
    );
    client = await connectHealthServer(host.url, { token: host.token });
    const eye = await client.start("eye"),
      video = await eye.getVideo();
    assert.equal(video.status, "ok");
    const image = pupilCoreImageToRgba(video.data.video);
    assert.deepEqual([...image.data.pixels], [2, 1, 0, 255, 5, 4, 3, 255]);
    assert.equal(image.raw.source.targetUserId, "fixture-owner");
    assert.equal(image.data.index, 7);
    assert.equal(image.data.timestamp, 123.125);
    assert.deepEqual([...image.raw.attachments[0]], [0, 1, 2, 3, 4, 5]);
    const yuvEye = await client.start("yuvEye"),
      yuvVideo = await yuvEye.getVideo();
    assert.equal(yuvVideo.status, "ok");
    const yuv = pupilCoreImageToRgba(yuvVideo.data.video, {
      yuvProfile: {
        layout: "turbojpeg-planar",
        subsampling: "422",
        rgba: {
          matrix: "jpeg-bt601",
          range: "full",
          chromaReconstruction: "nearest",
        },
      },
    });
    assert.deepEqual(
      [...yuv.data.pixels],
      [16, 16, 16, 255, 235, 235, 235, 255],
    );
    assert.equal(yuv.raw.data.format, "yuv");
    assert.equal(yuv.raw.source.targetUserId, "fixture-owner");
    assert.equal(yuv.data.timestamp, 123.125);
    assert.deepEqual(
      [...yuv.raw.attachments[0]],
      [16, 235, 229, 229, 128, 229, 229, 229, 128, 229, 229, 229],
    );
    return {
      workerHttp: true,
      rgba: true,
      nativeMultipart: true,
      optionalBackends: 0,
      explicitYuvProfile: true,
    };
  } finally {
    await client?.close();
    await host.close();
  }
}
