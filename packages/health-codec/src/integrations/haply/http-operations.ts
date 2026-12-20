import type {HaplyHttpOperationSpec} from './schema-types.js';
/** Version-pinned native routes;no requests are executed by this table. */
export const httpOperations: Readonly<Record<string,HaplyHttpOperationSpec>> = {
  "getVersionRoot": {
    "method": "GET",
    "path": "/",
    "input": {
      "type": "object",
      "properties": {},
      "required": []
    },
    "responses": {
      "200": {
        "ref": "VersionResponse"
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "getVersion": {
    "method": "GET",
    "path": "/version",
    "input": {
      "type": "object",
      "properties": {},
      "required": []
    },
    "responses": {
      "200": {
        "ref": "VersionResponse"
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "listSettings": {
    "method": "GET",
    "path": "/settings",
    "input": {
      "type": "object",
      "properties": {
        "query": {
          "type": "object",
          "properties": {
            "advanced": {
              "type": "boolean"
            },
            "deprecated": {
              "type": "boolean"
            }
          },
          "required": []
        }
      },
      "required": []
    },
    "responses": {
      "200": {
        "ref": "AllSettingsResponse"
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "batchSettings": {
    "method": "POST",
    "path": "/settings",
    "input": {
      "type": "object",
      "properties": {
        "body": {
          "type": "object",
          "additionalProperties": true
        }
      },
      "required": [
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "StandardResponse"
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "listSettingsAlias": {
    "method": "GET",
    "path": "/settings/",
    "input": {
      "type": "object",
      "properties": {
        "query": {
          "type": "object",
          "properties": {
            "advanced": {
              "type": "boolean"
            },
            "deprecated": {
              "type": "boolean"
            }
          },
          "required": []
        }
      },
      "required": []
    },
    "responses": {
      "200": {
        "ref": "AllSettingsResponse"
      }
    },
    "mutates": false,
    "deprecated": true
  },
  "batchSettingsAlias": {
    "method": "POST",
    "path": "/settings/",
    "input": {
      "type": "object",
      "properties": {
        "body": {
          "type": "object",
          "additionalProperties": true
        }
      },
      "required": [
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "StandardResponse"
      }
    },
    "mutates": true,
    "deprecated": true
  },
  "getSetting": {
    "method": "GET",
    "path": "/settings/{setting_key}",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "setting_key": {
              "type": "string"
            }
          },
          "required": [
            "setting_key"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "advanced": {
              "type": "boolean"
            },
            "deprecated": {
              "type": "boolean"
            }
          },
          "required": []
        }
      },
      "required": [
        "path"
      ]
    },
    "responses": {
      "200": {
        "ref": "SettingValue"
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "updateSetting": {
    "method": "POST",
    "path": "/settings/{setting_key}",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "setting_key": {
              "type": "string"
            }
          },
          "required": [
            "setting_key"
          ]
        },
        "body": {
          "ref": "SettingValue"
        }
      },
      "required": [
        "path",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "StandardResponse"
      },
      "404": {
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
          "ok",
          "error"
        ]
      },
      "501": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "deleteSetting": {
    "method": "DELETE",
    "path": "/settings/{setting_key}",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "setting_key": {
              "type": "string"
            }
          },
          "required": [
            "setting_key"
          ]
        }
      },
      "required": [
        "path"
      ]
    },
    "responses": {
      "200": {
        "ref": "StandardResponse"
      },
      "404": {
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
          "ok",
          "error"
        ]
      },
      "501": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "getDevicesSnapshot31": {
    "method": "GET",
    "path": "/devices",
    "input": {
      "type": "object",
      "properties": {
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": []
        }
      },
      "required": []
    },
    "responses": {
      "200": {
        "ref": "DevicesSnapshot"
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "devicesPortReset": {
    "method": "POST",
    "path": "/ports/{port}/reset",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "port": {
              "type": "string"
            }
          },
          "required": [
            "port"
          ]
        }
      },
      "required": [
        "path"
      ]
    },
    "responses": {
      "200": {
        "ref": "StandardResponse"
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "getSessionsSnapshot31": {
    "method": "GET",
    "path": "/sessions",
    "input": {
      "type": "object",
      "properties": {},
      "required": []
    },
    "responses": {
      "200": {
        "ref": "SessionsSnapshot"
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "getSessionById": {
    "method": "GET",
    "path": "/sessions/{session_id}",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "session_id": {
              "type": "string"
            }
          },
          "required": [
            "session_id"
          ]
        }
      },
      "required": [
        "path"
      ]
    },
    "responses": {
      "200": {
        "ref": "Session"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "getSessionProfile": {
    "method": "GET",
    "path": "/sessions/{session_id}/profile",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "session_id": {
              "type": "integer",
              "format": "uint32"
            }
          },
          "required": [
            "session_id"
          ]
        }
      },
      "required": [
        "path"
      ]
    },
    "responses": {
      "200": {
        "ref": "SessionProfileResponse"
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "setSessionProfile": {
    "method": "POST",
    "path": "/sessions/{session_id}/profile",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "session_id": {
              "type": "integer",
              "format": "uint32"
            }
          },
          "required": [
            "session_id"
          ]
        },
        "body": {
          "ref": "SessionProfileRequest"
        }
      },
      "required": [
        "path",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "SessionProfileResponse"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "resetSessionProfile": {
    "method": "DELETE",
    "path": "/sessions/{session_id}/profile",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "session_id": {
              "type": "integer",
              "format": "uint32"
            }
          },
          "required": [
            "session_id"
          ]
        }
      },
      "required": [
        "path"
      ]
    },
    "responses": {
      "200": {
        "ref": "SessionProfileResponse"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "postForceScaleDeprecated": {
    "method": "POST",
    "path": "/force_scale",
    "input": {
      "type": "object",
      "properties": {
        "body": {
          "ref": "ForceScaleRequest"
        }
      },
      "required": [
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "DeprecatedResponse"
      },
      "400": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": true
  },
  "postGravityCompensationDeprecated": {
    "method": "POST",
    "path": "/gravity_compensation",
    "input": {
      "type": "object",
      "properties": {
        "body": {
          "ref": "GravityCompensationRequest"
        }
      },
      "required": [
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "DeprecatedResponse"
      },
      "400": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": true
  },
  "postTorqueScalingDeprecated": {
    "method": "POST",
    "path": "/torque_scaling",
    "input": {
      "type": "object",
      "properties": {
        "body": {
          "ref": "TorqueScalingRequest"
        }
      },
      "required": [
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "DeprecatedResponse"
      },
      "400": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": true
  },
  "postDeviceHandednessDeprecated": {
    "method": "POST",
    "path": "/device_handedness",
    "input": {
      "type": "object",
      "properties": {
        "body": {
          "ref": "DeviceHandednessEnum"
        }
      },
      "required": [
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "DeprecatedResponse"
      },
      "400": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": true
  },
  "saveConfiguration": {
    "method": "POST",
    "path": "/save_configuration",
    "input": {
      "type": "object",
      "properties": {
        "body": {
          "ref": "InverseSaveConfigRequest"
        }
      },
      "required": [
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "StandardResponse"
      },
      "400": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "postSerialEnableDeprecated": {
    "method": "POST",
    "path": "/serial_enable",
    "input": {
      "type": "object",
      "properties": {
        "body": {
          "ref": "SerialEnableRequest"
        }
      },
      "required": [
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "DeprecatedResponse"
      },
      "400": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": true
  },
  "getExpertStatus31": {
    "method": "GET",
    "path": "/expert/status",
    "input": {
      "type": "object",
      "properties": {},
      "required": []
    },
    "responses": {
      "200": {
        "ref": "StatusResponse"
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "getDeviceHandedness": {
    "method": "GET",
    "path": "/{device_type}/{id_or_index}/config/handedness",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        }
      },
      "required": [
        "path"
      ]
    },
    "responses": {
      "200": {
        "ref": "DeviceHandednessEnum"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "setDeviceHandedness": {
    "method": "POST",
    "path": "/{device_type}/{id_or_index}/config/handedness",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "body": {
          "ref": "DeviceHandednessEnum"
        }
      },
      "required": [
        "path",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "DeviceHandednessEnum"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "getDeviceTorqueScaling": {
    "method": "GET",
    "path": "/{device_type}/{id_or_index}/config/torque_scaling",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        }
      },
      "required": [
        "path"
      ]
    },
    "responses": {
      "200": {
        "ref": "Inverse3TorqueScaling"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "setDeviceTorqueScaling": {
    "method": "POST",
    "path": "/{device_type}/{id_or_index}/config/torque_scaling",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "body": {
          "ref": "Inverse3TorqueScaling"
        }
      },
      "required": [
        "path",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "Inverse3TorqueScaling"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "getDeviceGravityCompensation": {
    "method": "GET",
    "path": "/{device_type}/{id_or_index}/config/gravity_compensation",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        }
      },
      "required": [
        "path"
      ]
    },
    "responses": {
      "200": {
        "ref": "Inverse3GravityCompensation"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "setDeviceGravityCompensation": {
    "method": "POST",
    "path": "/{device_type}/{id_or_index}/config/gravity_compensation",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "body": {
          "ref": "Inverse3GravityCompensation"
        }
      },
      "required": [
        "path",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "Inverse3GravityCompensation"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "getDeviceBasis": {
    "method": "GET",
    "path": "/{device_type}/{id_or_index}/config/basis",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "BasisConverter"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "setDeviceBasis": {
    "method": "POST",
    "path": "/{device_type}/{id_or_index}/config/basis",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        },
        "body": {
          "ref": "BasisConverter"
        }
      },
      "required": [
        "path",
        "query",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "BasisConverter"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "resetDeviceBasis": {
    "method": "DELETE",
    "path": "/{device_type}/{id_or_index}/config/basis",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "BasisConverter"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "getDeviceMount": {
    "method": "GET",
    "path": "/{device_type}/{id_or_index}/config/mount",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "CommandDataTransform"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "setDeviceMount": {
    "method": "POST",
    "path": "/{device_type}/{id_or_index}/config/mount",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        },
        "body": {
          "ref": "CommandDataTransform"
        }
      },
      "required": [
        "path",
        "query",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "CommandDataTransform"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "resetDeviceMount": {
    "method": "DELETE",
    "path": "/{device_type}/{id_or_index}/config/mount",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "CommandDataTransform"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "getDeviceWorkspacePreset": {
    "method": "GET",
    "path": "/{device_type}/{id_or_index}/config/preset",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "PresetResponse"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "setDeviceWorkspacePreset": {
    "method": "POST",
    "path": "/{device_type}/{id_or_index}/config/preset",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        },
        "body": {
          "ref": "WorkspacePresetName"
        }
      },
      "required": [
        "path",
        "query",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "PresetResponse"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "resetDeviceWorkspacePreset": {
    "method": "DELETE",
    "path": "/{device_type}/{id_or_index}/config/preset",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "PresetResponse"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "getDeviceTransformState": {
    "method": "GET",
    "path": "/{device_type}/{id_or_index}/state/transform",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "CommandDataTransform"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "setDeviceTransformState": {
    "method": "POST",
    "path": "/{device_type}/{id_or_index}/state/transform",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        },
        "body": {
          "ref": "CommandDataTransform"
        }
      },
      "required": [
        "path",
        "query",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "CommandDataTransform"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "resetDeviceTransformState": {
    "method": "DELETE",
    "path": "/{device_type}/{id_or_index}/state/transform",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "CommandDataTransform"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "getDeviceDamping": {
    "method": "GET",
    "path": "/{device_type}/{id_or_index}/config/filters/damping",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "DampingResponse"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "setDeviceDamping": {
    "method": "POST",
    "path": "/{device_type}/{id_or_index}/config/filters/damping",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        },
        "body": {
          "ref": "DampingCommandData"
        }
      },
      "required": [
        "path",
        "query",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "DampingResponse"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      },
      "422": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "resetDeviceDamping": {
    "method": "DELETE",
    "path": "/{device_type}/{id_or_index}/config/filters/damping",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "DampingResponse"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      },
      "422": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "getDeviceForceGate": {
    "method": "GET",
    "path": "/{device_type}/{id_or_index}/config/filters/force_gate",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "ForceGateConfig"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "setDeviceForceGate": {
    "method": "POST",
    "path": "/{device_type}/{id_or_index}/config/filters/force_gate",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        },
        "body": {
          "ref": "ForceGateConfig"
        }
      },
      "required": [
        "path",
        "query",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "ForceGateConfig"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "resetDeviceForceGate": {
    "method": "DELETE",
    "path": "/{device_type}/{id_or_index}/config/filters/force_gate",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "ForceGateConfig"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "getDeviceNavigation": {
    "method": "GET",
    "path": "/{device_type}/{id_or_index}/config/navigation",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "NavigationConfigOutput"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "setDeviceNavigation": {
    "method": "POST",
    "path": "/{device_type}/{id_or_index}/config/navigation",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        },
        "body": {
          "ref": "NavigationConfigureCommand"
        }
      },
      "required": [
        "path",
        "query",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "NavigationConfigOutput"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "resetDeviceNavigation": {
    "method": "DELETE",
    "path": "/{device_type}/{id_or_index}/config/navigation",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "NavigationConfigOutput"
      },
      "400": {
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
          "ok",
          "error"
        ]
      },
      "404": {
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
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  }
};
