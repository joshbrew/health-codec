import type { SnirfBackend, SnirfValue } from "./types.js";
/** Structural subset of h5wasm. Supply an initialized module; no HDF5 code is imported by health-codec. */
export interface SnirfHdf5Module {
  readonly File: new (
    path: string,
    mode: "r",
  ) => SnirfHdf5Group & { close(): void };
  readonly Group: {
    readonly prototype: object;
    [Symbol.hasInstance](value: unknown): boolean;
  };
  readonly Dataset: {
    readonly prototype: object;
    [Symbol.hasInstance](value: unknown): boolean;
  };
  readonly Module: { readonly H5G_GROUP: number; readonly H5G_DATASET: number };
}
export interface SnirfHdf5Group {
  keys(): string[];
  get(path: string): unknown;
  get_type(path: string): number;
  get_link(path: string): string | null;
}
interface Dataset {
  readonly dtype: unknown;
  readonly shape: number[] | null;
  readonly metadata: { readonly size: number };
  readonly value: unknown;
  slice(ranges: number[][]): unknown;
}
/** Browser WORKERFS or Node random-access backend. File is owned and read-only.
 * External/symbolic links, references, compound types and custom filters are not emulated. */
export function createSnirfHdf5Backend(
  h5: SnirfHdf5Module,
  path: string,
): SnirfBackend {
  const file = new h5.File(path, "r");
  return {
    async list(path) {
      const group = path === "/" ? file : file.get(path);
      if (!(group instanceof h5.Group)) throw new TypeError("HDF5 group");
      const g = group as SnirfHdf5Group;
      return g.keys().map((name) => {
        const absolute = (path === "/" ? "" : path) + "/" + name;
        if (g.get_link(absolute)) throw new TypeError("HDF5 symbolic link");
        const type = g.get_type(absolute);
        if (type !== h5.Module.H5G_GROUP && type !== h5.Module.H5G_DATASET)
          throw new TypeError("HDF5 unsupported entry");
        return {
          name,
          kind:
            type === h5.Module.H5G_GROUP
              ? ("group" as const)
              : ("dataset" as const),
        };
      });
    },
    async describe(path) {
      const d = file.get(path);
      if (!(d instanceof h5.Dataset)) throw new TypeError("HDF5 dataset");
      const data = d as Dataset;
      if (typeof data.dtype !== "string")
        throw new TypeError("HDF5 unsupported dtype");
      return {
        path,
        shape: data.shape,
        dtype: data.dtype,
        elementBytes: data.metadata.size,
      };
    },
    async read(path, rows) {
      const d = file.get(path);
      if (!(d instanceof h5.Dataset)) throw new TypeError("HDF5 dataset");
      const data = d as Dataset;
      return (
        rows
          ? data.slice([
              [rows.start!, rows.start! + rows.count!],
              ...data.shape!.slice(1).map(() => []),
            ])
          : data.value
      ) as SnirfValue;
    },
    close: () => file.close(),
  };
}
