# Factual source references and original implementation

The original independent file reader references TELEMED's publicly linked research archives:Channel Data Viewer1.0.1,RF Data Control II2.2.6,Python Scripts5 and the MATLAB/Python/LabVIEW research wrapper1.0.1. Exact fetched archive/source/sample hashes and public URLs are recorded in [source.json](source.json). [rf-source.json](rf-source.json) additionally pins the public beamformed RF archive and ten RF recordings. Archive hashes are recorded snapshots,not publisher signatures.

No manufacturer implementation,SDK header,binary,GUI or sample recording is redistributed/imported by this runtime. No permissive license for those archives is assumed. Native scalar/order facts and independent JavaScript parsing code are used;manufacturer names identify compatibility without endorsement or approval.

Development-only reference checks hash-verify the public MATLAB CH0001 loader and three separately supplied recordings,then independently parse their native fields using Python standard-library struct/array. They do not execute vendor MATLAB/Python GUI code,load a DLL or contact a scanner. Reference files remain outside package artifacts. The full password-protected Windows/Android SDK archives were not downloaded;this file route does not grant or presume those access rights.

RF reference checks independently compare all complete records and explicitly reject four published incomplete final records. The native descriptor32 remains separate from serialized signed16 component width; unsigned row times retain an unresolved timebase by default. Only untagged/RF0003 single-plane have published recording evidence; other selected layouts have synthetic contract vectors. No additional vendor runtime or sample files ship.

The final native audit pins15 primary source/manual/project files and two identical public DLL snapshots in [native-source.json](native-source.json). The optional Node inspector ships only original PE parsing code and factual export/hash metadata;no vendor header,implementation or binary is included. These integrity pins are not publisher signatures,SDK entitlement or live runtime acceptance.
