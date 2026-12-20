import {
  neuroelectricsNedfDevice,
  type NeuroelectricsNedfDeviceOptions,
} from "health-codec/files/neuroelectrics-nedf";
export type NeuroelectricsNedfFileOptions<M extends boolean = false> = Omit<
  NeuroelectricsNedfDeviceOptions<Record<string, never>, M>,
  "open"
> & {
  /** Explicit host-owned absolute regular-file path;no file is opened at construction. */ readonly path: string;
  /** Default4096,max65535 canonical marker events per requested block. */ readonly maxEvents?: number;
};
/** One lazy bounded Node file handle and shared finite common cursor. Full native header/raw tracks stay on .api.connection();motion getter requires explicit accelerometer:true. */
export function neuroelectricsNedfFileDevice<const M extends boolean = false>(
  options: NeuroelectricsNedfFileOptions<M>,
): ReturnType<typeof neuroelectricsNedfDevice<Record<string, never>, M>>;
