import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, basename, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { createEyeLink } from "health-codec-node/eyelink";
import { createHash } from "node:crypto";
import { pythonPath } from "./plux-test-runtime.mjs";
const options = (mode, more = {}) => ({
  pythonExecutable: pythonPath,
  address: "10.99.0." + mode,
  recording: "manual-link",
  source: {
    transport: "native",
    targetUserId: "owner",
    deviceId: "eyes",
    connectionId: "controls",
  },
  bridgePath: fileURLToPath(new URL("./eyelink_fixture.py", import.meta.url)),
  timeoutMs: 3000,
  closeTimeoutMs: 1500,
  ...more,
});
const code = (c) => (e) => e.code === c;
const log = (mode) =>
  readFile(join(tmpdir(), `health-codec-eyelink-10.99.0.${mode}.log`), "utf8");
async function directory(run) {
  const root = await mkdtemp(join(tmpdir(), "health-codec-eyelink-test-"));
  try {
    return await run(root);
  } finally {
    assert.ok(
      isAbsolute(root) &&
        basename(root).startsWith("health-codec-eyelink-test-"),
    );
    await rm(root, { recursive: true, force: true });
  }
}
test("manual connection is idle;native status is precise before/after explicitly owned recording", async () => {
  const c = createEyeLink(options(40));
  try {
    await c.ready;
    const before = await c.status();
    assert.equal(before.recordingActive, false);
    assert.equal(before.modeData, null);
    assert.equal(before.trackerTime, 9223372036854775807n);
    await c.startRecording();
    await c.read();
    assert.deepEqual((await c.status()).modeData, [2, 1000, 1, 0, 2]);
    await c.stopRecording();
    assert.equal((await c.status()).recordingActive, false);
    await assert.rejects(c.stopRecording(), code("ownership"));
    assert.equal(c.closed, false);
  } finally {
    assert.equal((await c.close()).forced, false);
  }
  assert.equal(
    (await log(40)).split("\n").filter((s) => s.trim() === "stop").length,
    1,
  );
});
test("finite configuration and messages retain command results and leave initial profile unchanged", async () => {
  const c = createEyeLink(
    options(41, { controls: ["configuration", "messages"] }),
  );
  try {
    await c.ready;
    const r = await c.configure({
      screenPixelCoords: [0, 0, 1919, 1079],
      linkSampleData: ["LEFT", "RIGHT", "GAZE", "AREA", "HREF", "PUPIL"],
      linkEventFilter: ["LEFT", "RIGHT", "MESSAGE", "FIXATION"],
      linkEventData: ["GAZE", "STATUS"],
      pupilDiameter: true,
      calibrationType: "HV9",
    });
    assert.equal(r.commands.length, 6);
    assert.equal(r.pupilUnit, "diameter-arbitrary");
    assert.equal(c.metadata().pupilUnit, "unknown");
    await c.message("TRIALID selected-1");
    await c.startRecording();
    await assert.rejects(
      c.configure({ pupilDiameter: false }),
      code("ownership"),
    );
    assert.equal(c.closed, false);
  } finally {
    assert.equal((await c.close()).forced, false);
  }
});
test("host permissions and invalid config/message cannot write through SDK or kill a valid idle session", async () => {
  const c = createEyeLink(options(43));
  await c.ready;
  await assert.rejects(c.configure({ pupilDiameter: true }), code("ownership"));
  await assert.rejects(c.message("hello"), code("ownership"));
  assert.equal(c.closed, false);
  await c.close();
  const d = createEyeLink(
    options(44, { controls: ["configuration", "messages", "calibration"] }),
  );
  try {
    await d.ready;
    await assert.rejects(
      d.configure({ linkSampleData: ["GAZE\nfile_sample_data=ALL"] }),
      code("input"),
    );
    await assert.rejects(d.message("bad\ncommand"), code("input"));
    await assert.rejects(d.calibrate(), code("unsupported"));
    assert.equal(d.closed, false);
  } finally {
    await d.close();
  }
  assert.ok(!(await log(43)).includes("command:"));
  assert.ok(!(await log(44)).includes("command:"));
});
test("externally drawn drift correction preserves native abort result and never enters setup", async () => {
  const c = createEyeLink(options(42, { controls: ["calibration"] }));
  try {
    await c.ready;
    const r = await c.driftCorrect({ x: 960, y: 540 });
    assert.equal(r.result, 27);
    assert.equal(r.calibration.result, 27);
    assert.equal(r.calibration.message, "native calibration message");
  } finally {
    await c.close();
  }
  assert.ok((await log(42)).includes("drift:(960, 540, 0, 0)"));
});
test("trusted display factory only loads on explicit calibration and closes hooks/display exactly once", async () => {
  const c = createEyeLink(
    options(50, {
      controls: ["calibration"],
      graphicsModulePath: fileURLToPath(
        new URL("./eyelink_display_fixture.py", import.meta.url),
      ),
    }),
  );
  await c.ready;
  assert.ok(!(await log(50)).includes("display:create"));
  const r = await c.calibrate();
  assert.equal(r.result, 0);
  assert.equal((await c.close()).graphicsClosed, true);
  const lines = (await log(50)).replaceAll("\r\n", "\n").trim().split("\n");
  for (const name of [
    "display:create",
    "graphics:open",
    "setup",
    "graphics:close",
    "display:close",
  ])
    assert.equal(lines.filter((l) => l === name).length, 1);
});
test("owned EDF records explicit file flags,closes,stages,hases and publishes once without replacing local data", async () =>
  directory(async (root) => {
    const c = createEyeLink(
      options(51, {
        controls: ["files"],
        edf: { remoteName: "TRIAL_1.EDF", localDirectory: root },
      }),
    );
    try {
      await c.ready;
      await c.openDataFile();
      await c.startRecording();
      await c.stopRecording();
      await c.closeDataFile();
      const r = await c.transferDataFile();
      assert.equal(r.nativeBytes, r.bytes);
      assert.equal(
        r.sha256,
        createHash("sha256")
          .update(await readFile(r.localPath))
          .digest("hex"),
      );
      assert.equal(r.localPath, join(root, "TRIAL_1.EDF"));
      assert.deepEqual(
        await readFile(r.localPath),
        Buffer.from("synthetic EyeLink EDF\u0000\u00ff", "latin1"),
      );
      await assert.rejects(c.transferDataFile(), code("ownership"));
      assert.equal(c.closed, false);
      assert.deepEqual(await readdir(root), ["TRIAL_1.EDF"]);
    } finally {
      const r = await c.close();
      assert.equal(r.forced, false);
      assert.equal(r.edfClosed, true);
      assert.equal(r.edfCloseStatus, 0);
    }
    assert.ok((await log(51)).includes("start:(1, 1, 1, 1)"));
  }));
