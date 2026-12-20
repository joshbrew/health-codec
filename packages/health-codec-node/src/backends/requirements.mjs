/** Optional peers are never installed or loaded by this inventory. Explicit host installation is the only download path. */
export const nodeBackendRequirements = Object.freeze({
  ros2: Object.freeze({
    package: 'rclnodejs',
    version: '2.2.0',
    specifier: 'rclnodejs',
    install: 'npm install rclnodejs@2.2.0',
    usedBy: Object.freeze(['isolated passive HaptX research ROS2 host']),
  }),
  websocket: Object.freeze({
    package: "ws",
    version: "8.22.0",
    specifier: "ws",
    install: "npm install ws@8.22.0",
    usedBy: Object.freeze([
      "explicit socket server/gateway",
      "Cortex secure socket",
      "Neon status socket",
    ]),
  }),
  "native-ffi": Object.freeze({
    package: "koffi",
    version: "3.3.3",
    specifier: "koffi",
    install: "npm install koffi@3.3.3",
    usedBy: Object.freeze([
      "isolated LSL native host",
      "isolated BrainFlow native host",
      "experimental isolated Teslasuit raw SDK binding",
    ]),
  }),
  "pupil-zmq": Object.freeze({
    package: "zeromq",
    version: "6.8.0",
    specifier: "zeromq",
    install: "npm install zeromq@6.8.0",
    usedBy: Object.freeze(["Pupil Core ZeroMQ transport"]),
  }),
  "snirf-hdf5": Object.freeze({
    package: "h5wasm",
    version: "0.10.3",
    specifier: "h5wasm/node",
    install: "npm install h5wasm@0.10.3",
    usedBy: Object.freeze(["SNIRF HDF5 file worker"]),
  }),
});
export function backendRequirement(id) {
  if (!Object.hasOwn(nodeBackendRequirements, id))
    throw new TypeError("Unknown optional backend");
  return nodeBackendRequirements[id];
}
export class OptionalBackendError extends Error {
  constructor(id, code) {
    const entry = backendRequirement(id);
    super(
      code === "BACKEND_MISSING"
        ? `Optional backend ${entry.package} is not installed. ${entry.install}`
        : `Optional backend ${entry.package} could not load; check its supported runtime/platform.`,
    );
    this.name = "OptionalBackendError";
    this.code = code;
    this.backend = id;
    this.packageName = entry.package;
    this.install = entry.install;
  }
}
/** Presence check only: resolution never evaluates modules, downloads packages, opens devices or discovers native libraries. */
export function nodeBackendStatus(id) {
  const entry = backendRequirement(id);
  try {
    import.meta.resolve(entry.specifier);
    return Object.freeze({ backend: id, installed: true, requirement: entry });
  } catch {
    return Object.freeze({ backend: id, installed: false, requirement: entry });
  }
}
