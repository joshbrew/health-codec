export class TelemedInspectionError extends Error {
  readonly code:
    "input" | "format" | "capacity" | "integrity" | "io" | "aborted";
  constructor(code: TelemedInspectionError["code"]);
}
export interface TelemedWrapperInspectionOptions {
  /** Explicit absolute local DLL path. Bytes are inspected,never loaded. No URL/download/registry search. */ readonly libraryPath: string;
  /** Optional trusted SHA256 for these inspected bytes. A match does not certify runtime compatibility or future contents of this path. */ readonly expectedSha256?: string;
  /** File snapshot bound:default16MiB,max64MiB. Checked before allocation;not an exact heap budget. */ readonly maxFileBytes?: number;
  /** Cancellation checked around bounded local-file reads and before metadata parsing. Does not interrupt a kernel I/O call already pending. */ readonly signal?: AbortSignal;
}
export interface TelemedWrapperInspection {
  /** Exact PE COFF machine word. Unknown machines remain explicit. */ readonly machine: number;
  readonly architecture: "ia32" | "x64" | "arm64" | "unknown";
  readonly peFormat: "PE32" | "PE32+";
  readonly sections: number;
  /** Sorted nonzero named PE exports. Ordinal-only functions are counted separately;forwarders remain explicit. */ readonly exportNames: readonly string[];
  readonly forwardedExports: readonly Readonly<{
    name: string;
    target: string;
  }>[];
  readonly unnamedExports: number;
  readonly fileBytes: number;
  readonly sha256: string;
  readonly expectedSha256Matched: true | null;
  /** Version of the pinned public source package,not a runtime getter or installed SDK identification. */ readonly sourcePackageVersion: "1.0.1";
  /** Matching public DLL snapshots from the pinned package. Matching one does not make it a supported live backend. */ readonly matchedSnapshots: readonly string[];
  /** Required exports absent,zero-address or forwarded. No native entry point is resolved/called. */ readonly missingExports: readonly string[];
  readonly unexpectedExports: readonly string[];
  readonly expectedExportsPresent: boolean;
  readonly processPlatform: string;
  readonly processArchitecture: string;
  readonly architectureMatchesProcess: boolean;
  readonly platformMatches: boolean;
  readonly inspectionOnly: true;
  readonly libraryLoaded: false;
  readonly nativeDeviceAccess: false;
  readonly runtimeCompatibilityVerified: false;
  /** Audited implementation issues that remain before live native integration. These are not checks satisfied by a matching DLL hash. */ readonly blockers: readonly (
    | "implicit-scan-start"
    | "unbounded-native-wait"
    | "unsynchronized-global-buffers"
    | "copy-time-not-acquisition-time"
    | "unverified-image-buffer-layout"
    | "unverified-runtime-and-shutdown"
  )[];
}
/** Bounded read-only inspection of one explicitly selected DLL;no FFI/COM/backend install or scanner access. */
export function inspectTelemedWrapper(
  options: TelemedWrapperInspectionOptions,
): Promise<TelemedWrapperInspection>;
