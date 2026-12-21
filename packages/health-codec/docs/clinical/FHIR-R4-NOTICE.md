# FHIR R4 generated-type notice

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

The generated `src/integrations/fhir/r4.ts` and corresponding compiled declarations are a derivative TypeScript representation of the official HL7 FHIR R4 v4.0.1 JSON schema. They are **not the FHIR specification, a runtime conformance validator, an implementation-guide validator, or an endorsement by HL7**.

Source: [HL7 R4 downloads](https://hl7.org/fhir/R4/downloads.html), [official JSON schema archive](https://hl7.org/fhir/R4/fhir.schema.json.zip), [license](https://hl7.org/fhir/R4/license.html). Copyright ©2011+ HL7. The specification is licensed under Creative Commons CC0. HL7 and FHIR are HL7 trademarks; rights to maintain the standard remain with HL7. Terminology-specific rights are not granted by these derived type declarations.

Source archive SHA256: `75e5560da3cf503895a44c8ca7af17a83b4cca6c2cb5ba1883d2aec0d1cb5ac6`.
Extracted schema SHA256: `2230406893b4cf002a4ee1e5e2bbeca22ac5d2d4931b3e9ef7b9594bbc376a01`.

The repository generator is `scripts/generate-fhir-r4.mjs`. Run it with the path to the official extracted `fhir.schema.json`; it verifies the pinned digest before generating680 definitions and 146 resource types. Every schema reference is checked. Reserved TypeScript primitive names receive a `Fhir` prefix; the schema's description-only `xhtml` definition is represented as a JSON string. Known properties, primitive extensions, enums, required schema fields, arrays, unions and field documentation are retained. Regexes, terminology bindings, choice exclusivity, clinical/implementation-guide invariants and all cardinality constraints are not enforced by TypeScript. Use an appropriate FHIR validator for conformance.

The downloaded schema/reference archive is development evidence, excluded from the package. Generated runtime code contains the resource-name list only; types and comments do not become a large runtime schema/validation dependency. R4B/R5 are not silently represented by the R4 client.
