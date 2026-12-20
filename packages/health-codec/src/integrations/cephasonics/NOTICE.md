# Source and implementation provenance

This is an original JavaScript byte decoder based on the observable packing/channel-order contract in [SUPRA](https://github.com/IFL-CAMP/supra/tree/d960f9d344a60430ef2c24e62f67ac7331e092e1). Source pins and hashes are recorded in [source.json](source.json). SUPRA is a separate LGPL2.1 project and the manufacturer links it as a supported third-party tool. No SUPRA/CUDA/vendor implementation or dataset is imported or redistributed at runtime.

Development-only comparison can execute the separately supplied hash-checked SUPRA kernel in a temporary scalar C++ harness. The harness removes CUDA launch qualifiers and supplies scalar thread indices without changing the selected kernel's packing/channel-order expressions. Reference source,generated C++/executables and recordings are not package files. Compatibility of that kernel does not establish current CuSDK ABI/server protocol compatibility or calibration.

Manufacturer product descriptions identify CuSDK and US-Server architecture and data offerings;they do not provide the missing versioned C++ declarations or server wire schema. No license/access rights or approval are inferred from product pages. SDK binaries,credentials,platform runtimes and reference code remain outside this package.
