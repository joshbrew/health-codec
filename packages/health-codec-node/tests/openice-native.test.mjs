import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, unlink, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
import { setTimeout as delay } from "node:timers/promises";
import { connectOpenIce } from "../src/openice.mjs";
import { openIceTopics, openIceTimeNs } from "health-codec/clinical/openice";
const python = process.env.HEALTH_CODEC_TEST_DDS_PYTHON;
for (const profile of ["published-xml", "idl"])
  test(
    `real RTI ${profile}:independent upstream type XML publisher,all13 topics,filters,exact clocks,native waveforms,lifecycle and cleanup`,
    { skip: !python, timeout: 30000 },
    async (t) => {
      const folder = await mkdtemp(
          join(tmpdir(), "health-codec-openice-oracle-"),
        ),
        path = join(folder, "writer.xml");
      const readers = Object.fromEntries(
        openIceTopics.map((topic) => [
          topic,
          {
            topic,
            ...(["Numeric", "SampleArray"].includes(topic)
              ? {
                  metricIds: [
                    topic === "Numeric"
                      ? "MDC_ECG_HEART_RATE"
                      : "MDC_ECG_LEAD_II",
                  ],
                  instanceIds: [7],
                }
              : {}),
          },
        ]),
      );
      const c = await connectOpenIce({
        pythonPath: python,
        domainId: profile === "idl" ? 212 : 211,
        partitions: ["codec-synthetic"],
        uniqueDeviceIdentifier: "synthetic-udi",
        patientMrn: "synthetic-mrn",
        wireProfile: profile,
        readers,
      });
      const publisher = spawn(
        python,
        [
          "-I",
          "-B",
          "-u",
          fileURLToPath(
            new URL("./fixtures/openice/publisher.py", import.meta.url),
          ),
          profile === "idl" ? "212" : "211",
          path,
          "synthetic-udi",
          profile,
        ],
        { windowsHide: true, stdio: ["pipe", "pipe", "pipe"] },
      );
      const lines = createInterface({ input: publisher.stdout })[
        Symbol.asyncIterator
      ]();
      let diagnostics = "";
      publisher.stderr.on("data", (chunk) => {
        if (diagnostics.length < 8192) diagnostics += chunk;
      });
      let exit;
      const exited = new Promise((r) => (exit = r));
      publisher.on("close", (code) => exit(code));
      t.after(async () => {
        await c.close();
        publisher.stdin.end('{"operation":"close"}\n');
        const kill = setTimeout(() => publisher.kill("SIGKILL"), 2000);
        await exited;
        clearTimeout(kill);
        await unlink(path).catch(() => {});
        await rmdir(folder);
      });
      const next = async () => {
        const r = await lines.next();
        assert.equal(r.done, false, "Oracle exited: " + diagnostics);
        return JSON.parse(r.value);
      };
      assert.equal((await next()).ready, true);
      for (const topic of openIceTopics) {
        const end = performance.now() + 10000;
        while (!(await c.matchedPublications(topic)).length) {
          assert.ok(
            performance.now() < end,
            "No match for " + topic + ": " + diagnostics,
          );
          await delay(50);
        }
      }
      publisher.stdin.write('{"operation":"write"}\n');
      assert.equal((await next()).written, true);
      const captures = {};
      for (const topic of openIceTopics) {
        let batch;
        for (let i = 0; i < 5; i++) {
          try {
            batch = await c.take(topic, { waitMs: 1000 });
          } catch (error) {
            throw Error("Native take failed for " + topic + ": " + error.code, {
              cause: error,
            });
          }
          if (batch.samples.some((s) => s.info.valid_data)) break;
        }
        assert.ok(
          batch.samples.some((s) => s.info.valid_data),
          "Missing " + topic,
        );
        captures[topic] = batch;
      }
      const numeric = captures.Numeric.samples.filter((s) => s.info.valid_data);
      assert.equal(numeric.length, 1);
      assert.equal(numeric[0].data.value, 72.5);
      assert.equal(numeric[0].data.instance_id, 7);
      assert.equal(numeric[0].info.source_timestamp, 1700000000123456789n);
      assert.ok(numeric[0].info.reception_timestamp > 9007199254740991n);
      assert.ok(numeric[0].info.sample_identity.sequence_number > 0n);
      assert.equal(
        openIceTimeNs(numeric[0].data.device_time),
        1700000000123456789n,
      );
      const wave = captures.SampleArray.samples.find(
        (s) => s.info.valid_data,
      ).data;
      assert.ok(wave.values instanceof Float32Array);
      assert.equal(wave.frequency, 250);
      assert.equal(wave.values.length, 6);
      assert.ok(Object.is(wave.values[0], -0));
      assert.equal(wave.values[1], Math.fround(1 / 3));
      assert.ok(Number.isNaN(wave.values[2]));
      assert.equal(wave.values[3], Infinity);
      assert.equal(wave.values[4], -Infinity);
      assert.equal(wave.values[5], Math.fround(1.401298464324817e-45));
      const identity = captures.DeviceIdentity.samples.find(
        (s) => s.info.valid_data,
      ).data;
      assert.equal(identity.model, "測定 fixture");
      assert.deepEqual([...identity.icon.image], [0, 1, 255, 4]);
      assert.equal(
        captures.Patient.samples.find((s) => s.info.valid_data).data
          .family_name,
        "測定",
      );
      assert.equal(
        captures.AlarmLimit.samples.find((s) => s.info.valid_data).data.value,
        40.5,
      );
      publisher.stdin.write('{"operation":"write","topics":["SampleArray"]}\n');
      assert.equal((await next()).written, true);
      const grouped = await c.takeAll({ waitMs: 1000 });
      assert.deepEqual(Object.keys(grouped), Object.keys(readers));
      assert.ok(
        grouped.SampleArray.samples.some(
          (s) => s.data?.values instanceof Float32Array,
        ),
      );
      assert.equal(grouped.Numeric.samples.length, 0);
      publisher.stdin.write('{"operation":"dispose"}\n');
      assert.equal((await next()).disposed, true);
      const disposal = await c.take("Numeric", { waitMs: 3000 });
      const event = disposal.samples.find((s) => !s.info.valid_data);
      assert.ok(event);
      assert.equal(event.info.instance_state, "NOT_ALIVE_DISPOSED");
      assert.equal(event.data, null);
      assert.equal(event.keys.metric_id, "MDC_ECG_HEART_RATE");
      assert.equal(event.keys.unique_device_identifier, "synthetic-udi");
      assert.equal((await c.take("Numeric", { waitMs: 20 })).samples.length, 0);
      const pending = c.take("Numeric", { waitMs: 30000 }),
        rejected = assert.rejects(pending, (e) => e.code === "closed");
      await assert.rejects(c.take("Numeric"), (e) => e.code === "busy");
      await c.close();
      await rejected;
      assert.equal(c.closed, true);
    },
  );

test(
  "real DDS process:read abort and initialization deadline terminate owned work",
  { skip: !python, timeout: 10000 },
  async () => {
    const c = await connectOpenIce({
      pythonPath: python,
      domainId: 216,
      partitions: ["codec-synthetic"],
      uniqueDeviceIdentifier: "synthetic-udi",
      readers: { numeric: { topic: "Numeric" } },
    });
    const controller = new AbortController(),
      pending = c.take("numeric", { waitMs: 30000, signal: controller.signal }),
      rejected = assert.rejects(pending, (e) => e.code === "aborted");
    controller.abort();
    await rejected;
    await c.close();
    assert.equal(c.closed, true);
    await assert.rejects(
      connectOpenIce({
        pythonPath: python,
        domainId: 217,
        partitions: ["codec-synthetic"],
        uniqueDeviceIdentifier: "synthetic-udi",
        readers: { numeric: { topic: "Numeric" } },
        timeoutMs: 1,
      }),
      (e) => e.code === "timeout",
    );
  },
);
