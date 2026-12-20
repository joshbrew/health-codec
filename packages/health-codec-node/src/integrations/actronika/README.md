# Actronika worker server

[Complete source/data/setup/ownership guide](../../../../health-codec/docs/haptics/ACTRONIKA.md).

server.mjs/server.d.ts own the optional trusted provider-module registry. health-codec-node/actronika/server starts no listener,worker,SDK or output on import/configuration. The existing generic server owns authenticated HTTP/socket sessions,worker isolation,resource admission and egress authorization. The provider supplies an inert createActronikaHost(context) factory;only its explicit open may acquire native resources. Native SDK loading remains documentation-gated.

The registry pins source/selection/bounds and an explicit SDK-global log audience before any provider import. It exposes profile/events and the read-only reserved status command. Native tools and finite effects remain local. Failed/late or forced callback/native cleanup retains the service's resource quarantine. Resource IDs must be shared across all overlapping provider aliases in the same service;external processes and separately created services require host/OS supervision.
