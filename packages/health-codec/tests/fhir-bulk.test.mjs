import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { Worker } from "node:worker_threads";
import { createFhirBulkClient, readFhirNdjson } from "../dist/clinical/bulk.js";
const base = "https://clinic.example/FHIR/R4/",
  statusBase = "https://clinic.example/FHIR/BulkRequest/",
  location = statusBase + "job-1",
  outputUrl = statusBase + "job-1/observations",
  encoder = new TextEncoder();
const observation = {
  resourceType: "Observation",
  id: "synthetic",
  status: "final",
  code: { text: "synthetic" },
  valueQuantity: { value: 71.25 },
  extension: [{ url: "https://example.org/native", valueString: "λ 🫀" }],
};
const line = JSON.stringify(observation) + "\n",
  bytes = encoder.encode(line),
  error = (code, status) => (e) =>
    e?.code === code && (status === undefined || e.status === status),
  json = (v, status = 200, headers = {}) =>
    new Response(JSON.stringify(v), {
      status,
      headers: { "content-type": "application/json", ...headers },
    }),
  empty = (status = 202, headers = {}) =>
    new Response(null, { status, headers });
async function* chunks(...items) {
  for (const item of items) yield item;
}
async function collect(source) {
  const out = [];
  for await (const row of source) out.push(row);
  return out;
}
function fixture(options = {}) {
  const { manifest: patch = {}, fetch: custom, ...rest } = options,
    calls = [];
  let requestUrl;
  const manifest = () => ({
    transactionTime: "2026-10-23T12:00:00Z",
    request: requestUrl,
    requiresAccessToken: true,
    output: [
      {
        type: "Observation",
        url: outputUrl,
        count: 1,
        nativeExtension: { key: true },
      },
    ],
    error: [],
    ...patch,
  });
  const client = createFhirBulkClient({
    baseUrl: base,
    getAccessToken: async () => "synthetic-token",
    allowedStatusBases: [statusBase],
    ...rest,
    fetch: async (url, init) => {
      calls.push({ url, init });
      if (custom) return custom(url, init, manifest);
      if (new URL(url).pathname.endsWith("/$export")) {
        requestUrl = url;
        return empty(202, { "content-location": location });
      }
      if (init.method === "DELETE") return empty(202);
      if (url === location) return json(manifest());
      return new Response(line, {
        headers: { "content-type": "application/fhir+ndjson" },
      });
    },
  });
  return {
    client,
    calls,
    manifest,
    start: () =>
      client.start({
        target: { kind: "group", id: "g1" },
        types: ["Observation"],
      }),
  };
}

