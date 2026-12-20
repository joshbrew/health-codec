import {
  bioGraphDevice,
  type BioGraphDeviceOptions,
  type BioGraphMetric,
} from "health-codec/files/biograph";
export type BioGraphFileOptions<M extends BioGraphMetric> = Omit<
  BioGraphDeviceOptions<Record<string, never>, M>,
  "open"
> & {
  /** Host-owned absolute regular-file path. Construction opens nothing;remote setup cannot choose another file. */
  readonly path: string;
};
/** Selected nine-line/two-column export on the shared async pinned file owner.
 * metric determines the exact getter/stream hints. Original headers,cells and bounded byte access stay on .api.connection().
 * Supply only {} to start;each restart opens a fresh file/cursor. No COM/TCP/vendor runtime or optional backend is loaded.
 */
export function bioGraphFileDevice<const M extends BioGraphMetric>(
  options: BioGraphFileOptions<M>,
): ReturnType<typeof bioGraphDevice<Record<string, never>, M>>;
