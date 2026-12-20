export { createFhirClient, fhirQuery } from "../integrations/fhir/client.js";
export { FhirError } from "../integrations/fhir/http.js";
export type * from "../integrations/fhir/client.js";
export type {
  ClinicalRequest,
  ClinicalHttpOptions,
} from "../integrations/fhir/http.js";
export { fhirDevice } from "../integrations/fhir/device.js";
export type * from "../integrations/fhir/device.js";
export type * from "../integrations/fhir/r4.js";
export { fhirResourceTypes } from "../integrations/fhir/r4.js";
