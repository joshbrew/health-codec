# Shared local protocols

Device implementations and profiles live in [their own integration folders](../integrations/README.md). Polar/Bangle clients are under their Bluetooth subfolders; every decoder-backed device has its own profile file and a pointer to any shared family decoder.

This folder owns reusable BLE/Capacitor adapters, serial acquisition/framing/workers, standard BLE characteristics, native HealthKit/Health Connect bridge contracts and packet primitives. The devices registry only imports per-device profiles. Former Polar/Bangle/Wear module locations forward to their canonical source. See [repository layout](../../docs/reference/INTEGRATIONS.md).
