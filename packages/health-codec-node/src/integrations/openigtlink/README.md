# OpenIGTLink optional TCP reader

Protocol: **ordered OpenIGTLink messages over explicit unencrypted TCP**. [client.mjs](client.mjs) uses the shared owned [TCP byte port](../../ports.mjs) with demand-driven image reads,cumulative partial-frame deadlines,cancellation and `.api.port`. [Public entry](../../openigtlink.mjs), [types](../../openigtlink.d.ts), [guide](../../../../health-codec/docs/imaging/OPENIGTLINK.md), [route manifest](../../../../health-codec/src/integrations/openigtlink/integration.json).

Only the selected Node TCP transport loads on connection. No SDK,PLUS,Slicer,renderer or reconstruction runtime is installed. Source push configuration,peer/clinical authorization,encrypted host transport,scanner control and physical acceptance remain external. The managed reader sends no control or start/stop requests and does not reconnect or drop frames automatically.

The finite [worker demo](../../../examples/openigtlink-demo.mjs) sends synthetic ultrasound-like2D and MR-like3D IMAGE messages only; these labels do not prove a modality. Actual TCP/worker and independently generated wire fixtures are tested; no hardware or live imaging system is claimed.
