# Optional AMTI readonly file owner

Public entry:`health-codec-node/amti`. [Usage](../../../../health-codec/docs/motion/AMTI.md).
`options.mjs` snapshots host path/source/profile/bounds without I/O;`client.mjs`
uses the canonical readonly worker transport. `worker.mjs` uses the existing
regular-file FD owner and the core parser,transferring owned data arrays and
sending metadata once. `device.mjs` delegates common handles to the same core
factory and permits only empty runtime setup. No SDK or native download.

Selected baseline3/3 final audit: [../../../../health-codec/AMTI-AUDIT.md](../../../../health-codec/docs/motion/AMTI-AUDIT.md). Overall partial/gated;physical acceptance last.
