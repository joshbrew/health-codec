import { createFhirClient, type FhirClientOptions } from "../fhir/client.js";
/** Epic standards-facing R4 read/search/history route. Supply the actual site's authorized service URL and host token workflow.
 * This is not a proprietary Epic API implementation, endpoint registry, App Orchard entitlement or live-tenant compatibility claim.
 */
export function createEpicFhirClient(options: FhirClientOptions) {
  return createFhirClient(options);
}
