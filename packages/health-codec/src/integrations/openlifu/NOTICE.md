# Source and implementation provenance

This folder contains original JavaScript/TypeScript implementation and documentation of factual Openwater UART layouts. No Openwater Python package, firmware, shared library or planning engine is bundled or imported at runtime.

Primary references:

- [OpenwaterHealth/openlifu-sdk](https://github.com/OpenwaterHealth/openlifu-sdk/tree/85240fce9d9712a5510423ceca77741481758295), commit `85240fce9d9712a5510423ceca77741481758295`: packet envelope/CRC, configuration constants, component and transmitter/console response layouts. Its pinned [LICENSE](https://github.com/OpenwaterHealth/openlifu-sdk/blob/85240fce9d9712a5510423ceca77741481758295/LICENSE) declares Apache-2.0.
- [OpenwaterHealth/openlifu-python](https://github.com/OpenwaterHealth/openlifu-python/tree/b344092119936e8daa2f14e37f52ea02477637bd), commit `b344092119936e8daa2f14e37f52ea02477637bd`: native planning/database JSON field layouts,run snapshots,index records and binary-reference naming. Its pinned [LICENSE](https://github.com/OpenwaterHealth/openlifu-python/blob/b344092119936e8daa2f14e37f52ea02477637bd/LICENSE) declares Apache-2.0. These are independent metadata imports;the planning/simulation runtime is not imported or implemented. Exact file/model coverage is recorded in [exports-source.json](exports-source.json).

Openwater's protocol/class/product names identify compatibility references and do not imply endorsement, regulatory clearance or physical validation. Repository-specific source pins take precedence over general documentation describing other layers' licenses or Python requirements. See [source.json](source.json) for cached-source hashes and the exact selected boundary.

Development-only reference validation loads the separately fetched, hash-checked `uart_packet.py` pure packet class with two framing constants. It neither initializes the SDK package nor imports hardware, scientific or GUI dependencies. Upstream source stays outside the distributable package.

Metadata reference validation inspects hash-checked model AST fields and executes only an isolated pure Run class with a standard JSON encoder substitute. It does not import other planning classes,scientific dependencies or execute planning/sonication. No reference source is bundled.
