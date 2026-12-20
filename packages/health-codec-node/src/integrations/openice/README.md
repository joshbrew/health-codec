# Optional OpenICE DDS process

Public `health-codec-node/openice`. `client.mjs` owns framed pipes,temporary XML,deadlines and cleanup;`bridge.py` owns the selected RTI runtime and all native calls on one Python main thread. Native DDS may create its own bounded middleware threads. No SDK/interpreter/binary is bundled or downloaded.

Core types,scope validation,DDS reader XML,profile selection and snapshot decoding live in the matching `health-codec/src/integrations/openice` folder. See [OPENICE.md](../../../../health-codec/docs/clinical/OPENICE.md). Runtime imports are explicit;only exact RTI Connector1.2.4 is admitted by this compatibility backend. Its upstream deprecation/licensing/platform limits remain explicit;other DDS implementations can use the core connection interface.
