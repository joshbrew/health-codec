// src/integrations/openice/model.ts
var openIceConnectionState = { "Initial": 0, "Connected": 1, "Connecting": 2, "Negotiating": 3, "Terminal": 4 };
var openIceConnectionType = { "Serial": 0, "Simulated": 1, "Network": 2 };
var openIceLimitType = { "low_limit": 0, "high_limit": 1 };
var openIceAlarmPriority = { "low": 0, "medium": 1, "high": 2 };

// src/integrations/openice/types.ts
var OpenIceError = class extends Error {
  constructor(code) {
    super(`OpenICE ${code}`);
    this.code = code;
    this.name = "OpenIceError";
  }
  code;
};

// src/integrations/openice/schema/types.json
var types_default = {
  sourceCommit: "ea30b5d9ea91292353c36e87852dff84c32a3e23",
  sourceSha256: "aaf649b02e233da13ea8850b96d8d4a34009b2678e8fc1a1ff8ad251a4039f5e",
  definitions: {
    UniqueDeviceIdentifier: {
      kind: "alias",
      value: {
        kind: "string",
        max: 64
      }
    },
    MetricIdentifier: {
      kind: "alias",
      value: {
        kind: "string",
        max: 64
      }
    },
    VendorMetricIdentifier: {
      kind: "alias",
      value: {
        kind: "string",
        max: 64
      }
    },
    InstanceIdentifier: {
      kind: "alias",
      value: {
        kind: "long"
      }
    },
    UnitIdentifier: {
      kind: "alias",
      value: {
        kind: "string",
        max: 64
      }
    },
    LongString: {
      kind: "alias",
      value: {
        kind: "wstring",
        max: 128
      }
    },
    ValidTargets: {
      kind: "alias",
      value: {
        kind: "sequence",
        item: {
          kind: "ref",
          name: "LongString"
        },
        max: 128
      }
    },
    ImageData: {
      kind: "alias",
      value: {
        kind: "sequence",
        item: {
          kind: "octet"
        },
        max: 65530
      }
    },
    Values: {
      kind: "alias",
      value: {
        kind: "sequence",
        item: {
          kind: "float"
        },
        max: 1024
      }
    },
    ConnectionState: {
      kind: "enum",
      values: [
        "Initial",
        "Connected",
        "Connecting",
        "Negotiating",
        "Terminal"
      ]
    },
    ConnectionType: {
      kind: "enum",
      values: [
        "Serial",
        "Simulated",
        "Network"
      ]
    },
    LimitType: {
      kind: "enum",
      values: [
        "low_limit",
        "high_limit"
      ]
    },
    AlarmPriority: {
      kind: "enum",
      values: [
        "low",
        "medium",
        "high"
      ]
    },
    Time_t: {
      kind: "struct",
      extensibility: "final",
      fields: [
        {
          name: "sec",
          key: false,
          type: {
            kind: "long"
          }
        },
        {
          name: "nanosec",
          key: false,
          type: {
            kind: "long"
          }
        }
      ]
    },
    HeartBeat: {
      kind: "struct",
      extensibility: "mutable",
      fields: [
        {
          name: "unique_device_identifier",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "type",
          key: false,
          type: {
            kind: "string",
            max: 32
          }
        }
      ]
    },
    TimeSync: {
      kind: "struct",
      extensibility: "mutable",
      fields: [
        {
          name: "heartbeat_source",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "heartbeat_recipient",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "source_source_timestamp",
          key: false,
          type: {
            kind: "ref",
            name: "Time_t"
          }
        },
        {
          name: "recipient_receipt_timestamp",
          key: false,
          type: {
            kind: "ref",
            name: "Time_t"
          }
        }
      ]
    },
    Image: {
      kind: "struct",
      extensibility: "nested",
      fields: [
        {
          name: "content_type",
          key: false,
          type: {
            kind: "string",
            max: 64
          }
        },
        {
          name: "image",
          key: false,
          type: {
            kind: "ref",
            name: "ImageData"
          }
        }
      ]
    },
    DeviceIdentity: {
      kind: "struct",
      extensibility: "mutable",
      fields: [
        {
          name: "unique_device_identifier",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "manufacturer",
          key: false,
          type: {
            kind: "ref",
            name: "LongString"
          }
        },
        {
          name: "model",
          key: false,
          type: {
            kind: "ref",
            name: "LongString"
          }
        },
        {
          name: "serial_number",
          key: false,
          type: {
            kind: "ref",
            name: "LongString"
          }
        },
        {
          name: "icon",
          key: false,
          type: {
            kind: "ref",
            name: "Image"
          }
        },
        {
          name: "build",
          key: false,
          type: {
            kind: "string",
            max: 128
          }
        },
        {
          name: "operating_system",
          key: false,
          type: {
            kind: "string",
            max: 128
          }
        }
      ]
    },
    DeviceConnectivity: {
      kind: "struct",
      extensibility: "mutable",
      fields: [
        {
          name: "unique_device_identifier",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "state",
          key: false,
          type: {
            kind: "ref",
            name: "ConnectionState"
          }
        },
        {
          name: "type",
          key: false,
          type: {
            kind: "ref",
            name: "ConnectionType"
          }
        },
        {
          name: "info",
          key: false,
          type: {
            kind: "ref",
            name: "LongString"
          }
        },
        {
          name: "valid_targets",
          key: false,
          type: {
            kind: "ref",
            name: "ValidTargets"
          }
        },
        {
          name: "comPort",
          key: false,
          type: {
            kind: "string",
            max: 16
          }
        }
      ]
    },
    MDSConnectivity: {
      kind: "struct",
      extensibility: "mutable",
      fields: [
        {
          name: "unique_device_identifier",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "partition",
          key: false,
          type: {
            kind: "string",
            max: 128
          }
        }
      ]
    },
    MDSConnectivityObjective: {
      kind: "struct",
      extensibility: "mutable",
      fields: [
        {
          name: "unique_device_identifier",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "partition",
          key: false,
          type: {
            kind: "string",
            max: 128
          }
        }
      ]
    },
    Numeric: {
      kind: "struct",
      extensibility: "mutable",
      fields: [
        {
          name: "unique_device_identifier",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "metric_id",
          key: true,
          type: {
            kind: "ref",
            name: "MetricIdentifier"
          }
        },
        {
          name: "vendor_metric_id",
          key: true,
          type: {
            kind: "ref",
            name: "VendorMetricIdentifier"
          }
        },
        {
          name: "instance_id",
          key: true,
          type: {
            kind: "ref",
            name: "InstanceIdentifier"
          }
        },
        {
          name: "unit_id",
          key: true,
          type: {
            kind: "ref",
            name: "UnitIdentifier"
          }
        },
        {
          name: "value",
          key: false,
          type: {
            kind: "float"
          }
        },
        {
          name: "device_time",
          key: false,
          type: {
            kind: "ref",
            name: "Time_t"
          }
        },
        {
          name: "presentation_time",
          key: false,
          type: {
            kind: "ref",
            name: "Time_t"
          }
        }
      ]
    },
    SampleArray: {
      kind: "struct",
      extensibility: "mutable",
      fields: [
        {
          name: "unique_device_identifier",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "metric_id",
          key: true,
          type: {
            kind: "ref",
            name: "MetricIdentifier"
          }
        },
        {
          name: "vendor_metric_id",
          key: true,
          type: {
            kind: "ref",
            name: "VendorMetricIdentifier"
          }
        },
        {
          name: "instance_id",
          key: true,
          type: {
            kind: "ref",
            name: "InstanceIdentifier"
          }
        },
        {
          name: "unit_id",
          key: true,
          type: {
            kind: "ref",
            name: "UnitIdentifier"
          }
        },
        {
          name: "frequency",
          key: true,
          type: {
            kind: "long"
          }
        },
        {
          name: "values",
          key: false,
          type: {
            kind: "ref",
            name: "Values"
          }
        },
        {
          name: "device_time",
          key: false,
          type: {
            kind: "ref",
            name: "Time_t"
          }
        },
        {
          name: "presentation_time",
          key: false,
          type: {
            kind: "ref",
            name: "Time_t"
          }
        }
      ]
    },
    InfusionObjective: {
      kind: "struct",
      extensibility: "mutable",
      fields: [
        {
          name: "unique_device_identifier",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "requestor",
          key: false,
          type: {
            kind: "ref",
            name: "LongString"
          }
        },
        {
          name: "stopInfusion",
          key: false,
          type: {
            kind: "boolean"
          }
        },
        {
          name: "head",
          key: false,
          type: {
            kind: "long"
          }
        }
      ]
    },
    InfusionProgram: {
      kind: "struct",
      extensibility: "default",
      fields: [
        {
          name: "unique_device_identifier",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "requestor",
          key: false,
          type: {
            kind: "ref",
            name: "LongString"
          }
        },
        {
          name: "head",
          key: false,
          type: {
            kind: "long"
          }
        },
        {
          name: "infusionRate",
          key: false,
          type: {
            kind: "float"
          }
        },
        {
          name: "VTBI",
          key: false,
          type: {
            kind: "float"
          }
        },
        {
          name: "bolusVolume",
          key: false,
          type: {
            kind: "float"
          }
        },
        {
          name: "bolusRate",
          key: false,
          type: {
            kind: "float"
          }
        },
        {
          name: "seconds",
          key: false,
          type: {
            kind: "long"
          }
        }
      ]
    },
    VentModeObjective: {
      kind: "struct",
      extensibility: "mutable",
      fields: [
        {
          name: "unique_device_identifier",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "requestor",
          key: false,
          type: {
            kind: "ref",
            name: "LongString"
          }
        },
        {
          name: "newMode",
          key: false,
          type: {
            kind: "float"
          }
        }
      ]
    },
    KeyValueObjective: {
      kind: "struct",
      extensibility: "default",
      fields: [
        {
          name: "unique_device_identifier",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "requestor",
          key: false,
          type: {
            kind: "ref",
            name: "LongString"
          }
        },
        {
          name: "paramName",
          key: false,
          type: {
            kind: "ref",
            name: "LongString"
          }
        },
        {
          name: "newValue",
          key: false,
          type: {
            kind: "float"
          }
        }
      ]
    },
    RequestNKVSettingsObjective: {
      kind: "struct",
      extensibility: "default",
      fields: [
        {
          name: "unique_device_identifier",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "requestor",
          key: false,
          type: {
            kind: "ref",
            name: "LongString"
          }
        }
      ]
    },
    OximetryAveragingObjective: {
      kind: "struct",
      extensibility: "mutable",
      fields: [
        {
          name: "unique_device_identifier",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "requestor",
          key: false,
          type: {
            kind: "ref",
            name: "LongString"
          }
        },
        {
          name: "newAverageTime",
          key: false,
          type: {
            kind: "long"
          }
        }
      ]
    },
    FlowRateObjective: {
      kind: "struct",
      extensibility: "mutable",
      fields: [
        {
          name: "unique_device_identifier",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "requestor",
          key: false,
          type: {
            kind: "ref",
            name: "LongString"
          }
        },
        {
          name: "newFlowRate",
          key: false,
          type: {
            kind: "float"
          }
        }
      ]
    },
    BPObjective: {
      kind: "struct",
      extensibility: "mutable",
      fields: [
        {
          name: "unique_device_identifier",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "requestor",
          key: false,
          type: {
            kind: "ref",
            name: "LongString"
          }
        },
        {
          name: "changeBy",
          key: false,
          type: {
            kind: "float"
          }
        }
      ]
    },
    BPPauseResumeObjective: {
      kind: "struct",
      extensibility: "mutable",
      fields: [
        {
          name: "unique_device_identifier",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "requestor",
          key: false,
          type: {
            kind: "ref",
            name: "LongString"
          }
        },
        {
          name: "running",
          key: false,
          type: {
            kind: "boolean"
          }
        }
      ]
    },
    InfusionStatus: {
      kind: "struct",
      extensibility: "mutable",
      fields: [
        {
          name: "unique_device_identifier",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "infusionActive",
          key: false,
          type: {
            kind: "boolean"
          }
        },
        {
          name: "drug_name",
          key: false,
          type: {
            kind: "wstring",
            max: 128
          }
        },
        {
          name: "drug_mass_mcg",
          key: false,
          type: {
            kind: "long"
          }
        },
        {
          name: "solution_volume_ml",
          key: false,
          type: {
            kind: "long"
          }
        },
        {
          name: "volume_to_be_infused_ml",
          key: false,
          type: {
            kind: "long"
          }
        },
        {
          name: "infusion_duration_seconds",
          key: false,
          type: {
            kind: "long"
          }
        },
        {
          name: "infusion_fraction_complete",
          key: false,
          type: {
            kind: "float"
          }
        }
      ]
    },
    AlarmLimit: {
      kind: "struct",
      extensibility: "mutable",
      fields: [
        {
          name: "unique_device_identifier",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "metric_id",
          key: true,
          type: {
            kind: "ref",
            name: "MetricIdentifier"
          }
        },
        {
          name: "limit_type",
          key: true,
          type: {
            kind: "ref",
            name: "LimitType"
          }
        },
        {
          name: "unit_identifier",
          key: false,
          type: {
            kind: "ref",
            name: "UnitIdentifier"
          }
        },
        {
          name: "value",
          key: false,
          type: {
            kind: "float"
          }
        }
      ]
    },
    GlobalAlarmLimitObjective: {
      kind: "struct",
      extensibility: "mutable",
      fields: [
        {
          name: "metric_id",
          key: true,
          type: {
            kind: "ref",
            name: "MetricIdentifier"
          }
        },
        {
          name: "limit_type",
          key: true,
          type: {
            kind: "ref",
            name: "LimitType"
          }
        },
        {
          name: "unit_identifier",
          key: false,
          type: {
            kind: "ref",
            name: "UnitIdentifier"
          }
        },
        {
          name: "value",
          key: false,
          type: {
            kind: "float"
          }
        }
      ]
    },
    LocalAlarmLimitObjective: {
      kind: "struct",
      extensibility: "mutable",
      fields: [
        {
          name: "unique_device_identifier",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "metric_id",
          key: true,
          type: {
            kind: "ref",
            name: "MetricIdentifier"
          }
        },
        {
          name: "limit_type",
          key: true,
          type: {
            kind: "ref",
            name: "LimitType"
          }
        },
        {
          name: "unit_identifier",
          key: false,
          type: {
            kind: "ref",
            name: "UnitIdentifier"
          }
        },
        {
          name: "value",
          key: false,
          type: {
            kind: "float"
          }
        }
      ]
    },
    DeviceAlertCondition: {
      kind: "struct",
      extensibility: "mutable",
      fields: [
        {
          name: "unique_device_identifier",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "alert_state",
          key: false,
          type: {
            kind: "string",
            max: 256
          }
        }
      ]
    },
    Alert: {
      kind: "struct",
      extensibility: "mutable",
      fields: [
        {
          name: "unique_device_identifier",
          key: true,
          type: {
            kind: "ref",
            name: "UniqueDeviceIdentifier"
          }
        },
        {
          name: "identifier",
          key: true,
          type: {
            kind: "string",
            max: 256
          }
        },
        {
          name: "text",
          key: false,
          type: {
            kind: "string",
            max: 256
          }
        }
      ]
    },
    Patient: {
      kind: "struct",
      extensibility: "default",
      fields: [
        {
          name: "mrn",
          key: true,
          type: {
            kind: "string",
            max: 16
          }
        },
        {
          name: "given_name",
          key: false,
          type: {
            kind: "wstring",
            max: 256
          }
        },
        {
          name: "family_name",
          key: false,
          type: {
            kind: "wstring",
            max: 256
          }
        }
      ]
    }
  },
  topics: {
    HeartBeat: "HeartBeat",
    TimeSync: "TimeSync",
    DeviceIdentity: "DeviceIdentity",
    DeviceConnectivity: "DeviceConnectivity",
    MDSConnectivity: "MDSConnectivity",
    Numeric: "Numeric",
    SampleArray: "SampleArray",
    InfusionStatus: "InfusionStatus",
    AlarmLimit: "AlarmLimit",
    DeviceAlertCondition: "DeviceAlertCondition",
    PatientAlert: "Alert",
    TechnicalAlert: "Alert",
    Patient: "Patient"
  }
};

