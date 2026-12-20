# Shared recording formats

FIT, EDF/BDF, XDF, XML, CSV and recording-worker primitives live here. Vendor-specific Cronometer/MyFitnessPal implementations live in their [integration folders](../integrations/README.md); the old file entries forward there.

The [recording worker](recording-worker.ts) shares the public format readers with applications that parse directly. It loads EDF/BDF, XDF, Avro, health XML, or Empatica support on demand from the requested format family. The worker client can load before any of those readers.

Shared format support does not assert compatibility with every vendor export or establish ownership. See [file contracts and limits](../../docs/files/FILES.md).
