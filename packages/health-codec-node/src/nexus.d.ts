import type {
  EdfMapping,
  EdfDeviceOptions,
  nexusEdfDevice,
} from "health-codec/local/nexus";
export interface NexusFileOptions<E extends boolean = false> extends Omit<
  EdfDeviceOptions<Record<string, never>, E>,
  "open" | "id" | "format"
> {
  /** Trusted absolute existing EDF/EDF+ file;never accepted from remote setup input. Construction does not open it. */ readonly path: string;
}
/** Existing Node filesystem only;bounded range reads,pinned descriptor and size/mtime checks. Physical exporter acceptance remains separate. */
export function nexusFileDevice<
  const M extends EdfMapping,
  const E extends boolean = false,
>(
  mapping: M,
  options: NexusFileOptions<E>,
): ReturnType<typeof nexusEdfDevice<Record<string, never>, M, E>>;
