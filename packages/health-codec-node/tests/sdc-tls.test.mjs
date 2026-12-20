import test from "node:test";
import assert from "node:assert/strict";
import { provider } from "./sdc-provider-fixture.mjs";
import { connectSdc } from "../src/sdc.mjs";
const python = process.env.HEALTH_CODEC_TEST_SDC_PYTHON,
  tls = process.env.HEALTH_CODEC_TEST_SDC_TLS
    ? JSON.parse(process.env.HEALTH_CODEC_TEST_SDC_TLS)
    : undefined;
test(
  "real SDC:mutual TLS and verified hostname,with no insecure fallback",
  { skip: !python || !tls, timeout: 20000 },
  async (t) => {
    const p = await provider(t, tls);
    assert.match(p.url, /^https:/);
    const c = await connectSdc({
      pythonPath: python,
      providerUrl: p.url,
      tls,
      reports: ["EpisodicMetricReport"],
    });
    t.after(() => c.close());
    assert.equal(c.initial.name, "GetMdibResponse");
    await p.command({ operation: "metric" });
    const batch = await c.take({ waitMs: 1000 });
    assert.equal(batch[0].decoded.name, "EpisodicMetricReport");
  },
);
const wrongCa = process.env.HEALTH_CODEC_TEST_SDC_WRONG_CA;
test(
  "real SDC:untrusted CA fails without HTTP fallback",
  { skip: !python || !tls || !wrongCa, timeout: 20000 },
  async (t) => {
    const p = await provider(t, tls);
    await assert.rejects(
      connectSdc({
        pythonPath: python,
        providerUrl: p.url,
        tls: { ...tls, caFile: wrongCa },
        allowInsecureDemo: true,
        reports: ["EpisodicMetricReport"],
      }),
      (e) => e.code === "backend",
    );
  },
);