// src/integrations/openice/config.ts
var openIceTopics = Object.freeze(
  Object.keys(types_default.topics)
);
function openIceBound(n, def, max) {
  n ??= def;
  if (!Number.isSafeInteger(n) || n < 1 || n > max)
    throw new OpenIceError("input");
  return n;
}
function openIceString(v, max, latin = false, empty = true) {
  if (typeof v !== "string" || !empty && !v || /[\x00-\x1f\x7f-\x9f$]/.test(v) || [...v].length > max)
    return false;
  for (const c of v) {
    const code = c.codePointAt(0);
    if (code >= 55296 && code <= 57343 || latin && code > 255)
      return false;
  }
  return true;
}
var ipv4 = (v) => typeof v === "string" && /^(?:0|[1-9]\d{0,2})(?:\.(?:0|[1-9]\d{0,2})){3}$/.test(v) && v.split(".").every((s) => Number(s) < 256) && Number(v.split(".")[0]) < 224 && v !== "0.0.0.0";
function openIceReaders(input) {
  if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).length < 1 || Object.keys(input).length > 32)
    throw new OpenIceError("input");
  const out = /* @__PURE__ */ Object.create(null);
  for (const [name, spec] of Object.entries(input)) {
    if (!/^[A-Za-z][A-Za-z0-9_]{0,47}$/.test(name) || !spec || !openIceTopics.includes(spec.topic) || spec.reliability !== void 0 && !["best-effort", "reliable"].includes(spec.reliability) || spec.durability !== void 0 && !["volatile", "transient-local"].includes(spec.durability))
      throw new OpenIceError("input");
    const copy = {
      topic: spec.topic,
      reliability: spec.reliability ?? "best-effort",
      durability: spec.durability ?? "volatile"
    };
    for (const key of ["metricIds", "unitIds", "instanceIds"])
      if (spec[key] !== void 0) {
        const values = spec[key];
        if (!["Numeric", "SampleArray"].includes(spec.topic) || !Array.isArray(values) || values.length < 1 || values.length > 32 || new Set(values).size !== values.length || values.some(
          (x) => key === "instanceIds" ? !Number.isInteger(x) || Number(x) < -2147483648 || Number(x) > 2147483647 : !openIceString(x, 64, true)
        ))
          throw new OpenIceError("input");
        copy[key] = Object.freeze([...values]);
      }
    out[name] = Object.freeze(copy);
  }
  return Object.freeze(out);
}
function openIceSelection(input) {
  if (input?.wireProfile !== void 0 && !["idl", "published-xml"].includes(input.wireProfile))
    throw new OpenIceError("input");
  if (!input || !Number.isInteger(input.domainId) || input.domainId < 0 || input.domainId > 232 || !Array.isArray(input.partitions) || input.partitions.length < 1 || input.partitions.length > 16 || input.partitions.some(
    (p) => !openIceString(p, 128) || /[\*?\[\]]/.test(p)
  ) || !openIceString(input.uniqueDeviceIdentifier, 64, true, false) || input.patientMrn !== void 0 && !openIceString(input.patientMrn, 16, true, false))
    throw new OpenIceError("input");
  const readers = openIceReaders(input.readers);
  if (Object.values(readers).some((r) => r.topic === "Patient") && !input.patientMrn)
    throw new OpenIceError("input");
  for (const list of [input.peers, input.interfaces])
    if (list !== void 0 && (!Array.isArray(list) || list.length < 1 || list.length > 16 || list.some((x) => !ipv4(x))))
      throw new OpenIceError("input");
  return Object.freeze({
    domainId: input.domainId,
    partitions: Object.freeze([...input.partitions]),
    uniqueDeviceIdentifier: input.uniqueDeviceIdentifier,
    ...input.patientMrn ? { patientMrn: input.patientMrn } : {},
    readers,
    wireProfile: input.wireProfile ?? "idl",
    peers: Object.freeze([...input.peers ?? ["127.0.0.1"]]),
    interfaces: Object.freeze([...input.interfaces ?? ["127.0.0.1"]]),
    maxCacheSamples: openIceBound(input.maxCacheSamples, 64, 256),
    maxInstances: openIceBound(input.maxInstances, 16, 64)
  });
}

