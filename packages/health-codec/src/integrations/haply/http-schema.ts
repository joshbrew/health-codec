import type {HaplySchema} from './schema-types.js';
/** Interface facts only;no vendor runtime,parser or prose. */
export const httpSchemas: Readonly<Record<string,HaplySchema>> = {
  "StandardResponse": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "error": {
        "type": "string"
      }
    },
    "required": [
      "ok"
    ]
  },
  "DeprecatedResponse": {
    "allOf": [
      {
        "ref": "StandardResponse"
      },
      {
        "type": "object",
        "properties": {
          "deprecation_warning": {
            "type": "string"
          },
          "route": {
            "type": "string"
          },
          "substitute": {
            "type": "string"
          }
        },
        "required": [
          "deprecation_warning"
        ]
      }
    ]
  },
  "VersionResponse": {
    "type": "object",
    "properties": {
      "project_name": {
        "type": "string"
      },
      "project_version": {
        "type": "string"
      },
      "git_branch": {
        "type": "string"
      },
      "git_tag": {
        "type": "string"
      },
      "git_hash": {
        "type": "string"
      },
      "git_describe": {
        "type": "string"
      },
      "build_time": {
        "type": "string"
      }
    },
    "required": [
      "project_name",
      "project_version",
      "git_branch",
      "git_tag",
      "git_hash",
      "git_describe",
      "build_time"
    ]
  },
  "ForceScaleRequest": {
    "type": "object",
    "properties": {
      "force_scale": {
        "type": "number",
        "format": "float"
      }
    },
    "required": [
      "force_scale"
    ]
  },
  "GravityCompensationRequest": {
    "type": "object",
    "properties": {
      "enabled": {
        "type": "boolean"
      },
      "scaling_factor": {
        "type": "number",
        "format": "float"
      }
    },
    "required": [
      "enabled",
      "scaling_factor"
    ]
  },
  "TorqueScalingRequest": {
    "type": "object",
    "properties": {
      "enabled": {
        "type": "boolean"
      }
    },
    "required": [
      "enabled"
    ]
  },
  "DeviceHandednessEnum": {
    "type": "string",
    "enum": [
      "left",
      "right"
    ]
  },
  "InverseSaveConfigRequest": {
    "type": "object",
    "properties": {}
  },
  "SerialEnableRequest": {
    "type": "object",
    "properties": {
      "enable": {
        "type": "boolean"
      }
    },
    "required": [
      "enable"
    ]
  },
  "VerseGripStopperEnableRequest": {
    "type": "object",
    "properties": {
      "enable": {
        "type": "boolean"
      },
      "hall": {
        "type": "boolean"
      }
    },
    "required": [
      "enable",
      "hall"
    ]
  },
  "ScreensaverEnableRequest": {
    "type": "object",
    "properties": {
      "enable": {
        "type": "boolean"
      }
    },
    "required": [
      "enable"
    ]
  },
  "Device": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string"
      },
      "type": {
        "type": "string"
      },
      "family": {
        "type": "string"
      },
      "name": {
        "type": "string"
      },
      "status": {
        "type": "string"
      },
      "is_ready": {
        "type": "boolean"
      }
    }
  },
  "Session": {
    "type": "object",
    "properties": {
      "session_id": {
        "type": "integer",
        "format": "uint32"
      },
      "profile_name": {
        "type": "string"
      }
    }
  },
  "DevicesSnapshot": {
    "type": "object",
    "properties": {
      "devices": {
        "type": "array",
        "items": {
          "ref": "Device"
        }
      }
    }
  },
  "SessionsSnapshot": {
    "type": "object",
    "properties": {
      "sessions": {
        "type": "array",
        "items": {
          "ref": "Session"
        }
      }
    }
  },
  "StatusResponse": {
    "type": "object",
    "properties": {
      "detection": {
        "type": "object"
      },
      "devices": {
        "ref": "DevicesSnapshot"
      },
      "sessions": {
        "ref": "SessionsSnapshot"
      },
      "global": {
        "type": "object",
        "additionalProperties": {
          "type": "object"
        }
      }
    }
  },
  "Inverse3TorqueScaling": {
    "type": "object",
    "properties": {
      "enabled": {
        "type": "boolean"
      }
    },
    "required": [
      "enabled"
    ]
  },
  "Inverse3GravityCompensation": {
    "type": "object",
    "properties": {
      "enabled": {
        "type": "boolean"
      },
      "scaling_factor": {
        "type": "number",
        "format": "float"
      }
    },
    "required": [
      "enabled",
      "scaling_factor"
    ]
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
  "CommandDataTransform": {
    "type": "object",
    "properties": {
      "transform": {
        "ref": "Transform"
      }
    },
    "required": [
      "transform"
    ]
  },
  "BasisConverter": {
    "type": "object",
    "properties": {
      "permutation": {
        "type": "string"
      }
    },
    "required": [
      "permutation"
    ]
  },
  "WorkspacePresetName": {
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
      }
    },
    "required": [
      "preset"
    ]
  },
  "PresetResponse": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "error": {
        "type": "string"
      },
      "data": {
        "ref": "WorkspacePresetName"
      }
    },
    "required": [
      "ok",
      "error",
      "data"
    ]
  },
  "SettingValue": {
    "type": "object",
    "additionalProperties": true
  },
  "SettingMetadata": {
    "type": "object",
    "properties": {
      "locked": {
        "type": "boolean"
      },
      "type_hint": {
        "type": "string"
      },
      "constraint": {
        "type": "object",
        "additionalProperties": true
      }
    },
    "required": [
      "locked",
      "type_hint"
    ]
  },
  "Setting": {
    "type": "object",
    "properties": {
      "value": {
        "ref": "SettingValue"
      },
      "metadata": {
        "ref": "SettingMetadata"
      }
    },
    "required": [
      "value",
      "metadata"
    ]
  },
  "SessionProfileRequest": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string"
      },
      "required_version": {
        "type": "string"
      }
    },
    "required": [
      "name"
    ]
  },
  "SessionProfileResponse": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string"
      }
    }
  },
  "DampingConfig": {
    "type": "object",
    "properties": {
      "scalar": {
        "type": "number",
        "format": "float"
      }
    },
    "required": [
      "scalar"
    ]
  },
  "DampingCommandData": {
    "type": "object",
    "properties": {
      "scalar": {
        "type": "number",
        "format": "float"
      },
      "execute": {
        "type": "boolean"
      }
    }
  },
  "DampingResponse": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "error": {
        "type": "string"
      },
      "data": {
        "ref": "DampingConfig"
      }
    },
    "required": [
      "ok",
      "error",
      "data"
    ]
  },
  "ForceGateConfig": {
    "type": "object",
    "properties": {
      "gain": {
        "type": "number",
        "format": "float"
      }
    },
    "required": [
      "gain"
    ]
  },
  "NavigationMode": {
    "type": "string",
    "enum": [
      "disabled",
      "bubble"
    ]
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
        "minimum": 0,
        "exclusiveMinimum": true,
        "maximum": 1
      }
    }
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
    },
    "required": [
      "primitive"
    ]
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
  "NavigationConfigOutput": {
    "type": "object",
    "properties": {
      "bubble": {
        "ref": "BubbleNavigationSettings"
      }
    }
  },
  "AllSettings": {
    "type": "object",
    "additionalProperties": {
      "ref": "Setting"
    }
  },
  "AllSettingsResponse": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "error": {
        "type": "string"
      },
      "data": {
        "ref": "AllSettings"
      }
    },
    "required": [
      "ok",
      "error",
      "data"
    ]
  }
};
