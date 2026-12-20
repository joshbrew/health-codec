import { healthReady, healthReading } from "../../api/index.js";
import {
  healthGetters,
  type HealthMetric,
  type HealthOperationContext,
  type HealthPayload,
} from "../../api/types.js";
import {
  fhirId,
  fhirQuery,
  type FhirClient,
  type FhirQuery,
  type FhirSearchResult,
} from "./client.js";
import { FhirError, boundedInteger } from "./http.js";
import type { Observation } from "./r4.js";
export type FhirObservationMetric = Exclude<
  HealthMetric,
  "profile" | "devices"
>;
export interface FhirObservationRequest {
  readonly date?: string | readonly string[];
  readonly status?: string | readonly string[];
  readonly count?: number;
  readonly signal?: AbortSignal;
}
export interface FhirDeviceOptions<
  Mapping extends Partial<Record<FhirObservationMetric, FhirQuery>>,
> {
  readonly patientId: string;
  /** Explicit source-specific code/category search filters. No clinical code, unit or waveform meaning is guessed from a getter name. */
  readonly metrics: Mapping & {
    readonly [K in Exclude<keyof Mapping, FhirObservationMetric>]: never;
  };
}
/** Familiar getters with explicit patient and observation-code mapping. Native coded values/components/SampledData stay intact; no clinical interpretation or automatic patient matching. */
export function fhirDevice<
  const Mapping extends Partial<Record<FhirObservationMetric, FhirQuery>>,
>(client: FhirClient, options: FhirDeviceOptions<Mapping>) {
  const patientId = fhirId(options.patientId),
    queries: Record<string, FhirQuery> = {};
  for (const [metric, query] of Object.entries(options.metrics)) {
    if (
      !Object.hasOwn(healthGetters, metric) ||
      ["profile", "devices"].includes(metric)
    )
      throw new FhirError("input");
    fhirQuery(query);
    if (
      Object.keys(query).some(
        (k) =>
          k === "patient" ||
          k.startsWith("patient:") ||
          k === "subject" ||
          k.startsWith("subject:") ||
          k === "_id" ||
          k.startsWith("_include") ||
          k.startsWith("_revinclude"),
      )
    )
      throw new FhirError("input");
    queries[metric] = Object.freeze(
      Object.fromEntries(
        Object.entries(query).map(([k, v]) => [
          k,
          Array.isArray(v) ? Object.freeze([...v]) : v,
        ]),
      ),
    );
  }
  if (Object.keys(queries).length > 32) throw new FhirError("capacity");
  const matchesPatient = (reference: string | undefined) => {
    if (!reference) return false;
    try {
      const url = new URL(reference, client.baseUrl),
        expected = new URL("Patient/" + patientId, client.baseUrl);
      if (url.origin !== expected.origin || url.search || url.hash)
        return false;
      const path = url.pathname.split("/_history/");
      return (
        path[0] === expected.pathname &&
        (path.length === 1 || (path.length === 2 && !!fhirId(path[1])))
      );
    } catch {
      return false;
    }
  };
  type Getters = {
    [
      K in Extract<
        keyof Mapping,
        FhirObservationMetric
      > as (typeof healthGetters)[K]
    ]: (
      request?: FhirObservationRequest,
      context?: HealthOperationContext,
    ) => Promise<
      HealthPayload<readonly Observation[], FhirSearchResult<"Observation">>
    >;
  };
  const getters = Object.fromEntries(
    Object.entries(queries).map(([metric, query]) => [
      healthGetters[metric as FhirObservationMetric],
      async (
        input: FhirObservationRequest = {},
        context?: HealthOperationContext,
      ) => {
        const request = {
          ...query,
          patient: patientId,
          ...(input.date === undefined ? {} : { date: input.date }),
          ...(input.status === undefined ? {} : { status: input.status }),
          ...(input.count === undefined
            ? {}
            : { _count: boundedInteger(input.count, 1, 1000) }),
        };
        const r = await client.search("Observation", request, {
          signal: context?.signal ?? input.signal,
        });
        if (
          (r.data.entry ?? []).some(
            (e) =>
              e.resource &&
              e.resource.resourceType !== "OperationOutcome" &&
              (e.resource.resourceType !== "Observation" ||
                !matchesPatient(e.resource.subject?.reference)),
          )
        )
          throw new FhirError("protocol");
        return healthReading(r.matches, r);
      },
    ]),
  ) as Getters;
  return {
    id: "fhir",
    transport: "cloud" as const,
    api: client,
    async setup(_input: unknown, context: HealthOperationContext) {
      await client.capabilities({ signal: context.signal });
      return healthReady(client);
    },
    /** Native Patient resource for this exact patient ID; host routing ID and MRN are not substituted. */
    async getProfile(_input: undefined, context: HealthOperationContext) {
      const r = await client.read("Patient", patientId, {
        signal: context.signal,
      });
      if (r.data.id !== patientId) throw new FhirError("protocol");
      return healthReading(r.data, r);
    },
    ...getters,
  };
}
