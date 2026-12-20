// src/integrations/fhir/http.ts
var FhirError = class extends Error {
  constructor(code, status, outcome) {
    super(`Clinical API ${code}`);
    this.code = code;
    this.status = status;
    this.outcome = outcome;
    this.name = "FhirError";
  }
  code;
  status;
  outcome;
};
function boundedInteger(value, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new FhirError("input");
  return value;
}
function cleanText(value, max = 4096) {
  if (typeof value !== "string" || !value.length || value.length > max || /[\x00-\x1f\x7f]/.test(value))
    throw new FhirError("input");
  return value;
}
function clinicalUrl(input, allowHttpLoopback = false) {
  cleanText(input, 16384);
  if (/\s/.test(input)) throw new FhirError("input");
  let url;
  try {
    url = new URL(input);
  } catch {
    throw new FhirError("input");
  }
  if (url.username || url.password || url.hash || url.protocol !== "https:" && !(allowHttpLoopback && url.protocol === "http:" && ["127.0.0.1", "[::1]"].includes(url.hostname)))
    throw new FhirError("origin");
  return url;
}
function jsonObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new FhirError("protocol");
  return value;
}
function clinicalAbortable(promise, signal) {
  return new Promise((resolve, reject) => {
    const abort = () => {
      signal.removeEventListener("abort", abort);
      reject(signal.reason);
    };
    if (signal.aborted) {
      void promise.catch(() => {
      });
      abort();
      return;
    }
    signal.addEventListener("abort", abort, { once: true });
    promise.then(
      (v) => {
        signal.removeEventListener("abort", abort);
        resolve(v);
      },
      (e) => {
        signal.removeEventListener("abort", abort);
        reject(e);
      }
    );
  });
}

// src/integrations/fhir/r4.ts
var fhirResourceTypes = Object.freeze(["Account", "ActivityDefinition", "AdverseEvent", "AllergyIntolerance", "Appointment", "AppointmentResponse", "AuditEvent", "Basic", "Binary", "BiologicallyDerivedProduct", "BodyStructure", "Bundle", "CapabilityStatement", "CarePlan", "CareTeam", "CatalogEntry", "ChargeItem", "ChargeItemDefinition", "Claim", "ClaimResponse", "ClinicalImpression", "CodeSystem", "Communication", "CommunicationRequest", "CompartmentDefinition", "Composition", "ConceptMap", "Condition", "Consent", "Contract", "Coverage", "CoverageEligibilityRequest", "CoverageEligibilityResponse", "DetectedIssue", "Device", "DeviceDefinition", "DeviceMetric", "DeviceRequest", "DeviceUseStatement", "DiagnosticReport", "DocumentManifest", "DocumentReference", "EffectEvidenceSynthesis", "Encounter", "Endpoint", "EnrollmentRequest", "EnrollmentResponse", "EpisodeOfCare", "EventDefinition", "Evidence", "EvidenceVariable", "ExampleScenario", "ExplanationOfBenefit", "FamilyMemberHistory", "Flag", "Goal", "GraphDefinition", "Group", "GuidanceResponse", "HealthcareService", "ImagingStudy", "Immunization", "ImmunizationEvaluation", "ImmunizationRecommendation", "ImplementationGuide", "InsurancePlan", "Invoice", "Library", "Linkage", "List", "Location", "Measure", "MeasureReport", "Media", "Medication", "MedicationAdministration", "MedicationDispense", "MedicationKnowledge", "MedicationRequest", "MedicationStatement", "MedicinalProduct", "MedicinalProductAuthorization", "MedicinalProductContraindication", "MedicinalProductIndication", "MedicinalProductIngredient", "MedicinalProductInteraction", "MedicinalProductManufactured", "MedicinalProductPackaged", "MedicinalProductPharmaceutical", "MedicinalProductUndesirableEffect", "MessageDefinition", "MessageHeader", "MolecularSequence", "NamingSystem", "NutritionOrder", "Observation", "ObservationDefinition", "OperationDefinition", "OperationOutcome", "Organization", "OrganizationAffiliation", "Parameters", "Patient", "PaymentNotice", "PaymentReconciliation", "Person", "PlanDefinition", "Practitioner", "PractitionerRole", "Procedure", "Provenance", "Questionnaire", "QuestionnaireResponse", "RelatedPerson", "RequestGroup", "ResearchDefinition", "ResearchElementDefinition", "ResearchStudy", "ResearchSubject", "RiskAssessment", "RiskEvidenceSynthesis", "Schedule", "SearchParameter", "ServiceRequest", "Slot", "Specimen", "SpecimenDefinition", "StructureDefinition", "StructureMap", "Subscription", "Substance", "SubstanceNucleicAcid", "SubstancePolymer", "SubstanceProtein", "SubstanceReferenceInformation", "SubstanceSourceMaterial", "SubstanceSpecification", "SupplyDelivery", "SupplyRequest", "Task", "TerminologyCapabilities", "TestReport", "TestScript", "ValueSet", "VerificationResult", "VisionPrescription"]);

