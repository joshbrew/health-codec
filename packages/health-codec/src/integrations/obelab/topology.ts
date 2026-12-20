export type NirsitModel = "nirsit" | "nirsit-lite-adult" | "nirsit-lite-kids";
export type NirsitLiteModel = Exclude<NirsitModel, "nirsit">;
export type NirsitLiteChannelId =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15
  | 16
  | 17
  | 18
  | 19
  | 20
  | 21;
export interface NirsitLiteChannelReference<
  Model extends NirsitLiteModel = NirsitLiteModel,
  Channel extends NirsitLiteChannelId = NirsitLiteChannelId,
> {
  /** Manufacturer's 2022 channel-table identifier;not an LSL ordinal or a SNIRF column. */
  readonly channel: Channel;
  readonly model: Model;
  readonly sourceIndex: number;
  readonly detectorIndex: number;
  /** Nominal reference spacing,not measured probe coordinates. null preserves conflicting/unspecified Kids auxiliary spacing. */
  readonly separationMm: 8 | 20 | 25 | 30 | 35 | null;
  readonly availability: "documented" | "not-supported-in-reference";
  readonly distanceEvidence:
    | "standard-model-column"
    | "shared-short-channel"
    | "adult-auxiliary"
    | "kids-auxiliary-conflict";
  readonly reference: "obelab-lite-channel-information-2022-page20";
}
// Facts transcribed from the manufacturer's public channel table;no PDF or atlas artwork is redistributed.
const pairs = [
  [1, 1],
  [1, 2],
  [2, 2],
  [1, 5],
  [2, 5],
  [2, 7],
  [3, 5],
  [3, 7],
  [4, 7],
  [3, 9],
  [4, 9],
  [4, 12],
  [5, 9],
  [5, 12],
  [5, 13],
  [1, 3],
  [1, 4],
  [1, 6],
  [5, 11],
  [5, 10],
  [5, 8],
] as const;
const tables = Object.freeze(
  Object.fromEntries(
    (["nirsit-lite-adult", "nirsit-lite-kids"] as const).map((model) => [
      model,
      Object.freeze(
        pairs.map(([sourceIndex, detectorIndex], i) => {
          const channel = i + 1,
            standard = channel <= 15,
            short = channel === 16 || channel === 19,
            unsupported = channel === 18 || channel === 21,
            kids = model === "nirsit-lite-kids";
          return Object.freeze({
            channel,
            model,
            sourceIndex,
            detectorIndex,
            separationMm: standard
              ? kids
                ? 25
                : 30
              : short
                ? 8
                : kids
                  ? null
                  : unsupported
                    ? 35
                    : 20,
            availability: unsupported
              ? "not-supported-in-reference"
              : "documented",
            distanceEvidence: standard
              ? "standard-model-column"
              : short
                ? "shared-short-channel"
                : kids
                  ? "kids-auxiliary-conflict"
                  : "adult-auxiliary",
            reference: "obelab-lite-channel-information-2022-page20",
          });
        }),
      ),
    ]),
  ),
) as Readonly<Record<NirsitLiteModel, readonly NirsitLiteChannelReference[]>>;
/** Return an immutable historical reference row. Does not detect a device,certify current firmware or establish a stream's column order.
 * 18/21 are marked not-supported in this reference. Kids17/18/20/21 distances stay null because table/diagram/manual values differ.
 */
export function nirsitLiteChannel<
  const M extends NirsitLiteModel,
  const C extends NirsitLiteChannelId,
>(model: M, channel: C): NirsitLiteChannelReference<M, C> {
  if (
    !Object.hasOwn(tables, model) ||
    !Number.isInteger(channel) ||
    channel < 1 ||
    channel > 21
  )
    throw new TypeError("Invalid NIRSIT Lite reference selection");
  return tables[model][channel - 1] as NirsitLiteChannelReference<M, C>;
}
