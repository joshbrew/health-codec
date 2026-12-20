/** Authored TypeScript shapes derived from the published Inverse 3.5.0 interface facts.
 * Source hashes,known gaps and generator rules:source.json. No vendor prose or runtime is bundled.
 * Optionality follows the schemas;readers validate the selected envelope separately. */
export type HaplyJson = null | boolean | number | string | readonly HaplyJson[] | {
    readonly [key: string]: HaplyJson;
};
/** Native Ws InitialInventoryPayload;no defaults or unit conversions. */
export type HaplyWsInitialInventoryPayload = {
    readonly "session_id"?: number;
    readonly "inverse3"?: readonly (HaplyWsInverse3InitialInventory)[];
    readonly "verse_grip"?: readonly (HaplyWsVerseGripInitialInventory)[];
    readonly "wireless_verse_grip"?: readonly (HaplyWsWirelessVerseGripInitialInventory)[];
    readonly "custom_verse_grip"?: readonly (HaplyWsCustomVerseGripInitialInventory)[];
};
/** Native Ws StateUpdatePayload;no defaults or unit conversions. */
export type HaplyWsStateUpdatePayload = {
    readonly "session_id"?: number;
    readonly "inverse3"?: readonly (HaplyWsInverse3StateUpdate)[];
    readonly "verse_grip"?: readonly (HaplyWsVerseGripStateUpdate)[];
    readonly "wireless_verse_grip"?: readonly (HaplyWsWirelessVerseGripStateUpdate)[];
    readonly "custom_verse_grip"?: readonly (HaplyWsCustomVerseGripStateUpdate)[];
};
/** Native Ws ClientCommandPayload;no defaults or unit conversions. */
export type HaplyWsClientCommandPayload = {
    readonly "session_id"?: number;
    readonly "session"?: HaplyWsSessionCommands;
    readonly "inverse3"?: readonly (HaplyWsInverse3DeviceCommand)[];
    readonly "verse_grip"?: readonly (HaplyWsVerseGripDeviceCommand)[];
    readonly "wireless_verse_grip"?: readonly (HaplyWsWirelessVerseGripDeviceCommand)[];
};
/** Native Ws SessionCommands;no defaults or unit conversions. */
export type HaplyWsSessionCommands = {
    readonly "force_render_full_state"?: {
        readonly "execute"?: boolean;
    };
    readonly "set_transform"?: {
        readonly "transform"?: HaplyWsTransform;
        readonly "execute"?: boolean;
    };
    readonly "configure"?: HaplyWsSessionConfigure;
};
/** Native Ws SessionConfigure;no defaults or unit conversions. */
export type HaplyWsSessionConfigure = {
    readonly "profile"?: {
        readonly "name"?: string;
        readonly "required_version"?: string;
        readonly "execute"?: boolean;
    };
    readonly "basis"?: {
        readonly "permutation"?: string;
        readonly "execute"?: boolean;
    };
};
/** Native Ws Inverse3DeviceCommand;no defaults or unit conversions. */
export type HaplyWsInverse3DeviceCommand = {
    readonly "device_id"?: string;
    readonly "configure"?: HaplyWsInverse3Configure;
    readonly "commands"?: HaplyWsInverse3Commands;
};
/** Native Ws Inverse3Configure;no defaults or unit conversions. */
export type HaplyWsInverse3Configure = {
    readonly "preset"?: {
        readonly "preset"?: "device_defaults" | "arm_front" | "arm_front_centered" | "led_front" | "led_front_centered" | "custom";
        readonly "execute"?: boolean;
    };
    readonly "basis"?: {
        readonly "permutation"?: string;
        readonly "execute"?: boolean;
    }; /** Native mount transform;input wrapping and snapshot layout differ. */
    readonly "mount"?: {
        readonly "transform"?: HaplyWsTransform;
        readonly "execute"?: boolean;
    };
    readonly "damping"?: {
        readonly "scalar"?: number;
        readonly "vector"?: HaplyWsVec3;
        readonly "execute"?: boolean;
    };
    readonly "force_gate"?: {
        readonly "gain"?: number;
        readonly "execute"?: boolean;
    };
    readonly "navigation"?: HaplyWsNavigationConfigureCommand;
};
/** Native Ws NavigationConfigureCommand;no defaults or unit conversions. */
export type HaplyWsNavigationConfigureCommand = {
    readonly "execute"?: boolean;
    readonly "mode": HaplyWsNavigationMode;
    readonly "bubble"?: HaplyWsBubbleNavigationSettings;
};
/** Native Ws SdfShape;no defaults or unit conversions. */
export type HaplyWsSdfShape = {
    readonly "primitive"?: string;
    readonly "parameters"?: {
        readonly [key: string]: HaplyJson;
    };
};
/** Native Ws BubbleCenterSettings;no defaults or unit conversions. */
export type HaplyWsBubbleCenterSettings = {
    readonly "position"?: HaplyWsVec3;
    readonly "relative"?: boolean;
    readonly "follow"?: boolean; /** Native float. Minimum 0. */
    readonly "speed"?: number;
};
/** Native Ws CollisionDetectionSettings;no defaults or unit conversions. */
export type HaplyWsCollisionDetectionSettings = {
    readonly "enabled"?: boolean; /** Native float. */
    readonly "force_threshold"?: number; /** Native float. */
    readonly "inflate_ratio"?: number; /** Native float. Maximum 1. */
    readonly "exit_ratio"?: number;
};
/** Native Ws BubbleNavigationSettings;no defaults or unit conversions. */
export type HaplyWsBubbleNavigationSettings = {
    readonly "center"?: HaplyWsBubbleCenterSettings;
    readonly "shape"?: HaplyWsSdfShape; /** Native float. */
    readonly "velocity_zone_width"?: number; /** Native float. */
    readonly "max_velocity"?: number;
    readonly "velocity_ease"?: string;
    readonly "reset_velocity_on_entry"?: boolean; /** Native float. */
    readonly "bump_width"?: number; /** Native float. */
    readonly "bump_stiffness"?: number; /** Native float. */
    readonly "spring_inner"?: number; /** Native float. */
    readonly "spring_surface"?: number; /** Native float. */
    readonly "spring_outer"?: number; /** Native float. */
    readonly "wall_stiffness"?: number; /** Native float. */
    readonly "damping_inner"?: number; /** Native float. */
    readonly "damping_surface"?: number; /** Native float. */
    readonly "damping_outer"?: number;
    readonly "rotation_enabled"?: boolean;
    readonly "scale_enabled"?: boolean;
    readonly "collision_detection"?: HaplyWsCollisionDetectionSettings;
};
/** Native Ws NavigationMode;no defaults or unit conversions. */
export type HaplyWsNavigationMode = "disabled" | "bubble";
/** Native Ws NavigationConfigOutput;no defaults or unit conversions. */
export type HaplyWsNavigationConfigOutput = {
    readonly "bubble"?: HaplyWsBubbleNavigationSettings;
};
/** Native Ws NavigationStateOutput;no defaults or unit conversions. */
export type HaplyWsNavigationStateOutput = {
    readonly "bubble"?: {
        readonly "center"?: HaplyWsVec3; /** Native float. */
        readonly "collision_extra_inflate"?: number;
    };
};
/** Native Ws NavigationStatus;no defaults or unit conversions. */
export type HaplyWsNavigationStatus = {
    readonly "mode"?: HaplyWsNavigationMode;
};
/** Native Ws NavigationStreamingOutput;no defaults or unit conversions. */
export type HaplyWsNavigationStreamingOutput = {
    readonly "state"?: HaplyWsNavigationStateOutput; /** Native reported flags;not physical control acknowledgement. */
    readonly "status"?: HaplyWsNavigationStatus; /** Full native configuration;absence is not a default configuration. */
    readonly "config"?: HaplyWsNavigationConfigOutput;
};
/** Native Ws Inverse3Commands;no defaults or unit conversions. */
export type HaplyWsInverse3Commands = {
    readonly "set_cursor_force"?: {
        readonly "vector"?: HaplyWsVec3;
        readonly "execute"?: boolean;
    };
    readonly "set_cursor_position"?: {
        readonly "position"?: HaplyWsVec3;
        readonly "execute"?: boolean;
    };
    readonly "set_angular_torques"?: {
        readonly "torques"?: HaplyWsVec3A;
        readonly "execute"?: boolean;
    }; /** Native value;guide/schema unit conflict is unresolved. No conversion. */
    readonly "set_angular_position"?: {
        readonly "angles"?: HaplyWsVec3A;
        readonly "execute"?: boolean;
    };
    readonly "set_transform"?: {
        readonly "transform"?: HaplyWsTransform;
        readonly "execute"?: boolean;
    };
    readonly "probe_position"?: {
        readonly "execute"?: boolean;
    };
};
/** Native Ws VerseGripDeviceCommand;no defaults or unit conversions. */
export type HaplyWsVerseGripDeviceCommand = {
    readonly "device_id"?: string;
    readonly "configure"?: HaplyWsVerseGripConfigure;
    readonly "commands"?: {
        readonly "set_transform"?: {
            readonly "transform"?: HaplyWsTransform;
            readonly "execute"?: boolean;
        };
        readonly "probe_orientation"?: {
            readonly "execute"?: boolean;
        };
    };
};
/** Native Ws VerseGripConfigure;no defaults or unit conversions. */
export type HaplyWsVerseGripConfigure = {
    readonly "preset"?: {
        readonly "preset"?: string;
        readonly "execute"?: boolean;
    };
    readonly "basis"?: {
        readonly "permutation"?: string;
        readonly "execute"?: boolean;
    }; /** Native mount transform;input wrapping and snapshot layout differ. */
    readonly "mount"?: {
        readonly "transform"?: HaplyWsTransform;
        readonly "execute"?: boolean;
    };
};
/** Native Ws WirelessVerseGripDeviceCommand;no defaults or unit conversions. */
export type HaplyWsWirelessVerseGripDeviceCommand = {
    readonly "device_id"?: string;
    readonly "configure"?: HaplyWsVerseGripConfigure;
    readonly "commands"?: {
        readonly "set_transform"?: {
            readonly "transform"?: HaplyWsTransform;
            readonly "execute"?: boolean;
        };
        readonly "set_extension_data"?: {
            readonly "extension_data"?: readonly (number)[];
            readonly "execute"?: boolean;
        };
        readonly "probe_orientation"?: {
            readonly "execute"?: boolean;
        };
    };
};
/** Native Ws Vec3;no defaults or unit conversions. */
export type HaplyWsVec3 = {
    readonly "x"?: number; /** Native float. */
    readonly "y"?: number; /** Native float. */
    readonly "z"?: number;
};
/** Native Ws Vec3A;no defaults or unit conversions. */
export type HaplyWsVec3A = {
    readonly "a0"?: number; /** Native float. */
    readonly "a1"?: number; /** Native float. */
    readonly "a2"?: number;
};
/** Native Ws Quat;no defaults or unit conversions. */
export type HaplyWsQuat = {
    readonly "x"?: number; /** Native float. */
    readonly "y"?: number; /** Native float. */
    readonly "z"?: number; /** Native float. */
    readonly "w"?: number;
};
/** Native Ws Transform;no defaults or unit conversions. */
export type HaplyWsTransform = {
    readonly "position"?: HaplyWsVec3;
    readonly "rotation"?: HaplyWsQuat;
    readonly "scale"?: HaplyWsVec3;
};
/** Native Ws Inverse3InitialInventory;no defaults or unit conversions. */
export type HaplyWsInverse3InitialInventory = {
    readonly "device_id"?: string; /** Full native configuration;absence is not a default configuration. */
    readonly "config"?: HaplyWsInverse3Config; /** Native source state;no fabricated acquisition clock. */
    readonly "state"?: HaplyWsInverse3State; /** Native reported flags;not physical control acknowledgement. */
    readonly "status"?: HaplyWsInverse3Status;
};
/** Native Ws VerseGripInitialInventory;no defaults or unit conversions. */
export type HaplyWsVerseGripInitialInventory = {
    readonly "device_id"?: string; /** Full native configuration;absence is not a default configuration. */
    readonly "config"?: HaplyWsVerseGripConfig; /** Native source state;no fabricated acquisition clock. */
    readonly "state"?: HaplyWsVerseGripState; /** Native reported flags;not physical control acknowledgement. */
    readonly "status"?: HaplyWsVerseGripStatus;
};
/** Native Ws WirelessVerseGripInitialInventory;no defaults or unit conversions. */
export type HaplyWsWirelessVerseGripInitialInventory = {
    readonly "device_id"?: string; /** Full native configuration;absence is not a default configuration. */
    readonly "config"?: HaplyWsWirelessVerseGripConfig; /** Native source state;no fabricated acquisition clock. */
    readonly "state"?: (HaplyWsWirelessVerseGripState | HaplyWsRukoTranslatedState | HaplyWsKingfisherTranslatedState); /** Native reported flags;not physical control acknowledgement. */
    readonly "status"?: HaplyWsWirelessVerseGripStatus;
};
/** Native Ws Inverse3StateUpdate;no defaults or unit conversions. */
export type HaplyWsInverse3StateUpdate = {
    readonly "device_id"?: string; /** Native source state;no fabricated acquisition clock. */
    readonly "state"?: HaplyWsInverse3State; /** Native reported flags;not physical control acknowledgement. */
    readonly "status"?: HaplyWsInverse3Status;
};
/** Native Ws VerseGripStateUpdate;no defaults or unit conversions. */
export type HaplyWsVerseGripStateUpdate = {
    readonly "device_id"?: string; /** Native source state;no fabricated acquisition clock. */
    readonly "state"?: HaplyWsVerseGripState; /** Native reported flags;not physical control acknowledgement. */
    readonly "status"?: HaplyWsVerseGripStatus;
};
/** Native Ws WirelessVerseGripStateUpdate;no defaults or unit conversions. */
export type HaplyWsWirelessVerseGripStateUpdate = {
    readonly "device_id"?: string; /** Native source state;no fabricated acquisition clock. */
    readonly "state"?: (HaplyWsWirelessVerseGripState | HaplyWsRukoTranslatedState | HaplyWsKingfisherTranslatedState); /** Native reported flags;not physical control acknowledgement. */
    readonly "status"?: HaplyWsWirelessVerseGripStatus;
};
/** Native Ws CustomVerseGripStateUpdate;no defaults or unit conversions. */
export type HaplyWsCustomVerseGripStateUpdate = {
    readonly "device_id"?: string; /** Native source state;no fabricated acquisition clock. */
    readonly "state"?: HaplyWsRawExtendedState; /** Native reported flags;not physical control acknowledgement. */
    readonly "status"?: HaplyWsWirelessVerseGripStatus;
};
/** Native Ws Inverse3Config;no defaults or unit conversions. */
export type HaplyWsInverse3Config = {
    readonly "type"?: string;
    readonly "port"?: string;
    readonly "device_info"?: {
        readonly "major_version"?: number;
        readonly "minor_version"?: number;
        readonly "id"?: string;
        readonly "device_type"?: number;
        readonly "uuid"?: string;
    };
    readonly "extended_device_id"?: string;
    readonly "extended_firmware_version"?: string;
    readonly "gravity_compensation"?: {
        readonly "enabled"?: boolean; /** Native float. */
        readonly "scaling_factor"?: number;
    };
    readonly "handedness"?: "left" | "right";
    readonly "streaming_mode"?: string;
    readonly "torque_scaling"?: {
        readonly "enabled"?: boolean;
    };
    readonly "home_return"?: {
        readonly "enabled"?: boolean;
    };
    readonly "filters"?: {
        readonly "force_gate"?: {
            readonly "gain"?: number;
        };
        readonly "damping"?: {
            readonly "scalar"?: number;
        };
    };
    readonly "preset"?: string;
    readonly "basis"?: {
        readonly "permutation"?: string;
    }; /** Native mount transform;input wrapping and snapshot layout differ. */
    readonly "mount"?: HaplyWsTransform;
    readonly "navigation"?: HaplyWsNavigationConfigOutput;
};
/** Native Ws VerseGripConfig;no defaults or unit conversions. */
export type HaplyWsVerseGripConfig = {
    readonly "type"?: string;
    readonly "port"?: string;
    readonly "preset"?: string;
    readonly "basis"?: {
        readonly "permutation"?: string;
    }; /** Native mount transform;input wrapping and snapshot layout differ. */
    readonly "mount"?: HaplyWsTransform;
};
/** Native Ws WirelessVerseGripConfig;no defaults or unit conversions. */
export type HaplyWsWirelessVerseGripConfig = {
    readonly "type"?: string; /** Native hardware subtype;do not infer from structurally overlapping state fields. */
    readonly "sub_type"?: "stylus" | "prototype" | "ruko" | "kingfisher";
    readonly "port"?: string;
    readonly "major_version"?: number;
    readonly "minor_version"?: number;
    readonly "hardware_version"?: number;
    readonly "streaming_mode"?: string;
    readonly "preset"?: string;
    readonly "basis"?: {
        readonly "permutation"?: string;
    }; /** Native mount transform;input wrapping and snapshot layout differ. */
    readonly "mount"?: HaplyWsTransform;
};
/** Native Ws Inverse3State;no defaults or unit conversions. */
export type HaplyWsInverse3State = {
    readonly "cursor_position"?: HaplyWsVec3; /** Metres per second in the active application coordinate system. */
    readonly "cursor_velocity"?: HaplyWsVec3; /** Native value;guide/schema unit conflict is unresolved. No conversion. */
    readonly "angular_position"?: HaplyWsVec3A; /** Native value;guide/schema unit conflict is unresolved. No conversion. */
    readonly "angular_velocity"?: HaplyWsVec3A; /** Named native quaternion;no coordinate conversion. */
    readonly "body_orientation"?: HaplyWsQuat; /** Service control value;not an independently measured physical load. */
    readonly "current_cursor_force"?: HaplyWsVec3;
    readonly "current_cursor_position"?: HaplyWsVec3;
    readonly "current_angular_torques"?: HaplyWsVec3A; /** Native value;guide/schema unit conflict is unresolved. No conversion. */
    readonly "current_angular_position"?: HaplyWsVec3A;
    readonly "control_domain"?: "cartesian" | "angular"; /** Source mode label;no inferred transition. */
    readonly "control_mode"?: "force" | "position" | "idle";
    readonly "transform"?: HaplyWsTransform;
    readonly "transform_velocity"?: HaplyWsTransform;
    readonly "navigation"?: HaplyWsNavigationStateOutput;
};
/** Native Ws VerseGripState;no defaults or unit conversions. */
export type HaplyWsVerseGripState = {
    readonly "button"?: boolean;
    readonly "hall"?: number; /** Named quaternion components;no reordering or normalization. */
    readonly "orientation"?: HaplyWsQuat;
    readonly "transform"?: HaplyWsTransform;
    readonly "transform_velocity"?: HaplyWsTransform;
};
/** Native Ws WirelessVerseGripState;no defaults or unit conversions. */
export type HaplyWsWirelessVerseGripState = {
    readonly "battery_level"?: number; /** Native float. */
    readonly "battery_voltage"?: number;
    readonly "buttons"?: {
        readonly "a"?: boolean;
        readonly "b"?: boolean;
        readonly "c"?: boolean;
    };
    readonly "hall"?: number; /** Named quaternion components;no reordering or normalization. */
    readonly "orientation"?: HaplyWsQuat;
    readonly "transform"?: HaplyWsTransform;
    readonly "transform_velocity"?: HaplyWsTransform;
};
/** Native Ws RukoTranslatedState;no defaults or unit conversions. */
export type HaplyWsRukoTranslatedState = {
    readonly "battery_level"?: number; /** Native float. */
    readonly "battery_voltage"?: number;
    readonly "buttons"?: {
        readonly "up"?: boolean;
        readonly "down"?: boolean;
        readonly "left"?: boolean;
        readonly "right"?: boolean;
    };
    readonly "trigger"?: number;
    readonly "wheel"?: number;
    readonly "hall"?: number; /** Named quaternion components;no reordering or normalization. */
    readonly "orientation"?: HaplyWsQuat;
    readonly "transform"?: HaplyWsTransform;
    readonly "transform_velocity"?: HaplyWsTransform;
};
/** Native Ws KingfisherTranslatedState;no defaults or unit conversions. */
export type HaplyWsKingfisherTranslatedState = {
    readonly "battery_level"?: number; /** Native float. */
    readonly "battery_voltage"?: number;
    readonly "buttons"?: {
        readonly "a"?: boolean;
        readonly "b"?: boolean;
        readonly "c"?: boolean;
        readonly "d"?: boolean;
        readonly "e"?: boolean;
        readonly "f"?: boolean;
    };
    readonly "trigger"?: number;
    readonly "hall"?: number; /** Named quaternion components;no reordering or normalization. */
    readonly "orientation"?: HaplyWsQuat;
    readonly "transform"?: HaplyWsTransform;
    readonly "transform_velocity"?: HaplyWsTransform;
};
/** Native Ws RawExtendedState;no defaults or unit conversions. */
export type HaplyWsRawExtendedState = (HaplyWsWirelessVerseGripState & {
    readonly "extension_data"?: readonly (number)[];
});
/** Native Ws CustomVerseGripInitialInventory;no defaults or unit conversions. */
export type HaplyWsCustomVerseGripInitialInventory = {
    readonly "device_id"?: string; /** Full native configuration;absence is not a default configuration. */
    readonly "config"?: HaplyWsWirelessVerseGripConfig; /** Native source state;no fabricated acquisition clock. */
    readonly "state"?: HaplyWsRawExtendedState; /** Native reported flags;not physical control acknowledgement. */
    readonly "status"?: HaplyWsWirelessVerseGripStatus;
};
/** Native Ws Inverse3Status;no defaults or unit conversions. */
export type HaplyWsInverse3Status = {
    readonly "calibrated"?: boolean;
    readonly "in_use"?: boolean;
    readonly "power_supply"?: boolean;
    readonly "ready"?: boolean;
    readonly "started"?: boolean;
    readonly "navigation"?: HaplyWsNavigationStatus;
};
/** Native Ws VerseGripStatus;no defaults or unit conversions. */
export type HaplyWsVerseGripStatus = {
    readonly "error"?: number;
    readonly "ready"?: boolean;
};
/** Native Ws WirelessVerseGripStatus;no defaults or unit conversions. */
export type HaplyWsWirelessVerseGripStatus = {
    readonly "connected"?: boolean;
    readonly "awake"?: boolean;
    readonly "ready"?: boolean;
};
export interface HaplyWsSchemaTypes {
    readonly "InitialInventoryPayload": HaplyWsInitialInventoryPayload;
    readonly "StateUpdatePayload": HaplyWsStateUpdatePayload;
    readonly "ClientCommandPayload": HaplyWsClientCommandPayload;
    readonly "SessionCommands": HaplyWsSessionCommands;
    readonly "SessionConfigure": HaplyWsSessionConfigure;
    readonly "Inverse3DeviceCommand": HaplyWsInverse3DeviceCommand;
    readonly "Inverse3Configure": HaplyWsInverse3Configure;
    readonly "NavigationConfigureCommand": HaplyWsNavigationConfigureCommand;
    readonly "SdfShape": HaplyWsSdfShape;
    readonly "BubbleCenterSettings": HaplyWsBubbleCenterSettings;
    readonly "CollisionDetectionSettings": HaplyWsCollisionDetectionSettings;
    readonly "BubbleNavigationSettings": HaplyWsBubbleNavigationSettings;
    readonly "NavigationMode": HaplyWsNavigationMode;
    readonly "NavigationConfigOutput": HaplyWsNavigationConfigOutput;
    readonly "NavigationStateOutput": HaplyWsNavigationStateOutput;
    readonly "NavigationStatus": HaplyWsNavigationStatus;
    readonly "NavigationStreamingOutput": HaplyWsNavigationStreamingOutput;
    readonly "Inverse3Commands": HaplyWsInverse3Commands;
    readonly "VerseGripDeviceCommand": HaplyWsVerseGripDeviceCommand;
    readonly "VerseGripConfigure": HaplyWsVerseGripConfigure;
    readonly "WirelessVerseGripDeviceCommand": HaplyWsWirelessVerseGripDeviceCommand;
    readonly "Vec3": HaplyWsVec3;
    readonly "Vec3A": HaplyWsVec3A;
    readonly "Quat": HaplyWsQuat;
    readonly "Transform": HaplyWsTransform;
    readonly "Inverse3InitialInventory": HaplyWsInverse3InitialInventory;
    readonly "VerseGripInitialInventory": HaplyWsVerseGripInitialInventory;
    readonly "WirelessVerseGripInitialInventory": HaplyWsWirelessVerseGripInitialInventory;
    readonly "Inverse3StateUpdate": HaplyWsInverse3StateUpdate;
    readonly "VerseGripStateUpdate": HaplyWsVerseGripStateUpdate;
    readonly "WirelessVerseGripStateUpdate": HaplyWsWirelessVerseGripStateUpdate;
    readonly "CustomVerseGripStateUpdate": HaplyWsCustomVerseGripStateUpdate;
    readonly "Inverse3Config": HaplyWsInverse3Config;
    readonly "VerseGripConfig": HaplyWsVerseGripConfig;
    readonly "WirelessVerseGripConfig": HaplyWsWirelessVerseGripConfig;
    readonly "Inverse3State": HaplyWsInverse3State;
    readonly "VerseGripState": HaplyWsVerseGripState;
    readonly "WirelessVerseGripState": HaplyWsWirelessVerseGripState;
    readonly "RukoTranslatedState": HaplyWsRukoTranslatedState;
    readonly "KingfisherTranslatedState": HaplyWsKingfisherTranslatedState;
    readonly "RawExtendedState": HaplyWsRawExtendedState;
    readonly "CustomVerseGripInitialInventory": HaplyWsCustomVerseGripInitialInventory;
    readonly "Inverse3Status": HaplyWsInverse3Status;
    readonly "VerseGripStatus": HaplyWsVerseGripStatus;
    readonly "WirelessVerseGripStatus": HaplyWsWirelessVerseGripStatus;
}
/** Native Http StandardResponse;no defaults or unit conversions. */
export type HaplyHttpStandardResponse = {
    readonly "ok": boolean;
    readonly "error"?: string;
};
/** Native Http DeprecatedResponse;no defaults or unit conversions. */
export type HaplyHttpDeprecatedResponse = (HaplyHttpStandardResponse & {
    readonly "deprecation_warning": string;
    readonly "route"?: string;
    readonly "substitute"?: string;
});
/** Native Http VersionResponse;no defaults or unit conversions. */
export type HaplyHttpVersionResponse = {
    readonly "project_name": string;
    readonly "project_version": string;
    readonly "git_branch": string;
    readonly "git_tag": string;
    readonly "git_hash": string;
    readonly "git_describe": string;
    readonly "build_time": string;
};
/** Native Http ForceScaleRequest;no defaults or unit conversions. */
export type HaplyHttpForceScaleRequest = {
    readonly "force_scale": number;
};
/** Native Http GravityCompensationRequest;no defaults or unit conversions. */
export type HaplyHttpGravityCompensationRequest = {
    readonly "enabled": boolean; /** Native float. */
    readonly "scaling_factor": number;
};
/** Native Http TorqueScalingRequest;no defaults or unit conversions. */
export type HaplyHttpTorqueScalingRequest = {
    readonly "enabled": boolean;
};
/** Native Http DeviceHandednessEnum;no defaults or unit conversions. */
export type HaplyHttpDeviceHandednessEnum = "left" | "right";
/** Native Http InverseSaveConfigRequest;no defaults or unit conversions. */
export type HaplyHttpInverseSaveConfigRequest = Readonly<Record<string, never>>;
/** Native Http SerialEnableRequest;no defaults or unit conversions. */
export type HaplyHttpSerialEnableRequest = {
    readonly "enable": boolean;
};
/** Native Http VerseGripStopperEnableRequest;no defaults or unit conversions. */
export type HaplyHttpVerseGripStopperEnableRequest = {
    readonly "enable": boolean;
    readonly "hall": boolean;
};
/** Native Http ScreensaverEnableRequest;no defaults or unit conversions. */
export type HaplyHttpScreensaverEnableRequest = {
    readonly "enable": boolean;
};
/** Native Http Device;no defaults or unit conversions. */
export type HaplyHttpDevice = {
    readonly "id"?: string;
    readonly "type"?: string;
    readonly "family"?: string;
    readonly "name"?: string; /** Native reported flags;not physical control acknowledgement. */
    readonly "status"?: string;
    readonly "is_ready"?: boolean;
};
/** Native Http Session;no defaults or unit conversions. */
export type HaplyHttpSession = {
    readonly "session_id"?: number;
    readonly "profile_name"?: string;
};
/** Native Http DevicesSnapshot;no defaults or unit conversions. */
export type HaplyHttpDevicesSnapshot = {
    readonly "devices"?: readonly (HaplyHttpDevice)[];
};
/** Native Http SessionsSnapshot;no defaults or unit conversions. */
export type HaplyHttpSessionsSnapshot = {
    readonly "sessions"?: readonly (HaplyHttpSession)[];
};
/** Native Http StatusResponse;no defaults or unit conversions. */
export type HaplyHttpStatusResponse = {
    readonly "detection"?: Readonly<Record<string, never>>;
    readonly "devices"?: HaplyHttpDevicesSnapshot;
    readonly "sessions"?: HaplyHttpSessionsSnapshot;
    readonly "global"?: {
        readonly [key: string]: Readonly<Record<string, never>>;
    };
};
/** Native Http Inverse3TorqueScaling;no defaults or unit conversions. */
export type HaplyHttpInverse3TorqueScaling = {
    readonly "enabled": boolean;
};
/** Native Http Inverse3GravityCompensation;no defaults or unit conversions. */
export type HaplyHttpInverse3GravityCompensation = {
    readonly "enabled": boolean; /** Native float. */
    readonly "scaling_factor": number;
};
/** Native Http Vec3;no defaults or unit conversions. */
export type HaplyHttpVec3 = {
    readonly "x"?: number; /** Native float. */
    readonly "y"?: number; /** Native float. */
    readonly "z"?: number;
};
/** Native Http Quat;no defaults or unit conversions. */
export type HaplyHttpQuat = {
    readonly "x"?: number; /** Native float. */
    readonly "y"?: number; /** Native float. */
    readonly "z"?: number; /** Native float. */
    readonly "w"?: number;
};
/** Native Http Transform;no defaults or unit conversions. */
export type HaplyHttpTransform = {
    readonly "position"?: HaplyHttpVec3;
    readonly "rotation"?: HaplyHttpQuat;
    readonly "scale"?: HaplyHttpVec3;
};
/** Native Http CommandDataTransform;no defaults or unit conversions. */
export type HaplyHttpCommandDataTransform = {
    readonly "transform": HaplyHttpTransform;
};
/** Native Http BasisConverter;no defaults or unit conversions. */
export type HaplyHttpBasisConverter = {
    readonly "permutation": string;
};
/** Native Http WorkspacePresetName;no defaults or unit conversions. */
export type HaplyHttpWorkspacePresetName = {
    readonly "preset": "device_defaults" | "arm_front" | "arm_front_centered" | "led_front" | "led_front_centered" | "custom";
};
/** Native Http PresetResponse;no defaults or unit conversions. */
export type HaplyHttpPresetResponse = {
    readonly "ok": boolean;
    readonly "error": string;
    readonly "data": HaplyHttpWorkspacePresetName;
};
/** Native Http SettingValue;no defaults or unit conversions. */
export type HaplyHttpSettingValue = {
    readonly [key: string]: HaplyJson;
};
/** Native Http SettingMetadata;no defaults or unit conversions. */
export type HaplyHttpSettingMetadata = {
    readonly "locked": boolean;
    readonly "type_hint": string;
    readonly "constraint"?: {
        readonly [key: string]: HaplyJson;
    };
};
/** Native Http Setting;no defaults or unit conversions. */
export type HaplyHttpSetting = {
    readonly "value": HaplyHttpSettingValue;
    readonly "metadata": HaplyHttpSettingMetadata;
};
/** Native Http SessionProfileRequest;no defaults or unit conversions. */
export type HaplyHttpSessionProfileRequest = {
    readonly "name": string;
    readonly "required_version"?: string;
};
/** Native Http SessionProfileResponse;no defaults or unit conversions. */
export type HaplyHttpSessionProfileResponse = {
    readonly "name"?: string;
};
/** Native Http DampingConfig;no defaults or unit conversions. */
export type HaplyHttpDampingConfig = {
    readonly "scalar": number;
};
/** Native Http DampingCommandData;no defaults or unit conversions. */
export type HaplyHttpDampingCommandData = {
    readonly "scalar"?: number;
    readonly "execute"?: boolean;
};
/** Native Http DampingResponse;no defaults or unit conversions. */
export type HaplyHttpDampingResponse = {
    readonly "ok": boolean;
    readonly "error": string;
    readonly "data": HaplyHttpDampingConfig;
};
/** Native Http ForceGateConfig;no defaults or unit conversions. */
export type HaplyHttpForceGateConfig = {
    readonly "gain": number;
};
/** Native Http NavigationMode;no defaults or unit conversions. */
export type HaplyHttpNavigationMode = "disabled" | "bubble";
/** Native Http BubbleCenterSettings;no defaults or unit conversions. */
export type HaplyHttpBubbleCenterSettings = {
    readonly "position"?: HaplyHttpVec3;
    readonly "relative"?: boolean;
    readonly "follow"?: boolean; /** Native float. Minimum 0. */
    readonly "speed"?: number;
};
/** Native Http CollisionDetectionSettings;no defaults or unit conversions. */
export type HaplyHttpCollisionDetectionSettings = {
    readonly "enabled"?: boolean; /** Native float. */
    readonly "force_threshold"?: number; /** Native float. */
    readonly "inflate_ratio"?: number; /** Native float. Minimum 0. Maximum 1. */
    readonly "exit_ratio"?: number;
};
/** Native Http SdfShape;no defaults or unit conversions. */
export type HaplyHttpSdfShape = {
    readonly "primitive": string;
    readonly "parameters"?: {
        readonly [key: string]: HaplyJson;
    };
};
/** Native Http BubbleNavigationSettings;no defaults or unit conversions. */
export type HaplyHttpBubbleNavigationSettings = {
    readonly "center"?: HaplyHttpBubbleCenterSettings;
    readonly "shape"?: HaplyHttpSdfShape; /** Native float. */
    readonly "velocity_zone_width"?: number; /** Native float. */
    readonly "max_velocity"?: number;
    readonly "velocity_ease"?: string;
    readonly "reset_velocity_on_entry"?: boolean; /** Native float. */
    readonly "bump_width"?: number; /** Native float. */
    readonly "bump_stiffness"?: number; /** Native float. */
    readonly "spring_inner"?: number; /** Native float. */
    readonly "spring_surface"?: number; /** Native float. */
    readonly "spring_outer"?: number; /** Native float. */
    readonly "wall_stiffness"?: number; /** Native float. */
    readonly "damping_inner"?: number; /** Native float. */
    readonly "damping_surface"?: number; /** Native float. */
    readonly "damping_outer"?: number;
    readonly "rotation_enabled"?: boolean;
    readonly "scale_enabled"?: boolean;
    readonly "collision_detection"?: HaplyHttpCollisionDetectionSettings;
};
/** Native Http NavigationConfigureCommand;no defaults or unit conversions. */
export type HaplyHttpNavigationConfigureCommand = {
    readonly "execute"?: boolean;
    readonly "mode": HaplyHttpNavigationMode;
    readonly "bubble"?: HaplyHttpBubbleNavigationSettings;
};
/** Native Http NavigationConfigOutput;no defaults or unit conversions. */
export type HaplyHttpNavigationConfigOutput = {
    readonly "bubble"?: HaplyHttpBubbleNavigationSettings;
};
/** Native Http AllSettings;no defaults or unit conversions. */
export type HaplyHttpAllSettings = {
    readonly [key: string]: HaplyHttpSetting;
};
/** Native Http AllSettingsResponse;no defaults or unit conversions. */
export type HaplyHttpAllSettingsResponse = {
    readonly "ok": boolean;
    readonly "error": string;
    readonly "data": HaplyHttpAllSettings;
};
export interface HaplyHttpSchemaTypes {
    readonly "StandardResponse": HaplyHttpStandardResponse;
    readonly "DeprecatedResponse": HaplyHttpDeprecatedResponse;
    readonly "VersionResponse": HaplyHttpVersionResponse;
    readonly "ForceScaleRequest": HaplyHttpForceScaleRequest;
    readonly "GravityCompensationRequest": HaplyHttpGravityCompensationRequest;
    readonly "TorqueScalingRequest": HaplyHttpTorqueScalingRequest;
    readonly "DeviceHandednessEnum": HaplyHttpDeviceHandednessEnum;
    readonly "InverseSaveConfigRequest": HaplyHttpInverseSaveConfigRequest;
    readonly "SerialEnableRequest": HaplyHttpSerialEnableRequest;
    readonly "VerseGripStopperEnableRequest": HaplyHttpVerseGripStopperEnableRequest;
    readonly "ScreensaverEnableRequest": HaplyHttpScreensaverEnableRequest;
    readonly "Device": HaplyHttpDevice;
    readonly "Session": HaplyHttpSession;
    readonly "DevicesSnapshot": HaplyHttpDevicesSnapshot;
    readonly "SessionsSnapshot": HaplyHttpSessionsSnapshot;
    readonly "StatusResponse": HaplyHttpStatusResponse;
    readonly "Inverse3TorqueScaling": HaplyHttpInverse3TorqueScaling;
    readonly "Inverse3GravityCompensation": HaplyHttpInverse3GravityCompensation;
    readonly "Vec3": HaplyHttpVec3;
    readonly "Quat": HaplyHttpQuat;
    readonly "Transform": HaplyHttpTransform;
    readonly "CommandDataTransform": HaplyHttpCommandDataTransform;
    readonly "BasisConverter": HaplyHttpBasisConverter;
    readonly "WorkspacePresetName": HaplyHttpWorkspacePresetName;
    readonly "PresetResponse": HaplyHttpPresetResponse;
    readonly "SettingValue": HaplyHttpSettingValue;
    readonly "SettingMetadata": HaplyHttpSettingMetadata;
    readonly "Setting": HaplyHttpSetting;
    readonly "SessionProfileRequest": HaplyHttpSessionProfileRequest;
    readonly "SessionProfileResponse": HaplyHttpSessionProfileResponse;
    readonly "DampingConfig": HaplyHttpDampingConfig;
    readonly "DampingCommandData": HaplyHttpDampingCommandData;
    readonly "DampingResponse": HaplyHttpDampingResponse;
    readonly "ForceGateConfig": HaplyHttpForceGateConfig;
    readonly "NavigationMode": HaplyHttpNavigationMode;
    readonly "BubbleCenterSettings": HaplyHttpBubbleCenterSettings;
    readonly "CollisionDetectionSettings": HaplyHttpCollisionDetectionSettings;
    readonly "SdfShape": HaplyHttpSdfShape;
    readonly "BubbleNavigationSettings": HaplyHttpBubbleNavigationSettings;
    readonly "NavigationConfigureCommand": HaplyHttpNavigationConfigureCommand;
    readonly "NavigationConfigOutput": HaplyHttpNavigationConfigOutput;
    readonly "AllSettings": HaplyHttpAllSettings;
    readonly "AllSettingsResponse": HaplyHttpAllSettingsResponse;
}
export interface HaplyHttpRequests {
    /** GET /;native read. */
    readonly "getVersionRoot": Readonly<Record<string, never>>;
    /** GET /version;native read. */
    readonly "getVersion": Readonly<Record<string, never>>;
    /** GET /settings;native read. */
    readonly "listSettings": {
        readonly "query"?: {
            readonly "advanced"?: boolean;
            readonly "deprecated"?: boolean;
        };
    };
    /** POST /settings;mutates native state. */
    readonly "batchSettings": {
        readonly "body": {
            readonly [key: string]: HaplyJson;
        };
    };
    /** GET /settings/;native read. Vendor compatibility route;use canonical replacement. */
    readonly "listSettingsAlias": {
        readonly "query"?: {
            readonly "advanced"?: boolean;
            readonly "deprecated"?: boolean;
        };
    };
    /** POST /settings/;mutates native state. Vendor compatibility route;use canonical replacement. */
    readonly "batchSettingsAlias": {
        readonly "body": {
            readonly [key: string]: HaplyJson;
        };
    };
    /** GET /settings/{setting_key};native read. */
    readonly "getSetting": {
        readonly "path": {
            readonly "setting_key": string;
        };
        readonly "query"?: {
            readonly "advanced"?: boolean;
            readonly "deprecated"?: boolean;
        };
    };
    /** POST /settings/{setting_key};mutates native state. */
    readonly "updateSetting": {
        readonly "path": {
            readonly "setting_key": string;
        };
        readonly "body": HaplyHttpSettingValue;
    };
    /** DELETE /settings/{setting_key};mutates native state. */
    readonly "deleteSetting": {
        readonly "path": {
            readonly "setting_key": string;
        };
    };
    /** GET /devices;native read. */
    readonly "getDevicesSnapshot31": {
        readonly "query"?: {
            readonly "session"?: string;
        };
    };
    /** POST /ports/{port}/reset;mutates native state. */
    readonly "devicesPortReset": {
        readonly "path": {
            readonly "port": string;
        };
    };
    /** GET /sessions;native read. */
    readonly "getSessionsSnapshot31": Readonly<Record<string, never>>;
    /** GET /sessions/{session_id};native read. */
    readonly "getSessionById": {
        readonly "path": {
            readonly "session_id": string;
        };
    };
    /** GET /sessions/{session_id}/profile;native read. */
    readonly "getSessionProfile": {
        readonly "path": {
            readonly "session_id": number;
        };
    };
    /** POST /sessions/{session_id}/profile;mutates native state. */
    readonly "setSessionProfile": {
        readonly "path": {
            readonly "session_id": number;
        };
        readonly "body": HaplyHttpSessionProfileRequest;
    };
    /** DELETE /sessions/{session_id}/profile;mutates native state. */
    readonly "resetSessionProfile": {
        readonly "path": {
            readonly "session_id": number;
        };
    };
    /** POST /force_scale;mutates native state. Vendor compatibility route;use canonical replacement. */
    readonly "postForceScaleDeprecated": {
        readonly "body": HaplyHttpForceScaleRequest;
    };
    /** POST /gravity_compensation;mutates native state. Vendor compatibility route;use canonical replacement. */
    readonly "postGravityCompensationDeprecated": {
        readonly "body": HaplyHttpGravityCompensationRequest;
    };
    /** POST /torque_scaling;mutates native state. Vendor compatibility route;use canonical replacement. */
    readonly "postTorqueScalingDeprecated": {
        readonly "body": HaplyHttpTorqueScalingRequest;
    };
    /** POST /device_handedness;mutates native state. Vendor compatibility route;use canonical replacement. */
    readonly "postDeviceHandednessDeprecated": {
        readonly "body": HaplyHttpDeviceHandednessEnum;
    };
    /** POST /save_configuration;mutates native state. */
    readonly "saveConfiguration": {
        readonly "body": HaplyHttpInverseSaveConfigRequest;
    };
    /** POST /serial_enable;mutates native state. Vendor compatibility route;use canonical replacement. */
    readonly "postSerialEnableDeprecated": {
        readonly "body": HaplyHttpSerialEnableRequest;
    };
    /** GET /expert/status;native read. */
    readonly "getExpertStatus31": Readonly<Record<string, never>>;
    /** GET /{device_type}/{id_or_index}/config/handedness;native read. */
    readonly "getDeviceHandedness": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
    };
    /** POST /{device_type}/{id_or_index}/config/handedness;mutates native state. */
    readonly "setDeviceHandedness": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "body": HaplyHttpDeviceHandednessEnum;
    };
    /** GET /{device_type}/{id_or_index}/config/torque_scaling;native read. */
    readonly "getDeviceTorqueScaling": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
    };
    /** POST /{device_type}/{id_or_index}/config/torque_scaling;mutates native state. */
    readonly "setDeviceTorqueScaling": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "body": HaplyHttpInverse3TorqueScaling;
    };
    /** GET /{device_type}/{id_or_index}/config/gravity_compensation;native read. */
    readonly "getDeviceGravityCompensation": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
    };
    /** POST /{device_type}/{id_or_index}/config/gravity_compensation;mutates native state. */
    readonly "setDeviceGravityCompensation": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "body": HaplyHttpInverse3GravityCompensation;
    };
    /** GET /{device_type}/{id_or_index}/config/basis;native read. */
    readonly "getDeviceBasis": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "query": {
            readonly "session": string;
        };
    };
    /** POST /{device_type}/{id_or_index}/config/basis;mutates native state. */
    readonly "setDeviceBasis": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "query": {
            readonly "session": string;
        };
        readonly "body": HaplyHttpBasisConverter;
    };
    /** DELETE /{device_type}/{id_or_index}/config/basis;mutates native state. */
    readonly "resetDeviceBasis": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "query": {
            readonly "session": string;
        };
    };
    /** GET /{device_type}/{id_or_index}/config/mount;native read. */
    readonly "getDeviceMount": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "query": {
            readonly "session": string;
        };
    };
    /** POST /{device_type}/{id_or_index}/config/mount;mutates native state. */
    readonly "setDeviceMount": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "query": {
            readonly "session": string;
        };
        readonly "body": HaplyHttpCommandDataTransform;
    };
    /** DELETE /{device_type}/{id_or_index}/config/mount;mutates native state. */
    readonly "resetDeviceMount": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "query": {
            readonly "session": string;
        };
    };
    /** GET /{device_type}/{id_or_index}/config/preset;native read. */
    readonly "getDeviceWorkspacePreset": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "query": {
            readonly "session": string;
        };
    };
    /** POST /{device_type}/{id_or_index}/config/preset;mutates native state. */
    readonly "setDeviceWorkspacePreset": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "query": {
            readonly "session": string;
        };
        readonly "body": HaplyHttpWorkspacePresetName;
    };
    /** DELETE /{device_type}/{id_or_index}/config/preset;mutates native state. */
    readonly "resetDeviceWorkspacePreset": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "query": {
            readonly "session": string;
        };
    };
    /** GET /{device_type}/{id_or_index}/state/transform;native read. */
    readonly "getDeviceTransformState": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "query": {
            readonly "session": string;
        };
    };
    /** POST /{device_type}/{id_or_index}/state/transform;mutates native state. */
    readonly "setDeviceTransformState": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "query": {
            readonly "session": string;
        };
        readonly "body": HaplyHttpCommandDataTransform;
    };
    /** DELETE /{device_type}/{id_or_index}/state/transform;mutates native state. */
    readonly "resetDeviceTransformState": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "query": {
            readonly "session": string;
        };
    };
    /** GET /{device_type}/{id_or_index}/config/filters/damping;native read. */
    readonly "getDeviceDamping": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "query": {
            readonly "session": string;
        };
    };
    /** POST /{device_type}/{id_or_index}/config/filters/damping;mutates native state. */
    readonly "setDeviceDamping": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "query": {
            readonly "session": string;
        };
        readonly "body": HaplyHttpDampingCommandData;
    };
    /** DELETE /{device_type}/{id_or_index}/config/filters/damping;mutates native state. */
    readonly "resetDeviceDamping": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "query": {
            readonly "session": string;
        };
    };
    /** GET /{device_type}/{id_or_index}/config/filters/force_gate;native read. */
    readonly "getDeviceForceGate": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "query": {
            readonly "session": string;
        };
    };
    /** POST /{device_type}/{id_or_index}/config/filters/force_gate;mutates native state. */
    readonly "setDeviceForceGate": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "query": {
            readonly "session": string;
        };
        readonly "body": HaplyHttpForceGateConfig;
    };
    /** DELETE /{device_type}/{id_or_index}/config/filters/force_gate;mutates native state. */
    readonly "resetDeviceForceGate": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "query": {
            readonly "session": string;
        };
    };
    /** GET /{device_type}/{id_or_index}/config/navigation;native read. */
    readonly "getDeviceNavigation": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "query": {
            readonly "session": string;
        };
    };
    /** POST /{device_type}/{id_or_index}/config/navigation;mutates native state. */
    readonly "setDeviceNavigation": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "query": {
            readonly "session": string;
        };
        readonly "body": HaplyHttpNavigationConfigureCommand;
    };
    /** DELETE /{device_type}/{id_or_index}/config/navigation;mutates native state. */
    readonly "resetDeviceNavigation": {
        readonly "path": {
            readonly "device_type": string;
            readonly "id_or_index": string;
        };
        readonly "query": {
            readonly "session": string;
        };
    };
}
export interface HaplyHttpSuccessTypes {
    readonly "getVersionRoot": HaplyHttpVersionResponse;
    readonly "getVersion": HaplyHttpVersionResponse;
    readonly "listSettings": HaplyHttpAllSettingsResponse;
    readonly "batchSettings": HaplyHttpStandardResponse;
    readonly "listSettingsAlias": HaplyHttpAllSettingsResponse;
    readonly "batchSettingsAlias": HaplyHttpStandardResponse;
    readonly "getSetting": HaplyHttpSettingValue;
    readonly "updateSetting": HaplyHttpStandardResponse;
    readonly "deleteSetting": HaplyHttpStandardResponse;
    readonly "getDevicesSnapshot31": HaplyHttpDevicesSnapshot;
    readonly "devicesPortReset": HaplyHttpStandardResponse;
    readonly "getSessionsSnapshot31": HaplyHttpSessionsSnapshot;
    readonly "getSessionById": HaplyHttpSession;
    readonly "getSessionProfile": HaplyHttpSessionProfileResponse;
    readonly "setSessionProfile": HaplyHttpSessionProfileResponse;
    readonly "resetSessionProfile": HaplyHttpSessionProfileResponse;
    readonly "postForceScaleDeprecated": HaplyHttpDeprecatedResponse;
    readonly "postGravityCompensationDeprecated": HaplyHttpDeprecatedResponse;
    readonly "postTorqueScalingDeprecated": HaplyHttpDeprecatedResponse;
    readonly "postDeviceHandednessDeprecated": HaplyHttpDeprecatedResponse;
    readonly "saveConfiguration": HaplyHttpStandardResponse;
    readonly "postSerialEnableDeprecated": HaplyHttpDeprecatedResponse;
    readonly "getExpertStatus31": HaplyHttpStatusResponse;
    readonly "getDeviceHandedness": HaplyHttpDeviceHandednessEnum;
    readonly "setDeviceHandedness": HaplyHttpDeviceHandednessEnum;
    readonly "getDeviceTorqueScaling": HaplyHttpInverse3TorqueScaling;
    readonly "setDeviceTorqueScaling": HaplyHttpInverse3TorqueScaling;
    readonly "getDeviceGravityCompensation": HaplyHttpInverse3GravityCompensation;
    readonly "setDeviceGravityCompensation": HaplyHttpInverse3GravityCompensation;
    readonly "getDeviceBasis": HaplyHttpBasisConverter;
    readonly "setDeviceBasis": HaplyHttpBasisConverter;
    readonly "resetDeviceBasis": HaplyHttpBasisConverter;
    readonly "getDeviceMount": HaplyHttpCommandDataTransform;
    readonly "setDeviceMount": HaplyHttpCommandDataTransform;
    readonly "resetDeviceMount": HaplyHttpCommandDataTransform;
    readonly "getDeviceWorkspacePreset": HaplyHttpPresetResponse;
    readonly "setDeviceWorkspacePreset": HaplyHttpPresetResponse;
    readonly "resetDeviceWorkspacePreset": HaplyHttpPresetResponse;
    readonly "getDeviceTransformState": HaplyHttpCommandDataTransform;
    readonly "setDeviceTransformState": HaplyHttpCommandDataTransform;
    readonly "resetDeviceTransformState": HaplyHttpCommandDataTransform;
    readonly "getDeviceDamping": HaplyHttpDampingResponse;
    readonly "setDeviceDamping": HaplyHttpDampingResponse;
    readonly "resetDeviceDamping": HaplyHttpDampingResponse;
    readonly "getDeviceForceGate": HaplyHttpForceGateConfig;
    readonly "setDeviceForceGate": HaplyHttpForceGateConfig;
    readonly "resetDeviceForceGate": HaplyHttpForceGateConfig;
    readonly "getDeviceNavigation": HaplyHttpNavigationConfigOutput;
    readonly "setDeviceNavigation": HaplyHttpNavigationConfigOutput;
    readonly "resetDeviceNavigation": HaplyHttpNavigationConfigOutput;
}
export type HaplyHttpOperation = keyof HaplyHttpRequests;