// src/integrations/fhir/client.ts
var resourceNames = new Set(fhirResourceTypes);
function fhirId(value) {
  cleanText(value, 64);
  if (!/^[A-Za-z0-9.-]+$/.test(value) || value === "." || value === "..")
    throw new FhirError("input");
  return value;
}
function fhirQuery(input = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new FhirError("input");
  const out = new URLSearchParams();
  let count = 0;
  for (const [key, value] of Object.entries(input)) {
    cleanText(key, 128);
    if (!/^[A-Za-z_][A-Za-z0-9_.:-]*$/.test(key)) throw new FhirError("input");
    if (value === void 0) continue;
    const values = Array.isArray(value) ? value : [value];
    if (values.length > 64) throw new FhirError("capacity");
    for (const v of values) {
      if (++count > 128) throw new FhirError("capacity");
      if (typeof v !== "string" && typeof v !== "number" && typeof v !== "boolean" || typeof v === "number" && !Number.isFinite(v))
        throw new FhirError("input");
      const text = String(v);
      if (text.length > 4096 || /[\x00-\x1f\x7f]/.test(text))
        throw new FhirError("input");
      out.append(key, text);
    }
  }
  if (out.toString().length > 16384) throw new FhirError("capacity");
  return out;
}

// src/integrations/fhir-bulk/ndjson.ts
var names = new Set(fhirResourceTypes);
function bulkJson(text) {
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new FhirError("protocol");
  }
  let nodes = 0;
  const visit = (v, depth) => {
    if (++nodes > 1e5 || depth > 64) throw new FhirError("capacity");
    if (v && typeof v === "object")
      for (const key of Object.keys(v))
        visit(v[key], depth + 1);
  };
  visit(value, 0);
  return jsonObject(value);
}
async function* readFhirNdjson(source, options = {}) {
  const lineMax = boundedInteger(options.maxLineBytes ?? 1048576, 16, 16777216), totalMax = boundedInteger(options.maxBytes ?? 268435456, 16, 1099511627776), recordMax = boundedInteger(options.maxRecords ?? 1e6, 1, 1e8), chunkMax = boundedInteger(options.maxChunkBytes ?? 1048576, 1, 16777216);
  if (options.resourceType !== void 0 && !names.has(options.resourceType) || options.requireFinalNewline !== void 0 && typeof options.requireFinalNewline !== "boolean" || !source || typeof source[Symbol.asyncIterator] !== "function")
    throw new FhirError("input");
  let buffer = new Uint8Array(Math.min(4096, lineMax + 1)), length = 0, total = 0, records = 0, emptyChunks = 0;
  const append = (part) => {
    if (length + part.length > lineMax + 1) throw new FhirError("capacity");
    if (length + part.length > buffer.length) {
      const next = new Uint8Array(
        Math.min(
          lineMax + 1,
          Math.max(length + part.length, buffer.length * 2)
        )
      );
      next.set(buffer.subarray(0, length));
      buffer = next;
    }
    buffer.set(part, length);
    length += part.length;
  };
  const row = (newline) => {
    const cr = newline && length > 0 && buffer[length - 1] === 13, size = length - (cr ? 1 : 0);
    if (size > lineMax) throw new FhirError("capacity");
    if (!size) throw new FhirError("protocol");
    if (buffer.subarray(0, size).includes(13)) throw new FhirError("protocol");
    if (++records > recordMax) throw new FhirError("capacity");
    const rawBytes = new Uint8Array(length + (newline ? 1 : 0));
    rawBytes.set(buffer.subarray(0, length));
    if (newline) rawBytes[length] = 10;
    let text;
    try {
      text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        rawBytes.subarray(0, size)
      );
    } catch {
      throw new FhirError("protocol");
    }
    if (text.charCodeAt(0) === 65279) throw new FhirError("protocol");
    const data = bulkJson(text);
    if (typeof data.resourceType !== "string" || !names.has(data.resourceType) || options.resourceType !== void 0 && data.resourceType !== options.resourceType)
      throw new FhirError("protocol");
    length = 0;
    return Object.freeze({
      data,
      raw: data,
      rawText: text,
      rawBytes,
      lineEnding: newline ? cr ? "\r\n" : "\n" : "",
      lineNumber: records
    });
  };
  for await (const chunk of source) {
    if (!(chunk instanceof Uint8Array) || !(chunk.buffer instanceof ArrayBuffer))
      throw new FhirError("input");
    if (!chunk.length) {
      if (++emptyChunks > 1024) throw new FhirError("capacity");
      continue;
    }
    emptyChunks = 0;
    if (chunk.length > chunkMax || total + chunk.length > totalMax)
      throw new FhirError("capacity");
    total += chunk.length;
    let start = 0;
    for (let i = 0; i < chunk.length; i++)
      if (chunk[i] === 10) {
        append(chunk.subarray(start, i));
        yield row(true);
        start = i + 1;
      }
    append(chunk.subarray(start));
  }
  if (length) {
    if (options.requireFinalNewline !== false) throw new FhirError("protocol");
    yield row(false);
  }
}

