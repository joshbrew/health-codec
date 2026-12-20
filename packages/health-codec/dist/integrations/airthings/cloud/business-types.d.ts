/** Generated from the pinned public Business GET contract. Expected native JSON shapes,not a claim of full runtime schema validation. */
export type AirthingsBusinessBatteryResponse = {
    readonly "data"?: (null | AirthingsBusinessBatteryResponseData);
    readonly "id": string;
};
export type AirthingsBusinessBatteryResponseData = {
    readonly "batteryChanged"?: (null | string);
    readonly "batteryLevel": readonly (number)[];
    readonly "batteryType": AirthingsBusinessBatteryType;
    readonly "time": readonly (number)[];
};
export type AirthingsBusinessBatteryType = "ALKALINE" | "LITHIUM" | "UNKNOWN";
export type AirthingsBusinessBuildingType = "SCHOOL" | "RESIDENTIAL" | "APARTMENT" | "KINDERGARTEN" | "HEALTHCENTER" | "OFFICE" | "OTHER";
export type AirthingsBusinessDeviceSampleResponse_enriched = {
    /** latest sample data for the device */
    readonly "data": AirthingsBusinessLatestSampleData_enriched;
    readonly "id": string;
    /** segment of the device with samples */
    readonly "segment": AirthingsBusinessSegmentSimpleResponse_enriched;
};
export type AirthingsBusinessDeviceSimpleResponse_enriched = {
    readonly "deviceType": AirthingsBusinessDeviceType;
    readonly "id": string;
    readonly "productName": string;
    /** segment of the device */
    readonly "segment": AirthingsBusinessSegmentSimpleResponse_enriched;
};
export type AirthingsBusinessDeviceType = "WAVE" | "WAVE_GEN2" | "WAVE_MINI" | "WAVE_PLUS" | "WAVE_CO2" | "VIEW_PLUS" | "VIEW_PLUS_BUSINESS" | "VIEW_POLLUTION" | "VIEW_RADON" | "VIEW_CO2" | "SPACE_CO2_MINI" | "SPACE_RADON" | "WAVE_NANO" | "WAVE_ENHANCE" | "HUB" | "HOME" | "HOME_COLIBRI" | "PRO" | "BREEZOMETER_WEATHER" | "BACNET" | "AP_1" | "RAVEN_RADON" | "UNKNOWN";
export type AirthingsBusinessGetAccountResponse = {
    readonly "id": string;
    readonly "name"?: (null | string);
};
export type AirthingsBusinessGetAccountsResponse = {
    readonly "accounts": readonly (AirthingsBusinessGetAccountResponse)[];
};
export type AirthingsBusinessGetDeviceDetailedResponse = {
    readonly "deviceType": AirthingsBusinessDeviceType;
    readonly "id": string;
    readonly "location"?: (null | AirthingsBusinessLocationSimpleResponse);
    readonly "productName": string;
    readonly "segment"?: (null | AirthingsBusinessSegmentSimpleResponse);
    readonly "sensors": readonly ("radonShortTermAvg" | "radonLongTermAvg" | "hctsbk" | "hctsrn222l" | "hctsrn222h" | "hctssa" | "hctspo21xl" | "hctspo21xh" | "hctscomparator" | "hctsprocessed" | "temp" | "outdoorTemp" | "humidity" | "outdoorHumidity" | "co2" | "voc" | "pressure" | "outdoorPressure" | "pressureDifference" | "light" | "lux" | "batteryPercentage" | "batteryVoltage" | "orientation" | "pm1" | "pm25" | "pm10" | "mold" | "staleAir" | "transmissionEfficiency" | "virusSurvivalRate" | "virusRisk" | "windSpeed" | "windDirection" | "windGust" | "dewPoint" | "cloudCover" | "visibility" | "precipitation_probability" | "total_precipitation" | "outdoorWeather" | "hourlyRadonStandardDeviation" | "hourlyRadon" | "historicVentilationConfidence" | "daytimeBaseline" | "daytimePeak" | "nightBaseline" | "historicVentilation" | "ventilationRunningConfidence" | "occupantsUpper" | "occupantsLower" | "presence" | "occupants" | "relativeOccupants" | "ventilationAmount" | "historicVentilationRunning" | "ventilationRunning" | "ventilationAmountRelative" | "airExchangeRateUpper" | "airExchangeRateLower" | "airExchangeRate" | "sla" | "bacnet")[];
};
export type AirthingsBusinessGetDeviceDetailedResponse_enriched = {
    readonly "deviceType": AirthingsBusinessDeviceType;
    /** serial number of the device */
    readonly "id": string;
    readonly "location"?: (null | AirthingsBusinessLocationSimpleResponse);
    readonly "productName": string;
    readonly "segment"?: (null | AirthingsBusinessSegmentSimpleResponse_enriched);
    readonly "sensors": readonly ("radonShortTermAvg" | "radonLongTermAvg" | "hctsbk" | "hctsrn222l" | "hctsrn222h" | "hctssa" | "hctspo21xl" | "hctspo21xh" | "hctscomparator" | "hctsprocessed" | "temp" | "outdoorTemp" | "humidity" | "outdoorHumidity" | "co2" | "voc" | "pressure" | "outdoorPressure" | "pressureDifference" | "light" | "lux" | "batteryPercentage" | "batteryVoltage" | "orientation" | "pm1" | "pm25" | "pm10" | "mold" | "staleAir" | "transmissionEfficiency" | "virusSurvivalRate" | "virusRisk" | "windSpeed" | "windDirection" | "windGust" | "dewPoint" | "cloudCover" | "visibility" | "precipitation_probability" | "total_precipitation" | "outdoorWeather" | "hourlyRadonStandardDeviation" | "hourlyRadon" | "historicVentilationConfidence" | "daytimeBaseline" | "daytimePeak" | "nightBaseline" | "historicVentilation" | "ventilationRunningConfidence" | "occupantsUpper" | "occupantsLower" | "presence" | "occupants" | "relativeOccupants" | "ventilationAmount" | "historicVentilationRunning" | "ventilationRunning" | "ventilationAmountRelative" | "airExchangeRateUpper" | "airExchangeRateLower" | "airExchangeRate" | "sla" | "bacnet")[];
};
export type AirthingsBusinessGetDevicesResponse_enriched = {
    /** list of devices */
    readonly "devices": readonly (AirthingsBusinessGetDeviceDetailedResponse_enriched)[];
    readonly "limit"?: (null | number);
    readonly "offset"?: (null | number);
    readonly "total"?: (null | number);
};
export type AirthingsBusinessGetLocationResponse_enriched = {
    readonly "address"?: (null | string);
    readonly "buildingHeight"?: (null | number);
    readonly "buildingSize"?: (null | number);
    readonly "buildingType"?: (null | AirthingsBusinessBuildingType);
    readonly "buildingVolume"?: (null | number);
    readonly "buildingYear"?: (null | number);
    readonly "countryCode"?: (null | string);
    /** list of devices in the location */
    readonly "devices": readonly (AirthingsBusinessDeviceSimpleResponse_enriched)[];
    readonly "floors"?: (null | number);
    readonly "id": string;
    readonly "labels": {
        readonly [key: string]: string;
    };
    readonly "lat": number;
    readonly "lng": number;
    readonly "name": string;
    readonly "timezone"?: (null | string);
    readonly "usageHours"?: (null | AirthingsBusinessMap_Day_LocationUsage);
    readonly "ventilationType"?: (null | AirthingsBusinessVentilationType);
};
export type AirthingsBusinessGetLocationSamplesResponse_enriched = {
    /** list of devices in the location */
    readonly "devices": readonly (AirthingsBusinessDeviceSampleResponse_enriched)[];
    readonly "id": string;
    readonly "name": string;
};
export type AirthingsBusinessGetLocationsResponse = {
    readonly "locations": readonly (AirthingsBusinessLocationResponse)[];
};
export type AirthingsBusinessGetOrganizationResponse = {
    readonly "id": string;
    readonly "name"?: (null | string);
    readonly "userGroupId": string;
};
export type AirthingsBusinessGetOrganizationsResponse = {
    readonly "organizations": readonly (AirthingsBusinessGetOrganizationResponse)[];
};
export type AirthingsBusinessGetThresholdBreachesResponse = {
    readonly "breaches": readonly (AirthingsBusinessThresholdBreach)[];
    readonly "deviceId": string;
};
export type AirthingsBusinessGetWebhooksResponse_enriched = {
    /** List of webhooks */
    readonly "webhooks": readonly (AirthingsBusinessHookResponse_enriched)[];
};
export type AirthingsBusinessHookEvent = {
    readonly "completedAt"?: (null | string);
    readonly "correlationId": string;
    readonly "createdAt"?: (null | string);
    readonly "hookId": string;
    readonly "statusCode"?: (null | number);
    readonly "updatedAt"?: (null | string);
    readonly "url": string;
};
export type AirthingsBusinessHookResponse_enriched = {
    readonly "active": boolean;
    /** List of devices the webhook is subscribed to (deprecated, use locations instead) */
    readonly "devices": readonly (AirthingsBusinessGetDeviceDetailedResponse)[];
    readonly "eventTypes": readonly (string)[];
    readonly "headers": {
        readonly [key: string]: string;
    };
    readonly "id": string;
    readonly "labels": {
        readonly [key: string]: string;
    };
    /** List of locations the webhook is subscribed to */
    readonly "locations": readonly (AirthingsBusinessLocationResponse)[];
    readonly "mostRecentEvent"?: (null | AirthingsBusinessHookEvent);
    readonly "name": string;
    readonly "sensorUnits": AirthingsBusinessHookSensorUnits;
    /** Webhook subscribes to all devices in all locations, including devices and locations that are added in the future */
    readonly "subscribedToAll": boolean;
    readonly "url": string;
};
export type AirthingsBusinessHookSensorUnits = {
    readonly "radonUnit"?: "pci" | "bq";
    readonly "tempUnit"?: "c" | "f";
    readonly "pressureUnit"?: "hpa" | "inhg";
    readonly "vocUnit"?: "ppb" | "mgpc";
};
export type AirthingsBusinessHourlyRadonResponse = {
    readonly "cursor"?: (null | string);
    readonly "data": AirthingsBusinessHourlyRadonResponseData;
    readonly "end": string;
    readonly "measurementSystem": AirthingsBusinessMeasurementSystem;
    readonly "start": string;
};
export type AirthingsBusinessHourlyRadonResponseData = {
    readonly "hourlyRadon"?: (null | readonly ((null | number))[]);
    readonly "time": readonly (string)[];
};
export type AirthingsBusinessLatestSampleData_enriched = {
    /** air changes per hour (ACH) */
    readonly "airExchangeRate"?: (null | number);
    /** cubic meters per hour (m³/h) by default and gets converted to cubic feet per minute (CFM) if the user has set the unit preference to imperial */
    readonly "airflow"?: (null | number);
    readonly "battery"?: (null | number);
    readonly "co2"?: (null | number);
    readonly "controlSignal"?: (null | number);
    readonly "hourlyRadon"?: (null | number);
    readonly "humidity"?: (null | number);
    readonly "light"?: (null | number);
    readonly "lux"?: (null | number);
    readonly "mold"?: (null | number);
    readonly "occupants"?: (null | number);
    readonly "occupantsLower"?: (null | number);
    readonly "occupantsUpper"?: (null | number);
    readonly "pm1"?: (null | number);
    readonly "pm10"?: (null | number);
    readonly "pm25"?: (null | number);
    readonly "pressure"?: (null | number);
    readonly "radonShortTermAvg"?: (null | number);
    readonly "relayDeviceType"?: (null | string);
    readonly "rssi"?: (null | number);
    readonly "sla"?: (null | number);
    readonly "temp"?: (null | number);
    /** timestamp of samples sent by the device */
    readonly "time"?: (null | number);
    readonly "virusRisk"?: (null | number);
    readonly "voc"?: (null | number);
};
export type AirthingsBusinessLatestSampleResponse_enriched = {
    /** object with single sample values */
    readonly "data": AirthingsBusinessLatestSampleData_enriched;
};
export type AirthingsBusinessLocationResponse = {
    readonly "id": string;
    readonly "labels": {
        readonly [key: string]: string;
    };
    readonly "name": string;
};
export type AirthingsBusinessLocationSimpleResponse = {
    readonly "id": string;
    readonly "name": string;
};
export type AirthingsBusinessMap_Day_LocationUsage = {
    readonly "monday"?: {
        readonly "from"?: (null | string);
        readonly "to"?: (null | string);
        readonly "closed"?: boolean;
    };
    readonly "tuesday"?: {
        readonly "from"?: (null | string);
        readonly "to"?: (null | string);
        readonly "closed"?: boolean;
    };
    readonly "wednesday"?: {
        readonly "from"?: (null | string);
        readonly "to"?: (null | string);
        readonly "closed"?: boolean;
    };
    readonly "thursday"?: {
        readonly "from"?: (null | string);
        readonly "to"?: (null | string);
        readonly "closed"?: boolean;
    };
    readonly "friday"?: {
        readonly "from"?: (null | string);
        readonly "to"?: (null | string);
        readonly "closed"?: boolean;
    };
    readonly "saturday"?: {
        readonly "from"?: (null | string);
        readonly "to"?: (null | string);
        readonly "closed"?: boolean;
    };
    readonly "sunday"?: {
        readonly "from"?: (null | string);
        readonly "to"?: (null | string);
        readonly "closed"?: boolean;
    };
};
export type AirthingsBusinessMeasurementSystem = "US" | "METRIC";
export type AirthingsBusinessMoldResponse = {
    readonly "cursor"?: (null | string);
    readonly "data": AirthingsBusinessMoldResponseData;
    readonly "end": string;
    readonly "measurementSystem": AirthingsBusinessMeasurementSystem;
    readonly "start": string;
};
export type AirthingsBusinessMoldResponseData = {
    readonly "mold"?: (null | readonly ((null | number))[]);
    readonly "time": readonly (string)[];
};
export type AirthingsBusinessOccupancyData = {
    readonly "occupants"?: (null | readonly ((null | number))[]);
    readonly "occupantsLower"?: (null | readonly ((null | number))[]);
    readonly "occupantsUpper"?: (null | readonly ((null | number))[]);
    readonly "time": readonly (string)[];
};
export type AirthingsBusinessOccupancyResponse = {
    readonly "cursor"?: (null | string);
    readonly "data": AirthingsBusinessOccupancyData;
    readonly "end": string;
    readonly "measurementSystem": AirthingsBusinessMeasurementSystem;
    readonly "start": string;
};
export type AirthingsBusinessSampleData = {
    readonly "airExchangeRate"?: (null | readonly ((null | number))[]);
    readonly "airflow"?: (null | readonly ((null | number))[]);
    readonly "co2"?: (null | readonly ((null | number))[]);
    readonly "controlSignal"?: (null | readonly ((null | number))[]);
    readonly "hourlyRadon"?: (null | readonly ((null | number))[]);
    readonly "humidity"?: (null | readonly ((null | number))[]);
    readonly "light"?: (null | readonly ((null | number))[]);
    readonly "lux"?: (null | readonly ((null | number))[]);
    readonly "mold"?: (null | readonly ((null | number))[]);
    readonly "occupants"?: (null | readonly ((null | number))[]);
    readonly "occupantsLower"?: (null | readonly ((null | number))[]);
    readonly "occupantsUpper"?: (null | readonly ((null | number))[]);
    readonly "pm1"?: (null | readonly ((null | number))[]);
    readonly "pm10"?: (null | readonly ((null | number))[]);
    readonly "pm25"?: (null | readonly ((null | number))[]);
    readonly "pressure"?: (null | readonly ((null | number))[]);
    readonly "radonShortTermAvg"?: (null | readonly ((null | number))[]);
    readonly "sla"?: (null | readonly ((null | number))[]);
    readonly "temp"?: (null | readonly ((null | number))[]);
    readonly "time": readonly (number)[];
    readonly "virusRisk"?: (null | readonly ((null | number))[]);
    readonly "voc"?: (null | readonly ((null | number))[]);
};
export type AirthingsBusinessSamplesResponse = {
    readonly "cursor"?: (null | string);
    readonly "data": AirthingsBusinessSampleData;
    readonly "end": string;
    readonly "measurementSystem": AirthingsBusinessMeasurementSystem;
    readonly "start": string;
};
export type AirthingsBusinessSegmentResponse_enriched = {
    readonly "deviceId"?: (null | string);
    readonly "ended"?: (null | string);
    readonly "id": string;
    readonly "labels": {
        readonly [key: string]: string;
    };
    readonly "location"?: (null | AirthingsBusinessLocationSimpleResponse);
    readonly "name": string;
    readonly "spaceId"?: (null | string);
    readonly "started": string;
};
export type AirthingsBusinessSegmentSimpleResponse = {
    readonly "active": boolean;
    readonly "id": string;
    readonly "name": string;
    readonly "spaceId"?: (null | string);
    readonly "started": string;
};
export type AirthingsBusinessSegmentSimpleResponse_enriched = {
    readonly "active": boolean;
    readonly "id": string;
    readonly "name": string;
    readonly "spaceId"?: (null | string);
    readonly "started": string;
};
export type AirthingsBusinessSegmentsResponse_enriched = {
    /** List of segments */
    readonly "segments": readonly (AirthingsBusinessSegmentResponse_enriched)[];
};
export type AirthingsBusinessSensorType = "radonShortTermAvg" | "radonLongTermAvg" | "hctsbk" | "hctsrn222l" | "hctsrn222h" | "hctssa" | "hctspo21xl" | "hctspo21xh" | "hctscomparator" | "hctsprocessed" | "temp" | "outdoorTemp" | "humidity" | "outdoorHumidity" | "co2" | "voc" | "pressure" | "outdoorPressure" | "pressureDifference" | "light" | "lux" | "batteryPercentage" | "batteryVoltage" | "orientation" | "pm1" | "pm25" | "pm10" | "mold" | "staleAir" | "transmissionEfficiency" | "virusSurvivalRate" | "virusRisk" | "windSpeed" | "windDirection" | "windGust" | "dewPoint" | "cloudCover" | "visibility" | "precipitation_probability" | "total_precipitation" | "outdoorWeather" | "hourlyRadonStandardDeviation" | "hourlyRadon" | "historicVentilationConfidence" | "daytimeBaseline" | "daytimePeak" | "nightBaseline" | "historicVentilation" | "ventilationRunningConfidence" | "occupantsUpper" | "occupantsLower" | "presence" | "occupants" | "relativeOccupants" | "ventilationAmount" | "historicVentilationRunning" | "ventilationRunning" | "ventilationAmountRelative" | "airExchangeRateUpper" | "airExchangeRateLower" | "airExchangeRate" | "sla" | "bacnet";
export type AirthingsBusinessSensorUnit = "COUNT" | "CELSIUS" | "FAHRENHEIT" | "MILLIBAR" | "PASCAL" | "HECTOPASCAL" | "INCHES_OF_MERCURY" | "BECQUEREL" | "PICOCURIE" | "PERCENT" | "VOLT" | "MILLIVOLT" | "PARTS_PER_MILLION" | "PARTS_PER_BILLION" | "ANGLE" | "MICRO_GRAM_PER_CUBIC" | "METERS" | "KILOMETERS" | "KILOMETERS_PER_HOUR" | "KILOWATTS" | "MILES_PER_HOUR" | "RISK_INDEX" | "SOUND_PRESSURE" | "WEATHER_CODE" | "CUBIC_METER_PER_HOUR" | "CONFIDENCE" | "VENTILATION_STATE" | "SECONDS" | "MINUTES" | "INFO" | "MILLIMETERS" | "DECIBEL_MILLIWATTS" | "OCCUPANTS" | "AIR_CHANGES_PER_HOUR" | "LUX" | "CUBIC_FEET_PER_MINUTE" | "FEET";
export type AirthingsBusinessSingleBatteryResponse = {
    readonly "data"?: (null | AirthingsBusinessSingleBatteryResponseData);
    readonly "id": string;
};
export type AirthingsBusinessSingleBatteryResponseData = {
    readonly "batteryChanged"?: (null | string);
    readonly "batteryLevel": number;
    readonly "batteryType": AirthingsBusinessBatteryType;
    readonly "time": number;
};
export type AirthingsBusinessThresholdBreach = {
    readonly "recorded": string;
    readonly "sensorType": AirthingsBusinessSensorType;
    readonly "sensorUnit": AirthingsBusinessSensorUnit;
    readonly "sensorValue": number;
    readonly "thresholdLevel": AirthingsBusinessThresholdLevel;
};
export type AirthingsBusinessThresholdLevel = "high" | "low" | "normal" | "lowWarn" | "highWarn" | "unknown";
export type AirthingsBusinessVentilationData_enriched = {
    /** values in air changes per hour (ACH) */
    readonly "airExchangeRate"?: (null | readonly ((null | number))[]);
    /** values in cubic meters per hour (m³/h) */
    readonly "airflow"?: (null | readonly ((null | number))[]);
    readonly "time": readonly (string)[];
};
export type AirthingsBusinessVentilationResponse_enriched = {
    readonly "cursor"?: (null | string);
    readonly "data": AirthingsBusinessVentilationData_enriched;
    readonly "end": string;
    readonly "measurementSystem": AirthingsBusinessMeasurementSystem;
    readonly "start": string;
};
export type AirthingsBusinessVentilationType = "NATURAL" | "MECHANICAL" | "BALANCED";
export type AirthingsBusinessVirusRiskResponse = {
    readonly "cursor"?: (null | string);
    readonly "data": AirthingsBusinessVirusRiskResponseData;
    readonly "end": string;
    readonly "measurementSystem": AirthingsBusinessMeasurementSystem;
    readonly "start": string;
};
export type AirthingsBusinessVirusRiskResponseData = {
    readonly "time": readonly (string)[];
    readonly "virusRisk"?: (null | readonly ((null | number))[]);
};
export interface AirthingsBusinessOperations {
    /** GET /v1/accounts;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly accounts: {
        readonly query: {};
        readonly result: AirthingsBusinessGetAccountsResponse;
    };
    /** GET /v1/devices;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly devices: {
        readonly query: {
            readonly "segmentStartedAfter"?: (string | number);
            readonly "showInactive"?: boolean;
            readonly "limit"?: number;
            readonly "offset"?: number;
        };
        readonly result: AirthingsBusinessGetDevicesResponse_enriched;
    };
    /** GET /v1/devices/{serialNumber};account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly device: {
        readonly query: {
            readonly "serialNumber": string;
        };
        readonly result: AirthingsBusinessGetDeviceDetailedResponse_enriched;
    };
    /** GET /v1/devices/{serialNumber}/battery;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly battery: {
        readonly query: {
            readonly "serialNumber": string;
            readonly "start"?: (string | number);
            readonly "end"?: (string | number);
            readonly "pageSize"?: number;
            readonly "cursor"?: string;
        };
        readonly result: AirthingsBusinessBatteryResponse;
    };
    /** GET /v1/devices/{serialNumber}/latest-battery;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly latestBattery: {
        readonly query: {
            readonly "serialNumber": string;
        };
        readonly result: AirthingsBusinessSingleBatteryResponse;
    };
    /** GET /v1/devices/{serialNumber}/latest-samples;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly latestSamples: {
        readonly query: {
            readonly "serialNumber": string;
            /** Measurement unit preference. Defaults to `METRIC` */
            readonly "measurementSystem"?: "US" | "METRIC";
            readonly "radonUnit"?: "pci" | "bq";
            readonly "tempUnit"?: "c" | "f";
            readonly "pressureUnit"?: "hpa" | "inhg";
            readonly "vocUnit"?: "ppb" | "mgpc";
        };
        readonly result: AirthingsBusinessLatestSampleResponse_enriched;
    };
    /** GET /v1/devices/{serialNumber}/samples;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly samples: {
        readonly query: {
            readonly "serialNumber": string;
            readonly "start"?: (string | number);
            readonly "end"?: (string | number);
            /** Set the averaging timespan of samples */
            readonly "resolution"?: "HOUR" | "FOUR_HOURS" | "DAY" | "THREE_DAYS" | "WEEK";
            readonly "pageSize"?: number;
            readonly "cursor"?: string;
        };
        readonly result: AirthingsBusinessSamplesResponse;
    };
    /** GET /v1/devices/{serialNumber}/hourly-radon-samples;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly hourlyRadon: {
        readonly query: {
            readonly "serialNumber": string;
            readonly "start"?: (string | number);
            readonly "end"?: (string | number);
            /** Set the averaging timespan of samples */
            readonly "resolution"?: "HOUR" | "FOUR_HOURS" | "DAY" | "THREE_DAYS" | "WEEK";
            readonly "pageSize"?: number;
            readonly "cursor"?: string;
        };
        readonly result: AirthingsBusinessHourlyRadonResponse;
    };
    /** GET /v1/devices/{serialNumber}/mold-samples;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly mold: {
        readonly query: {
            readonly "serialNumber": string;
            readonly "start"?: (string | number);
            readonly "end"?: (string | number);
            /** Set the averaging timespan of samples */
            readonly "resolution"?: "HOUR" | "FOUR_HOURS" | "DAY" | "THREE_DAYS" | "WEEK";
            readonly "pageSize"?: number;
            readonly "cursor"?: string;
        };
        readonly result: AirthingsBusinessMoldResponse;
    };
    /** GET /v1/devices/{serialNumber}/virus-risk-samples;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly virusRisk: {
        readonly query: {
            readonly "serialNumber": string;
            readonly "start"?: (string | number);
            readonly "end"?: (string | number);
            /** Set the averaging timespan of samples */
            readonly "resolution"?: "HOUR" | "FOUR_HOURS" | "DAY" | "THREE_DAYS" | "WEEK";
            readonly "pageSize"?: number;
            readonly "cursor"?: string;
        };
        readonly result: AirthingsBusinessVirusRiskResponse;
    };
    /** GET /v1/devices/{serialNumber}/occupancy-samples;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly occupancy: {
        readonly query: {
            readonly "serialNumber": string;
            readonly "start"?: (string | number);
            readonly "end"?: (string | number);
            /** Set the averaging timespan of samples */
            readonly "resolution"?: "HOUR" | "FOUR_HOURS" | "DAY" | "THREE_DAYS" | "WEEK";
            readonly "pageSize"?: number;
            readonly "cursor"?: string;
        };
        readonly result: AirthingsBusinessOccupancyResponse;
    };
    /** GET /v1/devices/{serialNumber}/ventilation-samples;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly ventilation: {
        readonly query: {
            readonly "serialNumber": string;
            readonly "start"?: (string | number);
            readonly "end"?: (string | number);
            /** Set the averaging timespan of samples */
            readonly "resolution"?: "HOUR" | "FOUR_HOURS" | "DAY" | "THREE_DAYS" | "WEEK";
            readonly "pageSize"?: number;
            readonly "cursor"?: string;
            /** Measurement unit preference. Defaults to `m` */
            readonly "lengthUnit"?: "m" | "ft";
        };
        readonly result: AirthingsBusinessVentilationResponse_enriched;
    };
    /** GET /v1/devices/{serialNumber}/threshold-breaches;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly thresholdBreaches: {
        readonly query: {
            readonly "serialNumber": string;
        };
        readonly result: AirthingsBusinessGetThresholdBreachesResponse;
    };
    /** GET /v1/segments;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly segments: {
        readonly query: {
            readonly "showInactive"?: boolean;
            readonly "segmentStartedAfter"?: (string | number);
            readonly "segmentEndedAfter"?: (string | number);
        };
        readonly result: AirthingsBusinessSegmentsResponse_enriched;
    };
    /** GET /v1/segments/{segmentId};account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly segment: {
        readonly query: {
            readonly "segmentId": string;
        };
        readonly result: AirthingsBusinessSegmentResponse_enriched;
    };
    /** GET /v1/segments/{segmentId}/samples;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly segmentSamples: {
        readonly query: {
            readonly "segmentId": string;
            readonly "start"?: (string | number);
            readonly "end"?: (string | number);
            /** Set the averaging timespan of samples */
            readonly "resolution"?: "HOUR" | "FOUR_HOURS" | "DAY" | "THREE_DAYS" | "WEEK";
            readonly "pageSize"?: number;
            readonly "cursor"?: string;
            /** Measurement unit preference. Defaults to `METRIC` */
            readonly "measurementSystem"?: "US" | "METRIC";
            readonly "radonUnit"?: "pci" | "bq";
            readonly "tempUnit"?: "c" | "f";
            readonly "pressureUnit"?: "hpa" | "inhg";
            readonly "vocUnit"?: "ppb" | "mgpc";
        };
        readonly result: AirthingsBusinessSamplesResponse;
    };
    /** GET /v1/segments/{segmentId}/mold-samples;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly segmentMold: {
        readonly query: {
            readonly "segmentId": string;
            readonly "start"?: (string | number);
            readonly "end"?: (string | number);
            /** Set the averaging timespan of samples */
            readonly "resolution"?: "HOUR" | "FOUR_HOURS" | "DAY" | "THREE_DAYS" | "WEEK";
            readonly "pageSize"?: number;
            readonly "cursor"?: string;
            /** Measurement unit preference. Defaults to `METRIC` */
            readonly "measurementSystem"?: "US" | "METRIC";
            readonly "radonUnit"?: "pci" | "bq";
            readonly "tempUnit"?: "c" | "f";
            readonly "pressureUnit"?: "hpa" | "inhg";
            readonly "vocUnit"?: "ppb" | "mgpc";
        };
        readonly result: AirthingsBusinessMoldResponse;
    };
    /** GET /v1/segments/{segmentId}/virus-risk-samples;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly segmentVirusRisk: {
        readonly query: {
            readonly "segmentId": string;
            readonly "start"?: (string | number);
            readonly "end"?: (string | number);
            /** Set the averaging timespan of samples */
            readonly "resolution"?: "HOUR" | "FOUR_HOURS" | "DAY" | "THREE_DAYS" | "WEEK";
            readonly "pageSize"?: number;
            readonly "cursor"?: string;
            /** Measurement unit preference. Defaults to `METRIC` */
            readonly "measurementSystem"?: "US" | "METRIC";
            readonly "radonUnit"?: "pci" | "bq";
            readonly "tempUnit"?: "c" | "f";
            readonly "pressureUnit"?: "hpa" | "inhg";
            readonly "vocUnit"?: "ppb" | "mgpc";
        };
        readonly result: AirthingsBusinessVirusRiskResponse;
    };
    /** GET /v1/segments/{segmentId}/occupancy-samples;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly segmentOccupancy: {
        readonly query: {
            readonly "segmentId": string;
            readonly "start"?: (string | number);
            readonly "end"?: (string | number);
            /** Set the averaging timespan of samples */
            readonly "resolution"?: "HOUR" | "FOUR_HOURS" | "DAY" | "THREE_DAYS" | "WEEK";
            readonly "pageSize"?: number;
            readonly "cursor"?: string;
        };
        readonly result: AirthingsBusinessOccupancyResponse;
    };
    /** GET /v1/segments/{segmentId}/ventilation-samples;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly segmentVentilation: {
        readonly query: {
            readonly "segmentId": string;
            readonly "start"?: (string | number);
            readonly "end"?: (string | number);
            /** Set the averaging timespan of samples */
            readonly "resolution"?: "HOUR" | "FOUR_HOURS" | "DAY" | "THREE_DAYS" | "WEEK";
            readonly "pageSize"?: number;
            readonly "cursor"?: string;
            /** Measurement unit preference. Defaults to `m` */
            readonly "lengthUnit"?: "m" | "ft";
        };
        readonly result: AirthingsBusinessVentilationResponse_enriched;
    };
    /** GET /v1/segments/{segmentId}/hourly-radon-samples;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly segmentHourlyRadon: {
        readonly query: {
            readonly "segmentId": string;
            readonly "start"?: (string | number);
            readonly "end"?: (string | number);
            /** Set the averaging timespan of samples */
            readonly "resolution"?: "HOUR" | "FOUR_HOURS" | "DAY" | "THREE_DAYS" | "WEEK";
            readonly "pageSize"?: number;
            readonly "cursor"?: string;
            /** Measurement unit preference. Defaults to `METRIC` */
            readonly "measurementSystem"?: "US" | "METRIC";
            readonly "radonUnit"?: "pci" | "bq";
            readonly "tempUnit"?: "c" | "f";
            readonly "pressureUnit"?: "hpa" | "inhg";
            readonly "vocUnit"?: "ppb" | "mgpc";
        };
        readonly result: AirthingsBusinessHourlyRadonResponse;
    };
    /** GET /v1/locations;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly locations: {
        readonly query: {};
        readonly result: AirthingsBusinessGetLocationsResponse;
    };
    /** GET /v1/locations/{locationId};account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly location: {
        readonly query: {
            readonly "locationId": string;
        };
        readonly result: AirthingsBusinessGetLocationResponse_enriched;
    };
    /** GET /v1/locations/{locationId}/latest-samples;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly locationLatestSamples: {
        readonly query: {
            readonly "locationId": string;
            /** Measurement unit preference. Defaults to `METRIC` */
            readonly "measurementSystem"?: "US" | "METRIC";
            readonly "radonUnit"?: "pci" | "bq";
            readonly "tempUnit"?: "c" | "f";
            readonly "pressureUnit"?: "hpa" | "inhg";
            readonly "vocUnit"?: "ppb" | "mgpc";
        };
        readonly result: AirthingsBusinessGetLocationSamplesResponse_enriched;
    };
    /** GET /v1/webhooks;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly webhooks: {
        readonly query: {};
        readonly result: AirthingsBusinessGetWebhooksResponse_enriched;
    };
    /** GET /v1/organizations;account is pinned by the client. Native units,nullable fields and archive arrays are preserved. */
    readonly organizations: {
        readonly query: {};
        readonly result: AirthingsBusinessGetOrganizationsResponse;
    };
}
export type AirthingsBusinessClient = {
    readonly [K in keyof AirthingsBusinessOperations]: (...args: {} extends AirthingsBusinessOperations[K]["query"] ? [query?: AirthingsBusinessOperations[K]["query"]] : [query: AirthingsBusinessOperations[K]["query"]]) => Promise<AirthingsBusinessOperations[K]["result"]>;
};
