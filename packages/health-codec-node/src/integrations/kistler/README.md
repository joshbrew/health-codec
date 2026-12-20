# Optional Kistler readonly file owner

Public entry:`health-codec-node/kistler`.
[Exact workflow](../../../../health-codec/docs/motion/KISTLER-ROUTES.md).
`options.mjs` snapshots host configuration without I/O;`client.mjs` uses the
canonical readonly worker transport;`worker.mjs` owns the regular-file FD and
core parser,transferring owned batch arrays and sending metadata once.
`device.mjs` delegates common handles to the core factory with empty runtime
setup. No vendor SDK,COM runtime,Python or backend download.

[Selected baseline3/3 final audit](../../../../health-codec/docs/motion/KISTLER-AUDIT.md). Overall partial/gated;physical acceptance last.