// src/integrations/openice/xml.ts
function freeze(value) {
  if (value && typeof value === "object") {
    for (const v of Object.values(value)) freeze(v);
    Object.freeze(value);
  }
  return value;
}
var openIceSchema = freeze(types_default);
var escape = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
function attrs(s) {
  if (s.kind === "ref")
    return `type="nonBasic" nonBasicTypeName="ice::${s.name}"`;
  if (s.kind === "sequence")
    return attrs(s.item) + ` sequenceMaxLength="${s.max}"`;
  if (s.kind === "string" || s.kind === "wstring")
    return `type="${s.kind}" stringMaxLength="${s.max}"`;
  return `type="${{ long: "int32", float: "float32", octet: "byte", boolean: "boolean" }[s.kind]}"`;
}
function openIceConnectorXml(input) {
  const c = openIceSelection(input), needed = /* @__PURE__ */ new Set();
  const addShape = (s) => {
    if (s.kind === "ref") add(s.name);
    if (s.kind === "sequence") addShape(s.item);
  };
  const add = (name) => {
    if (needed.has(name)) return;
    const d = openIceSchema.definitions[name];
    if (d.kind === "alias") addShape(d.value);
    d.fields?.forEach((f) => addShape(f.type));
    needed.add(name);
  };
  const topics = [...new Set(Object.values(c.readers).map((r) => r.topic))];
  topics.forEach((t) => add(openIceSchema.topics[t]));
  const types = [...needed].map((name) => {
    const d = openIceSchema.definitions[name];
    if (d.kind === "alias")
      return `<typedef name="${name}" ${attrs(d.value)}/>`;
    if (d.kind === "enum")
      return `<enum name="${name}">` + d.values.map((v, i) => `<enumerator name="${v}" value="${i}"/>`).join("") + "</enum>";
    const extensibility = name === "Time_t" && c.wireProfile === "published-xml" ? "nested" : d.extensibility;
    return `<struct name="${name}"${extensibility === "nested" ? ' nested="true"' : extensibility === "default" ? "" : ` extensibility="${extensibility}"`}>` + d.fields.map(
      (f) => `<member name="${f.name}" ${attrs(f.type)}${f.key ? ' key="true"' : ""}/>`
    ).join("") + "</struct>";
  }).join("");
  const readers = Object.entries(c.readers).map(([name, r]) => {
    const values = [];
    const param = (v) => {
      const n = values.length;
      values.push(
        typeof v === "number" ? String(v) : "'" + v.replaceAll("'", "''") + "'"
      );
      return "%" + n;
    };
    let expression;
    if (r.topic === "Patient") expression = "mrn = " + param(c.patientMrn);
    else {
      const udi = param(c.uniqueDeviceIdentifier);
      expression = r.topic === "TimeSync" ? `(heartbeat_source = ${udi} OR heartbeat_recipient = ${udi})` : "unique_device_identifier = " + udi;
    }
    for (const [key, field] of [
      ["metricIds", "metric_id"],
      ["unitIds", "unit_id"],
      ["instanceIds", "instance_id"]
    ]) {
      const list = r[key];
      if (list)
        expression += " AND (" + list.map((v) => field + " = " + param(v)).join(" OR ") + ")";
    }
    if (values.length > 100) throw new OpenIceError("bounds");
    return `<data_reader name="${name}" topic_ref="${r.topic}"><datareader_qos><reliability><kind>${r.reliability === "reliable" ? "RELIABLE" : "BEST_EFFORT"}_RELIABILITY_QOS</kind></reliability><durability><kind>${r.durability === "transient-local" ? "TRANSIENT_LOCAL" : "VOLATILE"}_DURABILITY_QOS</kind></durability><history><kind>KEEP_ALL_HISTORY_QOS</kind></history><resource_limits><max_samples>${c.maxCacheSamples}</max_samples><max_instances>${c.maxInstances}</max_instances><max_samples_per_instance>${c.maxCacheSamples}</max_samples_per_instance><initial_samples>1</initial_samples><initial_instances>1</initial_instances></resource_limits></datareader_qos><content_filter name="${name}Filter" kind="builtin.sql"><expression>${escape(expression)}</expression><expression_parameters>${values.map((v) => "<element>" + escape(v) + "</element>").join("")}</expression_parameters></content_filter></data_reader>`;
  }).join("");
  return '<dds><types><module name="ice">' + types + '</module></types><domain_library name="HealthCodecDomains"><domain name="Selected" domain_id="' + c.domainId + '">' + [...new Set(topics.map((t) => openIceSchema.topics[t]))].map((t) => `<register_type name="ice::${t}" type_ref="ice::${t}"/>`).join("") + topics.map(
    (t) => `<topic name="${t}" register_type_ref="ice::${openIceSchema.topics[t]}"/>`
  ).join("") + '</domain></domain_library><domain_participant_library name="HealthCodec"><domain_participant name="Reader" domain_ref="HealthCodecDomains::Selected"><participant_qos><discovery><initial_peers>' + c.peers.map((ip) => "<element>udpv4://" + ip + "</element>").join("") + "</initial_peers><multicast_receive_addresses/><accept_unknown_peers>false</accept_unknown_peers></discovery><transport_builtin><mask>UDPv4</mask></transport_builtin><property><value><element><name>dds.transport.UDPv4.builtin.parent.allow_interfaces</name><value>" + c.interfaces.join(",") + '</value></element></value></property></participant_qos><subscriber name="Selected"><subscriber_qos><partition><name>' + c.partitions.map((v) => "<element>" + escape(v) + "</element>").join("") + "</name></partition></subscriber_qos>" + readers + "</subscriber></domain_participant></domain_participant_library></dds>";
}

