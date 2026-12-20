import { SnirfError, validateSnirfSelection } from "health-codec/files/snirf";
import { openSnirfFile } from "../../snirf.mjs";
import {
  nativeObject,
  nativeInteger,
  nativePath,
} from "../../transports/process/native-validation.mjs";
/** Shared host-fixed source/subject/bounds setup for standard-recording family facades. */
export function scopedSnirfFileDevice(input, define) {
  const o = nativeObject(
      input,
      [
        "path",
        "expected",
        "subject",
        "series",
        "batchRows",
        "timeEncoding",
        "maxFileBytes",
        "timeoutMs",
        "maxEntries",
        "maxPoints",
        "maxBytes",
        "maxMetadataBytes",
        "allowUnknownVersion",
      ],
      SnirfError,
    ),
    path = nativePath(o.path, SnirfError),
    selection = validateSnirfSelection({
      expected: o.expected,
      ...(o.subject === undefined ? {} : { subject: o.subject }),
    });
  const file = { path };
  for (const [key, max] of [
    ["maxFileBytes", 4294967296],
    ["timeoutMs", 120000],
    ["maxEntries", 65536],
    ["maxPoints", 8388608],
    ["maxBytes", 67108864],
    ["maxMetadataBytes", 33554432],
  ])
    if (o[key] !== undefined)
      file[key] = nativeInteger(o[key], 1, max, SnirfError);
  if (o.allowUnknownVersion !== undefined) {
    if (typeof o.allowUnknownVersion !== "boolean")
      throw new SnirfError("input");
    file.allowUnknownVersion = o.allowUnknownVersion;
  }
  return define({
    ...selection,
    ...(o.series === undefined ? {} : { series: o.series }),
    ...(o.batchRows === undefined ? {} : { batchRows: o.batchRows }),
    ...(o.timeEncoding === undefined ? {} : { timeEncoding: o.timeEncoding }),
    open: (setup, signal) => {
      nativeObject(setup, [], SnirfError);
      return openSnirfFile({ ...file, signal });
    },
  });
}