// src/clinical/transfer.ts
function clinicalTransfer(options, Failure = FhirError) {
  const fetcher = options.fetch ?? globalThis.fetch, timeout = boundedInteger(options.timeoutMs ?? 15e3, 100, 12e4), maxActive = boundedInteger(options.maxConcurrentRequests ?? 4, 1, 32), life = new AbortController();
  let active = 0;
  if (typeof fetcher !== "function") throw new Failure("input");
  return Object.freeze({
    signal: life.signal,
    close() {
      life.abort(new Failure("closed"));
    },
    async open(url, init, request = {}, stream = false) {
      if (life.signal.aborted) throw new Failure("closed");
      if (!request || typeof request !== "object" || request.signal !== void 0 && !(request.signal instanceof AbortSignal))
        throw new Failure("input");
      if (active >= maxActive) throw new Failure("capacity");
      active++;
      const controller = new AbortController();
      let timer, reader, body, disposed = false;
      const cancel = () => {
        if (reader) void reader.cancel().catch(() => {
        });
        else if (body) void body.cancel().catch(() => {
        });
      }, abort = () => controller.abort(
        new Failure(
          request.signal?.reason instanceof FhirError && ["closed", "deadline"].includes(request.signal.reason.code) ? request.signal.reason.code : "aborted"
        )
      ), close = () => controller.abort(new Failure("closed")), deadline = () => controller.abort(new Failure("deadline"));
      const dispose = () => {
        if (disposed) return;
        disposed = true;
        active--;
        clearTimeout(timer);
        request.signal?.removeEventListener("abort", abort);
        life.signal.removeEventListener("abort", close);
        controller.signal.removeEventListener("abort", onAbort);
        cancel();
      };
      const onAbort = () => dispose();
      timer = setTimeout(deadline, timeout);
      controller.signal.addEventListener("abort", onAbort, { once: true });
      request.signal?.addEventListener("abort", abort, { once: true });
      life.signal.addEventListener("abort", close, { once: true });
      if (request.signal?.aborted) abort();
      const check = () => {
        if (controller.signal.aborted) throw controller.signal.reason;
        if (disposed) throw new Failure("closed");
      };
      try {
        check();
        const headers = new Headers({ accept: init.accept });
        if (init.prefer) headers.set("prefer", init.prefer);
        if (init.authorize) {
          const token = cleanText(
            await clinicalAbortable(
              Promise.resolve().then(() => init.authorize(controller.signal)),
              controller.signal
            ),
            32768
          );
          if (/\s/.test(token)) throw new Failure("protocol");
          headers.set("authorization", "Bearer " + token);
        }
        check();
        const response = await clinicalAbortable(
          Promise.resolve().then(async () => {
            const response2 = await fetcher(url.href, {
              method: init.method,
              headers,
              signal: controller.signal,
              redirect: "error",
              credentials: "omit",
              cache: "no-store",
              referrerPolicy: "no-referrer"
            });
            if (controller.signal.aborted) {
              void response2.body?.cancel().catch(() => {
              });
              throw controller.signal.reason;
            }
            return response2;
          }),
          controller.signal
        );
        body = response.body;
        if (response.status >= 300 && response.status < 400)
          throw new Failure("http", response.status);
        if (response.url && response.url !== url.href)
          throw new Failure("origin");
        if (stream) clearTimeout(timer);
        reader = body?.getReader();
        const read = async () => {
          check();
          if (!reader) return { done: true, value: void 0 };
          if (stream) timer = setTimeout(deadline, timeout);
          try {
            const value = await clinicalAbortable(
              reader.read(),
              controller.signal
            );
            check();
            return value;
          } catch (error) {
            if (controller.signal.aborted) throw controller.signal.reason;
            if (error instanceof FhirError) throw error;
            throw new Failure("protocol");
          } finally {
            if (stream) clearTimeout(timer);
          }
        };
        return {
          response,
          read,
          dispose,
          check
        };
      } catch (error) {
        dispose();
        if (controller.signal.aborted) throw controller.signal.reason;
        if (error instanceof FhirError) throw error;
        throw new Failure("protocol");
      }
    }
  });
}

