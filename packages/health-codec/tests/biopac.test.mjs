import test from "node:test";
import assert from "node:assert/strict";
import {
  createBiopacClient,
  biopacSnapshotDevice,
  biopacMethods,
  encodeBiopacCall,
  decodeBiopacResponse,
  BiopacError,
} from "../dist/local/biopac.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  argumentsFor,
  resultFor,
  fixtureFetch,
  channel,
  scalar,
  structure,
  array,
  xml,
  latest,
  fault,
} from "./fixtures/biopac.mjs";
const options = {
  url: "http://localhost:15010/RPC2",
  fetch: fixtureFetch,
  dataIntervalMs: 0,
};
const code = (expected) => (e) =>
  e instanceof BiopacError && e.code === expected;
test("all32 documented methods use exact method names, typed native argument shapes and raw XML", async () => {
  const bodies = [];
  const c = createBiopacClient({
    ...options,
    allowMutations: true,
    fetch: async (u, i) => {
      bodies.push(i.body);
      assert.equal(i.redirect, "error");
      assert.equal(i.credentials, "omit");
      return fixtureFetch(u, i);
    },
  });
  assert.equal(Object.keys(biopacMethods).length, 32);
  assert.deepEqual(
    Object.keys(biopacMethods).sort(),
    Object.keys(argumentsFor).sort(),
  );
  for (const [method, args] of Object.entries(argumentsFor)) {
    const r = await c[method](...args);
    assert.equal(r.raw.method, "acq." + method);
    assert.equal(r.raw.kind, "success");
    assert.equal(bodies.at(-1), encodeBiopacCall(method, args));
    assert(r.raw.xml.includes("methodResponse"));
  }
  assert.equal(c.stats().delivered, 32);
  assert(!c.closed);
  assert.deepEqual(await c.close(), { forced: false });
});
test("constructor is inert and mutations are absent by default", async () => {
  let calls = 0;
  const c = createBiopacClient({
    ...options,
    fetch: async () => {
      calls++;
      throw Error();
    },
  });
  assert.equal(calls, 0);
  assert.equal(c.toggleAcquisition, undefined);
  assert.equal(c.loadTemplate, undefined);
  assert.equal(c.setOutputChannel, undefined);
  await c.close();
  assert.equal(calls, 0);
  await assert.rejects(c.getMPUnitType(), code("closed"));
});
test("explicit endpoints and budgets reject invalid configuration", () => {
  for (const url of [
    "file:///RPC2",
    "http://u:p@host/RPC2",
    "http://host/",
    "http://host/RPC2?a=1",
    "http://host/RPC2#x",
  ])
    assert.throws(() => createBiopacClient({ ...options, url }), code("input"));
  for (const o of [
    { timeoutMs: 0 },
    { maxBytes: Infinity },
    { maxDepth: 1 },
    { maxNodes: 0 },
    { dataIntervalMs: -1 },
    { allowMutations: 1 },
  ])
    assert.throws(
      () => createBiopacClient({ ...options, ...o }),
      code("input"),
    );
});
test("native scalar tags, source unknown fields, empty strings and newer model codes survive", async () => {
  const c = createBiopacClient(options);
  assert.equal((await c.getMPUnitType()).data, 200);
  assert.equal((await c.getDataConnectionHostname()).data, "");
  assert.equal((await c.getUDPBroadcastEnabled()).data, false);
  assert.equal((await c.getChannelScaling(channel)).data.vendor, "retained");
  assert.equal(
    (await c.getMostRecentSampleValueArray()).data[1].vendor,
    "retained",
  );
  await c.close();
});
test("native arguments are bounded, never coerced or retained as mutable byte views", () => {
  assert(
    encodeBiopacCall("changeDataConnectionHostname", ["a<&>'\""]).includes(
      "a&lt;&amp;&gt;&apos;&quot;",
    ),
  );
  assert(
    encodeBiopacCall("loadTemplate", [Buffer.from([0, 255, 1])]).includes(
      "AP8B",
    ),
  );
  for (const [m, a] of [
    ["getEnabledChannels", ["ppg"]],
    ["getMostRecentSampleValue", [{ type: "analog", index: -1 }]],
    ["changeUDPBroadcastEnabled", [1]],
    ["changeDataConnectionPort", [channel, 65536]],
    ["setOutputChannel", [channel, NaN]],
    ["changeDataConnectionHostname", ["\ud800"]],
    ["loadTemplate", [new Uint8Array()]],
  ])
    assert.throws(() => encodeBiopacCall(m, a));
  assert.throws(() => encodeBiopacCall("__proto__", []), code("input"));
  assert.throws(() => encodeBiopacCall("getMPUnitType", [1]), code("input"));
});
test("outbound finite doubles roundtrip decimal notation including subnormals and negative zero", () => {
  for (const v of [Number.MIN_VALUE, Number.MAX_VALUE, -1e-22, 1e22, -0]) {
    const s = encodeBiopacCall("setOutputChannel", [channel, v]);
    const n = /<double>([^<]+)<\/double>/.exec(s)[1];
    assert(!/[eE]/.test(n));
    assert(Object.is(Number(n), v));
  }
});
test("typed XML source tree preserves signed spellings, base64 bytes and date strings without timezone assumptions", async () => {
  const s = structure({
    a: scalar("i4", "+001"),
    b: scalar("double", "-0.0"),
    c: scalar("base64", "AP8B"),
    d: scalar("dateTime.iso8601", "20261026T10:00:00"),
    e: "<value>implicit&amp;text</value>",
  });
  const r = await decodeBiopacResponse(xml(s), "acq.test");
  assert.equal(r.value.members[0].value.lexical, "+001");
  assert(Object.is(r.value.members[1].value.value, -0));
  assert.deepEqual([...r.value.members[2].value.value], [0, 255, 1]);
  assert.equal(r.value.members[3].value.value, "20261026T10:00:00");
  assert.equal(r.value.members[4].value.value, "implicit&text");
});
test("XML rejects entities, duplicate members, coercion, malformed roots, nonfinite numbers and ambiguous responses", async () => {
  const invalid = [
    "<!DOCTYPE x [<!ENTITY x SYSTEM 'file:///secret'>]>" +
      xml(scalar("string", "x")),
    xml(scalar("boolean", "true")),
    xml(scalar("int", "2147483648")),
    xml(scalar("double", "NaN")),
    xml(scalar("double", "Infinity")),
    xml(scalar("base64", "AB==")),
    xml(scalar("base64", "AA=A")),
    xml(
      "<value><struct><member><name>x</name><value>1</value></member><member><name>x</name><value>2</value></member></struct></value>",
    ),
    "<methodResponse><params/><fault><value>1</value></fault></methodResponse>",
    xml("<value><string x='1'>x</string></value>"),
    xml("<value><nil/></value>"),
    xml(scalar("string", "x")) + xml(scalar("string", "x")),
  ];
  for (const s of invalid)
    await assert.rejects(decodeBiopacResponse(s, "acq.test"), code("format"));
});
test("response XML byte, tree, depth, abort and absolute deadline budgets apply", async () => {
  await assert.rejects(
    decodeBiopacResponse(xml(scalar("string", "x".repeat(200))), "acq.test", {
      maxBytes: 128,
    }),
    code("capacity"),
  );
  await assert.rejects(
    decodeBiopacResponse(xml(latest()), "acq.test", { maxNodes: 5 }),
    code("capacity"),
  );
  await assert.rejects(
    decodeBiopacResponse(xml(latest()), "acq.test", { maxDepth: 4 }),
  );
  await assert.rejects(
    decodeBiopacResponse(xml(latest()), "acq.test", {
      signal: AbortSignal.abort(),
    }),
    code("aborted"),
  );
  await assert.rejects(
    decodeBiopacResponse(xml(latest()), "acq.test", { deadline: 0 }),
    code("deadline"),
  );
});
test("logical faults retain native details privately and do not poison subsequent read calls", async () => {
  let n = 0;
  const c = createBiopacClient({
    ...options,
    fetch: async () =>
      new Response(++n === 1 ? fault() : xml(resultFor.getMPUnitType)),
  });
  await assert.rejects(
    c.getMPUnitType(),
    (e) =>
      e.code === "fault" &&
      e.detail.faultCode === 42 &&
      !e.message.includes("private"),
  );
  assert.equal(c.lastFailure.detail.faultString, "private graph name");
  assert(!c.closed);
  assert.equal((await c.getMPUnitType()).data, 200);
  assert.equal(c.stats().faults, 1);
  await c.close();
});
test("wrong native tags and duplicate native channel identities close the client without coercion", async () => {
  const duplicate = array([
    structure({
      channel: structure({
        type: scalar("string", "analog"),
        index: scalar("int", 0),
      }),
      value: scalar("double", 1),
    }),
    structure({
      channel: structure({
        index: scalar("int", 0),
        type: scalar("string", "analog"),
        extra: scalar("string", "x"),
      }),
      value: scalar("double", 2),
    }),
  ]);
  for (const [method, body] of [
    ["getMPUnitType", scalar("string", 200)],
    ["getMostRecentSampleValueArray", duplicate],
    ["getEnabledChannels", array([scalar("int", 0), scalar("int", 0)])],
  ]) {
    const c = createBiopacClient({
      ...options,
      fetch: async () => new Response(xml(body)),
    });
    await assert.rejects(c[method](...argumentsFor[method]), code("format"));
    assert(c.closed);
    assert(c.lastFailure.detail.raw.xml);
    await c.close();
  }
});
test("nonzero mutation acknowledgements remain native codes with no inferred success", async () => {
  const c = createBiopacClient({
    ...options,
    allowMutations: true,
    fetch: async () => new Response(xml(scalar("int", 7))),
  });
  assert.equal((await c.toggleAcquisition()).data, 7);
  assert(!c.closed);
  await c.close();
});
test("overlapping operations fail busy without queueing or extra fetches", async () => {
  let release,
    calls = 0;
  const c = createBiopacClient({
    ...options,
    fetch: async () => {
      calls++;
      return await new Promise((r) => (release = r));
    },
  });
  const first = c.getMPUnitType();
  await assert.rejects(c.getSamplingRate(), code("busy"));
  assert.equal(calls, 1);
  release(new Response(xml(resultFor.getMPUnitType)));
  await first;
  assert.equal(c.stats().pending, false);
  await c.close();
});
test("caller-driven data pacing adds no background reads", async () => {
  const times = [];
  const c = createBiopacClient({
    ...options,
    dataIntervalMs: 35,
    fetch: async (u, i) => {
      times.push(performance.now());
      return fixtureFetch(u, i);
    },
  });
  await c.getMostRecentSampleValueArray();
  await c.getMostRecentSampleValueArray();
  assert(times[1] - times[0] >= 30);
  await new Promise((r) => setTimeout(r, 45));
  assert.equal(times.length, 2);
  await c.close();
});
test("deadline bounds an uncooperative host and prevents all retry; forced close is reported", async () => {
  let calls = 0;
  const c = createBiopacClient({
    ...options,
    timeoutMs: 20,
    closeTimeoutMs: 10,
    fetch: () => {
      calls++;
      return new Promise(() => {});
    },
  });
  await assert.rejects(c.getMPUnitType(), code("deadline"));
  assert(c.closed);
  assert.deepEqual(await c.close(), { forced: true });
  await assert.rejects(c.getMPUnitType(), code("closed"));
  assert.equal(calls, 1);
});
test("mutating request abort, close and transport loss explicitly leave remote outcome unknown", async () => {
  for (const mode of ["abort", "close", "transport"]) {
    let dispatched;
    const start = new Promise((r) => (dispatched = r));
    const c = createBiopacClient({
      ...options,
      allowMutations: true,
      closeTimeoutMs: 10,
      fetch: async () => {
        dispatched();
        if (mode === "transport") throw Error("private endpoint");
        return new Promise(() => {});
      },
    });
    const abort = new AbortController();
    const call = c.toggleAcquisition({ signal: abort.signal });
    await start;
    if (mode === "abort") abort.abort();
    if (mode === "close") void c.close();
    await assert.rejects(
      call,
      (e) => e.detail?.outcome === "unknown" && !e.message.includes("private"),
    );
    assert(c.closed);
    await c.close();
  }
});
test("pre-aborted input and invalid calls do not dispatch or close a healthy client", async () => {
  const c = createBiopacClient(options);
  await assert.rejects(
    c.getMPUnitType({ signal: AbortSignal.abort() }),
    code("aborted"),
  );
  await assert.rejects(c.getEnabledChannels("x"), code("input"));
  assert.equal(c.stats().requests, 0);
  assert(!c.closed);
  await c.close();
});
test("HTTP rejection, byte caps, invalid UTF8 and streamed body loss close cleanly", async () => {
  const replies = [
    () => new Response("private", { status: 403 }),
    () => new Response("x", { headers: { "content-length": "99999999" } }),
    () => new Response(new Uint8Array([255])),
    () =>
      new Response(
        new ReadableStream({
          start(c) {
            c.error(Error("private"));
          },
        }),
      ),
  ];
  for (const reply of replies) {
    const c = createBiopacClient({ ...options, fetch: async () => reply() });
    await assert.rejects(
      c.getMPUnitType(),
      (e) =>
        ["http", "capacity", "format", "transport"].includes(e.code) &&
        !e.message.includes("private"),
    );
    assert(c.closed);
    await c.close();
  }
});
test("snapshot handle exposes only declared metrics and full raw response without fabricated clocks", async () => {
  const mapping = {
    ppg: [{ ...channel, label: "finger", unit: "source-unit" }],
    heartRate: [{ type: "calc", index: 2 }],
  };
  let calls = 0;
  const c = createBiopacClient({
    ...options,
    fetch: async (u, i) => {
      calls++;
      return fixtureFetch(u, i);
    },
  });
  const board = createHealthApi({
    board: biopacSnapshotDevice(mapping, { connect: () => c }),
  }).device("board");
  mapping.ppg[0].index = 9;
  await board.start({});
  assert.equal(calls, 0);
  const p = await board.getPpg();
  assert.equal(p.status, "ok");
  assert.equal(p.data.ppg.channels[0].value, -0.125);
  assert.equal(p.data.ppg.channels[0].label, "finger");
  assert.equal(p.data.ppg.clock, "not-provided");
  assert.equal(p.data.ppg.graphIdentity, "not-provided");
  assert.equal(p.raw.data.length, 2);
  assert(p.raw.raw.xml.includes("vendor"));
  assert(!board.capabilities().read.includes("eeg"));
  assert.strictEqual(board.api.connection(), c);
  const hr = await board.getHeartRate();
  assert.equal(hr.data.heartRate.channels[0].value, 62.5);
  assert.equal(calls, 2);
  await board.disconnect();
  assert(c.closed);
  assert.equal(calls, 2);
});
test("snapshot channel mapping rejects unsupported metrics, duplicates and missing selected data", async () => {
  for (const mapping of [
    {},
    { sleep: [channel] },
    { eeg: [] },
    { eeg: [channel, channel] },
    { eeg: [{ ...channel, unit: "\0" }] },
  ])
    assert.throws(
      () =>
        biopacSnapshotDevice(mapping, {
          connect: () => createBiopacClient(options),
        }),
      code("input"),
    );
  const c = createBiopacClient(options);
  const board = createHealthApi({
    b: biopacSnapshotDevice(
      { eeg: [{ type: "analog", index: 9 }] },
      { connect: () => c },
    ),
  }).device("b");
  await board.start({});
  assert.notEqual((await board.getEeg()).status, "ok");
  await board.disconnect();
  assert(c.closed);
});
test("same client cannot be borrowed by a second common handle or reused after disconnect", async () => {
  const c = createBiopacClient(options);
  const make = () =>
    createHealthApi({
      b: biopacSnapshotDevice({ ppg: [channel] }, { connect: () => c }),
    }).device("b");
  const a = make(),
    b = make();
  await a.start({});
  await assert.rejects(b.start({}));
  assert(!c.closed);
  assert.equal((await a.getPpg()).status, "ok");
  await a.disconnect();
  await assert.rejects(a.start({}));
});
