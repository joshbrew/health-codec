# HaptX optional ROS2 host

[Setup,types,queue bounds,cleanup,remote registry and remaining gates](../../../../health-codec/docs/haptics/HAPTX.md).

`health-codec-node/haptx` is the canonical passive host entry. `host.mjs` owns configuration/native-process supervision;`types.d.ts` owns its public I/O shapes;`shared.mjs` owns bounded own-data validation and the24-byte RMW GID representation. `process.mjs` is private:it loads the explicitly selected rclnodejs2.2.0 client only after open/inspection and owns the ROS context,subscriptions,callback queue and parent-loss deadline.

`health-codec-node/haptx/server` independently selects `server.mjs`/`server.d.ts`. The host-pinned registry reuses the existing worker/request-response service and core `haptxRosDevice`;it supplies coordinated budgets and a domain-wide resource key. Native APIs stay local,remote setup cannot retarget the source,and unconfirmed cleanup retains quarantine within that service. Other service instances and OS hosts need the application's ownership policy.

The authoritative research message schemas and common handle live in `health-codec/src/integrations/haptx`. Their source.json records the research/standard ROS pins and the reviewed rclnodejs API commit/hashes. No second codec,alternate observation format or vendor SDK ABI is introduced here. All callbacks cross IPC using the existing canonical health wire.

Import/construction opens no runtime,thread,process,network or device. ROS remains an optional peer and host-installed environment. The final software proofs use synthetic rclnodejs API clients in actual native child/session/HTTP workers and an Edge browser module worker. Actual ROS/RMW/generated interfaces,glove driver/model/firmware and physical acceptance remain separate. Proprietary SDK/model/pneumatic command access is documentation-gated.