// src/integrations/fhir-bulk/http.ts
var FhirBulkError = class extends FhirError {
  constructor(code, status, outcome, retryAfterMs = null) {
    super(code, status, outcome);
    this.retryAfterMs = retryAfterMs;
    this.name = "FhirBulkError";
  }
  retryAfterMs;
};
function bulkRetryAfter(value, now = Date.now()) {
  if (value === null) return null;
  if (value.length > 128) throw new FhirBulkError("protocol");
  let n;
  if (/^\d+$/.test(value)) n = Number(value) * 1e3;
  else {
    const date = Date.parse(value);
    if (!Number.isFinite(date) || !/^\w{3}, /.test(value))
      throw new FhirBulkError("protocol");
    n = Math.max(0, date - now);
  }
  if (!Number.isSafeInteger(n) || n < 0) throw new FhirBulkError("protocol");
  return n;
}
function bulkTransport(options) {
  const transfer = clinicalTransfer(options, FhirBulkError), jsonMax = boundedInteger(
    options.maxResponseBytes ?? 1048576,
    1024,
    8388608
  );
  return Object.freeze({
    signal: transfer.signal,
    close: transfer.close,
    async open(...args) {
      const session = await transfer.open(...args), { response, read } = session;
      return {
        ...session,
        async json() {
          const declared = response.headers.get("content-length");
          if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > jsonMax))
            throw new FhirBulkError("capacity");
          let size = 0;
          const chunks = [];
          while (true) {
            const r = await read();
            if (r.done) break;
            if (!(r.value instanceof Uint8Array) || size + r.value.length > jsonMax)
              throw new FhirBulkError("capacity");
            chunks.push(r.value);
            size += r.value.length;
          }
          if (!size) return { data: null, rawText: "" };
          const type2 = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
          if (response.ok && !["application/json", "application/fhir+json"].includes(type2))
            throw new FhirBulkError("protocol", response.status);
          const bytes = new Uint8Array(size);
          let offset = 0;
          for (const c of chunks) {
            bytes.set(c, offset);
            offset += c.length;
          }
          let rawText;
          try {
            rawText = new TextDecoder("utf-8", {
              fatal: true,
              ignoreBOM: true
            }).decode(bytes);
          } catch {
            throw new FhirBulkError("protocol");
          }
          if (!["application/json", "application/fhir+json"].includes(type2))
            return { data: null, rawText };
          return { data: bulkJson(rawText), rawText };
        }
      };
    }
  });
}

