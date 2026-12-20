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
function boundedJson(text) {
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new FhirError("protocol");
  }
  let nodes = 0;
  const visit = (v, depth) => {
    if (++nodes > 1e5 || depth > 64) throw new FhirError("capacity");
    if (v && typeof v === "object") {
      for (const key of Object.keys(v))
        visit(v[key], depth + 1);
    }
  };
  visit(value, 0);
  return jsonObject(value);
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
function clinicalHttp(options = {}) {
  const fetcher = options.fetch ?? globalThis.fetch, timeout = boundedInteger(options.timeoutMs ?? 15e3, 100, 12e4), budget = boundedInteger(options.maxResponseBytes ?? 1048576, 1024, 8388608), life = new AbortController(), maxActive = boundedInteger(options.maxConcurrentRequests ?? 4, 1, 32);
  let active = 0;
  if (typeof fetcher !== "function") throw new FhirError("input");
  return Object.freeze({
    async request(url, init = {}, request = {}, authorize, prepare) {
      if (life.signal.aborted) throw new FhirError("closed");
      if (!request || typeof request !== "object" || request.signal !== void 0 && !(request.signal instanceof AbortSignal))
        throw new FhirError("input");
      if (active >= maxActive) throw new FhirError("capacity");
      active++;
      const controller = new AbortController(), abort = () => controller.abort(new FhirError("aborted")), close = () => controller.abort(new FhirError("closed"));
      request.signal?.addEventListener("abort", abort, { once: true });
      life.signal.addEventListener("abort", close, { once: true });
      if (request.signal?.aborted) abort();
      const timer = setTimeout(
        () => controller.abort(new FhirError("deadline")),
        timeout
      );
      let reader, body;
      try {
        if (controller.signal.aborted) throw controller.signal.reason;
        const prepared = prepare ? await clinicalAbortable(
          Promise.resolve().then(() => prepare(controller.signal)),
          controller.signal
        ) : {};
        const headers = new Headers(init.headers);
        headers.set("accept", "application/fhir+json, application/json");
        if (authorize) {
          const token = cleanText(
            await clinicalAbortable(
              Promise.resolve().then(() => authorize(controller.signal)),
              controller.signal
            ),
            32768
          );
          if (/\s/.test(token)) throw new FhirError("protocol");
          headers.set("authorization", "Bearer " + token);
        }
        const response = await clinicalAbortable(
          Promise.resolve().then(async () => {
            const value = await fetcher(url.href, {
              ...init,
              ...prepared,
              headers,
              signal: controller.signal,
              redirect: "error",
              credentials: "omit",
              cache: "no-store",
              referrerPolicy: "no-referrer"
            });
            if (controller.signal.aborted) {
              void value.body?.cancel().catch(() => {
              });
              throw controller.signal.reason;
            }
            return value;
          }),
          controller.signal
        );
        body = response.body;
        if (response.status >= 300 && response.status < 400)
          throw new FhirError("http", response.status);
        if (response.url && response.url !== url.href)
          throw new FhirError("origin");
        const declared = response.headers.get("content-length");
        if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > budget))
          throw new FhirError("capacity");
        const contentType = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
        if (!["application/fhir+json", "application/json"].includes(contentType))
          throw new FhirError("protocol", response.status);
        reader = response.body?.getReader();
        if (!reader) throw new FhirError("protocol");
        const chunks = [];
        let size = 0;
        while (true) {
          const r = await clinicalAbortable(reader.read(), controller.signal);
          if (r.done) break;
          if (!(r.value instanceof Uint8Array) || size + r.value.length > budget)
            throw new FhirError("capacity");
          chunks.push(r.value);
          size += r.value.length;
        }
        const buffer = new Uint8Array(size);
        let offset = 0;
        for (const chunk of chunks) {
          buffer.set(chunk, offset);
          offset += chunk.length;
        }
        let rawText;
        try {
          rawText = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
        } catch {
          throw new FhirError("protocol");
        }
        const data = boundedJson(rawText);
        if (!response.ok)
          throw new FhirError(
            "http",
            response.status,
            data.resourceType === "OperationOutcome" ? data : void 0
          );
        return {
          data,
          rawText,
          status: response.status,
          etag: response.headers.get("etag"),
          lastModified: response.headers.get("last-modified")
        };
      } catch (error) {
        if (controller.signal.aborted) throw controller.signal.reason;
        if (error instanceof FhirError) throw error;
        throw new FhirError("protocol");
      } finally {
        active--;
        clearTimeout(timer);
        request.signal?.removeEventListener("abort", abort);
        life.signal.removeEventListener("abort", close);
        if (reader) {
          void reader.cancel().catch(() => {
          });
        } else if (body) {
          void body.cancel().catch(() => {
          });
        }
      }
    },
    close() {
      life.abort();
    }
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
function resourceType(value) {
  if (!resourceNames.has(value)) throw new FhirError("input");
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
function createFhirClient(options) {
  options = { ...options };
  const base = clinicalUrl(options.baseUrl, options.allowHttpLoopback);
  if (base.search) throw new FhirError("input");
  if (!base.pathname.endsWith("/")) base.pathname += "/";
  const http = clinicalHttp(options), pages = /* @__PURE__ */ new WeakMap();
  const baseRoot = base.pathname.slice(0, -1);
  const scoped = (value, current = base) => {
    const url = clinicalUrl(
      new URL(value, current).href,
      options.allowHttpLoopback
    );
    if (url.origin !== base.origin || url.pathname !== baseRoot && !url.pathname.startsWith(base.pathname))
      throw new FhirError("origin");
    return url;
  };
  async function readUrl(url, expected, request = {}) {
    const response = await http.request(
      url,
      { method: "GET" },
      request,
      options.getAccessToken
    );
    if (response.data.resourceType !== expected)
      throw new FhirError("protocol", response.status);
    return Object.freeze({
      data: response.data,
      raw: response.data,
      rawText: response.rawText,
      status: response.status,
      etag: response.etag,
      lastModified: response.lastModified
    });
  }
  function asPage(result, url, type) {
    if (result.data.type !== "searchset" || result.data.entry !== void 0 && !Array.isArray(result.data.entry) || result.data.link !== void 0 && !Array.isArray(result.data.link))
      throw new FhirError("protocol");
    const matches = [];
    for (const entry of result.data.entry ?? []) {
      jsonObject(entry);
      if (entry.resource) {
        const r = jsonObject(entry.resource);
        if (typeof r.resourceType !== "string" || !resourceNames.has(r.resourceType))
          throw new FhirError("protocol");
        if (r.resourceType === type && entry.search?.mode !== "include" && entry.search?.mode !== "outcome")
          matches.push(r);
      }
    }
    const page = Object.freeze({ ...result, matches: Object.freeze(matches) });
    pages.set(page, { url, type });
    return page;
  }
  async function search(type, query = {}, request = {}) {
    resourceType(type);
    const url = scoped(type);
    url.search = fhirQuery(query).toString();
    return asPage(await readUrl(url, "Bundle", request), url, type);
  }
  function nextLocation(page) {
    const issued = pages.get(page);
    if (!issued) throw new FhirError("input");
    const links = (page.data.link ?? []).filter((x) => x.relation === "next");
    if (links.length > 1) throw new FhirError("protocol");
    return links.length ? scoped(cleanText(links[0].url, 16384), issued.url) : null;
  }
  async function next(page, request = {}) {
    const url = nextLocation(page);
    if (!url) return null;
    const issued = pages.get(page);
    return asPage(
      await readUrl(url, "Bundle", request),
      url,
      issued.type
    );
  }
  return Object.freeze({
    baseUrl: base.href,
    /** GET metadata, retaining the complete CapabilityStatement. Explicitly rejects non-R4 servers rather than silently using another version. */
    async capabilities(request = {}) {
      const r = await readUrl(
        scoped("metadata"),
        "CapabilityStatement",
        request
      );
      if (r.data.fhirVersion !== "4.0.1" && r.data.fhirVersion !== "4.0.0")
        throw new FhirError("unsupported");
      return r;
    },
    /** Typed native resource read. Reference traversal, embedded XHTML execution and attachment downloads are never automatic. */
    read(type, id, request = {}) {
      return readUrl(
        scoped(resourceType(type) + "/" + fhirId(id)),
        type,
        request
      );
    },
    /** Version-specific read; IDs are validated independently and cannot escape the service path. */
    vread(type, id, versionId, request = {}) {
      return readUrl(
        scoped(
          resourceType(type) + "/" + fhirId(id) + "/_history/" + fhirId(versionId)
        ),
        type,
        request
      );
    },
    search,
    next,
    /** Demand-driven bounded pagination. Server next-links must stay within this exact service base; cycles fail instead of looping forever. */
    async *searchPages(type, query = {}, request = {}) {
      const max = boundedInteger(request.maxPages ?? 10, 1, 1e3), seen = /* @__PURE__ */ new Set();
      let page = await search(type, query, request);
      for (let i = 0; page; i++) {
        const current = pages.get(page);
        if (seen.has(current.url.href)) throw new FhirError("protocol");
        seen.add(current.url.href);
        yield page;
        const location = nextLocation(page);
        if (!location) return;
        if (i + 1 >= max) throw new FhirError("capacity");
        if (seen.has(location.href)) throw new FhirError("protocol");
        page = await next(page, request);
      }
    },
    /** Instance/type history; complete native history Bundle, including deleted-resource response entries. */
    async history(type, id, query = {}, request = {}) {
      const url = scoped(
        resourceType(type) + (id === void 0 ? "" : "/" + fhirId(id)) + "/_history"
      );
      url.search = fhirQuery(query).toString();
      const r = await readUrl(url, "Bundle", request);
      if (r.data.type !== "history") throw new FhirError("protocol");
      return r;
    },
    close: http.close
  });
}

// src/integrations/epic/client.ts
function createEpicFhirClient(options) {
  return createFhirClient(options);
}

// src/api/types.ts
var healthGetters = {
  lipids: "getLipids",
  force: "getForce",
  torque: "getTorque",
  imaging: "getImaging",
  sleep: "getSleep",
  heartRate: "getHeartRate",
  hrv: "getHrv",
  ppg: "getPpg",
  nirs: "getNirs",
  ecg: "getEcg",
  eeg: "getEeg",
  eog: "getEog",
  gaze: "getGaze",
  pupil: "getPupil",
  video: "getVideo",
  audio: "getAudio",
  emg: "getEmg",
  accelerometer: "getAccelerometer",
  gyroscope: "getGyroscope",
  magnetometer: "getMagnetometer",
  pressure: "getPressure",
  eda: "getEda",
  steps: "getSteps",
  activity: "getActivity",
  nutrition: "getNutrition",
  hydration: "getHydration",
  glucose: "getGlucose",
  weight: "getWeight",
  temperature: "getTemperature",
  oxygenSaturation: "getOxygenSaturation",
  bloodPressure: "getBloodPressure",
  respiration: "getRespiration",
  bodyComposition: "getBodyComposition",
  power: "getPower",
  speed: "getSpeed",
  cadence: "getCadence",
  events: "getEvents",
  profile: "getProfile",
  devices: "getDevices"
};

// src/api/index.ts
function healthReady(session) {
  return { status: "ready", session };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/integrations/fhir/device.ts
function fhirDevice(client, options) {
  const patientId = fhirId(options.patientId), queries = {};
  for (const [metric, query] of Object.entries(options.metrics)) {
    if (!Object.hasOwn(healthGetters, metric) || ["profile", "devices"].includes(metric))
      throw new FhirError("input");
    fhirQuery(query);
    if (Object.keys(query).some(
      (k) => k === "patient" || k.startsWith("patient:") || k === "subject" || k.startsWith("subject:") || k === "_id" || k.startsWith("_include") || k.startsWith("_revinclude")
    ))
      throw new FhirError("input");
    queries[metric] = Object.freeze(
      Object.fromEntries(
        Object.entries(query).map(([k, v]) => [
          k,
          Array.isArray(v) ? Object.freeze([...v]) : v
        ])
      )
    );
  }
  if (Object.keys(queries).length > 32) throw new FhirError("capacity");
  const matchesPatient = (reference) => {
    if (!reference) return false;
    try {
      const url = new URL(reference, client.baseUrl), expected = new URL("Patient/" + patientId, client.baseUrl);
      if (url.origin !== expected.origin || url.search || url.hash)
        return false;
      const path = url.pathname.split("/_history/");
      return path[0] === expected.pathname && (path.length === 1 || path.length === 2 && !!fhirId(path[1]));
    } catch {
      return false;
    }
  };
  const getters = Object.fromEntries(
    Object.entries(queries).map(([metric, query]) => [
      healthGetters[metric],
      async (input = {}, context) => {
        const request = {
          ...query,
          patient: patientId,
          ...input.date === void 0 ? {} : { date: input.date },
          ...input.status === void 0 ? {} : { status: input.status },
          ...input.count === void 0 ? {} : { _count: boundedInteger(input.count, 1, 1e3) }
        };
        const r = await client.search("Observation", request, {
          signal: context?.signal ?? input.signal
        });
        if ((r.data.entry ?? []).some(
          (e) => e.resource && e.resource.resourceType !== "OperationOutcome" && (e.resource.resourceType !== "Observation" || !matchesPatient(e.resource.subject?.reference))
        ))
          throw new FhirError("protocol");
        return healthReading(r.matches, r);
      }
    ])
  );
  return {
    id: "fhir",
    transport: "cloud",
    api: client,
    async setup(_input, context) {
      await client.capabilities({ signal: context.signal });
      return healthReady(client);
    },
    /** Native Patient resource for this exact patient ID; host routing ID and MRN are not substituted. */
    async getProfile(_input, context) {
      const r = await client.read("Patient", patientId, {
        signal: context.signal
      });
      if (r.data.id !== patientId) throw new FhirError("protocol");
      return healthReading(r.data, r);
    },
    ...getters
  };
}
export {
  createEpicFhirClient,
  fhirDevice
};
