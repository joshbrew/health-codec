export type NodeBackendId =
  "websocket" | "native-ffi" | "pupil-zmq" | "snirf-hdf5" | "ros2";
export interface NodeBackendRequirement {
  readonly package: string;
  readonly version: string;
  readonly specifier: string;
  readonly install: string;
  readonly usedBy: readonly string[];
}
/** Informational install instructions only; no runtime detection, downloads or backend evaluation. */
export declare const nodeBackendRequirements: Readonly<
  Record<NodeBackendId, NodeBackendRequirement>
>;
export declare class OptionalBackendError extends Error {
  readonly code: "BACKEND_MISSING" | "BACKEND_LOAD_FAILED";
  readonly backend: NodeBackendId;
  readonly packageName: string;
  readonly install: string;
  constructor(
    id: NodeBackendId,
    code: "BACKEND_MISSING" | "BACKEND_LOAD_FAILED",
  );
}
/** Resolve installed package presence without executing its code. A true result does not establish native/platform/SDK readiness. */
export declare function nodeBackendStatus(
  id: NodeBackendId,
): Readonly<{
  backend: NodeBackendId;
  installed: boolean;
  requirement: NodeBackendRequirement;
}>;
