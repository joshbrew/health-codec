// Explicitly estimated;no SDK/native dependency is imported.
const profile={
  "id": "estimated-windows-x64",
  "vendorValidated": false,
  "architecture": "x64",
  "platform": "win32",
  "pointerBytes": 8,
  "intBytes": 4,
  "boolBytes": 1,
  "enumBytes": 4,
  "maximumMemberAlignment": 8,
  "endianness": "little",
  "callingConvention": "windows-x64",
  "reason": "Estimated ordinary MSVC x64 C layout from public declarations;not vendor header packing or runtime validation.",
  "layouts": {
    "TsVersion": {
      "size": 16,
      "alignment": 4,
      "fields": {
        "major": {
          "cType": "uint32_t",
          "offset": 0,
          "size": 4,
          "alignment": 4
        },
        "minor": {
          "cType": "uint32_t",
          "offset": 4,
          "size": 4,
          "alignment": 4
        },
        "patch": {
          "cType": "uint32_t",
          "offset": 8,
          "size": 4,
          "alignment": 4
        },
        "build": {
          "cType": "uint32_t",
          "offset": 12,
          "size": 4,
          "alignment": 4
        }
      }
    },
    "TsDevice": {
      "size": 16,
      "alignment": 1,
      "fields": {
        "uuid": {
          "cType": "uint8_t[16]",
          "offset": 0,
          "size": 16,
          "alignment": 1
        }
      }
    },
    "TsVec2f": {
      "size": 8,
      "alignment": 4,
      "fields": {
        "x": {
          "cType": "float",
          "offset": 0,
          "size": 4,
          "alignment": 4
        },
        "y": {
          "cType": "float",
          "offset": 4,
          "size": 4,
          "alignment": 4
        }
      }
    },
    "TsVec3f": {
      "size": 12,
      "alignment": 4,
      "fields": {
        "x": {
          "cType": "float",
          "offset": 0,
          "size": 4,
          "alignment": 4
        },
        "y": {
          "cType": "float",
          "offset": 4,
          "size": 4,
          "alignment": 4
        },
        "z": {
          "cType": "float",
          "offset": 8,
          "size": 4,
          "alignment": 4
        }
      }
    },
    "TsQuat": {
      "size": 16,
      "alignment": 4,
      "fields": {
        "w": {
          "cType": "float",
          "offset": 0,
          "size": 4,
          "alignment": 4
        },
        "x": {
          "cType": "float",
          "offset": 4,
          "size": 4,
          "alignment": 4
        },
        "y": {
          "cType": "float",
          "offset": 8,
          "size": 4,
          "alignment": 4
        },
        "z": {
          "cType": "float",
          "offset": 12,
          "size": 4,
          "alignment": 4
        }
      }
    },
    "TsMocapBone": {
      "size": 28,
      "alignment": 4,
      "fields": {
        "position": {
          "cType": "TsVec3f",
          "offset": 0,
          "size": 12,
          "alignment": 4
        },
        "rotation": {
          "cType": "TsQuat",
          "offset": 12,
          "size": 16,
          "alignment": 4
        }
      }
    },
    "TsMocapSensor": {
      "size": 88,
      "alignment": 8,
      "fields": {
        "quat9x": {
          "cType": "TsQuat",
          "offset": 0,
          "size": 16,
          "alignment": 4
        },
        "quat6x": {
          "cType": "TsQuat",
          "offset": 16,
          "size": 16,
          "alignment": 4
        },
        "accel": {
          "cType": "TsVec3f",
          "offset": 32,
          "size": 12,
          "alignment": 4
        },
        "gyro": {
          "cType": "TsVec3f",
          "offset": 44,
          "size": 12,
          "alignment": 4
        },
        "magn": {
          "cType": "TsVec3f",
          "offset": 56,
          "size": 12,
          "alignment": 4
        },
        "linear_accel": {
          "cType": "TsVec3f",
          "offset": 68,
          "size": 12,
          "alignment": 4
        },
        "timestamp": {
          "cType": "uint64_t",
          "offset": 80,
          "size": 8,
          "alignment": 8
        }
      }
    },
    "TsForceFeedbackConfig": {
      "size": 16,
      "alignment": 4,
      "fields": {
        "bone": {
          "cType": "TsBoneIndex",
          "offset": 0,
          "size": 4,
          "alignment": 4
        },
        "angle": {
          "cType": "float",
          "offset": 4,
          "size": 4,
          "alignment": 4
        },
        "hardness_percent": {
          "cType": "uint8_t",
          "offset": 8,
          "size": 1,
          "alignment": 1
        },
        "lock_direction": {
          "cType": "TsForceFeedbackLockDirection",
          "offset": 12,
          "size": 4,
          "alignment": 4
        }
      }
    },
    "TsHapticParam": {
      "size": 16,
      "alignment": 8,
      "fields": {
        "type": {
          "cType": "TsHapticParamType",
          "offset": 0,
          "size": 4,
          "alignment": 4
        },
        "value": {
          "cType": "TsHapticParamValue",
          "offset": 8,
          "size": 8,
          "alignment": 8
        }
      }
    },
    "TsHapticParamMultiplier": {
      "size": 8,
      "alignment": 4,
      "fields": {
        "type": {
          "cType": "TsHapticParamType",
          "offset": 0,
          "size": 4,
          "alignment": 4
        },
        "value": {
          "cType": "float",
          "offset": 4,
          "size": 4,
          "alignment": 4
        }
      }
    },
    "TsEmgOptions": {
      "size": 16,
      "alignment": 4,
      "fields": {
        "lower_bandwidth": {
          "cType": "uint32_t",
          "offset": 0,
          "size": 4,
          "alignment": 4
        },
        "upper_bandwidth": {
          "cType": "uint32_t",
          "offset": 4,
          "size": 4,
          "alignment": 4
        },
        "sampling_frequency": {
          "cType": "uint32_t",
          "offset": 8,
          "size": 4,
          "alignment": 4
        },
        "sample_size": {
          "cType": "uint8_t",
          "offset": 12,
          "size": 1,
          "alignment": 1
        }
      }
    },
    "TsBiaConfig": {
      "size": 24,
      "alignment": 8,
      "fields": {
        "channels": {
          "cType": "uint32_t*",
          "offset": 0,
          "size": 8,
          "alignment": 8
        },
        "number_of_channels": {
          "cType": "uint32_t",
          "offset": 8,
          "size": 4,
          "alignment": 4
        },
        "start_frequency": {
          "cType": "uint32_t",
          "offset": 12,
          "size": 4,
          "alignment": 4
        },
        "frequency_step": {
          "cType": "uint32_t",
          "offset": 16,
          "size": 4,
          "alignment": 4
        },
        "number_of_steps": {
          "cType": "uint32_t",
          "offset": 20,
          "size": 4,
          "alignment": 4
        }
      }
    },
    "TsComplex": {
      "size": 8,
      "alignment": 4,
      "fields": {
        "real_value": {
          "cType": "int",
          "offset": 0,
          "size": 4,
          "alignment": 4
        },
        "im_value": {
          "cType": "int",
          "offset": 4,
          "size": 4,
          "alignment": 4
        }
      }
    },
    "TsHrv": {
      "size": 28,
      "alignment": 4,
      "fields": {
        "mean_rr": {
          "cType": "float",
          "offset": 0,
          "size": 4,
          "alignment": 4
        },
        "sdnn": {
          "cType": "float",
          "offset": 4,
          "size": 4,
          "alignment": 4
        },
        "sdsd": {
          "cType": "float",
          "offset": 8,
          "size": 4,
          "alignment": 4
        },
        "rmssd": {
          "cType": "float",
          "offset": 12,
          "size": 4,
          "alignment": 4
        },
        "sd1": {
          "cType": "float",
          "offset": 16,
          "size": 4,
          "alignment": 4
        },
        "sd2": {
          "cType": "float",
          "offset": 20,
          "size": 4,
          "alignment": 4
        },
        "lf_hf": {
          "cType": "float",
          "offset": 24,
          "size": 4,
          "alignment": 4
        }
      }
    }
  }
};
function freeze(v){if(v&&typeof v==='object'){for(const x of Object.values(v))freeze(x);Object.freeze(v);}return v;}
export const teslasuitEstimatedAbi=freeze(profile);