// src/integrations/fhir-bulk/client.ts
var names2 = new Set(fhirResourceTypes);
var instant = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
function type(value) {
  if (typeof value !== "string" || !names2.has(value))
    throw new FhirBulkError("protocol");
  return value;
}
function scope(input, loopback, base = false) {
  const url = clinicalUrl(input, loopback);
  if (input.split("?")[0].includes("\\") || /%(?:2f|5c)/i.test(url.pathname))
    throw new FhirBulkError("origin");
  if (base) {
    if (url.search) throw new FhirBulkError("input");
    if (!url.pathname.endsWith("/")) url.pathname += "/";
  }
  return url;
}
function within(url, bases) {
  return bases.some(
    (base) => url.origin === base.origin && url.pathname.startsWith(base.pathname)
  );
}
function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
      reject(signal.reason);
    }, timer = setTimeout(() => {
      signal.removeEventListener("abort", abort);
      resolve();
    }, ms);
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) abort();
  });
}
function createFhirBulkClient(input) {
  const options = { ...input }, base = scope(options.baseUrl, options.allowHttpLoopback, true), transport = bulkTransport(options), profile = options.profile ?? "fhir-stu2", maxFiles = boundedInteger(options.maxFiles ?? 1e4, 1, 1e5);
  if (!["fhir-stu2", "epic-group"].includes(profile) || typeof options.getAccessToken !== "function")
    throw new FhirBulkError("input");
  const bases = (values) => {
    if (values !== void 0 && (!Array.isArray(values) || values.length > 32))
      throw new FhirBulkError("input");
    return (values ?? []).map(
      (v) => scope(v, options.allowHttpLoopback, true)
    );
  }, statusBases = [base, ...bases(options.allowedStatusBases)], fileBases = [...statusBases, ...bases(options.allowedFileBases)], bearerBases = [...statusBases, ...bases(options.allowedBearerFileBases)], authorize = options.getAccessToken;
  const statusUrl = (s) => {
    const u = scope(s, options.allowHttpLoopback);
    if (!within(u, statusBases)) throw new FhirBulkError("origin");
    return u;
  };
  const targetUrl = (target) => {
    if (!target || !["group", "patient", "system"].includes(target.kind) || profile === "epic-group" && target.kind !== "group")
      throw new FhirBulkError("input");
    return new URL(
      target.kind === "group" ? "Group/" + fhirId(target.id) + "/$export" : target.kind === "patient" ? "Patient/$export" : "$export",
      base
    );
  };
  const original = (s) => {
    const u = scope(s, options.allowHttpLoopback);
    if (u.origin !== base.origin || !u.pathname.startsWith(base.pathname))
      throw new FhirBulkError("origin");
    const path = u.pathname.slice(base.pathname.length);
    if (!(path === "$export" || path === "Patient/$export" || /^Group\/[A-Za-z0-9.-]{1,64}\/\$export$/.test(path)) || profile === "epic-group" && !path.startsWith("Group/"))
      throw new FhirBulkError("input");
    return u;
  };
  async function management(url, method, request, prefer) {
    const session = await transport.open(
      url,
      {
        method,
        authorize,
        prefer,
        accept: method === "GET" && url.pathname.endsWith("/$export") ? "application/fhir+json" : "application/json, application/fhir+json"
      },
      request
    );
    try {
      let parsed;
      try {
        parsed = await session.json();
      } catch (error) {
        if (!session.response.ok && session.response.status !== 429 && error instanceof FhirError && error.code === "protocol")
          throw new FhirBulkError(
            "http",
            session.response.status,
            void 0,
            bulkRetryAfter(session.response.headers.get("retry-after"))
          );
        throw error;
      }
      const { response } = session, retryAfterMs = bulkRetryAfter(response.headers.get("retry-after")), outcome = parsed.data?.resourceType === "OperationOutcome" ? parsed.data : void 0;
      if (!response.ok && response.status !== 429)
        throw new FhirBulkError("http", response.status, outcome, retryAfterMs);
      return { response, ...parsed, retryAfterMs, outcome };
    } finally {
      session.dispose();
    }
  }
  function job(location, requestUrl, initialRetry, kickoff) {
    const life = new AbortController(), issued = /* @__PURE__ */ new WeakMap();
    let deleted = false, waiting = false, pollNotBefore = performance.now() + (initialRetry ?? 0);
    function operation(request = {}) {
      if (life.signal.aborted || transport.signal.aborted)
        throw new FhirBulkError("closed");
      if (deleted) throw new FhirBulkError("state");
      if (!request || request.signal !== void 0 && !(request.signal instanceof AbortSignal))
        throw new FhirBulkError("input");
      const c = new AbortController(), abort = () => c.abort(new FhirBulkError("aborted")), close = () => c.abort(new FhirBulkError("closed"));
      request.signal?.addEventListener("abort", abort, { once: true });
      life.signal.addEventListener("abort", close, { once: true });
      transport.signal.addEventListener("abort", close, { once: true });
      if (request.signal?.aborted) abort();
      return {
        signal: c.signal,
        dispose() {
          request.signal?.removeEventListener("abort", abort);
          life.signal.removeEventListener("abort", close);
          transport.signal.removeEventListener("abort", close);
        }
      };
    }
    function complete(data, rawText, expires) {
      if (!data || typeof data.transactionTime !== "string" || !instant.test(data.transactionTime) || !Number.isFinite(Date.parse(data.transactionTime)) || typeof data.request !== "string" || typeof data.requiresAccessToken !== "boolean")
        throw new FhirBulkError("protocol");
      const requested = original(data.request);
      if (requested.pathname !== requestUrl.pathname)
        throw new FhirBulkError("protocol");
      let total = 0;
      const files = (key) => {
        const list = data[key];
        if (key === "deleted" && list === void 0) return [];
        if (!Array.isArray(list) || total + list.length > maxFiles)
          throw new FhirBulkError(
            Array.isArray(list) ? "capacity" : "protocol"
          );
        total += list.length;
        return list.map((item) => {
          if (!item || typeof item !== "object" || Array.isArray(item))
            throw new FhirBulkError("protocol");
          const typeName = type(item.type);
          if (key === "deleted" && typeName !== "Bundle" || key === "error" && typeName !== "OperationOutcome" || item.count !== void 0 && (!Number.isSafeInteger(item.count) || item.count < 0))
            throw new FhirBulkError("protocol");
          const url = scope(item.url, options.allowHttpLoopback);
          if (!within(url, fileBases) || data.requiresAccessToken && !within(url, bearerBases))
            throw new FhirBulkError("origin");
          const file = Object.freeze({
            type: typeName,
            category: key,
            url: url.href,
            count: item.count,
            native: item
          });
          issued.set(file, {
            url,
            type: typeName,
            category: key,
            authorize: data.requiresAccessToken
          });
          return file;
        });
      };
      const output = files("output"), errors = files("error"), removed = files("deleted");
      return Object.freeze({
        status: "complete",
        data,
        raw: data,
        rawText,
        expires,
        files: Object.freeze({
          output: Object.freeze(output),
          error: Object.freeze(
            errors
          ),
          deleted: Object.freeze(removed)
        })
      });
    }
    const handle = {
      statusUrl: location.href,
      requestUrl: requestUrl.href,
      kickoff,
      async status(request = {}) {
        const op = operation(request);
        try {
          const r = await management(location, "GET", op);
          if (r.response.status === 200)
            return complete(
              r.data,
              r.rawText,
              r.response.headers.get("expires")
            );
          if (![202, 429].includes(r.response.status))
            throw new FhirBulkError(
              "http",
              r.response.status,
              r.outcome,
              r.retryAfterMs
            );
          pollNotBefore = performance.now() + (r.retryAfterMs ?? 0);
          return Object.freeze({
            status: r.response.status === 429 ? "rate-limited" : "pending",
            retryAfterMs: r.retryAfterMs,
            progress: r.response.headers.get("x-progress"),
            outcome: r.outcome,
            raw: r.data,
            rawText: r.rawText
          });
        } finally {
          op.dispose();
        }
      },
      async wait(request = {}) {
        if (waiting) throw new FhirBulkError("state");
        const minimum = boundedInteger(
          request.minPollMs ?? (profile === "epic-group" ? 6e5 : 6e4),
          100,
          18e5
        ), maximum = boundedInteger(
          request.maxPollMs ?? 18e5,
          minimum,
          864e5
        ), count = boundedInteger(request.maxPolls ?? 100, 1, 1e3), budget = boundedInteger(
          request.maxWaitMs ?? 864e5,
          100,
          6048e5
        ), op = operation(request), started = performance.now();
        waiting = true;
        let backoff = minimum, pause = Math.max(minimum, pollNotBefore - performance.now());
        try {
          for (let i = 0; i < count; i++) {
            const remaining = budget - (performance.now() - started);
            if (pause >= remaining) throw new FhirBulkError("deadline");
            await delay(pause, op.signal);
            while (pollNotBefore > performance.now()) {
              const advised = pollNotBefore - performance.now();
              if (advised >= budget - (performance.now() - started))
                throw new FhirBulkError("deadline");
              await delay(advised, op.signal);
            }
            const remainingAfter = budget - (performance.now() - started);
            if (remainingAfter <= 0) throw new FhirBulkError("deadline");
            const deadline = new AbortController(), abort = () => deadline.abort(op.signal.reason), timer = setTimeout(
              () => deadline.abort(new FhirBulkError("deadline")),
              remainingAfter
            );
            op.signal.addEventListener("abort", abort, { once: true });
            if (op.signal.aborted) abort();
            let r;
            try {
              r = await handle.status({ signal: deadline.signal });
            } catch (error) {
              if (deadline.signal.aborted && !op.signal.aborted)
                throw new FhirBulkError("deadline");
              throw error;
            } finally {
              clearTimeout(timer);
              op.signal.removeEventListener("abort", abort);
            }
            if (r.status === "complete") return r;
            if (i + 1 >= count) throw new FhirBulkError("capacity");
            backoff = Math.min(maximum, backoff * 2);
            pause = Math.max(backoff, r.retryAfterMs ?? 0);
          }
          throw new FhirBulkError("capacity");
        } finally {
          waiting = false;
          op.dispose();
        }
      },
      async *read(file, readOptions = {}) {
        const info = file && issued.get(file);
        if (!info) throw new FhirBulkError("state");
        if (readOptions.resourceType !== void 0 && readOptions.resourceType !== info.type)
          throw new FhirBulkError("input");
        const op = operation(readOptions);
        let session;
        try {
          session = await transport.open(
            info.url,
            {
              method: "GET",
              accept: "application/fhir+ndjson, application/ndjson, application/x-ndjson",
              authorize: info.authorize ? authorize : void 0
            },
            op,
            true
          );
          if (session.response.status !== 200)
            throw new FhirBulkError("http", session.response.status);
          const media = (session.response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
          if (![
            "application/fhir+ndjson",
            "application/ndjson",
            "application/x-ndjson"
          ].includes(media))
            throw new FhirBulkError("protocol");
          const max = boundedInteger(
            readOptions.maxBytes ?? 268435456,
            16,
            1099511627776
          ), length = session.response.headers.get("content-length");
          if (length !== null && (!/^\d+$/.test(length) || Number(length) > max))
            throw new FhirBulkError("capacity");
          const current = session;
          const chunks = (async function* () {
            while (true) {
              const r = await current.read();
              if (r.done) break;
              yield r.value;
            }
          })();
          for await (const row of readFhirNdjson(chunks, {
            ...readOptions,
            resourceType: info.type
          })) {
            current.check();
            if (info.category === "deleted") {
              const b = row.data;
              if (b.type !== "transaction" || !Array.isArray(b.entry) || !b.entry.length || b.entry.some(
                (e) => !e || typeof e !== "object" || e.request?.method !== "DELETE" || typeof e.request.url !== "string"
              ))
                throw new FhirBulkError("protocol");
            }
            yield row;
          }
        } finally {
          session?.dispose();
          op.dispose();
        }
      },
      async delete(request = {}) {
        const op = operation(request);
        try {
          const r = await management(location, "DELETE", op);
          if (![200, 202, 204].includes(r.response.status))
            throw new FhirBulkError(
              "http",
              r.response.status,
              r.outcome,
              r.retryAfterMs
            );
          deleted = true;
          life.abort(new FhirBulkError("closed"));
          return Object.freeze({
            status: r.response.status,
            outcome: r.outcome,
            raw: r.data,
            rawText: r.rawText,
            retryAfterMs: r.retryAfterMs
          });
        } finally {
          op.dispose();
        }
      },
      close() {
        life.abort(new FhirBulkError("closed"));
      }
    };
    return Object.freeze(handle);
  }
  return Object.freeze({
    async start(request, signal = {}) {
      if (!request || typeof request !== "object")
        throw new FhirBulkError("input");
      const url = targetUrl(request.target), query = url.searchParams;
      if (profile === "epic-group" && (request.since !== void 0 || request.elements !== void 0))
        throw new FhirBulkError("unsupported");
      if (request.types !== void 0) {
        if (!Array.isArray(request.types) || !request.types.length || request.types.length > 146 || new Set(request.types).size !== request.types.length)
          throw new FhirBulkError("input");
        for (const t of request.types)
          if (!names2.has(t)) throw new FhirBulkError("input");
        query.set("_type", request.types.join(","));
      }
      if (request.since !== void 0) {
        if (typeof request.since !== "string" || !instant.test(request.since) || !Number.isFinite(Date.parse(request.since)))
          throw new FhirBulkError("input");
        query.set("_since", request.since);
      }
      if (request.elements !== void 0) {
        if (!Array.isArray(request.elements) || !request.elements.length || request.elements.length > 256 || request.elements.some(
          (v) => typeof v !== "string" || !/^(?:[A-Z][A-Za-z]+\.)?[a-z][A-Za-z0-9]*$/.test(v)
        ))
          throw new FhirBulkError("input");
        query.set("_elements", request.elements.join(","));
      }
      if (request.includeAssociatedData !== void 0)
        query.set(
          "includeAssociatedData",
          cleanText(request.includeAssociatedData, 256)
        );
      if (request.typeFilters !== void 0) {
        if (!Array.isArray(request.typeFilters) || !request.typeFilters.length || request.typeFilters.length > 64 || !request.types?.length)
          throw new FhirBulkError("input");
        const filters = request.typeFilters.map((f) => {
          if (!f || !request.types.includes(f.type) || profile === "epic-group" && f.type === "Patient")
            throw new FhirBulkError("input");
          const q = fhirQuery(f.query);
          if (!q.size) throw new FhirBulkError("input");
          for (const key of q.keys())
            if ([
              "_sort",
              "_count",
              "_include",
              "_revinclude",
              "_summary",
              "_elements",
              "_total",
              "_contained",
              "_containedtype",
              "_offset",
              "_page",
              "_format",
              "_pretty"
            ].includes(key.split(":")[0].toLowerCase()) || profile === "epic-group" && ["patient", "subject", "_id"].includes(
              key.split(/[.:]/)[0].toLowerCase()
            ))
              throw new FhirBulkError("unsupported");
          let encoded = q.toString();
          if (profile === "epic-group")
            encoded = encoded.replace(/%2C/gi, "\\,");
          return f.type + "?" + encoded;
        });
        query.set("_typeFilter", filters.join(","));
      }
      if (profile !== "epic-group")
        query.set("_outputFormat", "application/fhir+ndjson");
      if (url.href.length > 16384) throw new FhirBulkError("capacity");
      const r = await management(url, "GET", signal, "respond-async");
      if (r.response.status !== 202)
        throw new FhirBulkError(
          "http",
          r.response.status,
          r.outcome,
          r.retryAfterMs
        );
      const location = r.response.headers.get("content-location");
      if (!location) throw new FhirBulkError("protocol");
      return job(
        statusUrl(location),
        url,
        r.retryAfterMs,
        Object.freeze({
          status: r.response.status,
          outcome: r.outcome,
          raw: r.data,
          rawText: r.rawText,
          retryAfterMs: r.retryAfterMs
        })
      );
    },
    resume(record) {
      if (transport.signal.aborted) throw new FhirBulkError("closed");
      if (!record || typeof record !== "object")
        throw new FhirBulkError("input");
      return job(
        statusUrl(record.statusUrl),
        original(record.requestUrl),
        null,
        null
      );
    },
    close() {
      transport.close();
    }
  });
}
export {
  FhirBulkError,
  createFhirBulkClient,
  readFhirNdjson
};
