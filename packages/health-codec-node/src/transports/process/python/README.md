# Shared Python process bridge

| Module | Responsibility |
| --- | --- |
| [health_wire.py](health_wire.py) | Reads and writes the same bounded Health Codec wire format as the Node process transport. |
| [native_bridge.py](native_bridge.py) | Dispatches native helper requests and handles idle expiry, failures and shutdown. |
| [declaration_abi.py](declaration_abi.py) | Validates declarations and binds selected native interfaces through Python's `ctypes`. |

These modules use the Python standard library. Each integration owns its entry script, model declarations and vendor dependencies. The host selects the interpreter and any SDK or shared library when starting that route. See [backend requirements](../../../../../health-codec/docs/start/BACKENDS.md).
