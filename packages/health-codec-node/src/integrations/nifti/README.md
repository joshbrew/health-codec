# Optional NIfTI file worker

`health-codec-node/nifti` → [client.mjs](client.mjs), [worker.mjs](worker.mjs), [device.mjs](device.mjs). Uses only Node built-ins plus the core reader. File/gzip work starts only on explicit open. Plain files use ranges; gzip is selected explicitly and bounded in one owned worker. Read blocks transfer without a second parent copy. Paths, backend authorization and unchanged input files remain host responsibilities.

[Complete API, fields, limits, evidence and omissions](../../../../health-codec/docs/imaging/NIFTI.md).
