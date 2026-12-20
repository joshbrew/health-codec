import type { ViatomAd5SessionOptions, ViatomAd5MetadataFields, ViatomAd5Connection } from "../ad5/types.js";
/** MD1000AF4 SDK12 only. Shared Ad5Data payloads use this model's separate5500/5501 duplex GATT route. */
export interface ViatomMd1000Options extends ViatomAd5SessionOptions {
    readonly profile: "md1000af4-sdk139";
}
export type ViatomMd1000DeviceOptions = Omit<ViatomMd1000Options, "signal">;
export interface ViatomMd1000Metadata extends ViatomAd5MetadataFields {
    readonly profile: "md1000af4-sdk139";
    readonly model: "MD1000AF4";
    readonly sdkModelId: 12;
}
/** Full native shared I/O and explicit stream controls,with literal MD1000 metadata. No ultrasound/audio/clock/query interface is inferred. */
export interface ViatomMd1000Connection extends ViatomAd5Connection<ViatomMd1000Metadata> {
}
