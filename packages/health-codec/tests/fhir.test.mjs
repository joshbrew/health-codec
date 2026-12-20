import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import {
  createFhirClient,
  fhirDevice,
  fhirResourceTypes,
  FhirError,
} from "../dist/clinical/fhir.js";
import { createEpicFhirClient } from "../dist/clinical/epic.js";
import { createHealthApi } from "../dist/api/index.js";
const base = "https://clinic.example/site/FHIR/R4",
  observation = {
    resourceType: "Observation",
    id: "o1",
    status: "final",
    code: { coding: [{ system: "http://loinc.org", code: "8867-4" }] },
    subject: { reference: "Patient/p1" },
    valueQuantity: {
      value: 71,
      unit: "/min",
      system: "http://unitsofmeasure.org",
      code: "/min",
    },
    extension: [
      { url: "https://example.org/custom", valueString: "native-extension" },
    ],
  },
  capability = { resourceType: "CapabilityStatement", fhirVersion: "4.0.1" };
const json = (data, status = 200, headers = {}) =>
    new Response(typeof data === "string" ? data : JSON.stringify(data), {
      status,
      headers: { "content-type": "application/fhir+json", ...headers },
    }),
  bundle = (resources = [], links = []) => ({
    resourceType: "Bundle",
    type: "searchset",
    entry: resources.map((resource) => ({
      resource,
      search: { mode: "match" },
    })),
    link: links,
  });
