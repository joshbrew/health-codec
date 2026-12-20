/** Public wire facts only. Independent codec; see docs/biofeedback/MOVISENS.md for pinned references, protocol differences and security boundary. */
export declare const movisensServices: {
    readonly ambient: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9";
    readonly eda: "eb08670d-f244-4511-b43e-04bba968b693";
    readonly hrv: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd";
    readonly marker: "32062bba-7843-4ad6-94ea-95c66909edcf";
    readonly battery: "27b66685-62e5-4e76-8c02-d625600ed2c6";
    readonly user: "17e28d0f-5f44-421f-97d5-667655e24460";
    readonly activity: "0302c2b2-ce64-4542-b819-666d20d415bd";
    readonly respiration: "da87d1a7-749c-4711-bd54-c625043ecd83";
    readonly control: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768";
    readonly skin: "247af432-444c-4211-8b9d-2c8512cfdf4a";
};
export declare const movisensCharacteristics: {
    readonly light: {
        readonly uuid: "375bf82c-41e8-4ca1-9b95-f8634b1ba2f8";
        readonly service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9";
        readonly fields: readonly [{
            readonly name: "clear";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }, {
            readonly name: "ir";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read", "notify"];
    };
    readonly lightBuffered: {
        readonly uuid: "7e5dd77b-67b7-42dd-be7a-822373391b2f";
        readonly service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9";
        readonly fields: readonly [{
            readonly name: "clear";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }, {
            readonly name: "ir";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["indicate"];
        readonly periodSeconds: 60;
    };
    readonly lightWaiting: {
        readonly uuid: "d166790b-9531-44fd-8314-14f303280de1";
        readonly service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9";
        readonly fields: readonly [{
            readonly name: "samplesWaiting";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
    };
    readonly lightRgb: {
        readonly uuid: "db32d0ca-fda0-4298-9d2f-1b109eb95a2f";
        readonly service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9";
        readonly fields: readonly [{
            readonly name: "red";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }, {
            readonly name: "green";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }, {
            readonly name: "blue";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read", "notify"];
    };
    readonly lightRgbBuffered: {
        readonly uuid: "2c4abbf8-8da6-4e47-afcd-18034d67c5ee";
        readonly service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9";
        readonly fields: readonly [{
            readonly name: "red";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }, {
            readonly name: "green";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }, {
            readonly name: "blue";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["indicate"];
        readonly periodSeconds: 60;
    };
    readonly lightRgbWaiting: {
        readonly uuid: "c758f5a6-516d-4125-b8de-ae3ebcabeabc";
        readonly service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9";
        readonly fields: readonly [{
            readonly name: "samplesWaiting";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
    };
    readonly sensorTemperature: {
        readonly uuid: "2c007893-37a4-473d-8c07-09c41324eea5";
        readonly service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9";
        readonly fields: readonly [{
            readonly name: "temperature";
            readonly wire: "u16";
            readonly scale: 0.1;
            readonly unit: "degC";
        }];
        readonly permissions: readonly ["read", "notify"];
    };
    readonly sensorTemperatureBuffered: {
        readonly uuid: "869c06de-f52a-4a90-9a3a-ca5fd35d6707";
        readonly service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9";
        readonly fields: readonly [{
            readonly name: "temperature";
            readonly wire: "u16";
            readonly scale: 0.1;
            readonly unit: "degC";
        }];
        readonly permissions: readonly ["indicate"];
        readonly periodSeconds: 60;
    };
    readonly sensorTemperatureWaiting: {
        readonly uuid: "433a8af8-9839-4057-94aa-ef02fa0af106";
        readonly service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9";
        readonly fields: readonly [{
            readonly name: "samplesWaiting";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
    };
    readonly edaSclMean: {
        readonly uuid: "a884dc4b-62d6-44ee-bcbf-d0f725d95213";
        readonly service: "eb08670d-f244-4511-b43e-04bba968b693";
        readonly fields: readonly [{
            readonly name: "edaSclMean";
            readonly wire: "u16";
            readonly scale: 0.0030518509475997192;
            readonly unit: "uS";
        }];
        readonly permissions: readonly ["read", "notify"];
    };
    readonly edaSclMeanBuffered: {
        readonly uuid: "663af1bc-2fa0-43c0-b452-2b8c1efb7f9d";
        readonly service: "eb08670d-f244-4511-b43e-04bba968b693";
        readonly fields: readonly [{
            readonly name: "edaSclMean";
            readonly wire: "u16";
            readonly scale: 0.0030518509475997192;
            readonly unit: "uS";
        }];
        readonly permissions: readonly ["indicate"];
        readonly periodSeconds: 60;
    };
    readonly edaSclMeanWaiting: {
        readonly uuid: "47755955-966e-4b75-b79b-ef5c839cb191";
        readonly service: "eb08670d-f244-4511-b43e-04bba968b693";
        readonly fields: readonly [{
            readonly name: "samplesWaiting";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
    };
    readonly hrMean: {
        readonly uuid: "3b999d71-751b-48fa-8817-b7131f47c2da";
        readonly service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd";
        readonly fields: readonly [{
            readonly name: "hrMean";
            readonly wire: "i16";
            readonly scale: 1;
            readonly unit: "1/min";
        }];
        readonly permissions: readonly ["read", "notify"];
    };
    readonly hrMeanBuffered: {
        readonly uuid: "1d9533d1-8c6e-4b6a-b242-d0713be204f0";
        readonly service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd";
        readonly fields: readonly [{
            readonly name: "hrMean";
            readonly wire: "i16";
            readonly scale: 1;
            readonly unit: "1/min";
        }];
        readonly permissions: readonly ["indicate"];
        readonly periodSeconds: 60;
    };
    readonly hrMeanWaiting: {
        readonly uuid: "c806ec67-00be-490a-aa79-1011396f38e8";
        readonly service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd";
        readonly fields: readonly [{
            readonly name: "samplesWaiting";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
    };
    readonly hrvIsValid: {
        readonly uuid: "5d9724de-501e-475f-b8e6-d0e77ea4d0c1";
        readonly service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd";
        readonly fields: readonly [{
            readonly name: "hrvIsValid";
            readonly wire: "bool";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read", "notify"];
    };
    readonly hrvIsValidBuffered: {
        readonly uuid: "0524f2f1-d8da-4ef6-9e3b-43d6ed0ec518";
        readonly service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd";
        readonly fields: readonly [{
            readonly name: "hrvIsValid";
            readonly wire: "bool";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["indicate"];
        readonly periodSeconds: 60;
    };
    readonly hrvIsValidWaiting: {
        readonly uuid: "b2734e22-5c9e-476c-a317-d3fb706df00c";
        readonly service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd";
        readonly fields: readonly [{
            readonly name: "samplesWaiting";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
    };
    readonly rmssd: {
        readonly uuid: "f89edec1-9fea-e145-f614-8ff69aa7da66";
        readonly service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd";
        readonly fields: readonly [{
            readonly name: "rmssd";
            readonly wire: "i16";
            readonly scale: 1;
            readonly unit: "ms";
        }];
        readonly permissions: readonly ["read", "notify"];
    };
    readonly rmssdBuffered: {
        readonly uuid: "1bc36d57-595b-499e-8f2a-fa2275bcabc3";
        readonly service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd";
        readonly fields: readonly [{
            readonly name: "rmssd";
            readonly wire: "i16";
            readonly scale: 1;
            readonly unit: "ms";
        }];
        readonly permissions: readonly ["indicate"];
        readonly periodSeconds: 60;
    };
    readonly rmssdWaiting: {
        readonly uuid: "f89edec0-b569-ee0d-9589-e4abd1f42693";
        readonly service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd";
        readonly fields: readonly [{
            readonly name: "samplesWaiting";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
    };
    readonly charging: {
        readonly uuid: "d34f2d52-5fcd-491c-b782-6b84e439687e";
        readonly service: "27b66685-62e5-4e76-8c02-d625600ed2c6";
        readonly fields: readonly [{
            readonly name: "charging";
            readonly wire: "bool";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read", "notify"];
    };
    readonly chargingBuffered: {
        readonly uuid: "601d030e-b067-4f80-9a36-09aa9fb21670";
        readonly service: "27b66685-62e5-4e76-8c02-d625600ed2c6";
        readonly fields: readonly [{
            readonly name: "charging";
            readonly wire: "bool";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["indicate"];
        readonly periodSeconds: 60;
    };
    readonly chargingWaiting: {
        readonly uuid: "c1432e2e-aa2e-456b-9c4f-c16ddc449371";
        readonly service: "27b66685-62e5-4e76-8c02-d625600ed2c6";
        readonly fields: readonly [{
            readonly name: "samplesWaiting";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
    };
    readonly batteryLevelBuffered: {
        readonly uuid: "c7538ae7-b2ec-4905-8ebc-4a0581df4335";
        readonly service: "27b66685-62e5-4e76-8c02-d625600ed2c6";
        readonly fields: readonly [{
            readonly name: "level";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "%";
        }];
        readonly permissions: readonly ["indicate"];
        readonly periodSeconds: 60;
    };
    readonly batteryLevelWaiting: {
        readonly uuid: "f84adb7d-a503-44d4-88ba-8583b981b5b2";
        readonly service: "27b66685-62e5-4e76-8c02-d625600ed2c6";
        readonly fields: readonly [{
            readonly name: "samplesWaiting";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
    };
    readonly batteryVoltage: {
        readonly uuid: "a66a585f-1cb5-4522-86c0-3e7334a75709";
        readonly service: null;
        readonly fields: readonly [{
            readonly name: "voltage";
            readonly wire: "u16";
            readonly scale: 1;
            readonly unit: "mV";
        }];
        readonly permissions: readonly ["read", "notify"];
        readonly sdk5Only: true;
    };
    readonly batteryVoltageBuffered: {
        readonly uuid: "ec82cbdb-4375-4da3-9e90-c6362e4f86fd";
        readonly service: null;
        readonly fields: readonly [{
            readonly name: "voltage";
            readonly wire: "u16";
            readonly scale: 1;
            readonly unit: "mV";
        }];
        readonly permissions: readonly ["indicate"];
        readonly periodSeconds: 60;
        readonly sdk5Only: true;
    };
    readonly batteryVoltageWaiting: {
        readonly uuid: "b6db466f-e17d-4d0b-ab3e-728aaf23fc87";
        readonly service: null;
        readonly fields: readonly [{
            readonly name: "samplesWaiting";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
        readonly sdk5Only: true;
    };
    readonly bodyPosition: {
        readonly uuid: "2abf95be-7496-4e72-b880-f9f00aad553b";
        readonly service: "0302c2b2-ce64-4542-b819-666d20d415bd";
        readonly fields: readonly [{
            readonly name: "bodyPosition";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read", "notify"];
    };
    readonly bodyPositionBuffered: {
        readonly uuid: "fda6f11e-a1d0-41da-b611-5ab3ec34f6ca";
        readonly service: "0302c2b2-ce64-4542-b819-666d20d415bd";
        readonly fields: readonly [{
            readonly name: "bodyPosition";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["indicate"];
        readonly periodSeconds: 60;
    };
    readonly bodyPositionWaiting: {
        readonly uuid: "8fbffb12-23ed-498b-b19c-9c9a67f14b75";
        readonly service: "0302c2b2-ce64-4542-b819-666d20d415bd";
        readonly fields: readonly [{
            readonly name: "samplesWaiting";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
    };
    readonly inclination: {
        readonly uuid: "e165b5d0-d83f-4a5c-86a6-306ca1ddf0ef";
        readonly service: "0302c2b2-ce64-4542-b819-666d20d415bd";
        readonly fields: readonly [{
            readonly name: "x";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "degree";
        }, {
            readonly name: "y";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "degree";
        }, {
            readonly name: "z";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "degree";
        }];
        readonly permissions: readonly ["read", "notify"];
    };
    readonly inclinationBuffered: {
        readonly uuid: "f89edebf-9b5b-486d-054f-b3ce3e226d49";
        readonly service: "0302c2b2-ce64-4542-b819-666d20d415bd";
        readonly fields: readonly [{
            readonly name: "x";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "degree";
        }, {
            readonly name: "y";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "degree";
        }, {
            readonly name: "z";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "degree";
        }];
        readonly permissions: readonly ["indicate"];
        readonly periodSeconds: 60;
    };
    readonly inclinationWaiting: {
        readonly uuid: "f89edeb8-dda5-770a-e42d-005ed49f5e29";
        readonly service: "0302c2b2-ce64-4542-b819-666d20d415bd";
        readonly fields: readonly [{
            readonly name: "samplesWaiting";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
    };
    readonly met: {
        readonly uuid: "088133e4-bf36-4c10-943a-17e07734d4ba";
        readonly service: "0302c2b2-ce64-4542-b819-666d20d415bd";
        readonly fields: readonly [{
            readonly name: "met";
            readonly wire: "u16";
            readonly scale: 0.00390625;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read", "notify"];
    };
    readonly metBuffered: {
        readonly uuid: "82e947c3-48a2-4106-8536-b3bdc6b10453";
        readonly service: "0302c2b2-ce64-4542-b819-666d20d415bd";
        readonly fields: readonly [{
            readonly name: "met";
            readonly wire: "u16";
            readonly scale: 0.00390625;
            readonly unit: "";
        }];
        readonly permissions: readonly ["indicate"];
        readonly periodSeconds: 60;
    };
    readonly metWaiting: {
        readonly uuid: "e19aa0f5-da3d-4dbf-a4a2-6e8ad6c4d0ce";
        readonly service: "0302c2b2-ce64-4542-b819-666d20d415bd";
        readonly fields: readonly [{
            readonly name: "samplesWaiting";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
    };
    readonly metLevel: {
        readonly uuid: "114dc370-a5d0-4d86-a701-030282a0a271";
        readonly service: "0302c2b2-ce64-4542-b819-666d20d415bd";
        readonly fields: readonly [{
            readonly name: "sedentary";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "s";
        }, {
            readonly name: "light";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "s";
        }, {
            readonly name: "moderate";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "s";
        }, {
            readonly name: "vigorous";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "s";
        }];
        readonly permissions: readonly ["read", "notify"];
    };
    readonly metLevelBuffered: {
        readonly uuid: "7ba991c9-dfa6-4776-9002-6c9696f90e14";
        readonly service: "0302c2b2-ce64-4542-b819-666d20d415bd";
        readonly fields: readonly [{
            readonly name: "sedentary";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "s";
        }, {
            readonly name: "light";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "s";
        }, {
            readonly name: "moderate";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "s";
        }, {
            readonly name: "vigorous";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "s";
        }];
        readonly permissions: readonly ["indicate"];
        readonly periodSeconds: 60;
    };
    readonly metLevelWaiting: {
        readonly uuid: "547729db-1f9b-422f-a581-ea377ffcadf9";
        readonly service: "0302c2b2-ce64-4542-b819-666d20d415bd";
        readonly fields: readonly [{
            readonly name: "samplesWaiting";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
    };
    readonly movementAcceleration: {
        readonly uuid: "d48d48e3-318f-4a11-8dd2-cb4a9051534f";
        readonly service: "0302c2b2-ce64-4542-b819-666d20d415bd";
        readonly fields: readonly [{
            readonly name: "movementAcceleration";
            readonly wire: "i16";
            readonly scale: 0.00390625;
            readonly unit: "g";
        }];
        readonly permissions: readonly ["read", "notify"];
    };
    readonly movementAccelerationBuffered: {
        readonly uuid: "9e2da811-041a-43ce-b703-013277f19ae6";
        readonly service: "0302c2b2-ce64-4542-b819-666d20d415bd";
        readonly fields: readonly [{
            readonly name: "movementAcceleration";
            readonly wire: "i16";
            readonly scale: 0.00390625;
            readonly unit: "g";
        }];
        readonly permissions: readonly ["indicate"];
        readonly periodSeconds: 60;
    };
    readonly movementAccelerationWaiting: {
        readonly uuid: "20b6f034-50e5-4fad-92c8-fa20ee4203c6";
        readonly service: "0302c2b2-ce64-4542-b819-666d20d415bd";
        readonly fields: readonly [{
            readonly name: "samplesWaiting";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
    };
    readonly steps: {
        readonly uuid: "8ba3207b-6a87-424d-bde0-4f665f500f04";
        readonly service: "0302c2b2-ce64-4542-b819-666d20d415bd";
        readonly fields: readonly [{
            readonly name: "steps";
            readonly wire: "u16";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read", "notify"];
    };
    readonly stepsBuffered: {
        readonly uuid: "58c6374e-9927-414a-b90e-475014af65ba";
        readonly service: "0302c2b2-ce64-4542-b819-666d20d415bd";
        readonly fields: readonly [{
            readonly name: "steps";
            readonly wire: "u16";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["indicate"];
        readonly periodSeconds: 60;
    };
    readonly stepsWaiting: {
        readonly uuid: "9b72b459-d1e5-48fe-9c91-2fb168261b21";
        readonly service: "0302c2b2-ce64-4542-b819-666d20d415bd";
        readonly fields: readonly [{
            readonly name: "samplesWaiting";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
    };
    readonly skinTemperature: {
        readonly uuid: "f89edec6-a336-5262-448d-400ca97a1c57";
        readonly service: "247af432-444c-4211-8b9d-2c8512cfdf4a";
        readonly fields: readonly [{
            readonly name: "temperature";
            readonly wire: "i16";
            readonly scale: 0.01;
            readonly unit: "degC";
        }];
        readonly permissions: readonly ["read", "notify"];
    };
    readonly skinTemperatureBuffered: {
        readonly uuid: "78663ddf-83c3-4665-9d04-003c990acf78";
        readonly service: "247af432-444c-4211-8b9d-2c8512cfdf4a";
        readonly fields: readonly [{
            readonly name: "temperature";
            readonly wire: "i16";
            readonly scale: 0.01;
            readonly unit: "degC";
        }];
        readonly permissions: readonly ["indicate"];
        readonly periodSeconds: 60;
    };
    readonly skinTemperatureWaiting: {
        readonly uuid: "f89edeb7-0d8c-b529-baef-2f9ab82f6cc6";
        readonly service: "247af432-444c-4211-8b9d-2c8512cfdf4a";
        readonly fields: readonly [{
            readonly name: "samplesWaiting";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
    };
    readonly skinTemperature1sBuffered: {
        readonly uuid: "99ebde23-1b3e-4084-85c2-18bca6eb5a1a";
        readonly service: "247af432-444c-4211-8b9d-2c8512cfdf4a";
        readonly fields: readonly [{
            readonly name: "temperature";
            readonly wire: "i16";
            readonly scale: 0.01;
            readonly unit: "degC";
        }];
        readonly permissions: readonly ["indicate"];
        readonly periodSeconds: 1;
    };
    readonly tapMarker: {
        readonly uuid: "207b171c-d7a5-48ef-8e60-6ccb5f0993f4";
        readonly service: "32062bba-7843-4ad6-94ea-95c66909edcf";
        readonly fields: readonly [{
            readonly name: "tapMarker";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read", "notify"];
    };
    readonly ageFloat: {
        readonly uuid: "7562060b-4aff-4422-aec7-77770d2a0530";
        readonly service: "17e28d0f-5f44-421f-97d5-667655e24460";
        readonly fields: readonly [{
            readonly name: "age";
            readonly wire: "f32";
            readonly scale: 1;
            readonly unit: "a";
        }];
        readonly permissions: readonly ["read", "write"];
    };
    readonly sensorLocation: {
        readonly uuid: "1ffb6b9d-52a7-4de2-a3bb-58ee97facd59";
        readonly service: "17e28d0f-5f44-421f-97d5-667655e24460";
        readonly fields: readonly [{
            readonly name: "sensorLocation";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read", "write"];
    };
    readonly activatedBufferedCharacteristics: {
        readonly uuid: "f1cc0780-95e8-4a93-a1d1-6cfac6641b24";
        readonly service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768";
        readonly fields: readonly [{
            readonly name: "bytes";
            readonly wire: "bytes";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
    };
    readonly commandResult: {
        readonly uuid: "3cd05e3a-4e2c-4d6c-bee8-f02ffdbc32ea";
        readonly service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768";
        readonly fields: readonly [{
            readonly name: "error";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read", "notify"];
    };
    readonly currentTime: {
        readonly uuid: "f89edec4-d590-764d-530f-8fff5c181606";
        readonly service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768";
        readonly fields: readonly [{
            readonly name: "currentTime";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read", "write"];
    };
    readonly currentTimeMs: {
        readonly uuid: "8f717cee-030c-4628-9d76-4e3fd9d74fb6";
        readonly service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768";
        readonly fields: readonly [{
            readonly name: "time";
            readonly wire: "i64";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read", "write"];
    };
    readonly customData: {
        readonly uuid: "0086b101-7f7d-4249-bfae-1999065a68c2";
        readonly service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768";
        readonly fields: readonly [{
            readonly name: "bytes";
            readonly wire: "bytes";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read", "write"];
    };
    readonly dataAvailable: {
        readonly uuid: "10847e7a-d43f-4b9e-b2f2-3e8546215c3c";
        readonly service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768";
        readonly fields: readonly [{
            readonly name: "dataAvailable";
            readonly wire: "bool";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read", "notify"];
    };
    readonly deleteData: {
        readonly uuid: "f89edec2-9fc2-c29e-ff29-da323b327e44";
        readonly service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768";
        readonly fields: readonly [{
            readonly name: "deleteData";
            readonly wire: "bool";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["write"];
    };
    readonly measurementEnabled: {
        readonly uuid: "f89edec7-f7e0-94f2-747d-ee7acaa6d412";
        readonly service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768";
        readonly fields: readonly [{
            readonly name: "measurementEnabled";
            readonly wire: "bool";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read", "write", "notify"];
        readonly docsOnly: true;
    };
    readonly measurementStartTime: {
        readonly uuid: "2d81487d-08f7-47e1-a060-0659d9b4b766";
        readonly service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768";
        readonly fields: readonly [{
            readonly name: "time";
            readonly wire: "i64";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
    };
    readonly measurementStatus: {
        readonly uuid: "66f1e70e-54ab-489c-8f5d-0008b67553c7";
        readonly service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768";
        readonly fields: readonly [{
            readonly name: "status";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read", "notify"];
    };
    readonly saveEnergy: {
        readonly uuid: "f89edebf-9b5b-486d-054f-b3ce3e226d42";
        readonly service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768";
        readonly fields: readonly [{
            readonly name: "saveEnergy";
            readonly wire: "bool";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["write"];
    };
    readonly sendBufferedData: {
        readonly uuid: "8b7446a0-372a-4841-aa5e-3b97d30a45b3";
        readonly service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768";
        readonly fields: readonly [{
            readonly name: "sendBufferedData";
            readonly wire: "bool";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["write"];
    };
    readonly startMeasurement: {
        readonly uuid: "5936ef92-62e4-4759-9041-d3461130a4b5";
        readonly service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768";
        readonly fields: readonly [{
            readonly name: "duration";
            readonly wire: "u32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["write"];
    };
    readonly status: {
        readonly uuid: "f89edec9-b0e0-d44f-45e8-d125177194d5";
        readonly service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768";
        readonly fields: readonly [{
            readonly name: "status";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
    };
    readonly storageLevel: {
        readonly uuid: "8be8b5f3-03fe-4598-96b8-994e41f33979";
        readonly service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768";
        readonly fields: readonly [{
            readonly name: "level";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read", "notify"];
    };
    readonly timeZoneId: {
        readonly uuid: "8c3adbfa-9218-419e-b809-6de9918ba8d5";
        readonly service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768";
        readonly fields: readonly [{
            readonly name: "bytes";
            readonly wire: "bytes";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
    };
    readonly timeZoneOffset: {
        readonly uuid: "b9b5bd3a-475c-43a6-b25e-bc706eb016ca";
        readonly service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768";
        readonly fields: readonly [{
            readonly name: "zoneOffset";
            readonly wire: "i32";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read", "write"];
    };
    readonly stopMeasurement: {
        readonly uuid: "8d9fb9cb-861c-4328-b42d-075efe8fa19f";
        readonly service: null;
        readonly fields: readonly [{
            readonly name: "stop";
            readonly wire: "u8";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["write"];
        readonly sdk5Only: true;
    };
    readonly evaluationExpireTime: {
        readonly uuid: "8738ddd8-7937-43a0-848a-3a91b264e3b5";
        readonly service: null;
        readonly fields: readonly [{
            readonly name: "time";
            readonly wire: "i64";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
        readonly sdk5Only: true;
    };
    readonly securityCapabilities: {
        readonly uuid: "266a3428-b284-4780-aafa-255c4233867a";
        readonly service: null;
        readonly fields: readonly [{
            readonly name: "version";
            readonly wire: "i8";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
        readonly sdk5Only: true;
    };
    readonly encryptionEnabled: {
        readonly uuid: "4d2ac3ec-5ae7-4d15-8f7c-3c1bd052c7a1";
        readonly service: null;
        readonly fields: readonly [{
            readonly name: "value";
            readonly wire: "bool";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
        readonly sdk5Only: true;
    };
    readonly sensorSealed: {
        readonly uuid: "d18cbddc-270c-4e6c-a53f-528636034187";
        readonly service: null;
        readonly fields: readonly [{
            readonly name: "value";
            readonly wire: "bool";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read"];
        readonly sdk5Only: true;
    };
    readonly edaLola: {
        readonly uuid: "ae8cfefd-2b6f-417d-999f-b315f3b1e15c";
        readonly service: null;
        readonly fields: readonly [{
            readonly name: "values0";
            readonly wire: "i16";
            readonly scale: 1;
            readonly unit: "";
        }, {
            readonly name: "values1";
            readonly wire: "i16";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read", "notify"];
        readonly sdk5Only: true;
    };
    readonly respiratoryMovement: {
        readonly uuid: "aaabeb9a-abed-4a17-a764-0aaf0ac808fe";
        readonly service: "da87d1a7-749c-4711-bd54-c625043ecd83";
        readonly fields: readonly [{
            readonly name: "values0";
            readonly wire: "i16";
            readonly scale: 1;
            readonly unit: "";
        }, {
            readonly name: "values1";
            readonly wire: "i16";
            readonly scale: 1;
            readonly unit: "";
        }, {
            readonly name: "values2";
            readonly wire: "i16";
            readonly scale: 1;
            readonly unit: "";
        }, {
            readonly name: "values3";
            readonly wire: "i16";
            readonly scale: 1;
            readonly unit: "";
        }];
        readonly permissions: readonly ["read", "notify"];
        readonly sdk5Only: true;
    };
};
