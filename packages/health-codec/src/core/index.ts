/** Small, explicit plugin trees. Each branch loads only the adapters supplied by its host. */
export interface Plugin<Options = unknown, Connection = unknown> {
  connect(options: Options): Promise<Connection>;
}
export interface HealthCodecPlugins {
  cloud?: Record<string, unknown>;
  local?: {
    bluetooth?: Record<string, unknown>;
    serial?: Record<string, unknown>;
    native?: Record<string, unknown>;
  };
  bridges?: { lsl?: unknown; brainflow?: unknown; [name: string]: unknown };
  processing?: Record<string, unknown>;
}
/** Returns the same typed tree: no runtime registry, global state, eager imports or inferred permissions. */
export function createHealthCodec<T extends HealthCodecPlugins>(plugins: T): Readonly<T> {
  return Object.freeze(plugins);
}

export { createSource, type SourceIdentity } from 'dynamic-signal-filter/source';