test("standards kickoff is inert until requested, bounded, explicit and URL-encoded; original native acknowledgement survives", async () => {
  const calls = [];
  const client = createFhirBulkClient({
    baseUrl: base,
    getAccessToken: async () => "synthetic-token",
    fetch: async (url, init) => {
      calls.push({ url, init });
      return json(
        { resourceType: "OperationOutcome", issue: [], native: true },
        202,
        { "content-location": base + "jobs/1", "retry-after": "2" },
      );
    },
  });
  assert.equal(calls.length, 0);
  const job = await client.start({
    target: { kind: "group", id: "group.1" },
    types: ["Patient", "Observation"],
    since: "2026-10-01T00:00:00Z",
    elements: ["Patient.id", "status"],
    typeFilters: [
      {
        type: "Observation",
        query: { status: "final", date: ["ge2026-01-01", "lt2026-11-01"] },
      },
    ],
  });
  const url = new URL(calls[0].url);
  assert.equal(url.pathname, "/FHIR/R4/Group/group.1/$export");
  assert.equal(url.searchParams.get("_type"), "Patient,Observation");
  assert.equal(
    url.searchParams.get("_outputFormat"),
    "application/fhir+ndjson",
  );
  assert.equal(url.searchParams.get("_since"), "2026-10-01T00:00:00Z");
  assert.equal(
    url.searchParams.get("_typeFilter"),
    "Observation?status=final&date=ge2026-01-01&date=lt2026-11-01",
  );
  assert.equal(
    new Headers(calls[0].init.headers).get("prefer"),
    "respond-async",
  );
  assert.equal(job.kickoff.raw.native, true);
  assert.equal(job.kickoff.retryAfterMs, 2000);
  client.close();
});
test("Epic profile uses only Group kickoff and its documented parameters, with comma escaping at the correct encoding layer", async () => {
  const f = fixture({ profile: "epic-group" });
  for (const input of [
    { target: { kind: "system" } },
    { target: { kind: "patient" } },
    { target: { kind: "group", id: "g" }, since: "2026-01-01T00:00:00Z" },
    { target: { kind: "group", id: "g" }, elements: ["id"] },
  ])
    await assert.rejects(f.client.start(input));
  assert.equal(f.calls.length, 0);
  await f.client.start({
    target: { kind: "group", id: "g" },
    types: ["Observation"],
    includeAssociatedData: "LatestProvenanceResources",
    typeFilters: [
      { type: "Observation", query: { category: "laboratory,vital-signs" } },
    ],
  });
  const q = new URL(f.calls[0].url).searchParams;
  assert.equal(q.has("_outputFormat"), false);
  assert.equal(
    q.get("_typeFilter"),
    "Observation?category=laboratory\\,vital-signs",
  );
  assert.equal(q.get("includeAssociatedData"), "LatestProvenanceResources");
  for (const query of [
    { patient: "p" },
    { subject: "Patient/p" },
    { _count: 1 },
    { _include: "Observation:subject" },
    { "patient:identifier": "x" },
  ])
    await assert.rejects(
      f.client.start({
        target: { kind: "group", id: "g" },
        types: ["Observation"],
        typeFilters: [{ type: "Observation", query }],
      }),
      error("unsupported"),
    );
  f.client.close();
});
test("invalid targets/IDs/resource/filter/element/instant inputs fail before network and no fallback broadens a request", async () => {
  const f = fixture();
  for (const input of [
    {},
    { target: { kind: "group", id: "../x" } },
    { target: { kind: "group", id: "x/y" } },
    { target: { kind: "system" }, types: ["Observations"] },
    { target: { kind: "system" }, types: [] },
    { target: { kind: "system" }, types: ["Patient", "Patient"] },
    { target: { kind: "system" }, elements: ["valueQuantity.value"] },
    { target: { kind: "system" }, since: "today" },
    {
      target: { kind: "group", id: "x" },
      types: ["Patient"],
      typeFilters: [{ type: "Observation", query: { status: "final" } }],
    },
    {
      target: { kind: "system" },
      types: ["Observation"],
      typeFilters: [{ type: "Observation", query: {} }],
    },
  ])
    await assert.rejects(f.client.start(input));
  assert.equal(f.calls.length, 0);
  f.client.close();
});
test("system and patient-level exports require an explicit standards target", async () => {
  const f = fixture();
  await f.client.start({ target: { kind: "system" } });
  await f.client.start({ target: { kind: "patient" } });
  assert.equal(new URL(f.calls[0].url).pathname, "/FHIR/R4/$export");
  assert.equal(new URL(f.calls[1].url).pathname, "/FHIR/R4/Patient/$export");
  f.client.close();
});
test("status outside the R4 path needs a separately approved full prefix; redirects/traversal/credentials are rejected", async () => {
  const make = (contentLocation) =>
    createFhirBulkClient({
      baseUrl: base,
      getAccessToken: async () => "token",
      fetch: async () => empty(202, { "content-location": contentLocation }),
    });
  for (const url of [
    location,
    "https://evil.example/job",
    "https://clinic.example/FHIR/R4-other/job",
    "https://u:p@clinic.example/FHIR/R4/job",
    base + "jobs/%2f..%2foutside",
  ]) {
    const c = make(url);
    await assert.rejects(
      c.start({ target: { kind: "system" } }),
      error("origin"),
    );
    c.close();
  }
  const f = fixture();
  const job = await f.start();
  assert.equal(job.statusUrl, location);
  f.client.close();
});
test("native manifest, unknown fields, file metadata and output/deleted/error categories remain separate", async () => {
  const f = fixture({
      manifest: {
        deleted: [{ type: "Bundle", url: statusBase + "deletions" }],
        error: [{ type: "OperationOutcome", url: statusBase + "errors" }],
        extension: { native: { value: true } },
      },
    }),
    job = await f.start(),
    result = await job.status();
  assert.equal(result.status, "complete");
  assert.equal(result.data, result.raw);
  assert.equal(result.raw.extension.native.value, true);
  assert.equal(result.files.output[0].native.nativeExtension.key, true);
  assert.equal(result.files.deleted[0].type, "Bundle");
  assert.equal(result.files.error[0].type, "OperationOutcome");
  assert.ok(Object.isFrozen(result.files.output));
  f.client.close();
});
test("signed downloads omit bearer tokens even on the clinical origin and ignore mutations of the native manifest", async () => {
  let tokens = 0;
  const f = fixture({
      manifest: { requiresAccessToken: false },
      getAccessToken: async () => {
        tokens++;
        return "synthetic-token";
      },
    }),
    job = await f.start(),
    result = await job.status();
  result.raw.requiresAccessToken = true;
  result.raw.output[0].url = "https://evil.example/replaced";
  const rows = await collect(job.read(result.files.output[0]));
  assert.equal(rows[0].data.id, "synthetic");
  assert.equal(tokens, 2);
  assert.equal(
    new Headers(f.calls.at(-1).init.headers).has("authorization"),
    false,
  );
  assert.equal(f.calls.at(-1).url, outputUrl);
  f.client.close();
});
test("external file access approval never implicitly permits sending the EHR token", async () => {
  const external = "https://files.example/exports/data?sig=synthetic";
  const f = fixture({
      allowedFileBases: ["https://files.example/exports/"],
      manifest: { output: [{ type: "Observation", url: external }] },
    }),
    job = await f.start();
  await assert.rejects(job.status(), error("origin"));
  assert.equal(f.calls.length, 2);
  f.client.close();
  const signed = fixture({
      allowedFileBases: ["https://files.example/exports/"],
      manifest: {
        requiresAccessToken: false,
        output: [{ type: "Observation", url: external }],
      },
    }),
    sj = await signed.start(),
    sm = await sj.status();
  await collect(sj.read(sm.files.output[0]));
  assert.equal(
    new Headers(signed.calls.at(-1).init.headers).has("authorization"),
    false,
  );
  signed.client.close();
  const approved = fixture({
      allowedFileBases: ["https://files.example/exports/"],
      allowedBearerFileBases: ["https://files.example/exports/"],
      manifest: { output: [{ type: "Observation", url: external }] },
    }),
    aj = await approved.start(),
    am = await aj.status();
  await collect(aj.read(am.files.output[0]));
  assert.equal(
    new Headers(approved.calls.at(-1).init.headers).get("authorization"),
    "Bearer synthetic-token",
  );
  approved.client.close();
});
test("foreign/copied file handles and resource type override never trigger a request", async () => {
  const f = fixture(),
    a = await f.start(),
    b = await f.start(),
    r = await a.status(),
    file = r.files.output[0],
    before = f.calls.length;
  await assert.rejects(collect(b.read(file)), error("state"));
  await assert.rejects(collect(a.read({ ...file })), error("state"));
  await assert.rejects(
    collect(a.read(file, { resourceType: "Patient" })),
    error("input"),
  );
  assert.equal(f.calls.length, before);
  f.client.close();
});
test("manifest required shapes, resource names, count/category and file budgets are validated", async () => {
  for (const patch of [
    { transactionTime: "today" },
    { requiresAccessToken: "true" },
    { request: "https://evil.example/$export" },
    { request: base + "Group/another/$export" },
    { output: null },
    { error: null },
    { output: [{ type: "Imaginary", url: outputUrl }] },
    { output: [{ type: "Patient", url: outputUrl, count: -1 }] },
    { error: [{ type: "Patient", url: outputUrl }] },
    { deleted: [{ type: "Patient", url: outputUrl }] },
  ]) {
    const f = fixture({ manifest: patch }),
      j = await f.start();
    await assert.rejects(j.status());
    f.client.close();
  }
  const f = fixture({
      maxFiles: 1,
      manifest: {
        error: [{ type: "OperationOutcome", url: statusBase + "errors" }],
      },
    }),
    j = await f.start();
  await assert.rejects(j.status(), error("capacity"));
  f.client.close();
});
test("trusted resume is scoped to this service and does not create a new remote export", async () => {
  const f = fixture(),
    j = await f.start(),
    saved = { statusUrl: j.statusUrl, requestUrl: j.requestUrl },
    c = f.calls.length,
    resumed = f.client.resume(saved);
  assert.equal(f.calls.length, c);
  assert.equal(resumed.kickoff, null);
  assert.equal((await resumed.status()).status, "complete");
  for (const record of [
    { ...saved, statusUrl: "https://evil.example/job" },
    { ...saved, requestUrl: "https://evil.example/FHIR/R4/$export" },
    { ...saved, requestUrl: base + "Patient/p1" },
  ])
    assert.throws(() => f.client.resume(record));
  f.client.close();
});
test("pending and 429 responses preserve native outcome/progress and Retry-After without restarting a job", async () => {
  let step = 0;
  const outcome = {
      resourceType: "OperationOutcome",
      issue: [
        {
          severity: "warning",
          code: "throttled",
          diagnostics: "synthetic-only",
        },
      ],
    },
    f = fixture({
      fetch: async (url) => {
        if (
          url.endsWith(
            "/$export?_type=Observation&_outputFormat=application%2Ffhir%2Bndjson",
          )
        )
          return empty(202, { "content-location": location });
        if (step++ === 0)
          return empty(202, {
            "x-progress": "native progress",
            "retry-after": "120",
          });
        return json(outcome, 429, {
          "retry-after": new Date(Date.now() + 60000).toUTCString(),
        });
      },
    }),
    j = await f.start();
  const pending = await j.status();
  assert.equal(pending.status, "pending");
  assert.equal(pending.progress, "native progress");
  assert.equal(pending.retryAfterMs, 120000);
  const rate = await j.status();
  assert.equal(rate.status, "rate-limited");
  assert.ok(rate.retryAfterMs > 58000 && rate.retryAfterMs <= 60000);
  assert.equal(rate.raw.issue[0].diagnostics, "synthetic-only");
  assert.equal(f.calls.length, 3);
  f.client.close();
});
test("wait applies bounded backoff, respects request limits, and does not sleep after its final allowed poll", async () => {
  let polls = 0;
  const f = fixture({
      fetch: async (url) => {
        if (url.includes("$export"))
          return empty(202, { "content-location": location });
        polls++;
        return empty(202, { "retry-after": "0" });
      },
    }),
    j = await f.start(),
    start = performance.now();
  await assert.rejects(
    j.wait({ minPollMs: 100, maxPollMs: 100, maxPolls: 2, maxWaitMs: 1000 }),
    error("capacity"),
  );
  assert.equal(polls, 2);
  assert.ok(performance.now() - start < 700);
  f.client.close();
});
test("a Retry-After longer than the remaining wait budget fails without an early extra poll", async () => {
  let polls = 0;
  const f = fixture({
      fetch: async (url) => {
        if (url.includes("$export"))
          return empty(202, {
            "content-location": location,
            "retry-after": "120",
          });
        polls++;
        return empty(202);
      },
    }),
    j = await f.start();
  await assert.rejects(
    j.wait({ minPollMs: 100, maxWaitMs: 200 }),
    error("deadline"),
  );
  assert.equal(polls, 0);
  f.client.close();
});
test("wait can complete after a rate-limited response, preserving partial-success error files", async () => {
  let polls = 0;
  const f = fixture({
    fetch: async (url, init, manifest) => {
      if (url.includes("$export"))
        return empty(202, { "content-location": location });
      if (polls++ === 0)
        return json({ resourceType: "OperationOutcome", issue: [] }, 429, {
          "retry-after": "0",
        });
      return json({
        ...manifest(),
        request: base + "Group/g1/$export",
        error: [{ type: "OperationOutcome", url: statusBase + "errors" }],
      });
    },
  });
  const j = await f.start(),
    result = await j.wait({
      minPollMs: 100,
      maxPollMs: 100,
      maxPolls: 2,
      maxWaitMs: 1000,
    });
  assert.equal(result.status, "complete");
  assert.equal(result.files.error.length, 1);
  assert.equal(f.calls.length, 3);
  f.client.close();
});
test("abort and client close interrupt sleeping wait without a status request or remote delete", async () => {
  const f = fixture(),
    j = await f.start(),
    abort = new AbortController(),
    waiting = j.wait({ signal: abort.signal, minPollMs: 1000 });
  abort.abort();
  await assert.rejects(waiting, error("aborted"));
  const waiting2 = j.wait({ minPollMs: 1000 });
  f.client.close();
  await assert.rejects(waiting2, error("closed"));
  assert.equal(f.calls.length, 1);
});
test("explicit delete preserves acknowledgement and prevents later local work; local close sends no DELETE", async () => {
  const f = fixture(),
    j = await f.start();
  const r = await j.delete();
  assert.equal(r.status, 202);
  assert.equal(f.calls.at(-1).init.method, "DELETE");
  await assert.rejects(j.status(), error("closed"));
  const second = await f.start(),
    before = f.calls.length;
  second.close();
  await assert.rejects(second.status(), error("closed"));
  assert.equal(f.calls.length, before);
  f.client.close();
});
test("HTTP errors retain typed outcome/status but omit URL, token and clinical diagnostics from error messages", async () => {
  let calls = 0;
  const c = createFhirBulkClient({
    baseUrl: base,
    getAccessToken: async () => "synthetic-sensitive-token",
    fetch: async () => {
      calls++;
      return json(
        {
          resourceType: "OperationOutcome",
          issue: [{ diagnostics: "synthetic-private-detail" }],
        },
        429,
        { "retry-after": "3" },
      );
    },
  });
  await assert.rejects(c.start({ target: { kind: "system" } }), (e) => {
    assert.equal(e.status, 429);
    assert.equal(e.retryAfterMs, 3000);
    assert.equal(e.outcome.issue[0].diagnostics, "synthetic-private-detail");
    assert.ok(!/clinic|sensitive|private/.test(e.message));
    return true;
  });
  assert.equal(calls, 1);
  c.close();
});
test("NDJSON retains exact decimals, extensions, UTF-8 and LF/CRLF at every byte split", async () => {
  const text = JSON.stringify(observation).replace("71.25", "071.25"); // leading zero invalid JSON must fail, never coerced
  await assert.rejects(
    collect(readFhirNdjson(chunks(encoder.encode(text + "\n")))),
    error("protocol"),
  );
  const valid =
      JSON.stringify(observation).replace("71.25", "71.2500") +
      "\r\n" +
      JSON.stringify({ resourceType: "Patient", id: "p" }) +
      "\n",
    wire = encoder.encode(valid);
  for (let split = 0; split <= wire.length; split++) {
    const rows = await collect(
      readFhirNdjson(chunks(wire.subarray(0, split), wire.subarray(split))),
    );
    assert.equal(rows.length, 2);
    assert.equal(rows[0].raw, rows[0].data);
    assert.ok(rows[0].rawText.includes("71.2500"));
    assert.equal(rows[0].lineEnding, "\r\n");
    assert.equal(rows[1].lineNumber, 2);
    assert.deepEqual(
      Buffer.concat(rows.map((x) => x.rawBytes)),
      Buffer.from(wire),
    );
    assert.equal(rows[0].data.extension[0].valueString, "λ 🫀");
  }
});
test("NDJSON rejects blank lines, BOM, invalid UTF-8, wrong resource envelopes and unapproved final truncation", async () => {
  for (const bytes of [
    encoder.encode("\n"),
    encoder.encode("\ufeff" + line),
    new Uint8Array([255, 10]),
    encoder.encode("{}\n"),
    encoder.encode('{"resourceType":"Unknown"}\n'),
    encoder.encode('{\r"resourceType":"Patient"}\n'),
    encoder.encode(line.trimEnd()),
  ])
    await assert.rejects(
      collect(readFhirNdjson(chunks(bytes))),
      error("protocol"),
    );
  const rows = await collect(
    readFhirNdjson(chunks(encoder.encode(line.trimEnd())), {
      requireFinalNewline: false,
    }),
  );
  assert.equal(rows[0].lineEnding, "");
  await assert.rejects(
    collect(readFhirNdjson(chunks(bytes), { resourceType: "Patient" })),
    error("protocol"),
  );
});
test("NDJSON byte, record, chunk, depth and node limits fail explicitly and close the input iterator", async () => {
  for (const [wire, options] of [
    [bytes, { maxLineBytes: 16 }],
    [bytes, { maxBytes: 16 }],
    [bytes, { maxChunkBytes: 16 }],
    [encoder.encode(line + line), { maxRecords: 1 }],
    [
      encoder.encode(
        JSON.stringify({
          resourceType: "Patient",
          x: Array(100001).fill(null),
        }) + "\n",
      ),
      {},
    ],
    [
      encoder.encode(
        '{"resourceType":"Patient","x":' +
          "[".repeat(70) +
          "0" +
          "]".repeat(70) +
          "}\n",
      ),
      {},
    ],
  ]) {
    let closed = false;
    const source = (async function* () {
      try {
        yield wire;
      } finally {
        closed = true;
      }
    })();
    await assert.rejects(
      collect(readFhirNdjson(source, options)),
      error("capacity"),
    );
    assert.equal(closed, true);
  }
  let emptyClosed = false;
  const empty = (async function* () {
    try {
      while (true) yield new Uint8Array();
    } finally {
      emptyClosed = true;
    }
  })();
  await assert.rejects(collect(readFhirNdjson(empty)), error("capacity"));
  assert.equal(emptyClosed, true);
});
test("breaking the record iterator closes its source and owned row bytes never alias Node Buffer slabs", async () => {
  let reads = 0,
    closed = false;
  const slab = Buffer.alloc(bytes.length + 32, 77);
  slab.set(bytes, 16);
  const view = slab.subarray(16, 16 + bytes.length),
    source = (async function* () {
      try {
        reads++;
        yield view;
        reads++;
        yield bytes;
      } finally {
        closed = true;
      }
    })();
  for await (const row of readFhirNdjson(source)) {
    view.fill(0);
    assert.deepEqual(row.rawBytes, bytes);
    break;
  }
  assert.equal(reads, 1);
  assert.equal(closed, true);
});
test("file reads reject mismatched resources, non-NDJSON media and oversized responses; deletion bundles stay native and validated", async () => {
  for (const response of [
    () =>
      new Response('{"resourceType":"Patient"}\n', {
        headers: { "content-type": "application/fhir+ndjson" },
      }),
    () => new Response(line, { headers: { "content-type": "text/plain" } }),
    () =>
      new Response(line, {
        headers: {
          "content-type": "application/fhir+ndjson",
          "content-length": "999999999",
        },
      }),
  ]) {
    const f = fixture({
        fetch: async (url, init, manifest) =>
          url.includes("$export")
            ? empty(202, { "content-location": location })
            : url === location
              ? json({ ...manifest(), request: base + "Group/g1/$export" })
              : response(),
      }),
      j = await f.start(),
      r = await j.status();
    await assert.rejects(collect(j.read(r.files.output[0])));
    f.client.close();
  }
  const deletion = {
    resourceType: "Bundle",
    type: "transaction",
    entry: [{ request: { method: "DELETE", url: "Patient/synthetic" } }],
  };
  const f = fixture({
      manifest: { output: [], deleted: [{ type: "Bundle", url: outputUrl }] },
      fetch: async (url, init, manifest) =>
        url.includes("$export")
          ? empty(202, { "content-location": location })
          : url === location
            ? json({ ...manifest(), request: base + "Group/g1/$export" })
            : new Response(JSON.stringify(deletion) + "\n", {
                headers: { "content-type": "application/fhir+ndjson" },
              }),
    }),
    j = await f.start(),
    r = await j.status(),
    rows = await collect(j.read(r.files.deleted[0]));
  assert.equal(rows[0].data.entry[0].request.url, "Patient/synthetic");
  f.client.close();
});
test("stream consumer pauses do not consume a network inactivity deadline; break and close cancel owned response bodies", async () => {
  let canceled = 0;
  const f = fixture({
      timeoutMs: 100,
      fetch: async (url, init, manifest) =>
        url.includes("$export")
          ? empty(202, { "content-location": location })
          : url === location
            ? json({ ...manifest(), request: base + "Group/g1/$export" })
            : new Response(
                new ReadableStream({
                  start(c) {
                    c.enqueue(encoder.encode(line + line));
                  },
                  cancel() {
                    canceled++;
                  },
                }),
                { headers: { "content-type": "application/fhir+ndjson" } },
              ),
    }),
    j = await f.start(),
    r = await j.status(),
    iterator = j.read(r.files.output[0]);
  assert.equal((await iterator.next()).done, false);
  await new Promise((resolve) => setTimeout(resolve, 150));
  assert.equal((await iterator.next()).done, false);
  await iterator.return();
  assert.equal(canceled, 1);
  const second = j.read(r.files.output[0]);
  await second.next();
  f.client.close();
  assert.equal(canceled, 2);
  await assert.rejects(second.next(), error("closed"));
  await second.return();
});
test("token/fetch/body deadlines and active-operation capacity are bounded; late fetch responses are canceled", async () => {
  const c = createFhirBulkClient({
      baseUrl: base,
      timeoutMs: 100,
      maxConcurrentRequests: 1,
      getAccessToken: () => new Promise(() => {}),
      fetch: async () => {
        throw new Error("must not fetch");
      },
    }),
    pending = c.start({ target: { kind: "system" } });
  await assert.rejects(
    c.start({ target: { kind: "system" } }),
    error("capacity"),
  );
  await assert.rejects(pending, error("deadline"));
  c.close();
  let resolve,
    canceled = false;
  const late = createFhirBulkClient({
      baseUrl: base,
      timeoutMs: 100,
      getAccessToken: async () => "token",
      fetch: () => new Promise((r) => (resolve = r)),
    }),
    request = late.start({ target: { kind: "system" } });
  await assert.rejects(request, error("deadline"));
  resolve(
    new Response(
      new ReadableStream({
        cancel() {
          canceled = true;
        },
      }),
    ),
  );
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(canceled, true);
  late.close();
  const body = createFhirBulkClient({
    baseUrl: base,
    timeoutMs: 100,
    getAccessToken: async () => "token",
    fetch: async () =>
      new Response(new ReadableStream({}), {
        status: 202,
        headers: { "content-location": base + "jobs/1" },
      }),
  });
  await assert.rejects(
    body.start({ target: { kind: "system" } }),
    error("deadline"),
  );
  body.close();
});
test("actual loopback HTTP exercises kickoff, manifest, authenticated streaming and explicit cleanup", async () => {
  let origin, requestUrl;
  const seen = [];
  const server = createServer((req, res) => {
    seen.push({
      url: req.url,
      method: req.method,
      token: req.headers.authorization,
    });
    if (req.url.startsWith("/fhir/Group/g/$export")) {
      requestUrl = origin + req.url;
      res.writeHead(202, {
        "content-location": origin + "/fhir/jobs/j",
        "retry-after": "0",
      });
      res.end();
    } else if (req.method === "DELETE") {
      res.writeHead(202);
      res.end();
    } else if (req.url === "/fhir/jobs/j") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          transactionTime: "2026-10-23T00:00:00Z",
          request: requestUrl,
          requiresAccessToken: true,
          output: [{ type: "Observation", url: origin + "/fhir/data" }],
          error: [],
        }),
      );
    } else {
      res.writeHead(200, { "content-type": "application/fhir+ndjson" });
      res.write(bytes.subarray(0, 13));
      res.end(bytes.subarray(13));
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  origin = "http://127.0.0.1:" + server.address().port;
  const c = createFhirBulkClient({
    baseUrl: origin + "/fhir/",
    allowHttpLoopback: true,
    getAccessToken: async () => "synthetic-token",
  });
  try {
    const job = await c.start({
        target: { kind: "group", id: "g" },
        types: ["Observation"],
      }),
      r = await job.status();
    assert.equal(
      (await collect(job.read(r.files.output[0])))[0].data.id,
      "synthetic",
    );
    await job.delete();
    assert.equal(seen.length, 4);
    assert.ok(seen.every((r) => r.token === "Bearer synthetic-token"));
    assert.equal(seen.at(-1).method, "DELETE");
  } finally {
    c.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
test("actual Node worker decodes transferred NDJSON without native SDK or clinical side effects", async () => {
  const worker = new Worker(
    new URL("./fixtures/fhir-bulk-worker.mjs", import.meta.url),
    { type: "module" },
  );
  try {
    const owned = new Uint8Array(bytes),
      result = new Promise((resolve, reject) => {
        worker.once("message", resolve);
        worker.once("error", reject);
      });
    worker.postMessage(owned, [owned.buffer]);
    const rows = await result;
    assert.equal(owned.byteLength, 0);
    assert.equal(rows[0].data.id, "synthetic");
    assert.deepEqual(rows[0].rawBytes, bytes);
  } finally {
    await worker.terminate();
  }
});
test("native search predicates remain available while result controls and Epic patient targeting are rejected", async () => {
  const f = fixture({ profile: "epic-group" });
  await f.client.start({
    target: { kind: "group", id: "g" },
    types: ["Observation"],
    typeFilters: [
      {
        type: "Observation",
        query: { _lastUpdated: "ge2026-01-01", status: "final" },
      },
    ],
  });
  assert.ok(
    new URL(f.calls[0].url).searchParams
      .get("_typeFilter")
      .includes("_lastUpdated="),
  );
  const before = f.calls.length;
  for (const query of [
    { _id: "x" },
    { "patient.identifier": "x" },
    { "subject.name": "x" },
    { "_revInclude:iterate": "Observation:subject" },
  ])
    await assert.rejects(
      f.client.start({
        target: { kind: "group", id: "g" },
        types: ["Observation"],
        typeFilters: [{ type: "Observation", query }],
      }),
      error("unsupported"),
    );
  assert.equal(f.calls.length, before);
  f.client.close();
});
test("invalid Retry-After never causes an immediate retry, and infrastructure 429 text remains bounded/native", async () => {
  for (const value of ["-1", "1.5", "soon", "999999999999999999999"]) {
    const c = createFhirBulkClient({
      baseUrl: base,
      getAccessToken: async () => "token",
      fetch: async () =>
        empty(202, {
          "content-location": base + "jobs/1",
          "retry-after": value,
        }),
    });
    await assert.rejects(
      c.start({ target: { kind: "system" } }),
      error("protocol"),
    );
    c.close();
  }
  const f = fixture({
      fetch: async (url) =>
        url.includes("$export")
          ? empty(202, { "content-location": location })
          : new Response("synthetic proxy throttle", {
              status: 429,
              headers: { "content-type": "text/plain", "retry-after": "60" },
            }),
    }),
    j = await f.start(),
    r = await j.status();
  assert.equal(r.status, "rate-limited");
  assert.equal(r.raw, null);
  assert.equal(r.rawText, "synthetic proxy throttle");
  assert.equal(r.retryAfterMs, 60000);
  f.client.close();
});
test("stream network stalls time out, release concurrency credit and preserve records already yielded", async () => {
  let canceled = false;
  const f = fixture({
      timeoutMs: 100,
      maxConcurrentRequests: 1,
      fetch: async (url, init, manifest) =>
        url.includes("$export")
          ? empty(202, { "content-location": location })
          : url === location
            ? json({ ...manifest(), request: base + "Group/g1/$export" })
            : new Response(
                new ReadableStream({
                  start(c) {
                    c.enqueue(bytes);
                  },
                  cancel() {
                    canceled = true;
                  },
                }),
                { headers: { "content-type": "application/fhir+ndjson" } },
              ),
    }),
    j = await f.start(),
    r = await j.status(),
    iterator = j.read(r.files.output[0]);
  assert.equal((await iterator.next()).value.data.id, "synthetic");
  await assert.rejects(j.status(), error("capacity"));
  await assert.rejects(iterator.next(), error("deadline"));
  assert.equal(canceled, true);
  assert.equal((await j.status()).status, "complete");
  f.client.close();
});
test("HTTP redirects, non-JSON success and oversized manifests fail without following a location", async () => {
  for (const response of [
    () => empty(302, { location: "https://evil.example/" }),
    () => new Response("{}", { headers: { "content-type": "text/plain" } }),
    () =>
      new Response("{}", {
        headers: {
          "content-type": "application/json",
          "content-length": "9000000",
        },
      }),
  ]) {
    let calls = 0;
    const c = createFhirBulkClient({
      baseUrl: base,
      getAccessToken: async () => "synthetic-token",
      fetch: async (url, init) => {
        calls++;
        assert.equal(init.redirect, "error");
        assert.equal(init.credentials, "omit");
        assert.equal(init.referrerPolicy, "no-referrer");
        return response();
      },
    });
    await assert.rejects(c.start({ target: { kind: "system" } }));
    assert.equal(calls, 1);
    c.close();
  }
});
test("malformed deletion entries do not escape as untyped runtime exceptions or cause native DELETE actions", async () => {
  for (const entry of [
    [null],
    [{ request: { method: "GET", url: "Patient/synthetic" } }],
    [{ request: { method: "DELETE" } }],
  ]) {
    const f = fixture({
        fetch: async (url, init, manifest) =>
          url.includes("$export")
            ? empty(202, { "content-location": location })
            : url === location
              ? json({
                  ...manifest(),
                  request: base + "Group/g1/$export",
                  output: [],
                  deleted: [{ type: "Bundle", url: outputUrl }],
                })
              : new Response(
                  JSON.stringify({
                    resourceType: "Bundle",
                    type: "transaction",
                    entry,
                  }) + "\n",
                  { headers: { "content-type": "application/fhir+ndjson" } },
                ),
      }),
      j = await f.start(),
      r = await j.status();
    await assert.rejects(
      collect(j.read(r.files.deleted[0])),
      error("protocol"),
    );
    assert.ok(f.calls.every((c) => c.init.method === "GET"));
    f.client.close();
  }
});
test("one job owns one polling wait at a time and cancellation releases that ownership", async () => {
  const f = fixture(),
    j = await f.start(),
    abort = new AbortController(),
    first = j.wait({ signal: abort.signal, minPollMs: 1000 });
  await assert.rejects(j.wait({ minPollMs: 100 }), error("state"));
  abort.abort();
  await assert.rejects(first, error("aborted"));
  assert.equal(
    (await j.wait({ minPollMs: 100, maxPolls: 1, maxWaitMs: 1000 })).status,
    "complete",
  );
  assert.equal(f.calls.length, 2);
  f.client.close();
});
test("a wait remembers the Retry-After from a preceding explicit status request", async () => {
  const f = fixture({
      fetch: async (url) =>
        url.includes("$export")
          ? empty(202, { "content-location": location })
          : empty(202, { "retry-after": "120" }),
    }),
    j = await f.start();
  await j.status();
  await assert.rejects(
    j.wait({ minPollMs: 100, maxWaitMs: 200 }),
    error("deadline"),
  );
  assert.equal(f.calls.length, 2);
  f.client.close();
});