test("native file size mismatch and post-transfer budget never publish partial data and clean staging", async () => {
  for (const mode of [45, 46])
    await directory(async (root) => {
      const c = createEyeLink(
        options(mode, {
          controls: ["files"],
          edf: {
            remoteName: "TRIAL.EDF",
            localDirectory: root,
            maxBytes: mode === 46 ? 1 : 1024,
          },
        }),
      );
      await c.ready;
      await c.openDataFile();
      await c.closeDataFile();
      await assert.rejects(
        c.transferDataFile(),
        code(mode === 45 ? "format" : "capacity"),
      );
      assert.equal((await c.close()).forced, false);
      assert.deepEqual(await readdir(root), []);
    });
});
test("failed explicit EDF close is retained and never retried by automatic cleanup", async () =>
  directory(async (root) => {
    const c = createEyeLink(
      options(47, {
        controls: ["files"],
        edf: { remoteName: "TRIAL.EDF", localDirectory: root },
      }),
    );
    await c.ready;
    await c.openDataFile();
    await assert.rejects(
      c.closeDataFile(),
      (e) => e.code === "device" && e.nativeStatus === 17,
    );
    const r = await c.close();
    assert.equal(r.forced, true);
    assert.equal(r.edfClosed, false);
    assert.equal(r.edfCloseStatus, 17);
    assert.equal(
      (await log(47)).split("\n").filter((l) => l.trim() === "edf-close")
        .length,
      1,
    );
  }));
test("partial configuration failure retains status,does not retry or undo already applied native commands", async () => {
  const c = createEyeLink(options(49, { controls: ["configuration"] }));
  await c.ready;
  await assert.rejects(
    c.configure({ pupilDiameter: true, calibrationType: "HV9" }),
    (e) => e.code === "device" && e.nativeStatus === 14,
  );
  assert.equal((await c.close()).forced, false);
  assert.equal(
    (await log(49)).split("\n").filter((l) => l.startsWith("command:")).length,
    2,
  );
});
test("partial graphics initialization/status and failed graphics close always release the host display without retry", async () => {
  for (const mode of [52, 53, 57]) {
    const c = createEyeLink(
      options(mode, {
        controls: ["calibration"],
        graphicsModulePath: fileURLToPath(
          new URL("./eyelink_display_fixture.py", import.meta.url),
        ),
      }),
    );
    await c.ready;
    await assert.rejects(
      c.calibrate(),
      (e) => e.code === "device" && (mode !== 57 || e.nativeStatus === 12),
    );
    const r = await c.close();
    assert.equal(r.graphicsClosed, mode !== 53);
    assert.equal(r.forced, mode === 53);
    const lines = (await log(mode)).replaceAll("\r\n", "\n").trim().split("\n");
    assert.equal(lines.filter((l) => l === "graphics:close").length, 1);
    assert.equal(lines.filter((l) => l === "display:close").length, 1);
  }
});
test("partial EDF open is cleaned once and a failed explicit recording stop is never retried", async () =>
  directory(async (root) => {
    const c = createEyeLink(
      options(54, {
        controls: ["files"],
        edf: { remoteName: "TRIAL.EDF", localDirectory: root },
      }),
    );
    await c.ready;
    await assert.rejects(
      c.openDataFile(),
      (e) => e.code === "device" && e.nativeStatus === 19,
    );
    assert.equal((await c.close()).edfClosed, true);
    assert.equal(
      (await log(54)).split("\n").filter((l) => l.trim() === "edf-close")
        .length,
      1,
    );
    const d = createEyeLink(options(55));
    await d.ready;
    await d.startRecording();
    await assert.rejects(d.stopRecording(), code("device"));
    assert.equal((await d.close()).recordingStopped, false);
    assert.equal(
      (await log(55)).split("\n").filter((l) => l.trim() === "stop").length,
      1,
    );
  }));
test("a destination created during native transfer wins;publication cannot overwrite it", async () =>
  directory(async (root) => {
    const c = createEyeLink(
      options(56, {
        controls: ["files"],
        edf: { remoteName: "TRIAL.EDF", localDirectory: root },
      }),
    );
    await c.ready;
    await c.openDataFile();
    await c.closeDataFile();
    await assert.rejects(c.transferDataFile(), code("device"));
    await c.close();
    assert.equal(await readFile(join(root, "TRIAL.EDF"), "utf8"), "existing");
    assert.deepEqual(await readdir(root), ["TRIAL.EDF"]);
  }));
