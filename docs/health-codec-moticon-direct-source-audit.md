# Moticon direct access: selected baseline3/3 reviewed

The [final audit](../packages/health-codec/docs/motion/MOTICON-ENDPOINT-AUDIT.md) closes the
selected source/framing/TCP/common/worker baseline3/3. Overall direct-device
coverage stays partial/contract-gated;priority9/bedside monitors is now active.
The independently implemented
[Endpoint byte framing/native session](../packages/health-codec/docs/motion/MOTICON-ENDPOINT.md)
now complements existing [recorded exports and desktop UDP](../packages/health-codec/docs/motion/MOTICON.md).
The new [optional incoming Node TCP route](../packages/health-codec/docs/motion/MOTICON-ENDPOINT-TCP.md)
adds peer selection and canonical worker HTTP/browser access. Both preserve opaque protobuf envelopes;neither decodes sensors
or implement direct BLE. [Machine-readable evidence](../packages/health-codec/evidence/audits/moticon-endpoint-step1-audit.json).

## Source and access boundaries

The manufacturer's [Programmer's Guide](https://moticon.com/wp-content/uploads/2023/09/AN-002-OpenGo-Programmers-Guide-A4-EN-03.04.pdf)
is revision3.4 dated2025-06-24 despite its URL directory. Its12pages/528018bytes
are pinned by SHA256 `8d414b108deeea091999f29e8e9c45d481743f903aa7a819a6c1d4885fc97ad3`.
Relevant framing/access pages were read and visually checked. The guide/manual
and SDK schemas are not redistributed.

| Route | Verified contract | Current implementation / boundary |
| --- | --- | --- |
| Desktop numeric UDP / text exports | Existing explicit-layout/file contracts | Existing typed sensor getters remain unchanged;desktop units must not be assigned to SDK messages |
| Mobile Endpoint | App forwards to custom TCP server;u16BE length-prefixed protobuf;requires common.proto/service.proto | Independent raw framing,owned session,activity/profile handles and optional incoming Node listener implemented;canonical worker/server/browser reuse |
| Direct Insole SDK/BLE | Separate proprietary BLE route;common.proto/insole.proto;live/recording/zero operations described | Exact schemas,GATT/MTU/control/acknowledgment definitions and model captures unavailable in reviewed public material;no implementation claimed |
| ReGo / other models | Distinct product/backend interfaces | No OpenGo compatibility inferred |

The [original research example](https://github.com/Huawei-UTwente/WearableMeasurementSystem/tree/f2560f8fea9464ebf3fedf0619c9ee0b718f9941)
corroborates two-byte big-endian TCP framing and imports separately supplied
`moticon_insole3.proto.service.service_pb2`. It contains no matching schemas.
File blob pins and sizes are in the audit. Code was inspected only;no copying,
execution or distribution. Its first-five-message discard,rounding,unbounded
histories,automatic saving and Xsens controls are not adopted.

Manufacturer [software](https://moticon.com/opengo/software),
[wireless FAQ](https://moticon.com/faqs/opengo-which-wireless-standard-is-used-in-the-sensor-insoles)
and [model comparison](https://moticon.com/comparison) support those distinctions.
The current guide removes the older Mobile SDK;do not reuse old API assumptions.

## Completed and next

Step1/3:source audit plus independent bounded opaque byte reader,exact owned raw
envelopes/shared payload views,canonical cross-integration transport ownership,
typed native `.api` and selected activity/profile handles. Every message remains
available;no protobuf tags,units,sensor fields or commands are guessed.16new tests
and44related regressions pass,with strict types,actual browser module worker,
512 independent synthetic framing envelopes and isolated core-package proof.
These are software checks,not physical captures or sensor-level SDK validation.

Step2/3 complete:optional host-fixed incoming Node TCP listener with explicit peer
policy,bounded demand,deadlines/abort and worker/server composition.17new Node
and69related checks pass,including strict hints,actual browser TCP/worker HTTP
and isolated offline core+Node install. The phone sender is synthetic. Schema
integration stays explicit;applications can interpret bytes using their
authorized matching definitions without changing the raw transport contract.

Step3/3 complete:fixed close-before-bind-failure acknowledgment and contained
reset/missing peer-address handling.6new+86related checks pass,including4096
synthetic envelopes/499592exact bytes,IPv6,idle cancellation,12partial abort/reopens,
actual worker shutdown and fixed-port reuse,strict types,browser and isolated
packages. The final audit records exact remaining source/resource/access followups.
Direct BLE,matching sensor schemas,recording/control semantics and physical
acceptance remain named work. Physical/account acceptance stays priority1,last.
