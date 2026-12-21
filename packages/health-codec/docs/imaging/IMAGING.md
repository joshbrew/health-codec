# MRI and ultrasound integration map

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

Reviewed2026-10-24. Imaging needs separate paths for archived studies, reconstructed image/volume streams, raw acquisition data and scanner control. Access to one does not establish the others. Our implemented foundation is [DICOMweb](DICOMWEB.md) for saved native objects/metadata/encoded frames and [OpenIGTLink](OPENIGTLINK.md) for image/volume/transform messages. Neither bundles a vendor SDK, viewer, reconstruction service or scanner-control runtime.

## MRI

| Route | Expected data | Current coverage / next boundary |
| --- | --- | --- |
| Classic MR, Enhanced MR and spectroscopy DICOM objects | Study/series/instance metadata, functional groups, encoded image/frame/bulk bytes; spectroscopy is not ordinary image pixels | Existing generic QIDO/WADO/native JSON route. Per-IOD semantic validation, compressed-pixel decoding and spectroscopy interpretation are not implemented. [MR IOD](https://dicom.nema.org/medical/dicom/current/output/chtml/part03/sect_A.4.html), [Enhanced MR family](https://dicom.nema.org/medical/dicom/current/output/chtml/part03/sect_A.36.html) |
| Reconstructed live images/volumes through an approved OpenIGTLink sender | Native dimensions/components/endian, pixel bytes, subvolumes, geometry, device timestamp and metadata | New independent codec/optional TCP reader. No automatic volume/time-series assembly, modality classification or actual scanner acceptance. [Protocol](https://openigtlink.org/) |
| ISMRMRD/MRD raw acquisition and reconstruction outputs | Complex multi-channel readouts, encoding counters, optional trajectories, XML experiment metadata, image headers, physiological waveforms | [Established ISMRMRD binary codecs and optional owned file/TCP workers](ISMRMRD.md) are implemented. [HDF5 containers](ISMRMRD-HDF5.md) are also implemented through a separate selected native process; [typed experiment/image XML](ISMRMRD-XML.md) is available separately; [newer Yardl MRD](MRD.md) is implemented separately; producer/platform acceptance remains pending. [Official overview](https://ismrmrd.readthedocs.io/en/stable/overview.html) |
| Gadgetron and other reconstruction hosts | Reconstructed images plus explicitly configured reconstruction/service metadata | External backend candidate; no automatic installation, launch or reconstruction job. [Official project](https://github.com/gadgetron/gadgetron) |
| NIfTI1/2, BIDS-oriented files | Native voxel arrays, dimensions, datatype, scaling, spatial transforms, time axes and sidecar provenance | [NIfTI1/2 native file/range readers and optional Node gzip worker](NIFTI.md) are implemented; [BIDS sidecar/provenance resolution](../files/BIDS.md) is separately implemented; full BIDS validation, modality semantics and actual producer-file acceptance remain pending. Do not infer spatial registration or clinically complete acquisition metadata from a NIfTI file. [NIfTI](https://nifti.nimh.nih.gov/nifti-1/index.html), [BIDS specification](https://bids-specification.readthedocs.io/) |
| Pulseq sequence tooling | Pulse/gradient/ADC sequence descriptions | Separate research/control domain; no interpreter, upload or scanner execution is implemented. A sequence file is not an acquisition-data interface. [Official project](https://github.com/pulseq/pulseq) |
| Siemens, GE, Philips, Canon, United Imaging, Bruker systems | Model/software-specific DICOM exports or approved research/raw interfaces | Market audit targets only. No vendor-wide raw driver/control support is claimed. Exact scanner conformance, research agreements, software versions and authorized interface documentation are required |

The established ISMRMRD reader retains coil/sample dimensions, complex layout, trajectory dimensionality, encoding counters, flags, discard/center samples, acquisition/physiology clocks and XML/native metadata. Do not flatten k-space into a reconstructed image or quietly drop auxiliary waveforms. Typed XML and newer Yardl readers are dependency-free selected imports; HDF5/reconstruction runtimes belong in optional selected backends. The newer Yardl MRD format has a separately audited schema/clock boundary and is not treated as fixed earlier headers.

## Ultrasound

The [focused ultrasound and imaging candidate audit](ULTRASOUND.md)
tracks17named device/platform candidates, including Open-LIFU, NeuroFUS PRO/3D,
HIFUPlex, clinical focused systems, and image/RF SDKs. These are research targets,
not implemented direct drivers. The root backlog is the current candidate authority.

| Route | Expected data | Current coverage / next boundary |
| --- | --- | --- |
| DICOM single-/multi-frame US and Enhanced US Volume | Native studies, metadata, cine/frame representations, region/calibration and volume metadata | Existing generic DICOMweb read route. No beamforming, scan conversion, cine timing reconstruction or calibrated spatial interpretation. [Enhanced US Volume](https://dicom.nema.org/medical/dicom/current/output/chtml/part03/sect_A.59.html) |
| OpenIGTLink IMAGE plus separate tracking transforms | Reconstructed B-mode/vector image bytes, subvolumes, wire geometry/timestamps and native metadata where the actual sender supplies them | New codec/optional reader. IMAGE itself does not guarantee RF/IQ/Doppler fields or paired tracked frames. Transform correlation/calibration remains explicit |
| PLUS ultrasound acquisition adapters | Sender/model-specific image or acquisition data exposed by the chosen PLUS build and configuration | Gateway research candidates:BK ProFocus, Clarius CAST/OEM, Interson earlier/current, Philips, Sonix/Ultrasonix, Telemed, Capistrano Labs and US Simulator. These are PLUS's listed routes, not independently validated health-codec device drivers. [Official device matrix](https://pluslib.readthedocs.io/en/latest/devices/index.html) |
| [ARRUS/us4us RF/IQ host output](ARRUS.md) | Explicit selected CPU output, source-native context/probe/TX/RX metadata, RF/IQ scalar/complex bytes and host-labelled axes | Independent bridge/core codec and optional TCP/verified TLS/threaded Python sender implemented; no SDK download, scanner control, implicit GPU transfer or physical acceptance. [Pinned source](https://github.com/us4useu/arrus/tree/09799e6bd2155e4d1c6e44e7db51bc974f5772f8) |
| Clarius research/Cast/OEM | Contract-dependent images and raw/RF/IQ/channel/Doppler data plus metadata | Direct SDK adapter pending. Exact SDK/platform/model, permissions and raw-data package matter; the OpenIGTLink reader does not grant these capabilities. [Manufacturer research platform](https://clarius.com/specialties/research/) |
| Verasonics, Cephasonics and other research ultrasound systems | Hardware/software-specific RF/IQ/channel acquisition, probe/geometry and timing/control metadata | Research targets only; public interface/version/licensing audit and actual hardware access pending. No raw channel/beamforming support claimed |
| Portable/clinical ultrasound outside those audited gateway routes | DICOM export, approved SDK, video output or private acquisition interfaces depending on model | Exact model/conformance review required. Captured video is not raw RF, an authenticated native feed or proof of calibration |

Future RF/IQ adapters must preserve sample rate, ADC format, channel/element order, transmit/receive events, probe geometry, delays, time-zero, units, compression/scan conversion and acquisition clocks. An8-bit grayscale screenshot or generic IMAGE packet cannot recreate missing acquisition information. Vendor SDKs and DSP/beamforming runtimes must remain separate explicit opt-ins.

## Shared data and acceptance boundaries

Use native data alongside source/ownership/provenance. DICOM patient/study UIDs and OpenIGTLink device names are different identity systems; do not join them without an approved association. Device timestamps, host buffer-read time, frame indices, echo/time-point metadata and tracking clocks remain separate. Geometry, partial-volume updates and de-identification/patient access policy need their own host workflow.

Protocol checks and synthetic fixtures establish the implemented wire boundary only. No actual MRI/ultrasound device, PACS, PLUS/Slicer session, research account or patient dataset was used. Vendor/runtime installation, scanner control, clinical interpretation and diagnosis are outside this increment. [Machine roadmap](../../evidence/coverage/imaging-coverage.json) separates implemented shared routes from research/approval gates. OpenICE/DDS and SDC/IHE work remains on the broader [clinical backlog](../clinical/CLINICAL.md).
