# Owned ISMRMRD workers

Public `health-codec-node/ismrmrd` → [client.mjs](client.mjs), [worker.mjs](worker.mjs), [device.mjs](device.mjs). Native file and read-only TCP routes run only in explicitly started owned workers,with one pending message,whole-message deadlines,byte transfer and explicit cleanup. Node built-ins only; no HDF5,Python or reconstruction backend is loaded. Plain TCP requires host-owned network/security policy.

[Complete shapes,limits,evidence and remaining format routes](../../../../health-codec/docs/imaging/ISMRMRD.md).

[HDF5 container route](../../../../health-codec/docs/imaging/ISMRMRD-HDF5.md) uses hdf5-client/device.mjs and hdf5_bridge.py,only when selected. Its existing Python/h5py/native allocator backend is separate from binary file/TCP workers.

[Typed XML profile](../../../../health-codec/docs/imaging/ISMRMRD-XML.md) is a separately selected dependency-free core module. Native header/image records hand their bytes directly to it;no additional native host or dependency.
