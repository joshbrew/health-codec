/** Generated from the pinned public Business GET contract. Expected native JSON shapes,not a claim of full runtime schema validation. */
export const airthingsBusinessRoutes = {
  "accounts": {
    "path": "/v1/accounts",
    "params": []
  },
  "devices": {
    "path": "/v1/devices",
    "params": [
      {
        "name": "segmentStartedAfter",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "showInactive",
        "in": "query",
        "required": false,
        "schema": {
          "type": "boolean"
        }
      },
      {
        "name": "limit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32"
        }
      },
      {
        "name": "offset",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32"
        }
      }
    ]
  },
  "device": {
    "path": "/v1/devices/{serialNumber}",
    "params": [
      {
        "name": "serialNumber",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string"
        }
      }
    ]
  },
  "battery": {
    "path": "/v1/devices/{serialNumber}/battery",
    "params": [
      {
        "name": "serialNumber",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5000,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      }
    ]
  },
  "latestBattery": {
    "path": "/v1/devices/{serialNumber}/latest-battery",
    "params": [
      {
        "name": "serialNumber",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string"
        }
      }
    ]
  },
  "latestSamples": {
    "path": "/v1/devices/{serialNumber}/latest-samples",
    "params": [
      {
        "name": "serialNumber",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "measurementSystem",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "US",
            "METRIC"
          ],
          "description": "Measurement unit preference. Defaults to `METRIC`"
        }
      },
      {
        "name": "radonUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "pci",
            "bq"
          ]
        }
      },
      {
        "name": "tempUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "c",
            "f"
          ]
        }
      },
      {
        "name": "pressureUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "hpa",
            "inhg"
          ]
        }
      },
      {
        "name": "vocUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "ppb",
            "mgpc"
          ]
        }
      }
    ]
  },
  "samples": {
    "path": "/v1/devices/{serialNumber}/samples",
    "params": [
      {
        "name": "serialNumber",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5000,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      }
    ]
  },
  "hourlyRadon": {
    "path": "/v1/devices/{serialNumber}/hourly-radon-samples",
    "params": [
      {
        "name": "serialNumber",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5000,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      }
    ]
  },
  "mold": {
    "path": "/v1/devices/{serialNumber}/mold-samples",
    "params": [
      {
        "name": "serialNumber",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5000,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      }
    ]
  },
  "virusRisk": {
    "path": "/v1/devices/{serialNumber}/virus-risk-samples",
    "params": [
      {
        "name": "serialNumber",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5000,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      }
    ]
  },
  "occupancy": {
    "path": "/v1/devices/{serialNumber}/occupancy-samples",
    "params": [
      {
        "name": "serialNumber",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5000,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      }
    ]
  },
  "ventilation": {
    "path": "/v1/devices/{serialNumber}/ventilation-samples",
    "params": [
      {
        "name": "serialNumber",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5000,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "lengthUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "m",
            "ft"
          ],
          "description": "Measurement unit preference. Defaults to `m`"
        }
      }
    ]
  },
  "thresholdBreaches": {
    "path": "/v1/devices/{serialNumber}/threshold-breaches",
    "params": [
      {
        "name": "serialNumber",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string"
        }
      }
    ]
  },
  "segments": {
    "path": "/v1/segments",
    "params": [
      {
        "name": "showInactive",
        "in": "query",
        "required": false,
        "schema": {
          "type": "boolean"
        }
      },
      {
        "name": "segmentStartedAfter",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "segmentEndedAfter",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      }
    ]
  },
  "segment": {
    "path": "/v1/segments/{segmentId}",
    "params": [
      {
        "name": "segmentId",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ]
  },
  "segmentSamples": {
    "path": "/v1/segments/{segmentId}/samples",
    "params": [
      {
        "name": "segmentId",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5000,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "measurementSystem",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "US",
            "METRIC"
          ],
          "description": "Measurement unit preference. Defaults to `METRIC`"
        }
      },
      {
        "name": "radonUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "pci",
            "bq"
          ]
        }
      },
      {
        "name": "tempUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "c",
            "f"
          ]
        }
      },
      {
        "name": "pressureUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "hpa",
            "inhg"
          ]
        }
      },
      {
        "name": "vocUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "ppb",
            "mgpc"
          ]
        }
      }
    ]
  },
  "segmentMold": {
    "path": "/v1/segments/{segmentId}/mold-samples",
    "params": [
      {
        "name": "segmentId",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5000,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "measurementSystem",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "US",
            "METRIC"
          ],
          "description": "Measurement unit preference. Defaults to `METRIC`"
        }
      },
      {
        "name": "radonUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "pci",
            "bq"
          ]
        }
      },
      {
        "name": "tempUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "c",
            "f"
          ]
        }
      },
      {
        "name": "pressureUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "hpa",
            "inhg"
          ]
        }
      },
      {
        "name": "vocUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "ppb",
            "mgpc"
          ]
        }
      }
    ]
  },
  "segmentVirusRisk": {
    "path": "/v1/segments/{segmentId}/virus-risk-samples",
    "params": [
      {
        "name": "segmentId",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5000,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "measurementSystem",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "US",
            "METRIC"
          ],
          "description": "Measurement unit preference. Defaults to `METRIC`"
        }
      },
      {
        "name": "radonUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "pci",
            "bq"
          ]
        }
      },
      {
        "name": "tempUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "c",
            "f"
          ]
        }
      },
      {
        "name": "pressureUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "hpa",
            "inhg"
          ]
        }
      },
      {
        "name": "vocUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "ppb",
            "mgpc"
          ]
        }
      }
    ]
  },
  "segmentOccupancy": {
    "path": "/v1/segments/{segmentId}/occupancy-samples",
    "params": [
      {
        "name": "segmentId",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5000,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      }
    ]
  },
  "segmentVentilation": {
    "path": "/v1/segments/{segmentId}/ventilation-samples",
    "params": [
      {
        "name": "segmentId",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5000,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "lengthUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "m",
            "ft"
          ],
          "description": "Measurement unit preference. Defaults to `m`"
        }
      }
    ]
  },
  "segmentHourlyRadon": {
    "path": "/v1/segments/{segmentId}/hourly-radon-samples",
    "params": [
      {
        "name": "segmentId",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5000,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "measurementSystem",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "US",
            "METRIC"
          ],
          "description": "Measurement unit preference. Defaults to `METRIC`"
        }
      },
      {
        "name": "radonUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "pci",
            "bq"
          ]
        }
      },
      {
        "name": "tempUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "c",
            "f"
          ]
        }
      },
      {
        "name": "pressureUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "hpa",
            "inhg"
          ]
        }
      },
      {
        "name": "vocUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "ppb",
            "mgpc"
          ]
        }
      }
    ]
  },
  "locations": {
    "path": "/v1/locations",
    "params": []
  },
  "location": {
    "path": "/v1/locations/{locationId}",
    "params": [
      {
        "name": "locationId",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ]
  },
  "locationLatestSamples": {
    "path": "/v1/locations/{locationId}/latest-samples",
    "params": [
      {
        "name": "locationId",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      },
      {
        "name": "measurementSystem",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "US",
            "METRIC"
          ],
          "description": "Measurement unit preference. Defaults to `METRIC`"
        }
      },
      {
        "name": "radonUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "pci",
            "bq"
          ]
        }
      },
      {
        "name": "tempUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "c",
            "f"
          ]
        }
      },
      {
        "name": "pressureUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "hpa",
            "inhg"
          ]
        }
      },
      {
        "name": "vocUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "ppb",
            "mgpc"
          ]
        }
      }
    ]
  },
  "webhooks": {
    "path": "/v1/webhooks",
    "params": []
  },
  "organizations": {
    "path": "/v1/organizations",
    "params": []
  }
} as const;
