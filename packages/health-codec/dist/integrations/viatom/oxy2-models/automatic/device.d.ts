import type { ViatomOxy2Model } from "../types.js";
import type { ViatomOxy2AutomaticOptions, ViatomOxy2AutomaticMapping } from "./types.js";
/**
 * Inert familiar getters over one bounded push FIFO;start({}) opens/checks INFO and writes only explicitly supplied streams.
 * ppg:'raw-optical' selects paired IR/red feed19;ppg:true selects display feed18. Sleep/HR come from parameters17,XYZ from20.
 * Getter selection does not enable feeds. Native .api.connection().read() exposes each complete correlated packet without common cursor skipping.
 */
export declare function viatomOxy2AutomaticDevice<const M extends ViatomOxy2AutomaticMapping, const N extends ViatomOxy2Model>(mapping: M & Record<Exclude<keyof M, keyof ViatomOxy2AutomaticMapping>, never>, input: Omit<ViatomOxy2AutomaticOptions<N>, "signal">): import("../../../../api/pull.js").PullDeviceDefinition<Record<string, never>, import("../../oxy-auto/types.js").ViatomAutomaticConnection<"oxy2-automatic-sdk139-plaintext", N, Readonly<{
    readonly "O2Ring SF": Readonly<{
        sdkModelId: 219;
        family: "oxy2";
        gatt: Readonly<{
            service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
            command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
            response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly O2MP: Readonly<{
        sdkModelId: 220;
        family: "oxy2";
        gatt: Readonly<{
            service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
            command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
            response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "O2Ring SP": Readonly<{
        sdkModelId: 221;
        family: "oxy2";
        gatt: Readonly<{
            service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
            command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
            response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "O2Ring SC": Readonly<{
        sdkModelId: 226;
        family: "oxy2";
        gatt: Readonly<{
            service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
            command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
            response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "O2Ring S": Readonly<{
        sdkModelId: 124;
        family: "oxy2";
        gatt: Readonly<{
            service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
            command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
            response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "S8-AW": Readonly<{
        sdkModelId: 144;
        family: "oxy2";
        gatt: Readonly<{
            service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
            command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
            response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "Band-WU": Readonly<{
        sdkModelId: 175;
        family: "oxy2";
        gatt: Readonly<{
            service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
            command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
            response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly SHQO2Pro: Readonly<{
        sdkModelId: 180;
        family: "oxy2";
        gatt: Readonly<{
            service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
            command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
            response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "O2RMed S": Readonly<{
        sdkModelId: 227;
        family: "oxy2";
        gatt: Readonly<{
            service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
            command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
            response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
}>[N]["sdkModelId"], "oxy2">, import("../../oxy-auto/types.js").ViatomAutomaticReading<"oxy2"> | {
    readonly kind: "profile";
    readonly profile: import("../../oxy-auto/types.js").ViatomAutomaticMetadata<"oxy2-automatic-sdk139-plaintext", N, Readonly<{
        readonly "O2Ring SF": Readonly<{
            sdkModelId: 219;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly O2MP: Readonly<{
            sdkModelId: 220;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly "O2Ring SP": Readonly<{
            sdkModelId: 221;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly "O2Ring SC": Readonly<{
            sdkModelId: 226;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly "O2Ring S": Readonly<{
            sdkModelId: 124;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly "S8-AW": Readonly<{
            sdkModelId: 144;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly "Band-WU": Readonly<{
            sdkModelId: 175;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly SHQO2Pro: Readonly<{
            sdkModelId: 180;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly "O2RMed S": Readonly<{
            sdkModelId: 227;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
    }>[N]["sdkModelId"], "oxy2">;
}, { readonly [K in (M & Record<Exclude<keyof M, keyof ViatomOxy2AutomaticMapping>, never> extends infer T ? { [K in keyof T]-?: undefined extends T[K] ? never : K; } : never)[keyof M | Exclude<keyof M, keyof ViatomOxy2AutomaticMapping>]]: import("../../../../api/pull.js").PullRoute<import("../../oxy-auto/types.js").ViatomAutomaticConnection<"oxy2-automatic-sdk139-plaintext", N, Readonly<{
    readonly "O2Ring SF": Readonly<{
        sdkModelId: 219;
        family: "oxy2";
        gatt: Readonly<{
            service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
            command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
            response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly O2MP: Readonly<{
        sdkModelId: 220;
        family: "oxy2";
        gatt: Readonly<{
            service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
            command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
            response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "O2Ring SP": Readonly<{
        sdkModelId: 221;
        family: "oxy2";
        gatt: Readonly<{
            service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
            command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
            response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "O2Ring SC": Readonly<{
        sdkModelId: 226;
        family: "oxy2";
        gatt: Readonly<{
            service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
            command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
            response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "O2Ring S": Readonly<{
        sdkModelId: 124;
        family: "oxy2";
        gatt: Readonly<{
            service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
            command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
            response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "S8-AW": Readonly<{
        sdkModelId: 144;
        family: "oxy2";
        gatt: Readonly<{
            service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
            command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
            response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "Band-WU": Readonly<{
        sdkModelId: 175;
        family: "oxy2";
        gatt: Readonly<{
            service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
            command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
            response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly SHQO2Pro: Readonly<{
        sdkModelId: 180;
        family: "oxy2";
        gatt: Readonly<{
            service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
            command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
            response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "O2RMed S": Readonly<{
        sdkModelId: 227;
        family: "oxy2";
        gatt: Readonly<{
            service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
            command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
            response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
}>[N]["sdkModelId"], "oxy2">, import("../../oxy-auto/types.js").ViatomAutomaticReading<"oxy2"> | {
    readonly kind: "profile";
    readonly profile: import("../../oxy-auto/types.js").ViatomAutomaticMetadata<"oxy2-automatic-sdk139-plaintext", N, Readonly<{
        readonly "O2Ring SF": Readonly<{
            sdkModelId: 219;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly O2MP: Readonly<{
            sdkModelId: 220;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly "O2Ring SP": Readonly<{
            sdkModelId: 221;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly "O2Ring SC": Readonly<{
            sdkModelId: 226;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly "O2Ring S": Readonly<{
            sdkModelId: 124;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly "S8-AW": Readonly<{
            sdkModelId: 144;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly "Band-WU": Readonly<{
            sdkModelId: 175;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly SHQO2Pro: Readonly<{
            sdkModelId: 180;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly "O2RMed S": Readonly<{
            sdkModelId: 227;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
    }>[N]["sdkModelId"], "oxy2">;
}> & {
    select(r: import("../../oxy-auto/types.js").ViatomAutomaticReading<"oxy2"> | {
        readonly kind: "profile";
        readonly profile: import("../../oxy-auto/types.js").ViatomAutomaticMetadata<"oxy2-automatic-sdk139-plaintext", N, Readonly<{
            readonly "O2Ring SF": Readonly<{
                sdkModelId: 219;
                family: "oxy2";
                gatt: Readonly<{
                    service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                    command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                    response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                    maxWriteBytes: 20;
                    maxNotifyBytes: 65536;
                }>;
            }>;
            readonly O2MP: Readonly<{
                sdkModelId: 220;
                family: "oxy2";
                gatt: Readonly<{
                    service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                    command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                    response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                    maxWriteBytes: 20;
                    maxNotifyBytes: 65536;
                }>;
            }>;
            readonly "O2Ring SP": Readonly<{
                sdkModelId: 221;
                family: "oxy2";
                gatt: Readonly<{
                    service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                    command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                    response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                    maxWriteBytes: 20;
                    maxNotifyBytes: 65536;
                }>;
            }>;
            readonly "O2Ring SC": Readonly<{
                sdkModelId: 226;
                family: "oxy2";
                gatt: Readonly<{
                    service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                    command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                    response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                    maxWriteBytes: 20;
                    maxNotifyBytes: 65536;
                }>;
            }>;
            readonly "O2Ring S": Readonly<{
                sdkModelId: 124;
                family: "oxy2";
                gatt: Readonly<{
                    service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                    command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                    response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                    maxWriteBytes: 20;
                    maxNotifyBytes: 65536;
                }>;
            }>;
            readonly "S8-AW": Readonly<{
                sdkModelId: 144;
                family: "oxy2";
                gatt: Readonly<{
                    service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                    command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                    response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                    maxWriteBytes: 20;
                    maxNotifyBytes: 65536;
                }>;
            }>;
            readonly "Band-WU": Readonly<{
                sdkModelId: 175;
                family: "oxy2";
                gatt: Readonly<{
                    service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                    command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                    response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                    maxWriteBytes: 20;
                    maxNotifyBytes: 65536;
                }>;
            }>;
            readonly SHQO2Pro: Readonly<{
                sdkModelId: 180;
                family: "oxy2";
                gatt: Readonly<{
                    service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                    command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                    response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                    maxWriteBytes: 20;
                    maxNotifyBytes: 65536;
                }>;
            }>;
            readonly "O2RMed S": Readonly<{
                sdkModelId: 227;
                family: "oxy2";
                gatt: Readonly<{
                    service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                    command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                    response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                    maxWriteBytes: 20;
                    maxNotifyBytes: 65536;
                }>;
            }>;
        }>[N]["sdkModelId"], "oxy2">;
    }): (K extends "heartRate" | "oxygenSaturation" ? import("../../oxy-auto/device.js").ViatomAutomaticSignal<K> : K extends "ppg" ? (M & Record<Exclude<keyof M, keyof ViatomOxy2AutomaticMapping>, never>)[K] extends infer T_1 ? T_1 extends (M & Record<Exclude<keyof M, keyof ViatomOxy2AutomaticMapping>, never>)[K] ? T_1 extends "raw-optical" ? import("../../oxy-s3/types.js").ViatomS3Ppg : import("../../oxy-s3/types.js").ViatomS3Wave : never : never : K extends "accelerometer" ? import("../../oxy-s3/types.js").ViatomS3Accelerometer : K extends "sleep" ? import("../../oxy-s3/types.js").ViatomS3Sleep : K extends "activity" ? import("../../oxy-s3/types.js").ViatomS3Parameters : K extends "events" ? import("../../../../api/types.js").HealthEventBatch<import("../../oxy-auto/types.js").ViatomAutomaticReading<"oxy2">> : import("../../oxy-auto/types.js").ViatomAutomaticMetadata<"oxy2-automatic-sdk139-plaintext", N, Readonly<{
        readonly "O2Ring SF": Readonly<{
            sdkModelId: 219;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly O2MP: Readonly<{
            sdkModelId: 220;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly "O2Ring SP": Readonly<{
            sdkModelId: 221;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly "O2Ring SC": Readonly<{
            sdkModelId: 226;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly "O2Ring S": Readonly<{
            sdkModelId: 124;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly "S8-AW": Readonly<{
            sdkModelId: 144;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly "Band-WU": Readonly<{
            sdkModelId: 175;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly SHQO2Pro: Readonly<{
            sdkModelId: 180;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
        readonly "O2RMed S": Readonly<{
            sdkModelId: 227;
            family: "oxy2";
            gatt: Readonly<{
                service: "e8fb0001-a14b-98f9-831b-4e2941d01248";
                command: "e8fb0002-a14b-98f9-831b-4e2941d01248";
                response: "e8fb0003-a14b-98f9-831b-4e2941d01248";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
        }>;
    }>[N]["sdkModelId"], "oxy2">) | undefined;
}; }>;
