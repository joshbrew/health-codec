# IHE DEV/PCD optional Node transport

Public import:`health-codec-node/ihe-pcd`. [The manifest](../../../../health-codec/src/integrations/ihe-pcd/integration.json) links the owned source and shared HL7 transport. [IHE-PCD.md](../../../../health-codec/docs/clinical/IHE-PCD.md) covers setup,report-once metric selection,native `.api.transport`,read-only decode,explicit ACK policy and acceptance.

No extra runtime dependency. Existing Node net/TLS is selected only on connect/adopt. The host owns listeners,peer authorization,application/durable acceptance and clinical associations. Nothing acknowledges or downloads a backend automatically.
