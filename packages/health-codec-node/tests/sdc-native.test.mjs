import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { connectSdc } from "../src/sdc.mjs";
const python = process.env.HEALTH_CODEC_TEST_SDC_PYTHON;
import { provider } from "./sdc-provider-fixture.mjs";
test(
  "real SDC:typed MDIB/state/description/context queries,exact decimal waveforms and report continuity",
  { skip: !python, timeout: 20000 },
  async (t) => {
    const p = await provider(t),
      c = await connectSdc({
        pythonPath: python,
        providerUrl: p.url,
        allowInsecureDemo: true,
      });
    t.after(() => c.close());
    assert.equal(c.initial.name, "GetMdibResponse");
    assert.ok(
      c.initial.message.elements.Mdib.elements.MdState.elements.State.length >=
        33,
    );
    const descriptions = await c.getMdDescription(["wave.synthetic"]);
    assert.equal(descriptions.name, "GetMdDescriptionResponse");
    const initial = await c.getMdState(["numeric.ch0.vmd0"]);
    assert.equal(initial.message.elements.MdState.elements.State.length, 1);
    const readReport = async (name) => {
      const end = performance.now() + 5000;
      while (performance.now() < end) {
        const batch = await c.take({ waitMs: 500 });
        const report = batch.find((r) => r.decoded.name === name);
        if (report) return report;
      }
      assert.fail("Missing synthetic " + name);
    };
    await p.command({ operation: "metric" });
    const metric = await readReport("EpisodicMetricReport"),
      state =
        metric.decoded.message.elements.ReportPart[0].elements.MetricState[0];
    assert.equal(state.elements.MetricValue.attributes.Value, "71");
    assert.equal(metric.continuity.status, "forward");
    await p.command({ operation: "wave" });
    const wave = await readReport("WaveformStream"),
      v = wave.decoded.message.elements.State[0].elements.MetricValue;
    assert.deepEqual(v.attributes.Samples, [
      "-0",
      "0.12345678901234567",
      "2.5",
    ]);
    assert.equal(v.attributes.DeterminationTime, "1700000000123");
    assert.equal(v.elements.MetricQuality.attributes.Mode, "Test");
    assert.ok(
      new TextDecoder().decode(wave.decoded.raw).includes("WaveformStream"),
    );
    await p.command({ operation: "context" });
    const context = await readReport("EpisodicContextReport");
    assert.equal(
      context.decoded.message.elements.ReportPart[0].elements.ContextState[0]
        .type,
      "pm:EnsembleContextState",
    );
    const contexts = await c.getContextStates(["EN.mds0"]);
    assert.ok(contexts.message.elements.ContextState.length);
    await p.command({ operation: "clock" });
    const component = await readReport("EpisodicComponentReport"),
      clock =
        component.decoded.message.elements.ReportPart[0].elements.ComponentState.find(
          (s) => s.type === "pm:ClockState",
        );
    assert.equal(clock.attributes.LastSet, "1700000000001");
    assert.equal(clock.attributes.RemoteSync, "false");
    assert.equal((await c.snapshot()).name, "GetMdibResponse");
    await c.close();
    assert.equal(c.closed, true);
    await assert.rejects(c.take(), (e) => e.code === "closed");
  },
);
test(
  "real SDC:bounded report overflow is explicit and terminates on the next read",
  { skip: !python, timeout: 20000 },
  async (t) => {
    const p = await provider(t),
      c = await connectSdc({
        pythonPath: python,
        providerUrl: p.url,
        allowInsecureDemo: true,
        reports: ["EpisodicMetricReport"],
        maxQueueReports: 1,
      });
    t.after(() => c.close());
    await p.command({ operation: "metric", value: "1" });
    await p.command({ operation: "metric", value: "2" });
    await delay(50);
    await assert.rejects(c.take(), (e) => e.code === "overflow");
    assert.equal(c.closed, true);
  },
);
test(
  "real SDC:idle wait,busy,abort and close own the process",
  { skip: !python, timeout: 20000 },
  async (t) => {
    const p = await provider(t),
      c = await connectSdc({
        pythonPath: python,
        providerUrl: p.url,
        allowInsecureDemo: true,
        reports: ["EpisodicMetricReport"],
      });
    t.after(() => c.close());
    assert.deepEqual(await c.take({ waitMs: 20 }), []);
    const signal = new AbortController(),
      pending = c.take({ waitMs: 30000, signal: signal.signal });
    await assert.rejects(c.snapshot(), (e) => e.code === "busy");
    signal.abort();
    await assert.rejects(pending, (e) => e.code === "aborted");
    await c.close();
    assert.equal(c.closed, true);
    const again = await connectSdc({
      pythonPath: python,
      providerUrl: p.url,
      allowInsecureDemo: true,
      reports: ["EpisodicMetricReport"],
    });
    const wait = again.take({ waitMs: 30000 });
    const rejected = assert.rejects(wait, (e) => e.code === "closed");
    await again.close();
    await rejected;
  },
);
