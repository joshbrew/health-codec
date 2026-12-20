# AMTI: selected baseline3/3 complete

The bounded observed BSF105 reader,common/native handles and optional readonly
Node worker/HTTP route have completed the selected final source/model/resource
audit. Overall AMTI remains partial/contract-gated. [Final audit](../packages/health-codec/docs/motion/AMTI-AUDIT.md)
and [39-test evidence](../packages/health-codec/evidence/audits/amti-final-audit.json) record exact
coverage,source pins,buffer/metadata hardening and remaining SDK/export/server
contracts. Priority8 now targets Kistler step1/3;physical acceptance is priority1,last.
Historical route evidence remains in AMTI-ROUTES.md and amti-step2-audit.json.

The manufacturer's [downloads](https://www.amti.biz/support/downloads/) lists
USB drivers and a USB SDK route supplied upon request,with examples for several
languages. Its [FAQ](https://www.amti.biz/support/faqs/) distinguishes GEN-5,
OPT-SC and AccuSway/AccuGait/AccuPower-Optimized USB systems. This establishes
possible routes,not complete callable signatures or a raw USB packet format.
No driver or SDK has been installed and no request has been sent to AMTI.

A public vendor-authored reference was found at AMTI Japan:June2010 SDK1.0,
126pages,with configuration/data tables and shutdown/buffer semantics. Printed
pages23/57 were visually checked;the complete PDF is hash-pinned in development
cache. The original-author wrapper1.1.2 source release targets SDK1.3 and was
hash-verified/inspected without installation or execution. Its GitHub repository
was unavailable. These versions do not establish a current Optima DLL ABI.

The pinned original BMClab reader/sample establishes an observed BSF105 profile:
968-byte main header,948-byte instrument headers,little-endian Float64 rows.
The independent implementation retains every native header field and all32
vector slots,raw/reserved bytes,units flag and IEEE values. It applies no SI,
geometry,calibration,name/date or channel-order transform.15 focused tests and
strict hints pass;1000 public-reference rows/6000 values,every header field and
all raw bytes match an independent Python stdlib decoder. Browser Blob-worker
and isolated package proofs use synthetic runtime fixtures;original participant
metadata and source documents are never packaged or printed.

The FAQ also distinguishes Optima's amplifier-applied calibration from a simple
6×6 matrix;`.bcf` setup and fully conditioned analog scale factors are separate
contracts. The adapter must not treat a calibration file as a measurement stream,
assume raw voltages are force,or apply a generic earlier matrix to Optima values.
Historical dates/version notes on the FAQ are context,not a current SDK version pin.

## Selected increments

1. Audit exact SDK declarations,version/platform,metadata,channel units/order,
   timestamps,ownership/buffer lifecycle and error codes. Search public original
   examples and versioned export specifications before declaring a route gated.
2. Implement feasible typed readonly/native/file/common access with explicit
   source/device selection and optional backends. Preserve complete native data;
   force/torque getters require actual unit/axis semantics.
3. Audit model/firmware/calibration and resource/lifecycle/server boundaries.
   Physical acceptance stays priority1,last.

Potential product families remain distinct:GEN-5/Optima signal conditioners,
optimized portable force plates,other analog force/torque transducers and
treadmill/multiplate assemblies. Existing motion-capture routes can forward
their own data but do not establish a direct AMTI SDK or USB implementation.