function mock(handler, options = {}) {
  const calls = [];
  const client = createFhirClient({
    baseUrl: base,
    ...options,
    fetch: async (url, init) => {
      calls.push({ url: new URL(url), init });
      return handler(new URL(url), init, calls.length);
    },
  });
  return { client, calls };
}
test("all146 resource names have typed native read paths and no discovery/network runs at construction", async () => {
  const m = mock((url) =>
    json({ resourceType: url.pathname.split("/").at(-2), id: "x" }),
  );
  assert.equal(m.calls.length, 0);
  assert.equal(fhirResourceTypes.length, 146);
  for (const type of fhirResourceTypes) {
    const r = await m.client.read(type, "x");
    assert.equal(r.data.resourceType, type);
    assert.strictEqual(r.data, r.raw);
  }
  assert.equal(m.calls.length, 146);
  assert.throws(() => m.client.read("Observations", "x"));
});
test("resources retain extensions, primitive extensions, SampledData, components, native units and exact decimal JSON text", async () => {
  const text =
    '{"resourceType":"Observation","id":"o","status":"final","code":{},"valueQuantity":{"value":0.123456789012345678901,"unit":"native"},"component":[{"code":{},"valueSampledData":{"origin":{"value":0},"period":4,"dimensions":2,"data":"1 E L U 5 6"}}],"_status":{"extension":[{"url":"urn:test","valueString":"native"}]}}';
  const m = mock(() => json(text));
  const r = await m.client.read("Observation", "o");
  assert.equal(r.rawText, text);
  assert.match(r.rawText, /0\.123456789012345678901/);
  assert.equal(r.data.component[0].valueSampledData.data, "1 E L U 5 6");
  assert.equal(r.data._status.extension[0].valueString, "native");
});
test("read/version/history paths and native response metadata preserve FHIR instance semantics", async () => {
  const m = mock((url) =>
    url.pathname.endsWith("/_history")
      ? json({
          resourceType: "Bundle",
          type: "history",
          entry: [{ response: { status: "204", etag: 'W/"3"' } }],
        })
      : json({ resourceType: "Patient", id: "p1" }, 200, {
          etag: 'W/"2"',
          "last-modified": "Wed, 21 Oct 2026 07:28:00 GMT",
        }),
  );
  const read = await m.client.vread("Patient", "p1", "v2");
  assert.equal(m.calls[0].url.pathname, "/site/FHIR/R4/Patient/p1/_history/v2");
  assert.equal(read.etag, 'W/"2"');
  assert.match(read.lastModified, /2026/);
  const h = await m.client.history("Patient", "p1", { _count: 5 });
  assert.equal(h.data.entry[0].response.status, "204");
});
test("service path/ID/query validation rejects traversal, malformed schemes, credentials, fragments and unbounded query input", async () => {
  for (const url of [
    "http://ehr.example/fhir",
    "https://user:secret@ehr.example/fhir",
    "https://ehr.example/fhir#x",
    "https://ehr.example/fhir?x=y",
  ])
    assert.throws(() => createFhirClient({ baseUrl: url }));
  const m = mock(() => json({}));
  for (const id of [".", "..", "a/b", "%2f", "p?x", "a".repeat(65)])
    assert.throws(() => m.client.read("Patient", id));
  for (const query of [
    { code: NaN },
    { code: "x".repeat(4097) },
    { code: Array(65).fill("x") },
    { "bad?key": "x" },
  ])
    await assert.rejects(m.client.search("Observation", query));
});
test("GET query repeats/comparators are retained and bearer requests omit cookies, redirects, referrers and caching", async () => {
  const m = mock(() => json(bundle([observation])), {
    getAccessToken: async () => "synthetic-token",
  });
  await m.client.search("Observation", {
    patient: "p1",
    date: ["ge2026-01-01", "lt2026-02-01"],
    _count: 10,
  });
  const c = m.calls[0];
  assert.deepEqual(c.url.searchParams.getAll("date"), [
    "ge2026-01-01",
    "lt2026-02-01",
  ]);
  assert.equal(c.init.headers.get("authorization"), "Bearer synthetic-token");
  assert.equal(c.init.credentials, "omit");
  assert.equal(c.init.redirect, "error");
  assert.equal(c.init.cache, "no-store");
  assert.equal(c.init.referrerPolicy, "no-referrer");
});
test("search returns matches separately without dropping included resources or OperationOutcome entries", async () => {
  const raw = bundle([observation]);
  raw.entry.push(
    {
      resource: { resourceType: "Device", id: "d" },
      search: { mode: "include" },
    },
    {
      resource: {
        resourceType: "OperationOutcome",
        issue: [{ severity: "warning", code: "informational" }],
      },
      search: { mode: "outcome" },
    },
  );
  const m = mock(() => json(raw)),
    r = await m.client.search("Observation");
  assert.equal(r.matches.length, 1);
  assert.equal(r.data.entry.length, 3);
  assert.equal(r.raw.entry[1].resource.resourceType, "Device");
});
test("pagination keeps opaque server query tokens within the tenant service and preserves resource matching", async () => {
  const m = mock((_u, _i, n) =>
    json(
      n === 1
        ? bundle(
            [observation],
            [
              {
                relation: "next",
                url: base + "/Observation?_getpages=opaque-token&patient=p1",
              },
            ],
          )
        : bundle([{ ...observation, id: "o2" }]),
    ),
  );
  const pages = [];
  for await (const page of m.client.searchPages("Observation", {
    patient: "p1",
  }))
    pages.push(page);
  assert.equal(pages.length, 2);
  assert.equal(m.calls[1].url.searchParams.get("_getpages"), "opaque-token");
});
test("search pagination can use the exact service root without its trailing slash", async () => {
  const link = base + "?_getpages=opaque-token&_getpagesoffset=1";
  const m = mock((_url, _init, n) => json(n === 1
    ? bundle([observation], [{ relation: "next", url: link }])
    : bundle([{ ...observation, id: "o2" }])));
  try {
    const page = await m.client.next(await m.client.search("Observation"));
    assert.equal(page.matches[0].id, "o2");
    assert.equal(m.calls[1].url.href, link);
  } finally { m.client.close(); }
});
test("foreign, sibling-service, credential-bearing and duplicate next links never receive a bearer token", async () => {
  for (const links of [
    [{ relation: "next", url: "https://other.example/FHIR/R4/Observation" }],
    [{ relation: "next", url: base + "-other?_getpages=opaque-token" }],
    [
      {
        relation: "next",
        url: "https://clinic.example/other/FHIR/R4/Observation",
      },
    ],
    [
      {
        relation: "next",
        url: "https://x:y@clinic.example/site/FHIR/R4/Observation",
      },
    ],
    [
      { relation: "next", url: base + "/Observation?a=1" },
      { relation: "next", url: base + "/Observation?a=2" },
    ],
  ]) {
    const m = mock(() => json(bundle([], links)), {
        getAccessToken: async () => "token",
      }),
      page = await m.client.search("Observation");
    await assert.rejects(m.client.next(page));
    assert.equal(m.calls.length, 1);
  }
});
test("bounded page iteration fails before an extra request and detects cycles without fetching them", async () => {
  for (const maxPages of [1, 10]) {
    const m = mock(() =>
        json(bundle([], [{ relation: "next", url: base + "/Observation" }])),
      ),
      iterator = m.client.searchPages("Observation", {}, { maxPages });
    await iterator.next();
    await assert.rejects(
      iterator.next(),
      (e) => e.code === (maxPages === 1 ? "capacity" : "protocol"),
    );
    assert.equal(m.calls.length, 1);
  }
  const m = mock(() => json(bundle()));
  await assert.rejects(m.client.next({ data: bundle() }));
});
test("redacted HTTP errors retain typed native OperationOutcome without placing clinical text or URLs in the message", async () => {
  const m = mock(() =>
    json(
      {
        resourceType: "OperationOutcome",
        issue: [
          {
            severity: "error",
            code: "forbidden",
            diagnostics: "SYNTHETIC-PRIVATE-TEXT",
          },
        ],
      },
      403,
    ),
  );
  await assert.rejects(m.client.read("Patient", "p1"), (e) => {
    assert.ok(e instanceof FhirError);
    assert.equal(e.status, 403);
    assert.equal(e.outcome.issue[0].diagnostics, "SYNTHETIC-PRIVATE-TEXT");
    assert.ok(!e.message.includes("SYNTHETIC"));
    assert.ok(!e.message.includes("clinic"));
    return true;
  });
});
test("content-type/length/body budget/UTF8/JSON-depth failures cancel live bodies and cannot return a partial resource", async () => {
  for (const mode of ["type", "length", "size", "utf8", "depth"]) {
    let canceled = false;
    const finite = ["utf8", "depth"].includes(mode),
      data =
        mode === "utf8"
          ? Uint8Array.of(0xff)
          : new TextEncoder().encode(
              mode === "depth"
                ? "[".repeat(70) + "0" + "]".repeat(70)
                : JSON.stringify({
                    resourceType: "Patient",
                    text: "x".repeat(1500),
                  }),
            );
    const m = mock(
      () =>
        new Response(
          new ReadableStream({
            start(c) {
              c.enqueue(data);
              if (finite) c.close();
            },
            cancel() {
              canceled = true;
            },
          }),
          {
            headers: {
              "content-type":
                mode === "type" ? "text/html" : "application/fhir+json",
              ...(mode === "length" ? { "content-length": "999999" } : {}),
            },
          },
        ),
      { maxResponseBytes: 1024, timeoutMs: 100 },
    );
    await assert.rejects(
      m.client.read("Patient", "p1"),
      (e) =>
        e.code === (["type", "utf8"].includes(mode) ? "protocol" : "capacity"),
    );
    if (!finite) assert.equal(canceled, true);
  }
});
test("wrong resource/version/history shapes fail rather than being cast into the requested native output", async () => {
  const a = mock(() => json({ resourceType: "Patient" }));
  await assert.rejects(a.client.read("Observation", "x"));
  const b = mock(() => json({ ...capability, fhirVersion: "5.0.0" }));
  await assert.rejects(
    b.client.capabilities(),
    (e) => e.code === "unsupported",
  );
  const c = mock(() => json(bundle()));
  await assert.rejects(c.client.history("Patient"));
});
test("deadline covers a stalled host token provider, abort closes pending reads, and close prevents subsequent requests", async () => {
  const m = mock(() => json({ resourceType: "Patient" }), {
    timeoutMs: 100,
    getAccessToken: () => new Promise(() => {}),
  });
  await assert.rejects(
    m.client.read("Patient", "p1"),
    (e) => e.code === "deadline",
  );
  assert.equal(m.calls.length, 0);
  const abort = new AbortController(),
    n = mock(() => new Promise(() => {}));
  const pending = n.client.read("Patient", "p1", { signal: abort.signal });
  abort.abort();
  await assert.rejects(pending, (e) => e.code === "aborted");
  n.client.close();
  await assert.rejects(
    n.client.read("Patient", "p1"),
    (e) => e.code === "closed",
  );
});
test("common getters pin a patient and search definition, preserve the native client and reject cross-patient/raw includes", async () => {
  const m = mock((url) =>
      json(
        url.pathname.endsWith("metadata") ? capability : bundle([observation]),
      ),
    ),
    definition = fhirDevice(m.client, {
      patientId: "p1",
      metrics: { heartRate: { code: "http://loinc.org|8867-4" } },
    }),
    head = createHealthApi({ ehr: definition }).device("ehr");
  await head.setup({
    source: {
      targetUserId: "authorized-routing-key",
      connectionId: "ehr",
      deviceId: "host-mapped-p1",
      transport: "cloud",
    },
  });
  const r = await head.getHeartRate({ date: ["ge2026-01-01"], count: 5 });
  assert.equal(r.status, "ok");
  assert.equal(r.data.heartRate[0].valueQuantity.value, 71);
  assert.equal(m.calls.at(-1).url.searchParams.get("patient"), "p1");
  assert.strictEqual(head.api, m.client);
  assert.throws(() =>
    fhirDevice(m.client, {
      patientId: "p1",
      metrics: { eeg: { patient: "p2" } },
    }),
  );
  assert.throws(() =>
    fhirDevice(m.client, {
      patientId: "p1",
      metrics: { eeg: { "_include:iterate": "Observation:subject" } },
    }),
  );
  const bad = mock((url) =>
      json(
        url.pathname.endsWith("metadata")
          ? capability
          : bundle([{ ...observation, subject: { reference: "Patient/p2" } }]),
      ),
    ),
    h = createHealthApi({
      ehr: fhirDevice(bad.client, {
        patientId: "p1",
        metrics: { heartRate: { code: "x" } },
      }),
    }).device("ehr");
  await h.setup({
    source: {
      targetUserId: "synthetic",
      connectionId: "c",
      deviceId: "p1",
      transport: "cloud",
    },
  });
  assert.notEqual((await h.getHeartRate()).status, "ok");
});
test("Epic entry is explicitly the same standards route, with caller-owned tenant and no implicit proprietary operation", async () => {
  let count = 0;
  const client = createEpicFhirClient({
    baseUrl: base,
    fetch: async () => {
      count++;
      return json(capability);
    },
  });
  assert.equal(count, 0);
  await client.capabilities();
  assert.equal(count, 1);
  assert.equal(client.create, undefined);
});
test("actual loopback HTTP receives only scoped synthetic FHIR reads and exact bearer/Accept headers", async () => {
  const seen = [],
    server = createServer((req, res) => {
      seen.push({
        url: req.url,
        authorization: req.headers.authorization,
        accept: req.headers.accept,
      });
      res.writeHead(200, { "content-type": "application/fhir+json" });
      res.end(
        JSON.stringify(req.url.endsWith("metadata") ? capability : observation),
      );
    });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const url = `http://127.0.0.1:${server.address().port}/site/FHIR/R4`;
  const client = createFhirClient({
    baseUrl: url,
    allowHttpLoopback: true,
    getAccessToken: async () => "synthetic-loopback",
  });
  try {
    await client.capabilities();
    const r = await client.read("Observation", "o1");
    assert.equal(r.data.id, "o1");
    assert.equal(seen.length, 2);
    assert.equal(seen[1].authorization, "Bearer synthetic-loopback");
    assert.match(seen[1].accept, /application\/fhir\+json/);
  } finally {
    client.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
test("concurrency is bounded before token callbacks and releases capacity after cancellation without a hidden queue", async () => {
  let tokens = 0;
  const m = mock(() => new Promise(() => {}), {
      maxConcurrentRequests: 1,
      getAccessToken: async () => {
        tokens++;
        return "synthetic";
      },
    }),
    abort = new AbortController(),
    first = m.client.read("Patient", "p1", { signal: abort.signal });
  await Promise.resolve();
  await assert.rejects(
    m.client.read("Patient", "p2"),
    (e) => e.code === "capacity",
  );
  assert.equal(tokens, 1);
  abort.abort();
  await assert.rejects(first);
  m.client.close();
});
test("a host fetcher that resolves after cancellation has its late response body canceled", async () => {
  let complete,
    canceled = false;
  const m = mock(
    () =>
      new Promise((resolve) => {
        complete = resolve;
      }),
    { timeoutMs: 100 },
  );
  await assert.rejects(
    m.client.read("Patient", "p1"),
    (e) => e.code === "deadline",
  );
  complete(
    new Response(
      new ReadableStream({
        cancel() {
          canceled = true;
        },
      }),
      { headers: { "content-type": "application/fhir+json" } },
    ),
  );
  await new Promise((r) => setImmediate(r));
  assert.equal(canceled, true);
  m.client.close();
});
