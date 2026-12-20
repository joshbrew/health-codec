/** Generated from the pinned public Business GET contract. Expected native JSON shapes,not a claim of full runtime schema validation. */
export declare const airthingsBusinessRoutes: {
    readonly accounts: {
        readonly path: "/v1/accounts";
        readonly params: readonly [];
    };
    readonly devices: {
        readonly path: "/v1/devices";
        readonly params: readonly [{
            readonly name: "segmentStartedAfter";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "showInactive";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "boolean";
            };
        }, {
            readonly name: "limit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "number";
                readonly format: "int32";
            };
        }, {
            readonly name: "offset";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "number";
                readonly format: "int32";
            };
        }];
    };
    readonly device: {
        readonly path: "/v1/devices/{serialNumber}";
        readonly params: readonly [{
            readonly name: "serialNumber";
            readonly in: "path";
            readonly required: true;
            readonly schema: {
                readonly type: "string";
            };
        }];
    };
    readonly battery: {
        readonly path: "/v1/devices/{serialNumber}/battery";
        readonly params: readonly [{
            readonly name: "serialNumber";
            readonly in: "path";
            readonly required: true;
            readonly schema: {
                readonly type: "string";
            };
        }, {
            readonly name: "start";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "end";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "pageSize";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "number";
                readonly format: "int32";
                readonly maximum: 5000;
                readonly minimum: 1;
            };
        }, {
            readonly name: "cursor";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
            };
        }];
    };
    readonly latestBattery: {
        readonly path: "/v1/devices/{serialNumber}/latest-battery";
        readonly params: readonly [{
            readonly name: "serialNumber";
            readonly in: "path";
            readonly required: true;
            readonly schema: {
                readonly type: "string";
            };
        }];
    };
    readonly latestSamples: {
        readonly path: "/v1/devices/{serialNumber}/latest-samples";
        readonly params: readonly [{
            readonly name: "serialNumber";
            readonly in: "path";
            readonly required: true;
            readonly schema: {
                readonly type: "string";
            };
        }, {
            readonly name: "measurementSystem";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["US", "METRIC"];
                readonly description: "Measurement unit preference. Defaults to `METRIC`";
            };
        }, {
            readonly name: "radonUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["pci", "bq"];
            };
        }, {
            readonly name: "tempUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["c", "f"];
            };
        }, {
            readonly name: "pressureUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["hpa", "inhg"];
            };
        }, {
            readonly name: "vocUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["ppb", "mgpc"];
            };
        }];
    };
    readonly samples: {
        readonly path: "/v1/devices/{serialNumber}/samples";
        readonly params: readonly [{
            readonly name: "serialNumber";
            readonly in: "path";
            readonly required: true;
            readonly schema: {
                readonly type: "string";
            };
        }, {
            readonly name: "start";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "end";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "resolution";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["HOUR", "FOUR_HOURS", "DAY", "THREE_DAYS", "WEEK"];
                readonly description: "Set the averaging timespan of samples";
            };
        }, {
            readonly name: "pageSize";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "number";
                readonly format: "int32";
                readonly maximum: 5000;
                readonly minimum: 1;
            };
        }, {
            readonly name: "cursor";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
            };
        }];
    };
    readonly hourlyRadon: {
        readonly path: "/v1/devices/{serialNumber}/hourly-radon-samples";
        readonly params: readonly [{
            readonly name: "serialNumber";
            readonly in: "path";
            readonly required: true;
            readonly schema: {
                readonly type: "string";
            };
        }, {
            readonly name: "start";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "end";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "resolution";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["HOUR", "FOUR_HOURS", "DAY", "THREE_DAYS", "WEEK"];
                readonly description: "Set the averaging timespan of samples";
            };
        }, {
            readonly name: "pageSize";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "number";
                readonly format: "int32";
                readonly maximum: 5000;
                readonly minimum: 1;
            };
        }, {
            readonly name: "cursor";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
            };
        }];
    };
    readonly mold: {
        readonly path: "/v1/devices/{serialNumber}/mold-samples";
        readonly params: readonly [{
            readonly name: "serialNumber";
            readonly in: "path";
            readonly required: true;
            readonly schema: {
                readonly type: "string";
            };
        }, {
            readonly name: "start";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "end";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "resolution";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["HOUR", "FOUR_HOURS", "DAY", "THREE_DAYS", "WEEK"];
                readonly description: "Set the averaging timespan of samples";
            };
        }, {
            readonly name: "pageSize";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "number";
                readonly format: "int32";
                readonly maximum: 5000;
                readonly minimum: 1;
            };
        }, {
            readonly name: "cursor";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
            };
        }];
    };
    readonly virusRisk: {
        readonly path: "/v1/devices/{serialNumber}/virus-risk-samples";
        readonly params: readonly [{
            readonly name: "serialNumber";
            readonly in: "path";
            readonly required: true;
            readonly schema: {
                readonly type: "string";
            };
        }, {
            readonly name: "start";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "end";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "resolution";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["HOUR", "FOUR_HOURS", "DAY", "THREE_DAYS", "WEEK"];
                readonly description: "Set the averaging timespan of samples";
            };
        }, {
            readonly name: "pageSize";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "number";
                readonly format: "int32";
                readonly maximum: 5000;
                readonly minimum: 1;
            };
        }, {
            readonly name: "cursor";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
            };
        }];
    };
    readonly occupancy: {
        readonly path: "/v1/devices/{serialNumber}/occupancy-samples";
        readonly params: readonly [{
            readonly name: "serialNumber";
            readonly in: "path";
            readonly required: true;
            readonly schema: {
                readonly type: "string";
            };
        }, {
            readonly name: "start";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "end";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "resolution";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["HOUR", "FOUR_HOURS", "DAY", "THREE_DAYS", "WEEK"];
                readonly description: "Set the averaging timespan of samples";
            };
        }, {
            readonly name: "pageSize";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "number";
                readonly format: "int32";
                readonly maximum: 5000;
                readonly minimum: 1;
            };
        }, {
            readonly name: "cursor";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
            };
        }];
    };
    readonly ventilation: {
        readonly path: "/v1/devices/{serialNumber}/ventilation-samples";
        readonly params: readonly [{
            readonly name: "serialNumber";
            readonly in: "path";
            readonly required: true;
            readonly schema: {
                readonly type: "string";
            };
        }, {
            readonly name: "start";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "end";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "resolution";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["HOUR", "FOUR_HOURS", "DAY", "THREE_DAYS", "WEEK"];
                readonly description: "Set the averaging timespan of samples";
            };
        }, {
            readonly name: "pageSize";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "number";
                readonly format: "int32";
                readonly maximum: 5000;
                readonly minimum: 1;
            };
        }, {
            readonly name: "cursor";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
            };
        }, {
            readonly name: "lengthUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["m", "ft"];
                readonly description: "Measurement unit preference. Defaults to `m`";
            };
        }];
    };
    readonly thresholdBreaches: {
        readonly path: "/v1/devices/{serialNumber}/threshold-breaches";
        readonly params: readonly [{
            readonly name: "serialNumber";
            readonly in: "path";
            readonly required: true;
            readonly schema: {
                readonly type: "string";
            };
        }];
    };
    readonly segments: {
        readonly path: "/v1/segments";
        readonly params: readonly [{
            readonly name: "showInactive";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "boolean";
            };
        }, {
            readonly name: "segmentStartedAfter";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "segmentEndedAfter";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }];
    };
    readonly segment: {
        readonly path: "/v1/segments/{segmentId}";
        readonly params: readonly [{
            readonly name: "segmentId";
            readonly in: "path";
            readonly required: true;
            readonly schema: {
                readonly type: "string";
                readonly format: "uuid";
            };
        }];
    };
    readonly segmentSamples: {
        readonly path: "/v1/segments/{segmentId}/samples";
        readonly params: readonly [{
            readonly name: "segmentId";
            readonly in: "path";
            readonly required: true;
            readonly schema: {
                readonly type: "string";
                readonly format: "uuid";
            };
        }, {
            readonly name: "start";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "end";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "resolution";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["HOUR", "FOUR_HOURS", "DAY", "THREE_DAYS", "WEEK"];
                readonly description: "Set the averaging timespan of samples";
            };
        }, {
            readonly name: "pageSize";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "number";
                readonly format: "int32";
                readonly maximum: 5000;
                readonly minimum: 1;
            };
        }, {
            readonly name: "cursor";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
            };
        }, {
            readonly name: "measurementSystem";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["US", "METRIC"];
                readonly description: "Measurement unit preference. Defaults to `METRIC`";
            };
        }, {
            readonly name: "radonUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["pci", "bq"];
            };
        }, {
            readonly name: "tempUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["c", "f"];
            };
        }, {
            readonly name: "pressureUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["hpa", "inhg"];
            };
        }, {
            readonly name: "vocUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["ppb", "mgpc"];
            };
        }];
    };
    readonly segmentMold: {
        readonly path: "/v1/segments/{segmentId}/mold-samples";
        readonly params: readonly [{
            readonly name: "segmentId";
            readonly in: "path";
            readonly required: true;
            readonly schema: {
                readonly type: "string";
                readonly format: "uuid";
            };
        }, {
            readonly name: "start";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "end";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "resolution";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["HOUR", "FOUR_HOURS", "DAY", "THREE_DAYS", "WEEK"];
                readonly description: "Set the averaging timespan of samples";
            };
        }, {
            readonly name: "pageSize";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "number";
                readonly format: "int32";
                readonly maximum: 5000;
                readonly minimum: 1;
            };
        }, {
            readonly name: "cursor";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
            };
        }, {
            readonly name: "measurementSystem";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["US", "METRIC"];
                readonly description: "Measurement unit preference. Defaults to `METRIC`";
            };
        }, {
            readonly name: "radonUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["pci", "bq"];
            };
        }, {
            readonly name: "tempUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["c", "f"];
            };
        }, {
            readonly name: "pressureUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["hpa", "inhg"];
            };
        }, {
            readonly name: "vocUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["ppb", "mgpc"];
            };
        }];
    };
    readonly segmentVirusRisk: {
        readonly path: "/v1/segments/{segmentId}/virus-risk-samples";
        readonly params: readonly [{
            readonly name: "segmentId";
            readonly in: "path";
            readonly required: true;
            readonly schema: {
                readonly type: "string";
                readonly format: "uuid";
            };
        }, {
            readonly name: "start";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "end";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "resolution";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["HOUR", "FOUR_HOURS", "DAY", "THREE_DAYS", "WEEK"];
                readonly description: "Set the averaging timespan of samples";
            };
        }, {
            readonly name: "pageSize";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "number";
                readonly format: "int32";
                readonly maximum: 5000;
                readonly minimum: 1;
            };
        }, {
            readonly name: "cursor";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
            };
        }, {
            readonly name: "measurementSystem";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["US", "METRIC"];
                readonly description: "Measurement unit preference. Defaults to `METRIC`";
            };
        }, {
            readonly name: "radonUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["pci", "bq"];
            };
        }, {
            readonly name: "tempUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["c", "f"];
            };
        }, {
            readonly name: "pressureUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["hpa", "inhg"];
            };
        }, {
            readonly name: "vocUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["ppb", "mgpc"];
            };
        }];
    };
    readonly segmentOccupancy: {
        readonly path: "/v1/segments/{segmentId}/occupancy-samples";
        readonly params: readonly [{
            readonly name: "segmentId";
            readonly in: "path";
            readonly required: true;
            readonly schema: {
                readonly type: "string";
                readonly format: "uuid";
            };
        }, {
            readonly name: "start";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "end";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "resolution";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["HOUR", "FOUR_HOURS", "DAY", "THREE_DAYS", "WEEK"];
                readonly description: "Set the averaging timespan of samples";
            };
        }, {
            readonly name: "pageSize";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "number";
                readonly format: "int32";
                readonly maximum: 5000;
                readonly minimum: 1;
            };
        }, {
            readonly name: "cursor";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
            };
        }];
    };
    readonly segmentVentilation: {
        readonly path: "/v1/segments/{segmentId}/ventilation-samples";
        readonly params: readonly [{
            readonly name: "segmentId";
            readonly in: "path";
            readonly required: true;
            readonly schema: {
                readonly type: "string";
                readonly format: "uuid";
            };
        }, {
            readonly name: "start";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "end";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "resolution";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["HOUR", "FOUR_HOURS", "DAY", "THREE_DAYS", "WEEK"];
                readonly description: "Set the averaging timespan of samples";
            };
        }, {
            readonly name: "pageSize";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "number";
                readonly format: "int32";
                readonly maximum: 5000;
                readonly minimum: 1;
            };
        }, {
            readonly name: "cursor";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
            };
        }, {
            readonly name: "lengthUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["m", "ft"];
                readonly description: "Measurement unit preference. Defaults to `m`";
            };
        }];
    };
    readonly segmentHourlyRadon: {
        readonly path: "/v1/segments/{segmentId}/hourly-radon-samples";
        readonly params: readonly [{
            readonly name: "segmentId";
            readonly in: "path";
            readonly required: true;
            readonly schema: {
                readonly type: "string";
                readonly format: "uuid";
            };
        }, {
            readonly name: "start";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "end";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly format: "date-time";
            };
        }, {
            readonly name: "resolution";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["HOUR", "FOUR_HOURS", "DAY", "THREE_DAYS", "WEEK"];
                readonly description: "Set the averaging timespan of samples";
            };
        }, {
            readonly name: "pageSize";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "number";
                readonly format: "int32";
                readonly maximum: 5000;
                readonly minimum: 1;
            };
        }, {
            readonly name: "cursor";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
            };
        }, {
            readonly name: "measurementSystem";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["US", "METRIC"];
                readonly description: "Measurement unit preference. Defaults to `METRIC`";
            };
        }, {
            readonly name: "radonUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["pci", "bq"];
            };
        }, {
            readonly name: "tempUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["c", "f"];
            };
        }, {
            readonly name: "pressureUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["hpa", "inhg"];
            };
        }, {
            readonly name: "vocUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["ppb", "mgpc"];
            };
        }];
    };
    readonly locations: {
        readonly path: "/v1/locations";
        readonly params: readonly [];
    };
    readonly location: {
        readonly path: "/v1/locations/{locationId}";
        readonly params: readonly [{
            readonly name: "locationId";
            readonly in: "path";
            readonly required: true;
            readonly schema: {
                readonly type: "string";
                readonly format: "uuid";
            };
        }];
    };
    readonly locationLatestSamples: {
        readonly path: "/v1/locations/{locationId}/latest-samples";
        readonly params: readonly [{
            readonly name: "locationId";
            readonly in: "path";
            readonly required: true;
            readonly schema: {
                readonly type: "string";
                readonly format: "uuid";
            };
        }, {
            readonly name: "measurementSystem";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["US", "METRIC"];
                readonly description: "Measurement unit preference. Defaults to `METRIC`";
            };
        }, {
            readonly name: "radonUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["pci", "bq"];
            };
        }, {
            readonly name: "tempUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["c", "f"];
            };
        }, {
            readonly name: "pressureUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["hpa", "inhg"];
            };
        }, {
            readonly name: "vocUnit";
            readonly in: "query";
            readonly required: false;
            readonly schema: {
                readonly type: "string";
                readonly enum: readonly ["ppb", "mgpc"];
            };
        }];
    };
    readonly webhooks: {
        readonly path: "/v1/webhooks";
        readonly params: readonly [];
    };
    readonly organizations: {
        readonly path: "/v1/organizations";
        readonly params: readonly [];
    };
};
