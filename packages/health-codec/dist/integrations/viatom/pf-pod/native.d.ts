import type { ViatomPfPodOptions, ViatomPfPodConnection } from "./types.js";
/** Explicit SDK1.3.9 classic AA55 model policies. PF-10AW-1/PF-10BWS/PF10BW-VE use a different protocol and are excluded.
 * SDK model IDs document the selected registry branch;they are not device-reported identity or discovery aliases.
 */
export declare const viatomPfPodProfiles: Readonly<{
    readonly "POD-2B": Readonly<{
        sdkModelId: 35;
        gatt: Readonly<{
            service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
            command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
            response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "f0";
        serial: true;
    }>;
    readonly "POD-1": Readonly<{
        sdkModelId: 37;
        gatt: Readonly<{
            service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
            command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
            response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "f0";
        serial: true;
    }>;
    readonly "PF-10": Readonly<{
        sdkModelId: 57;
        gatt: Readonly<{
            service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
            command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
            response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "f0";
        serial: true;
    }>;
    readonly "PF-20": Readonly<{
        sdkModelId: 58;
        gatt: Readonly<{
            service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
            command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
            response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "f0";
        serial: true;
    }>;
    readonly S5W: Readonly<{
        sdkModelId: 70;
        gatt: Readonly<{
            service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
            command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
            response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "f0";
        serial: true;
    }>;
    readonly S6W: Readonly<{
        sdkModelId: 80;
        gatt: Readonly<{
            service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
            command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
            response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "f0";
        serial: true;
    }>;
    readonly S7W: Readonly<{
        sdkModelId: 81;
        gatt: Readonly<{
            service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
            command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
            response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "f0";
        serial: true;
    }>;
    readonly S7BW: Readonly<{
        sdkModelId: 83;
        gatt: Readonly<{
            service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
            command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
            response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "f0";
        serial: true;
    }>;
    readonly S6W1: Readonly<{
        sdkModelId: 84;
        gatt: Readonly<{
            service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
            command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
            response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "f0";
        serial: true;
    }>;
    readonly "PF-10AW": Readonly<{
        sdkModelId: 85;
        gatt: Readonly<{
            service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
            command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
            response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "f0";
        serial: true;
    }>;
    readonly "PF-10AW1": Readonly<{
        sdkModelId: 86;
        gatt: Readonly<{
            service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
            command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
            response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "f0";
        serial: true;
    }>;
    readonly "PF-10BW": Readonly<{
        sdkModelId: 87;
        gatt: Readonly<{
            service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
            command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
            response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "f0";
        serial: true;
    }>;
    readonly "PF-10BW1": Readonly<{
        sdkModelId: 88;
        gatt: Readonly<{
            service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
            command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
            response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "f0";
        serial: true;
    }>;
    readonly "PF-20AW": Readonly<{
        sdkModelId: 89;
        gatt: Readonly<{
            service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
            command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
            response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "f0";
        serial: true;
    }>;
    readonly "PF-20B": Readonly<{
        sdkModelId: 90;
        gatt: Readonly<{
            service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
            command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
            response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "f0";
        serial: true;
    }>;
    readonly "POD-1W-WU": Readonly<{
        sdkModelId: 140;
        gatt: Readonly<{
            service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
            command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
            response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "f0";
        serial: true;
    }>;
    readonly "S5W-VU": Readonly<{
        sdkModelId: 141;
        gatt: Readonly<{
            service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
            command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
            response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
        info: "f0";
        serial: true;
    }>;
}>;
export declare const pfPodConfiguration: Readonly<{
    readonly profile: "pf-pod-sdk139";
    readonly family: "pf-pod";
    readonly profiles: Readonly<{
        readonly "POD-2B": Readonly<{
            sdkModelId: 35;
            gatt: Readonly<{
                service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
                command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
                response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "f0";
            serial: true;
        }>;
        readonly "POD-1": Readonly<{
            sdkModelId: 37;
            gatt: Readonly<{
                service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
                command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
                response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "f0";
            serial: true;
        }>;
        readonly "PF-10": Readonly<{
            sdkModelId: 57;
            gatt: Readonly<{
                service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
                command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
                response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "f0";
            serial: true;
        }>;
        readonly "PF-20": Readonly<{
            sdkModelId: 58;
            gatt: Readonly<{
                service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
                command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
                response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "f0";
            serial: true;
        }>;
        readonly S5W: Readonly<{
            sdkModelId: 70;
            gatt: Readonly<{
                service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
                command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
                response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "f0";
            serial: true;
        }>;
        readonly S6W: Readonly<{
            sdkModelId: 80;
            gatt: Readonly<{
                service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
                command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
                response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "f0";
            serial: true;
        }>;
        readonly S7W: Readonly<{
            sdkModelId: 81;
            gatt: Readonly<{
                service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
                command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
                response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "f0";
            serial: true;
        }>;
        readonly S7BW: Readonly<{
            sdkModelId: 83;
            gatt: Readonly<{
                service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
                command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
                response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "f0";
            serial: true;
        }>;
        readonly S6W1: Readonly<{
            sdkModelId: 84;
            gatt: Readonly<{
                service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
                command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
                response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "f0";
            serial: true;
        }>;
        readonly "PF-10AW": Readonly<{
            sdkModelId: 85;
            gatt: Readonly<{
                service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
                command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
                response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "f0";
            serial: true;
        }>;
        readonly "PF-10AW1": Readonly<{
            sdkModelId: 86;
            gatt: Readonly<{
                service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
                command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
                response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "f0";
            serial: true;
        }>;
        readonly "PF-10BW": Readonly<{
            sdkModelId: 87;
            gatt: Readonly<{
                service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
                command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
                response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "f0";
            serial: true;
        }>;
        readonly "PF-10BW1": Readonly<{
            sdkModelId: 88;
            gatt: Readonly<{
                service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
                command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
                response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "f0";
            serial: true;
        }>;
        readonly "PF-20AW": Readonly<{
            sdkModelId: 89;
            gatt: Readonly<{
                service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
                command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
                response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "f0";
            serial: true;
        }>;
        readonly "PF-20B": Readonly<{
            sdkModelId: 90;
            gatt: Readonly<{
                service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
                command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
                response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "f0";
            serial: true;
        }>;
        readonly "POD-1W-WU": Readonly<{
            sdkModelId: 140;
            gatt: Readonly<{
                service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
                command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
                response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "f0";
            serial: true;
        }>;
        readonly "S5W-VU": Readonly<{
            sdkModelId: 141;
            gatt: Readonly<{
                service: "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
                command: "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
                response: "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
                maxWriteBytes: 20;
                maxNotifyBytes: 65536;
            }>;
            info: "f0";
            serial: true;
        }>;
    }>;
}>;
export declare function snapshotPfPod(input: ViatomPfPodOptions): ViatomPfPodOptions;
/** Subscribe and pin native serial plus full F0 INFO before explicitly requested streams.
 * Accepts one granted browser/Capacitor-compatible device or injected host link;never scans or installs a backend.
 * Returns one bounded pull queue with full raw frames,typed queries,optional owned heartbeat and bounded close.
 */
export declare function createViatomPfPod(input: ViatomPfPodOptions): ViatomPfPodConnection;
