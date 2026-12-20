import type {HaplySchema} from './schema-types.js';
/** Interface facts only;no vendor runtime,parser or prose. */
export const wsSchemas: Readonly<Record<string,HaplySchema>> = {
  "InitialInventoryPayload": {
    "type": "object",
    "properties": {
      "session_id": {
        "type": "integer",
        "format": "uint32"
      },
      "inverse3": {
        "type": "array",
        "items": {
          "ref": "Inverse3InitialInventory"
        }
      },
      "verse_grip": {
        "type": "array",
        "items": {
          "ref": "VerseGripInitialInventory"
        }
      },
      "wireless_verse_grip": {
        "type": "array",
        "items": {
          "ref": "WirelessVerseGripInitialInventory"
        }
      },
      "custom_verse_grip": {
        "type": "array",
        "items": {
          "ref": "CustomVerseGripInitialInventory"
        }
      }
    }
  },
  "StateUpdatePayload": {
    "type": "object",
    "properties": {
      "session_id": {
        "type": "integer",
        "format": "uint32"
      },
      "inverse3": {
        "type": "array",
        "items": {
          "ref": "Inverse3StateUpdate"
        }
      },
      "verse_grip": {
        "type": "array",
        "items": {
          "ref": "VerseGripStateUpdate"
        }
      },
      "wireless_verse_grip": {
        "type": "array",
        "items": {
          "ref": "WirelessVerseGripStateUpdate"
        }
      },
      "custom_verse_grip": {
        "type": "array",
        "items": {
          "ref": "CustomVerseGripStateUpdate"
        }
      }
    }
  },
  "ClientCommandPayload": {
    "type": "object",
    "properties": {
      "session_id": {
        "type": "integer",
        "format": "uint32"
      },
      "session": {
        "ref": "SessionCommands"
      },
      "inverse3": {
        "type": "array",
        "items": {
          "ref": "Inverse3DeviceCommand"
        }
      },
      "verse_grip": {
        "type": "array",
        "items": {
          "ref": "VerseGripDeviceCommand"
        }
      },
      "wireless_verse_grip": {
        "type": "array",
        "items": {
          "ref": "WirelessVerseGripDeviceCommand"
        }
      }
    }
  },
  "SessionCommands": {
    "type": "object",
    "properties": {
      "force_render_full_state": {
        "type": "object",
        "properties": {
          "execute": {
            "type": "boolean"
          }
        }
      },
      "set_transform": {
        "type": "object",
        "properties": {
          "transform": {
            "ref": "Transform"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "configure": {
        "ref": "SessionConfigure"
      }
    }
  },
  "SessionConfigure": {
    "type": "object",
    "properties": {
      "profile": {
        "type": "object",
        "properties": {
          "name": {
            "type": "string"
          },
          "required_version": {
            "type": "string"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "basis": {
        "type": "object",
        "properties": {
          "permutation": {
            "type": "string"
          },
          "execute": {
            "type": "boolean"
          }
        }
      }
    }
  },
  "Inverse3DeviceCommand": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string"
      },
      "configure": {
        "ref": "Inverse3Configure"
      },
      "commands": {
        "ref": "Inverse3Commands"
      }
    }
  },
  "Inverse3Configure": {
    "type": "object",
    "properties": {
      "preset": {
        "type": "object",
        "properties": {
          "preset": {
            "type": "string",
            "enum": [
              "device_defaults",
              "arm_front",
              "arm_front_centered",
              "led_front",
              "led_front_centered",
              "custom"
            ]
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "basis": {
        "type": "object",
        "properties": {
          "permutation": {
            "type": "string"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "mount": {
        "type": "object",
        "properties": {
          "transform": {
            "ref": "Transform"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "damping": {
        "type": "object",
        "properties": {
          "scalar": {
            "type": "number",
            "format": "float"
          },
          "vector": {
            "ref": "Vec3"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "force_gate": {
        "type": "object",
        "properties": {
          "gain": {
            "type": "number",
            "format": "float"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "navigation": {
        "ref": "NavigationConfigureCommand"
      }
    }
  },
  "NavigationConfigureCommand": {
    "type": "object",
    "properties": {
      "execute": {
        "type": "boolean"
      },
      "mode": {
        "ref": "NavigationMode"
      },
      "bubble": {
        "ref": "BubbleNavigationSettings"
      }
    },
    "required": [
      "mode"
    ]
  },
  "SdfShape": {
    "type": "object",
    "properties": {
      "primitive": {
        "type": "string"
      },
      "parameters": {
        "type": "object",
        "additionalProperties": true
      }
    }
  },
  "BubbleCenterSettings": {
    "type": "object",
    "properties": {
      "position": {
        "ref": "Vec3"
      },
      "relative": {
        "type": "boolean"
      },
      "follow": {
        "type": "boolean"
      },
      "speed": {
        "type": "number",
        "format": "float",
        "minimum": 0
      }
    }
  },
  "CollisionDetectionSettings": {
    "type": "object",
    "properties": {
      "enabled": {
        "type": "boolean"
      },
      "force_threshold": {
        "type": "number",
        "format": "float"
      },
      "inflate_ratio": {
        "type": "number",
        "format": "float"
      },
      "exit_ratio": {
        "type": "number",
        "format": "float",
        "exclusiveMinimum": 0,
        "maximum": 1
      }
    }
  },
  "BubbleNavigationSettings": {
    "type": "object",
    "properties": {
      "center": {
        "ref": "BubbleCenterSettings"
      },
      "shape": {
        "ref": "SdfShape"
      },
      "velocity_zone_width": {
        "type": "number",
        "format": "float"
      },
      "max_velocity": {
        "type": "number",
        "format": "float"
      },
      "velocity_ease": {
        "type": "string"
      },
      "reset_velocity_on_entry": {
        "type": "boolean"
      },
      "bump_width": {
        "type": "number",
        "format": "float"
      },
      "bump_stiffness": {
        "type": "number",
        "format": "float"
      },
      "spring_inner": {
        "type": "number",
        "format": "float"
      },
      "spring_surface": {
        "type": "number",
        "format": "float"
      },
      "spring_outer": {
        "type": "number",
        "format": "float"
      },
      "wall_stiffness": {
        "type": "number",
        "format": "float"
      },
      "damping_inner": {
        "type": "number",
        "format": "float"
      },
      "damping_surface": {
        "type": "number",
        "format": "float"
      },
      "damping_outer": {
        "type": "number",
        "format": "float"
      },
      "rotation_enabled": {
        "type": "boolean"
      },
      "scale_enabled": {
        "type": "boolean"
      },
      "collision_detection": {
        "ref": "CollisionDetectionSettings"
      }
    }
  },
  "NavigationMode": {
    "type": "string",
    "enum": [
      "disabled",
      "bubble"
    ]
  },
  "NavigationConfigOutput": {
    "type": "object",
    "properties": {
      "bubble": {
        "ref": "BubbleNavigationSettings"
      }
    }
  },
  "NavigationStateOutput": {
    "type": "object",
    "properties": {
      "bubble": {
        "type": "object",
        "properties": {
          "center": {
            "ref": "Vec3"
          },
          "collision_extra_inflate": {
            "type": "number",
            "format": "float"
          }
        }
      }
    }
  },
  "NavigationStatus": {
    "type": "object",
    "properties": {
      "mode": {
        "ref": "NavigationMode"
      }
    }
  },
  "NavigationStreamingOutput": {
    "type": "object",
    "properties": {
      "state": {
        "ref": "NavigationStateOutput"
      },
      "status": {
        "ref": "NavigationStatus"
      },
      "config": {
        "ref": "NavigationConfigOutput"
      }
    }
  },
  "Inverse3Commands": {
    "type": "object",
    "properties": {
      "set_cursor_force": {
        "type": "object",
        "properties": {
          "vector": {
            "ref": "Vec3"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "set_cursor_position": {
        "type": "object",
        "properties": {
          "position": {
            "ref": "Vec3"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "set_angular_torques": {
        "type": "object",
        "properties": {
          "torques": {
            "ref": "Vec3A"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "set_angular_position": {
        "type": "object",
        "properties": {
          "angles": {
            "ref": "Vec3A"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "set_transform": {
        "type": "object",
        "properties": {
          "transform": {
            "ref": "Transform"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "probe_position": {
        "type": "object",
        "properties": {
          "execute": {
            "type": "boolean"
          }
        }
      }
    }
  },
  "VerseGripDeviceCommand": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string"
      },
      "configure": {
        "ref": "VerseGripConfigure"
      },
      "commands": {
        "type": "object",
        "properties": {
          "set_transform": {
            "type": "object",
            "properties": {
              "transform": {
                "ref": "Transform"
              },
              "execute": {
                "type": "boolean"
              }
            }
          },
          "probe_orientation": {
            "type": "object",
            "properties": {
              "execute": {
                "type": "boolean"
              }
            }
          }
        }
      }
    }
  },
  "VerseGripConfigure": {
    "type": "object",
    "properties": {
      "preset": {
        "type": "object",
        "properties": {
          "preset": {
            "type": "string"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "basis": {
        "type": "object",
        "properties": {
          "permutation": {
            "type": "string"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "mount": {
        "type": "object",
        "properties": {
          "transform": {
            "ref": "Transform"
          },
          "execute": {
            "type": "boolean"
          }
        }
      }
    }
  },
  "WirelessVerseGripDeviceCommand": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string"
      },
      "configure": {
        "ref": "VerseGripConfigure"
      },
      "commands": {
        "type": "object",
        "properties": {
          "set_transform": {
            "type": "object",
            "properties": {
              "transform": {
                "ref": "Transform"
              },
              "execute": {
                "type": "boolean"
              }
            }
          },
          "set_extension_data": {
            "type": "object",
            "properties": {
              "extension_data": {
                "type": "array",
                "items": {
                  "type": "integer",
                  "minimum": 0,
                  "maximum": 255
                },
                "minItems": 20,
                "maxItems": 20
              },
              "execute": {
                "type": "boolean"
              }
            }
          },
          "probe_orientation": {
            "type": "object",
            "properties": {
              "execute": {
                "type": "boolean"
              }
            }
          }
        }
      }
    }
  },
  "Vec3": {
    "type": "object",
    "properties": {
      "x": {
        "type": "number",
        "format": "float"
      },
      "y": {
        "type": "number",
        "format": "float"
      },
      "z": {
        "type": "number",
        "format": "float"
      }
    }
  },
  "Vec3A": {
    "type": "object",
    "properties": {
      "a0": {
        "type": "number",
        "format": "float"
      },
      "a1": {
        "type": "number",
        "format": "float"
      },
      "a2": {
        "type": "number",
        "format": "float"
      }
    }
  },
  "Quat": {
    "type": "object",
    "properties": {
      "x": {
        "type": "number",
        "format": "float"
      },
      "y": {
        "type": "number",
        "format": "float"
      },
      "z": {
        "type": "number",
        "format": "float"
      },
      "w": {
        "type": "number",
        "format": "float"
      }
    }
  },
  "Transform": {
    "type": "object",
    "properties": {
      "position": {
        "ref": "Vec3"
      },
      "rotation": {
        "ref": "Quat"
      },
      "scale": {
        "ref": "Vec3"
      }
    }
  },
  "Inverse3InitialInventory": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string"
      },
      "config": {
        "ref": "Inverse3Config"
      },
      "state": {
        "ref": "Inverse3State"
      },
      "status": {
        "ref": "Inverse3Status"
      }
    }
  },
  "VerseGripInitialInventory": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string"
      },
      "config": {
        "ref": "VerseGripConfig"
      },
      "state": {
        "ref": "VerseGripState"
      },
      "status": {
        "ref": "VerseGripStatus"
      }
    }
  },
  "WirelessVerseGripInitialInventory": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string"
      },
      "config": {
        "ref": "WirelessVerseGripConfig"
      },
      "state": {
        "oneOf": [
          {
            "ref": "WirelessVerseGripState"
          },
          {
            "ref": "RukoTranslatedState"
          },
          {
            "ref": "KingfisherTranslatedState"
          }
        ]
      },
      "status": {
        "ref": "WirelessVerseGripStatus"
      }
    }
  },
  "Inverse3StateUpdate": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string"
      },
      "state": {
        "ref": "Inverse3State"
      },
      "status": {
        "ref": "Inverse3Status"
      }
    }
  },
  "VerseGripStateUpdate": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string"
      },
      "state": {
        "ref": "VerseGripState"
      },
      "status": {
        "ref": "VerseGripStatus"
      }
    }
  },
  "WirelessVerseGripStateUpdate": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string"
      },
      "state": {
        "oneOf": [
          {
            "ref": "WirelessVerseGripState"
          },
          {
            "ref": "RukoTranslatedState"
          },
          {
            "ref": "KingfisherTranslatedState"
          }
        ]
      },
      "status": {
        "ref": "WirelessVerseGripStatus"
      }
    }
  },
  "CustomVerseGripStateUpdate": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string"
      },
      "state": {
        "ref": "RawExtendedState"
      },
      "status": {
        "ref": "WirelessVerseGripStatus"
      }
    }
  },
  "Inverse3Config": {
    "type": "object",
    "properties": {
      "type": {
        "type": "string"
      },
      "port": {
        "type": "string"
      },
      "device_info": {
        "type": "object",
        "properties": {
          "major_version": {
            "type": "integer"
          },
          "minor_version": {
            "type": "integer"
          },
          "id": {
            "type": "string"
          },
          "device_type": {
            "type": "integer"
          },
          "uuid": {
            "type": "string"
          }
        }
      },
      "extended_device_id": {
        "type": "string"
      },
      "extended_firmware_version": {
        "type": "string"
      },
      "gravity_compensation": {
        "type": "object",
        "properties": {
          "enabled": {
            "type": "boolean"
          },
          "scaling_factor": {
            "type": "number",
            "format": "float"
          }
        }
      },
      "handedness": {
        "type": "string",
        "enum": [
          "left",
          "right"
        ]
      },
      "streaming_mode": {
        "type": "string"
      },
      "torque_scaling": {
        "type": "object",
        "properties": {
          "enabled": {
            "type": "boolean"
          }
        }
      },
      "home_return": {
        "type": "object",
        "properties": {
          "enabled": {
            "type": "boolean"
          }
        }
      },
      "filters": {
        "type": "object",
        "properties": {
          "force_gate": {
            "type": "object",
            "properties": {
              "gain": {
                "type": "number",
                "format": "float"
              }
            }
          },
          "damping": {
            "type": "object",
            "properties": {
              "scalar": {
                "type": "number",
                "format": "float"
              }
            }
          }
        }
      },
      "preset": {
        "type": "string"
      },
      "basis": {
        "type": "object",
        "properties": {
          "permutation": {
            "type": "string"
          }
        }
      },
      "mount": {
        "ref": "Transform"
      },
      "navigation": {
        "ref": "NavigationConfigOutput"
      }
    }
  },
  "VerseGripConfig": {
    "type": "object",
    "properties": {
      "type": {
        "type": "string"
      },
      "port": {
        "type": "string"
      },
      "preset": {
        "type": "string"
      },
      "basis": {
        "type": "object",
        "properties": {
          "permutation": {
            "type": "string"
          }
        }
      },
      "mount": {
        "ref": "Transform"
      }
    }
  },
  "WirelessVerseGripConfig": {
    "type": "object",
    "properties": {
      "type": {
        "type": "string"
      },
      "sub_type": {
        "type": "string",
        "enum": [
          "stylus",
          "prototype",
          "ruko",
          "kingfisher"
        ]
      },
      "port": {
        "type": "string"
      },
      "major_version": {
        "type": "integer"
      },
      "minor_version": {
        "type": "integer"
      },
      "hardware_version": {
        "type": "integer"
      },
      "streaming_mode": {
        "type": "string"
      },
      "preset": {
        "type": "string"
      },
      "basis": {
        "type": "object",
        "properties": {
          "permutation": {
            "type": "string"
          }
        }
      },
      "mount": {
        "ref": "Transform"
      }
    }
  },
  "Inverse3State": {
    "type": "object",
    "properties": {
      "cursor_position": {
        "ref": "Vec3"
      },
      "cursor_velocity": {
        "ref": "Vec3"
      },
      "angular_position": {
        "ref": "Vec3A"
      },
      "angular_velocity": {
        "ref": "Vec3A"
      },
      "body_orientation": {
        "ref": "Quat"
      },
      "current_cursor_force": {
        "ref": "Vec3"
      },
      "current_cursor_position": {
        "ref": "Vec3"
      },
      "current_angular_torques": {
        "ref": "Vec3A"
      },
      "current_angular_position": {
        "ref": "Vec3A"
      },
      "control_domain": {
        "type": "string",
        "enum": [
          "cartesian",
          "angular"
        ]
      },
      "control_mode": {
        "type": "string",
        "enum": [
          "force",
          "position",
          "idle"
        ]
      },
      "transform": {
        "ref": "Transform"
      },
      "transform_velocity": {
        "ref": "Transform"
      },
      "navigation": {
        "ref": "NavigationStateOutput"
      }
    }
  },
  "VerseGripState": {
    "type": "object",
    "properties": {
      "button": {
        "type": "boolean"
      },
      "hall": {
        "type": "integer"
      },
      "orientation": {
        "ref": "Quat"
      },
      "transform": {
        "ref": "Transform"
      },
      "transform_velocity": {
        "ref": "Transform"
      }
    }
  },
  "WirelessVerseGripState": {
    "type": "object",
    "properties": {
      "battery_level": {
        "type": "number",
        "format": "float"
      },
      "battery_voltage": {
        "type": "number",
        "format": "float"
      },
      "buttons": {
        "type": "object",
        "properties": {
          "a": {
            "type": "boolean"
          },
          "b": {
            "type": "boolean"
          },
          "c": {
            "type": "boolean"
          }
        }
      },
      "hall": {
        "type": "integer"
      },
      "orientation": {
        "ref": "Quat"
      },
      "transform": {
        "ref": "Transform"
      },
      "transform_velocity": {
        "ref": "Transform"
      }
    }
  },
  "RukoTranslatedState": {
    "type": "object",
    "properties": {
      "battery_level": {
        "type": "number",
        "format": "float"
      },
      "battery_voltage": {
        "type": "number",
        "format": "float"
      },
      "buttons": {
        "type": "object",
        "properties": {
          "up": {
            "type": "boolean"
          },
          "down": {
            "type": "boolean"
          },
          "left": {
            "type": "boolean"
          },
          "right": {
            "type": "boolean"
          }
        }
      },
      "trigger": {
        "type": "integer"
      },
      "wheel": {
        "type": "integer"
      },
      "hall": {
        "type": "integer"
      },
      "orientation": {
        "ref": "Quat"
      },
      "transform": {
        "ref": "Transform"
      },
      "transform_velocity": {
        "ref": "Transform"
      }
    }
  },
  "KingfisherTranslatedState": {
    "type": "object",
    "properties": {
      "battery_level": {
        "type": "number",
        "format": "float"
      },
      "battery_voltage": {
        "type": "number",
        "format": "float"
      },
      "buttons": {
        "type": "object",
        "properties": {
          "a": {
            "type": "boolean"
          },
          "b": {
            "type": "boolean"
          },
          "c": {
            "type": "boolean"
          },
          "d": {
            "type": "boolean"
          },
          "e": {
            "type": "boolean"
          },
          "f": {
            "type": "boolean"
          }
        }
      },
      "trigger": {
        "type": "integer"
      },
      "hall": {
        "type": "integer"
      },
      "orientation": {
        "ref": "Quat"
      },
      "transform": {
        "ref": "Transform"
      },
      "transform_velocity": {
        "ref": "Transform"
      }
    }
  },
  "RawExtendedState": {
    "allOf": [
      {
        "ref": "WirelessVerseGripState"
      },
      {
        "type": "object",
        "properties": {
          "extension_data": {
            "type": "array",
            "items": {
              "type": "integer"
            },
            "minItems": 12,
            "maxItems": 12
          }
        }
      }
    ]
  },
  "CustomVerseGripInitialInventory": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string"
      },
      "config": {
        "ref": "WirelessVerseGripConfig"
      },
      "state": {
        "ref": "RawExtendedState"
      },
      "status": {
        "ref": "WirelessVerseGripStatus"
      }
    }
  },
  "Inverse3Status": {
    "type": "object",
    "properties": {
      "calibrated": {
        "type": "boolean"
      },
      "in_use": {
        "type": "boolean"
      },
      "power_supply": {
        "type": "boolean"
      },
      "ready": {
        "type": "boolean"
      },
      "started": {
        "type": "boolean"
      },
      "navigation": {
        "ref": "NavigationStatus"
      }
    }
  },
  "VerseGripStatus": {
    "type": "object",
    "properties": {
      "error": {
        "type": "integer"
      },
      "ready": {
        "type": "boolean"
      }
    }
  },
  "WirelessVerseGripStatus": {
    "type": "object",
    "properties": {
      "connected": {
        "type": "boolean"
      },
      "awake": {
        "type": "boolean"
      },
      "ready": {
        "type": "boolean"
      }
    }
  }
};