// src/integrations/openice/codec.ts
var fail = () => {
  throw new OpenIceError("schema");
};
function object(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return fail();
  const proto = Object.getPrototypeOf(v);
  if (proto !== Object.prototype && proto !== null) return fail();
  const descriptors = Object.getOwnPropertyDescriptors(v);
  if (Object.values(descriptors).some((d) => !("value" in d))) return fail();
  return v;
}
var int32 = (v) => typeof v === "number" && Number.isInteger(v) && v >= -2147483648 && v <= 2147483647 ? v : fail();
function int64(v) {
  if (typeof v !== "string" || !/^-?(?:0|[1-9][0-9]{0,18})$/.test(v))
    return fail();
  const n = BigInt(v);
  return n >= -(1n << 63n) && n < 1n << 63n ? n : fail();
}
function identity(v) {
  if (v === null) return null;
  const o = object(v), guid = o.writer_guid;
  if (!Array.isArray(guid) || guid.length !== 16 || guid.some((n) => !Number.isInteger(n) || n < 0 || n > 255))
    return fail();
  return Object.freeze({
    writer_guid: Object.freeze([...guid]),
    sequence_number: int64(o.sequence_number)
  });
}
function info(v) {
  const o = object(v);
  if (typeof o.valid_data !== "boolean" || !["ALIVE", "NOT_ALIVE_DISPOSED", "NOT_ALIVE_NO_WRITERS"].includes(
    o.instance_state
  ) || !["NEW", "NOT_NEW"].includes(o.view_state) || !["READ", "NOT_READ"].includes(o.sample_state))
    return fail();
  return Object.freeze({
    valid_data: o.valid_data,
    instance_state: o.instance_state,
    view_state: o.view_state,
    sample_state: o.sample_state,
    source_timestamp: int64(o.source_timestamp),
    reception_timestamp: int64(o.reception_timestamp),
    sample_identity: identity(o.sample_identity),
    related_sample_identity: identity(o.related_sample_identity)
  });
}
function decodeOpenIceBatch(meta, body, selection) {
  const o = object(meta);
  if (!(body instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && body.buffer instanceof SharedArrayBuffer || body.length > 16777216 || typeof o.reader !== "string" || o.reader.length > 48 || typeof o.topic !== "string" || !Object.hasOwn(openIceSchema.topics, o.topic) || !Array.isArray(o.samples) || o.samples.length > (selection?.maxCacheSamples ?? 256))
    return fail();
  const spec = selection?.readers[o.reader];
  if (selection && (!spec || spec.topic !== o.topic)) return fail();
  let cursor = 0;
  const view = new DataView(body.buffer, body.byteOffset, body.byteLength);
  const binary = (v, unit, max) => {
    const b = object(v);
    if (b.offset !== cursor || typeof b.length !== "number" || !Number.isSafeInteger(b.length) || b.length < 0 || b.length > max || cursor + b.length * unit > body.length)
      return fail();
    cursor += b.length * unit;
    return { offset: b.offset, length: b.length };
  };
  const decode = (s, v, keys = false) => {
    if (s.kind === "ref") {
      const d = openIceSchema.definitions[s.name];
      if (d.kind === "alias") return decode(d.value, v, keys);
      if (d.kind === "enum")
        return typeof v === "number" && Number.isInteger(v) && v >= 0 && v < d.values.length ? v : fail();
      const obj = object(v), fields = d.fields.filter((f) => !keys || f.key), out = /* @__PURE__ */ Object.create(null);
      if (Object.keys(obj).length !== fields.length) return fail();
      for (const f of fields) {
        if (!Object.hasOwn(obj, f.name)) return fail();
        out[f.name] = decode(f.type, obj[f.name]);
      }
      return Object.freeze(out);
    }
    if (s.kind === "long") return int32(v);
    if (s.kind === "boolean") return typeof v === "boolean" ? v : fail();
    if (s.kind === "string" || s.kind === "wstring") {
      if (typeof v !== "string" || v.includes("\0") || [...v].length > s.max)
        return fail();
      for (const c of v) {
        const n = c.codePointAt(0);
        if (n >= 55296 && n <= 57343 || s.kind === "string" && n > 255)
          return fail();
      }
      return v;
    }
    if (s.kind === "float") {
      const b = binary(v, 4, 1);
      if (b.length !== 1) return fail();
      return view.getFloat32(b.offset, true);
    }
    if (s.kind === "sequence") {
      if (s.item.kind === "float") {
        const b = binary(v, 4, s.max), values = new Float32Array(b.length);
        for (let i = 0; i < b.length; i++)
          values[i] = view.getFloat32(b.offset + i * 4, true);
        return values;
      }
      if (s.item.kind === "octet") {
        const b = binary(v, 1, s.max);
        return body.slice(b.offset, b.offset + b.length);
      }
      if (!Array.isArray(v) || v.length > s.max) return fail();
      return Object.freeze(v.map((x) => decode(s.item, x)));
    }
    return fail();
  };
  const type = openIceSchema.topics[o.topic], samples = o.samples.map((value) => {
    const row = object(value), nativeInfo = info(row.info);
    let data = null, keys = null;
    if (nativeInfo.valid_data) {
      if (row.keys !== null) return fail();
      data = decode({ kind: "ref", name: type }, row.data);
    } else {
      if (row.data !== null) return fail();
      if (row.keys !== null) {
        if (nativeInfo.instance_state !== "NOT_ALIVE_DISPOSED") return fail();
        keys = decode({ kind: "ref", name: type }, row.keys, true);
      }
    }
    const selected = data ?? keys;
    if (selection && selected) {
      if (o.topic === "Patient") {
        if (selected.mrn !== selection.patientMrn) return fail();
      } else if (o.topic === "TimeSync") {
        if (selected.heartbeat_source !== selection.uniqueDeviceIdentifier && selected.heartbeat_recipient !== selection.uniqueDeviceIdentifier)
          return fail();
      } else if (selected.unique_device_identifier !== selection.uniqueDeviceIdentifier)
        return fail();
      for (const [key, field] of [
        ["metricIds", "metric_id"],
        ["unitIds", "unit_id"],
        ["instanceIds", "instance_id"]
      ]) {
        if (spec?.[key] && !spec[key].includes(selected[field]))
          return fail();
      }
    }
    return Object.freeze({
      topic: o.topic,
      info: nativeInfo,
      data,
      keys
    });
  });
  if (cursor !== body.length) return fail();
  return Object.freeze({
    reader: o.reader,
    topic: o.topic,
    samples: Object.freeze(samples)
  });
}
function openIceTimeNs(time) {
  int32(time?.sec);
  int32(time?.nanosec);
  if (time.nanosec < 0 || time.nanosec >= 1e9)
    throw new OpenIceError("schema");
  return BigInt(time.sec) * 1000000000n + BigInt(time.nanosec);
}

// src/api/types.ts
var healthGetters = {
  lipids: "getLipids",
  force: "getForce",
  torque: "getTorque",
  imaging: "getImaging",
  sleep: "getSleep",
  heartRate: "getHeartRate",
  hrv: "getHrv",
  ppg: "getPpg",
  nirs: "getNirs",
  ecg: "getEcg",
  eeg: "getEeg",
  eog: "getEog",
  gaze: "getGaze",
  pupil: "getPupil",
  video: "getVideo",
  audio: "getAudio",
  emg: "getEmg",
  accelerometer: "getAccelerometer",
  gyroscope: "getGyroscope",
  magnetometer: "getMagnetometer",
  pressure: "getPressure",
  eda: "getEda",
  steps: "getSteps",
  activity: "getActivity",
  nutrition: "getNutrition",
  hydration: "getHydration",
  glucose: "getGlucose",
  weight: "getWeight",
  temperature: "getTemperature",
  oxygenSaturation: "getOxygenSaturation",
  bloodPressure: "getBloodPressure",
  respiration: "getRespiration",
  bodyComposition: "getBodyComposition",
  power: "getPower",
  speed: "getSpeed",
  cadence: "getCadence",
  events: "getEvents",
  profile: "getProfile",
  devices: "getDevices"
};

// src/api/index.ts
function healthReady(session) {
  return { status: "ready", session };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/integrations/openice/device.ts
function openIceDevice(options) {
  const readers = openIceReaders(options.readers);
  if (Object.keys(readers).some((k) => !Object.hasOwn(healthGetters, k)) || typeof options.connect !== "function")
    throw new OpenIceError("input");
  let active;
  const current = (context) => {
    if (context.signal.aborted) throw new OpenIceError("aborted");
    if (!context.session || context.session !== active || context.session.closed)
      throw new OpenIceError("closed");
    return context.session;
  };
  const take = async (key, request, context) => {
    const c = current(context), abort = () => void c.close().catch(() => {
    });
    context.signal.addEventListener("abort", abort, { once: true });
    try {
      const batch = await c.take(key, request);
      current(context);
      return healthReading(batch);
    } finally {
      context.signal.removeEventListener("abort", abort);
    }
  };
  const getters = /* @__PURE__ */ Object.create(null), streams = /* @__PURE__ */ Object.create(null);
  for (const key of Object.keys(readers)) {
    getters[healthGetters[key]] = (request, context) => take(key, request, context);
    streams[key] = async function* (request, context) {
      if (!request?.waitMs) throw new OpenIceError("input");
      while (true) {
        const result = await take(key, request, context);
        if (result.data.samples.length) yield result;
      }
    };
  }
  return Object.freeze({
    ...getters,
    id: "openice",
    transport: "native",
    api: Object.freeze({ connection: () => active }),
    async setup(input, context) {
      if (active && !active.closed) throw new OpenIceError("busy");
      const c = await options.connect(input, readers, context.signal);
      if (context.signal.aborted) {
        await c.close();
        throw new OpenIceError("aborted");
      }
      active = c;
      return healthReady(c);
    },
    async disconnect(context) {
      await context.session?.close();
    },
    streams: Object.freeze(streams)
  });
}
export {
  OpenIceError,
  decodeOpenIceBatch,
  openIceAlarmPriority,
  openIceConnectionState,
  openIceConnectionType,
  openIceConnectorXml,
  openIceDevice,
  openIceLimitType,
  openIceReaders,
  openIceSelection,
  openIceTimeNs,
  openIceTopics,
  openIceSchema as openIceTypeModel
};
