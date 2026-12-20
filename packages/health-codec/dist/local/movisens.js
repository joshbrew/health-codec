// src/integrations/movisens/types.ts
var MovisensError = class extends Error {
  constructor(code, outcome) {
    super(`Movisens: ${code}`);
    this.code = code;
    this.outcome = outcome;
    this.name = "MovisensError";
  }
  code;
  outcome;
};

// src/integrations/movisens/schema.ts
var movisensServices = {
  ambient: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9",
  eda: "eb08670d-f244-4511-b43e-04bba968b693",
  hrv: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd",
  marker: "32062bba-7843-4ad6-94ea-95c66909edcf",
  battery: "27b66685-62e5-4e76-8c02-d625600ed2c6",
  user: "17e28d0f-5f44-421f-97d5-667655e24460",
  activity: "0302c2b2-ce64-4542-b819-666d20d415bd",
  respiration: "da87d1a7-749c-4711-bd54-c625043ecd83",
  control: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
  skin: "247af432-444c-4211-8b9d-2c8512cfdf4a"
};
var movisensCharacteristics = {
  light: {
    uuid: "375bf82c-41e8-4ca1-9b95-f8634b1ba2f8",
    service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9",
    fields: [
      {
        name: "clear",
        wire: "u32",
        scale: 1,
        unit: ""
      },
      {
        name: "ir",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read", "notify"]
  },
  lightBuffered: {
    uuid: "7e5dd77b-67b7-42dd-be7a-822373391b2f",
    service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9",
    fields: [
      {
        name: "clear",
        wire: "u32",
        scale: 1,
        unit: ""
      },
      {
        name: "ir",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["indicate"],
    periodSeconds: 60
  },
  lightWaiting: {
    uuid: "d166790b-9531-44fd-8314-14f303280de1",
    service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"]
  },
  lightRgb: {
    uuid: "db32d0ca-fda0-4298-9d2f-1b109eb95a2f",
    service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9",
    fields: [
      {
        name: "red",
        wire: "u32",
        scale: 1,
        unit: ""
      },
      {
        name: "green",
        wire: "u32",
        scale: 1,
        unit: ""
      },
      {
        name: "blue",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read", "notify"]
  },
  lightRgbBuffered: {
    uuid: "2c4abbf8-8da6-4e47-afcd-18034d67c5ee",
    service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9",
    fields: [
      {
        name: "red",
        wire: "u32",
        scale: 1,
        unit: ""
      },
      {
        name: "green",
        wire: "u32",
        scale: 1,
        unit: ""
      },
      {
        name: "blue",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["indicate"],
    periodSeconds: 60
  },
  lightRgbWaiting: {
    uuid: "c758f5a6-516d-4125-b8de-ae3ebcabeabc",
    service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"]
  },
  sensorTemperature: {
    uuid: "2c007893-37a4-473d-8c07-09c41324eea5",
    service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9",
    fields: [
      {
        name: "temperature",
        wire: "u16",
        scale: 0.1,
        unit: "degC"
      }
    ],
    permissions: ["read", "notify"]
  },
  sensorTemperatureBuffered: {
    uuid: "869c06de-f52a-4a90-9a3a-ca5fd35d6707",
    service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9",
    fields: [
      {
        name: "temperature",
        wire: "u16",
        scale: 0.1,
        unit: "degC"
      }
    ],
    permissions: ["indicate"],
    periodSeconds: 60
  },
  sensorTemperatureWaiting: {
    uuid: "433a8af8-9839-4057-94aa-ef02fa0af106",
    service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"]
  },
  edaSclMean: {
    uuid: "a884dc4b-62d6-44ee-bcbf-d0f725d95213",
    service: "eb08670d-f244-4511-b43e-04bba968b693",
    fields: [
      {
        name: "edaSclMean",
        wire: "u16",
        scale: 0.0030518509475997192,
        unit: "uS"
      }
    ],
    permissions: ["read", "notify"]
  },
  edaSclMeanBuffered: {
    uuid: "663af1bc-2fa0-43c0-b452-2b8c1efb7f9d",
    service: "eb08670d-f244-4511-b43e-04bba968b693",
    fields: [
      {
        name: "edaSclMean",
        wire: "u16",
        scale: 0.0030518509475997192,
        unit: "uS"
      }
    ],
    permissions: ["indicate"],
    periodSeconds: 60
  },
  edaSclMeanWaiting: {
    uuid: "47755955-966e-4b75-b79b-ef5c839cb191",
    service: "eb08670d-f244-4511-b43e-04bba968b693",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"]
  },
  hrMean: {
    uuid: "3b999d71-751b-48fa-8817-b7131f47c2da",
    service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd",
    fields: [
      {
        name: "hrMean",
        wire: "i16",
        scale: 1,
        unit: "1/min"
      }
    ],
    permissions: ["read", "notify"]
  },
  hrMeanBuffered: {
    uuid: "1d9533d1-8c6e-4b6a-b242-d0713be204f0",
    service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd",
    fields: [
      {
        name: "hrMean",
        wire: "i16",
        scale: 1,
        unit: "1/min"
      }
    ],
    permissions: ["indicate"],
    periodSeconds: 60
  },
  hrMeanWaiting: {
    uuid: "c806ec67-00be-490a-aa79-1011396f38e8",
    service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"]
  },
  hrvIsValid: {
    uuid: "5d9724de-501e-475f-b8e6-d0e77ea4d0c1",
    service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd",
    fields: [
      {
        name: "hrvIsValid",
        wire: "bool",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read", "notify"]
  },
  hrvIsValidBuffered: {
    uuid: "0524f2f1-d8da-4ef6-9e3b-43d6ed0ec518",
    service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd",
    fields: [
      {
        name: "hrvIsValid",
        wire: "bool",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["indicate"],
    periodSeconds: 60
  },
  hrvIsValidWaiting: {
    uuid: "b2734e22-5c9e-476c-a317-d3fb706df00c",
    service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"]
  },
  rmssd: {
    uuid: "f89edec1-9fea-e145-f614-8ff69aa7da66",
    service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd",
    fields: [
      {
        name: "rmssd",
        wire: "i16",
        scale: 1,
        unit: "ms"
      }
    ],
    permissions: ["read", "notify"]
  },
  rmssdBuffered: {
    uuid: "1bc36d57-595b-499e-8f2a-fa2275bcabc3",
    service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd",
    fields: [
      {
        name: "rmssd",
        wire: "i16",
        scale: 1,
        unit: "ms"
      }
    ],
    permissions: ["indicate"],
    periodSeconds: 60
  },
  rmssdWaiting: {
    uuid: "f89edec0-b569-ee0d-9589-e4abd1f42693",
    service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"]
  },
  charging: {
    uuid: "d34f2d52-5fcd-491c-b782-6b84e439687e",
    service: "27b66685-62e5-4e76-8c02-d625600ed2c6",
    fields: [
      {
        name: "charging",
        wire: "bool",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read", "notify"]
  },
  chargingBuffered: {
    uuid: "601d030e-b067-4f80-9a36-09aa9fb21670",
    service: "27b66685-62e5-4e76-8c02-d625600ed2c6",
    fields: [
      {
        name: "charging",
        wire: "bool",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["indicate"],
    periodSeconds: 60
  },
  chargingWaiting: {
    uuid: "c1432e2e-aa2e-456b-9c4f-c16ddc449371",
    service: "27b66685-62e5-4e76-8c02-d625600ed2c6",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"]
  },
  batteryLevelBuffered: {
    uuid: "c7538ae7-b2ec-4905-8ebc-4a0581df4335",
    service: "27b66685-62e5-4e76-8c02-d625600ed2c6",
    fields: [
      {
        name: "level",
        wire: "u8",
        scale: 1,
        unit: "%"
      }
    ],
    permissions: ["indicate"],
    periodSeconds: 60
  },
  batteryLevelWaiting: {
    uuid: "f84adb7d-a503-44d4-88ba-8583b981b5b2",
    service: "27b66685-62e5-4e76-8c02-d625600ed2c6",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"]
  },
  batteryVoltage: {
    uuid: "a66a585f-1cb5-4522-86c0-3e7334a75709",
    service: null,
    fields: [
      {
        name: "voltage",
        wire: "u16",
        scale: 1,
        unit: "mV"
      }
    ],
    permissions: ["read", "notify"],
    sdk5Only: true
  },
  batteryVoltageBuffered: {
    uuid: "ec82cbdb-4375-4da3-9e90-c6362e4f86fd",
    service: null,
    fields: [
      {
        name: "voltage",
        wire: "u16",
        scale: 1,
        unit: "mV"
      }
    ],
    permissions: ["indicate"],
    periodSeconds: 60,
    sdk5Only: true
  },
  batteryVoltageWaiting: {
    uuid: "b6db466f-e17d-4d0b-ab3e-728aaf23fc87",
    service: null,
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"],
    sdk5Only: true
  },
  bodyPosition: {
    uuid: "2abf95be-7496-4e72-b880-f9f00aad553b",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "bodyPosition",
        wire: "u8",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read", "notify"]
  },
  bodyPositionBuffered: {
    uuid: "fda6f11e-a1d0-41da-b611-5ab3ec34f6ca",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "bodyPosition",
        wire: "u8",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["indicate"],
    periodSeconds: 60
  },
  bodyPositionWaiting: {
    uuid: "8fbffb12-23ed-498b-b19c-9c9a67f14b75",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"]
  },
  inclination: {
    uuid: "e165b5d0-d83f-4a5c-86a6-306ca1ddf0ef",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "x",
        wire: "u8",
        scale: 1,
        unit: "degree"
      },
      {
        name: "y",
        wire: "u8",
        scale: 1,
        unit: "degree"
      },
      {
        name: "z",
        wire: "u8",
        scale: 1,
        unit: "degree"
      }
    ],
    permissions: ["read", "notify"]
  },
  inclinationBuffered: {
    uuid: "f89edebf-9b5b-486d-054f-b3ce3e226d49",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "x",
        wire: "u8",
        scale: 1,
        unit: "degree"
      },
      {
        name: "y",
        wire: "u8",
        scale: 1,
        unit: "degree"
      },
      {
        name: "z",
        wire: "u8",
        scale: 1,
        unit: "degree"
      }
    ],
    permissions: ["indicate"],
    periodSeconds: 60
  },
  inclinationWaiting: {
    uuid: "f89edeb8-dda5-770a-e42d-005ed49f5e29",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"]
  },
  met: {
    uuid: "088133e4-bf36-4c10-943a-17e07734d4ba",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "met",
        wire: "u16",
        scale: 390625e-8,
        unit: ""
      }
    ],
    permissions: ["read", "notify"]
  },
  metBuffered: {
    uuid: "82e947c3-48a2-4106-8536-b3bdc6b10453",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "met",
        wire: "u16",
        scale: 390625e-8,
        unit: ""
      }
    ],
    permissions: ["indicate"],
    periodSeconds: 60
  },
  metWaiting: {
    uuid: "e19aa0f5-da3d-4dbf-a4a2-6e8ad6c4d0ce",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"]
  },
  metLevel: {
    uuid: "114dc370-a5d0-4d86-a701-030282a0a271",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "sedentary",
        wire: "u8",
        scale: 1,
        unit: "s"
      },
      {
        name: "light",
        wire: "u8",
        scale: 1,
        unit: "s"
      },
      {
        name: "moderate",
        wire: "u8",
        scale: 1,
        unit: "s"
      },
      {
        name: "vigorous",
        wire: "u8",
        scale: 1,
        unit: "s"
      }
    ],
    permissions: ["read", "notify"]
  },
  metLevelBuffered: {
    uuid: "7ba991c9-dfa6-4776-9002-6c9696f90e14",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "sedentary",
        wire: "u8",
        scale: 1,
        unit: "s"
      },
      {
        name: "light",
        wire: "u8",
        scale: 1,
        unit: "s"
      },
      {
        name: "moderate",
        wire: "u8",
        scale: 1,
        unit: "s"
      },
      {
        name: "vigorous",
        wire: "u8",
        scale: 1,
        unit: "s"
      }
    ],
    permissions: ["indicate"],
    periodSeconds: 60
  },
  metLevelWaiting: {
    uuid: "547729db-1f9b-422f-a581-ea377ffcadf9",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"]
  },
  movementAcceleration: {
    uuid: "d48d48e3-318f-4a11-8dd2-cb4a9051534f",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "movementAcceleration",
        wire: "i16",
        scale: 390625e-8,
        unit: "g"
      }
    ],
    permissions: ["read", "notify"]
  },
  movementAccelerationBuffered: {
    uuid: "9e2da811-041a-43ce-b703-013277f19ae6",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "movementAcceleration",
        wire: "i16",
        scale: 390625e-8,
        unit: "g"
      }
    ],
    permissions: ["indicate"],
    periodSeconds: 60
  },
  movementAccelerationWaiting: {
    uuid: "20b6f034-50e5-4fad-92c8-fa20ee4203c6",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"]
  },
  steps: {
    uuid: "8ba3207b-6a87-424d-bde0-4f665f500f04",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "steps",
        wire: "u16",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read", "notify"]
  },
  stepsBuffered: {
    uuid: "58c6374e-9927-414a-b90e-475014af65ba",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "steps",
        wire: "u16",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["indicate"],
    periodSeconds: 60
  },
  stepsWaiting: {
    uuid: "9b72b459-d1e5-48fe-9c91-2fb168261b21",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"]
  },
  skinTemperature: {
    uuid: "f89edec6-a336-5262-448d-400ca97a1c57",
    service: "247af432-444c-4211-8b9d-2c8512cfdf4a",
    fields: [
      {
        name: "temperature",
        wire: "i16",
        scale: 0.01,
        unit: "degC"
      }
    ],
    permissions: ["read", "notify"]
  },
  skinTemperatureBuffered: {
    uuid: "78663ddf-83c3-4665-9d04-003c990acf78",
    service: "247af432-444c-4211-8b9d-2c8512cfdf4a",
    fields: [
      {
        name: "temperature",
        wire: "i16",
        scale: 0.01,
        unit: "degC"
      }
    ],
    permissions: ["indicate"],
    periodSeconds: 60
  },
  skinTemperatureWaiting: {
    uuid: "f89edeb7-0d8c-b529-baef-2f9ab82f6cc6",
    service: "247af432-444c-4211-8b9d-2c8512cfdf4a",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"]
  },
  skinTemperature1sBuffered: {
    uuid: "99ebde23-1b3e-4084-85c2-18bca6eb5a1a",
    service: "247af432-444c-4211-8b9d-2c8512cfdf4a",
    fields: [
      {
        name: "temperature",
        wire: "i16",
        scale: 0.01,
        unit: "degC"
      }
    ],
    permissions: ["indicate"],
    periodSeconds: 1
  },
  tapMarker: {
    uuid: "207b171c-d7a5-48ef-8e60-6ccb5f0993f4",
    service: "32062bba-7843-4ad6-94ea-95c66909edcf",
    fields: [
      {
        name: "tapMarker",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read", "notify"]
  },
  ageFloat: {
    uuid: "7562060b-4aff-4422-aec7-77770d2a0530",
    service: "17e28d0f-5f44-421f-97d5-667655e24460",
    fields: [
      {
        name: "age",
        wire: "f32",
        scale: 1,
        unit: "a"
      }
    ],
    permissions: ["read", "write"]
  },
  sensorLocation: {
    uuid: "1ffb6b9d-52a7-4de2-a3bb-58ee97facd59",
    service: "17e28d0f-5f44-421f-97d5-667655e24460",
    fields: [
      {
        name: "sensorLocation",
        wire: "u8",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read", "write"]
  },
  activatedBufferedCharacteristics: {
    uuid: "f1cc0780-95e8-4a93-a1d1-6cfac6641b24",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "bytes",
        wire: "bytes",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"]
  },
  commandResult: {
    uuid: "3cd05e3a-4e2c-4d6c-bee8-f02ffdbc32ea",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "error",
        wire: "u8",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read", "notify"]
  },
  currentTime: {
    uuid: "f89edec4-d590-764d-530f-8fff5c181606",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "currentTime",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read", "write"]
  },
  currentTimeMs: {
    uuid: "8f717cee-030c-4628-9d76-4e3fd9d74fb6",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "time",
        wire: "i64",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read", "write"]
  },
  customData: {
    uuid: "0086b101-7f7d-4249-bfae-1999065a68c2",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "bytes",
        wire: "bytes",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read", "write"]
  },
  dataAvailable: {
    uuid: "10847e7a-d43f-4b9e-b2f2-3e8546215c3c",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "dataAvailable",
        wire: "bool",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read", "notify"]
  },
  deleteData: {
    uuid: "f89edec2-9fc2-c29e-ff29-da323b327e44",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "deleteData",
        wire: "bool",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["write"]
  },
  measurementEnabled: {
    uuid: "f89edec7-f7e0-94f2-747d-ee7acaa6d412",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "measurementEnabled",
        wire: "bool",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read", "write", "notify"],
    docsOnly: true
  },
  measurementStartTime: {
    uuid: "2d81487d-08f7-47e1-a060-0659d9b4b766",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "time",
        wire: "i64",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"]
  },
  measurementStatus: {
    uuid: "66f1e70e-54ab-489c-8f5d-0008b67553c7",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "status",
        wire: "u8",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read", "notify"]
  },
  saveEnergy: {
    uuid: "f89edebf-9b5b-486d-054f-b3ce3e226d42",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "saveEnergy",
        wire: "bool",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["write"]
  },
  sendBufferedData: {
    uuid: "8b7446a0-372a-4841-aa5e-3b97d30a45b3",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "sendBufferedData",
        wire: "bool",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["write"]
  },
  startMeasurement: {
    uuid: "5936ef92-62e4-4759-9041-d3461130a4b5",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "duration",
        wire: "u32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["write"]
  },
  status: {
    uuid: "f89edec9-b0e0-d44f-45e8-d125177194d5",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "status",
        wire: "u8",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"]
  },
  storageLevel: {
    uuid: "8be8b5f3-03fe-4598-96b8-994e41f33979",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "level",
        wire: "u8",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read", "notify"]
  },
  timeZoneId: {
    uuid: "8c3adbfa-9218-419e-b809-6de9918ba8d5",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "bytes",
        wire: "bytes",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"]
  },
  timeZoneOffset: {
    uuid: "b9b5bd3a-475c-43a6-b25e-bc706eb016ca",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "zoneOffset",
        wire: "i32",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read", "write"]
  },
  stopMeasurement: {
    uuid: "8d9fb9cb-861c-4328-b42d-075efe8fa19f",
    service: null,
    fields: [
      {
        name: "stop",
        wire: "u8",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["write"],
    sdk5Only: true
  },
  evaluationExpireTime: {
    uuid: "8738ddd8-7937-43a0-848a-3a91b264e3b5",
    service: null,
    fields: [
      {
        name: "time",
        wire: "i64",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"],
    sdk5Only: true
  },
  securityCapabilities: {
    uuid: "266a3428-b284-4780-aafa-255c4233867a",
    service: null,
    fields: [
      {
        name: "version",
        wire: "i8",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"],
    sdk5Only: true
  },
  encryptionEnabled: {
    uuid: "4d2ac3ec-5ae7-4d15-8f7c-3c1bd052c7a1",
    service: null,
    fields: [
      {
        name: "value",
        wire: "bool",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"],
    sdk5Only: true
  },
  sensorSealed: {
    uuid: "d18cbddc-270c-4e6c-a53f-528636034187",
    service: null,
    fields: [
      {
        name: "value",
        wire: "bool",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read"],
    sdk5Only: true
  },
  edaLola: {
    uuid: "ae8cfefd-2b6f-417d-999f-b315f3b1e15c",
    service: null,
    fields: [
      {
        name: "values0",
        wire: "i16",
        scale: 1,
        unit: ""
      },
      {
        name: "values1",
        wire: "i16",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read", "notify"],
    sdk5Only: true
  },
  respiratoryMovement: {
    uuid: "aaabeb9a-abed-4a17-a764-0aaf0ac808fe",
    service: "da87d1a7-749c-4711-bd54-c625043ecd83",
    fields: [
      {
        name: "values0",
        wire: "i16",
        scale: 1,
        unit: ""
      },
      {
        name: "values1",
        wire: "i16",
        scale: 1,
        unit: ""
      },
      {
        name: "values2",
        wire: "i16",
        scale: 1,
        unit: ""
      },
      {
        name: "values3",
        wire: "i16",
        scale: 1,
        unit: ""
      }
    ],
    permissions: ["read", "notify"],
    sdk5Only: true
  }
};

// src/integrations/movisens/codec.ts
var movisensInteger = (n, min = 0, max = 4294967295) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new MovisensError("input");
  return n;
};
function movisensSpec(key, protocol) {
  if (!["docs-1.15", "gattlib-5"].includes(protocol) || !Object.hasOwn(movisensCharacteristics, key))
    throw new MovisensError("input");
  const spec = movisensCharacteristics[key];
  if ("sdk5Only" in spec && protocol !== "gattlib-5" || "docsOnly" in spec && protocol !== "docs-1.15")
    throw new MovisensError("unsupported");
  return spec;
}
var widths = {
  u8: 1,
  i8: 1,
  bool: 1,
  u16: 2,
  i16: 2,
  u32: 4,
  i32: 4,
  f32: 4,
  i64: 8
};
function movisensBytes(input, max = 65536) {
  if (!(input instanceof Uint8Array || input instanceof DataView) || !(input.buffer instanceof ArrayBuffer) || input.byteLength > max)
    throw new MovisensError("capacity");
  return new Uint8Array(
    input.buffer,
    input.byteOffset,
    input.byteLength
  ).slice();
}
function decodeMovisens(key, input, protocol) {
  const spec = movisensSpec(key, protocol), raw = movisensBytes(input), view = new DataView(raw.buffer), buffered = "periodSeconds" in spec, opaque = spec.fields[0].wire === "bytes", counter = protocol === "gattlib-5" && (key === "light" || key === "lightRgb");
  let offset = buffered ? 5 : counter ? 2 : 0;
  if (raw.length < offset) throw new MovisensError("format");
  const count = buffered ? view.getUint8(4) : 1, width = spec.fields.reduce((n, f) => n + (widths[f.wire] ?? 0), 0);
  if (!opaque && raw.length !== offset + count * width)
    throw new MovisensError("format");
  const timestamp0Seconds = buffered ? view.getUint32(0, true) : void 0, periodSeconds = buffered ? spec.periodSeconds : void 0, samples = [];
  for (let i = 0; i < count; i++) {
    const native = {}, data = {};
    for (const f of spec.fields) {
      let value;
      switch (f.wire) {
        case "u8":
        case "bool":
          value = view.getUint8(offset);
          break;
        case "i8":
          value = view.getInt8(offset);
          break;
        case "u16":
          value = view.getUint16(offset, true);
          break;
        case "i16":
          value = view.getInt16(offset, true);
          break;
        case "u32":
          value = view.getUint32(offset, true);
          break;
        case "i32":
          value = view.getInt32(offset, true);
          break;
        case "f32":
          value = view.getFloat32(offset, true);
          break;
        case "i64":
          value = view.getBigInt64(offset, true);
          break;
        case "bytes":
          value = raw.slice();
          break;
        default:
          throw new MovisensError("unsupported");
      }
      offset += widths[f.wire] ?? raw.length;
      native[f.name] = value;
      data[f.name] = f.wire === "bool" ? value !== 0 : typeof value === "number" ? value * f.scale : value;
    }
    samples.push({
      timeMs: timestamp0Seconds === void 0 ? null : (timestamp0Seconds + i * periodSeconds) * 1e3,
      native,
      data
    });
  }
  return {
    key,
    protocol,
    raw,
    ...counter ? { packetCounter: view.getUint16(0, true) } : {},
    ...buffered ? { timestamp0Seconds, periodSeconds } : {},
    samples
  };
}
function encodeMovisens(key, values, protocol) {
  const spec = movisensSpec(key, protocol);
  if (!spec.permissions.includes("write"))
    throw new MovisensError("unsupported");
  if (!values || typeof values !== "object" || Array.isArray(values) || Object.keys(values).some((k) => !spec.fields.some((f) => f.name === k)))
    throw new MovisensError("input");
  if (spec.fields[0].wire === "bytes") {
    const bytes = values.bytes;
    return movisensBytes(bytes, 512);
  }
  const out = new Uint8Array(
    spec.fields.reduce((n, f) => n + widths[f.wire], 0)
  ), v = new DataView(out.buffer);
  let p = 0;
  for (const f of spec.fields) {
    const value = values[f.name];
    if (f.wire === "bool") {
      if (typeof value !== "boolean") throw new MovisensError("input");
      v.setUint8(p, value ? 1 : 0);
    } else if (f.wire === "i64") {
      if (typeof value !== "bigint" || value < -(1n << 63n) || value >= 1n << 63n)
        throw new MovisensError("input");
      v.setBigInt64(p, value, true);
    } else if (f.wire === "f32") {
      if (typeof value !== "number" || !Number.isFinite(value) || Math.abs(value) > 34028234663852886e22)
        throw new MovisensError("input");
      v.setFloat32(p, value, true);
    } else {
      const n = value;
      switch (f.wire) {
        case "u8":
          movisensInteger(n, 0, 255);
          if (key === "stopMeasurement" && n !== 0)
            throw new MovisensError("input");
          v.setUint8(p, n);
          break;
        case "u16":
          movisensInteger(n, 0, 65535);
          v.setUint16(p, n, true);
          break;
        case "u32":
          movisensInteger(n);
          v.setUint32(p, n, true);
          break;
        case "i32":
          movisensInteger(n, -2147483648, 2147483647);
          v.setInt32(p, n, true);
          break;
        default:
          throw new MovisensError("unsupported");
      }
    }
    p += widths[f.wire];
  }
  return out;
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/movisens/gatt.ts
var owners = /* @__PURE__ */ new Map();
async function requestMovisensDevice(bluetooth) {
  const api = bluetooth ?? (typeof navigator === "undefined" ? void 0 : navigator.bluetooth);
  if (!api) throw new MovisensError("unsupported");
  return api.requestDevice({
    filters: [{ services: [movisensServices.control] }],
    optionalServices: Object.values(movisensServices)
  });
}
function movisensGattLink(options, signal, fail) {
  const device = options.device, g = device?.gatt;
  if (options.protocol !== "docs-1.15" || options.security !== "unprotected")
    throw new MovisensError("security");
  if (!g || !device || device.id !== options.expectedDeviceId || g.connected || owners.has(device.id))
    throw new MovisensError("ownership");
  if (signal.aborted) throw new MovisensError("aborted");
  const token = {}, pending = /* @__PURE__ */ new Set(), chars = /* @__PURE__ */ new Map(), listeners = [];
  owners.set(device.id, token);
  let closed = false, gatt = g, closing;
  const track = (work) => {
    pending.add(work);
    void work.finally(() => pending.delete(work)).catch(() => {
    });
    return work;
  };
  const check = () => {
    if (closed || signal.aborted) throw new MovisensError("closed");
  };
  const nativeClose = async () => {
    const value = gatt;
    if (typeof value.close === "function") await value.close();
    else value.disconnect();
  };
  const close = () => {
    if (closing) return closing;
    closed = true;
    signal.removeEventListener("abort", aborted);
    device.removeEventListener("gattserverdisconnected", disconnected);
    for (const { c, f } of listeners)
      c.removeEventListener("characteristicvaluechanged", f);
    closing = (async () => {
      let forced = false;
      try {
        await nativeClose();
      } catch {
        forced = true;
      }
      await Promise.allSettled([...pending]);
      try {
        await nativeClose();
      } catch {
        forced = true;
      }
      if (gatt.connected) forced = true;
      if (!forced && owners.get(device.id) === token) owners.delete(device.id);
      return { forced };
    })();
    return closing;
  };
  const disconnected = () => {
    if (!closed) fail(new MovisensError("closed"));
  }, aborted = () => {
    void close();
  };
  device.addEventListener("gattserverdisconnected", disconnected);
  signal.addEventListener("abort", aborted, { once: true });
  const ready = track(
    Promise.resolve().then(async () => {
      check();
      gatt = await g.connect();
      if (closed) {
        await nativeClose();
        throw new MovisensError("closed");
      }
    })
  );
  void ready.catch(() => {
  });
  const characteristic = async (a) => {
    check();
    await ready;
    check();
    if (a.service === null) throw new MovisensError("unsupported");
    let c = chars.get(a.uuid);
    if (!c) {
      const service = await gatt.getPrimaryService(a.service);
      check();
      c = await service.getCharacteristic(a.uuid);
      check();
      chars.set(a.uuid, c);
    }
    return c;
  };
  return {
    id: device.id,
    security: "unprotected",
    maxWriteBytes: 20,
    ready,
    get closed() {
      return closed;
    },
    read: (a) => track(
      Promise.resolve().then(async () => {
        const c = await characteristic(a), v = await c.readValue();
        check();
        return movisensBytes(v, options.maxPacketBytes ?? 4096);
      })
    ),
    write: (a, b) => track(
      Promise.resolve().then(async () => {
        const c = await characteristic(a);
        check();
        await c.writeValueWithResponse(b);
        check();
      })
    ),
    subscribe: (a, mode, receive) => track(
      Promise.resolve().then(async () => {
        const c = await characteristic(a), p = c.properties;
        if (mode === "indicate" && p?.notify === true || mode === "notify" && p?.notify === false)
          throw new MovisensError("unsupported");
        const f = (event) => {
          if (closed) return;
          try {
            const v = event.target.value;
            if (!v) throw new MovisensError("format");
            receive(movisensBytes(v, options.maxPacketBytes ?? 4096));
          } catch (e) {
            fail(e);
          }
        };
        c.addEventListener("characteristicvaluechanged", f);
        listeners.push({ c, f });
        await c.startNotifications();
        check();
      })
    ),
    close
  };
}

// src/integrations/movisens/client.ts
var owners2 = /* @__PURE__ */ new WeakSet();
function createMovisens(input) {
  const options = {
    ...input,
    subscriptions: [...input.subscriptions],
    source: createSource(input.source)
  }, source = options.source;
  if (!["docs-1.15", "gattlib-5"].includes(options.protocol) || typeof options.expectedDeviceId !== "string" || !options.expectedDeviceId.length || options.expectedDeviceId.length > 256 || options.subscriptions.length > 32 || new Set(options.subscriptions).size !== options.subscriptions.length || options.allowWrites !== void 0 && typeof options.allowWrites !== "boolean" || !!options.openLink === !!options.device)
    throw new MovisensError("input");
  if (options.openLink && typeof options.openLink !== "function")
    throw new MovisensError("input");
  const specs = options.subscriptions.map((k) => {
    const s = movisensSpec(k, options.protocol);
    if (!s.permissions.some(
      (p) => p === "notify" || p === "indicate"
    ))
      throw new MovisensError("input");
    return s;
  });
  if (specs.some((s) => "periodSeconds" in s) && !["new-measurement", "resume-same-set"].includes(
    options.bufferedHistory ?? ""
  ))
    throw new MovisensError("input");
  const timeout = movisensInteger(options.timeoutMs ?? 1e4, 1, 3e5), closeTimeout = movisensInteger(options.closeTimeoutMs ?? 2e3, 1, 3e4), maxCount = movisensInteger(options.maxQueuedReadings ?? 256, 1, 1024), maxBytes = movisensInteger(
    options.maxQueuedBytes ?? 8388608,
    1024,
    67108864
  ), maxPacket = movisensInteger(options.maxPacketBytes ?? 4096, 1, 65536), life = new AbortController();
  let closed = false, busy = false, initialized = false, link, claimed = false, closing, failure, sequence = 0, queuedBytes = 0, notifications = 0, reads = 0;
  let linkClosing, waiter;
  const release = () => link && claimed ? linkClosing ??= Promise.resolve().then(() => link.close()) : Promise.resolve();
  const queue = [], expected = /* @__PURE__ */ new Map(), pending = /* @__PURE__ */ new Set();
  const track = (p) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {
    });
    return p;
  };
  const close = (error) => {
    if (closing) return closing;
    if (error) failure ??= error;
    closed = true;
    waiter?.reject(failure ?? new MovisensError("closed"));
    waiter = void 0;
    life.abort();
    options.signal?.removeEventListener("abort", aborted);
    queue.length = 0;
    queuedBytes = 0;
    const cleanup = (async () => {
      let forced = false;
      if (link && claimed) {
        try {
          const r = await release();
          if (r && typeof r === "object" && "forced" in r && r.forced === true)
            forced = true;
        } catch {
          forced = true;
          failure ??= new MovisensError("transport");
        }
      }
      await Promise.allSettled([...pending]);
      if (link && claimed) {
        try {
          const r = await release();
          if (r && typeof r === "object" && "forced" in r && r.forced === true)
            forced = true;
        } catch {
          forced = true;
        }
        if (link.closed !== true) forced = true;
        if (!forced) owners2.delete(link);
      }
      return { forced, ...failure ? { failure: failure.code } : {} };
    })();
    closing = new Promise((resolve) => {
      const t = setTimeout(
        () => resolve({
          forced: true,
          ...failure ? { failure: failure.code } : {}
        }),
        closeTimeout
      );
      cleanup.then(
        (r) => {
          clearTimeout(t);
          resolve(r);
        },
        () => {
          clearTimeout(t);
          resolve({ forced: true, failure: "transport" });
        }
      );
    });
    return closing;
  };
  const aborted = () => {
    void close(new MovisensError("aborted"));
  };
  options.signal?.addEventListener("abort", aborted, { once: true });
  const check = () => {
    if (closed || life.signal.aborted)
      throw failure ?? new MovisensError("closed");
  };
  const call = async (fn, write = false) => {
    check();
    if (busy) throw new MovisensError("busy");
    busy = true;
    let timer, stop = () => {
    }, dispatched = false;
    const until = performance.now() + timeout;
    const stopped = new Promise((_, reject) => {
      stop = () => reject(
        failure ?? new MovisensError(
          "closed",
          write && dispatched ? "unknown" : void 0
        )
      );
      life.signal.addEventListener("abort", stop, { once: true });
      timer = setTimeout(() => {
        const e = new MovisensError(
          "deadline",
          write && dispatched ? "unknown" : void 0
        );
        failure ??= e;
        void close(e);
        reject(e);
      }, timeout);
    });
    const work = track(
      Promise.resolve().then(async () => {
        check();
        dispatched = true;
        const value = await fn();
        check();
        if (performance.now() >= until)
          throw new MovisensError("deadline", write ? "unknown" : void 0);
        return value;
      })
    );
    try {
      return await Promise.race([work, stopped]);
    } catch (e) {
      const original = e instanceof MovisensError ? e : new MovisensError("transport"), clean = write && dispatched ? new MovisensError(original.code, "unknown") : original;
      void close(clean);
      throw clean;
    } finally {
      if (timer) clearTimeout(timer);
      life.signal.removeEventListener("abort", stop);
      work.then(
        () => {
          busy = false;
        },
        () => {
          busy = false;
        }
      );
    }
  };
  const reading = (key, bytes, method) => {
    check();
    const decoded = decodeMovisens(
      key,
      movisensBytes(bytes, maxPacket),
      options.protocol
    ), first = decoded.timestamp0Seconds, period = decoded.periodSeconds, prior = expected.get(key);
    let continuity = { kind: "clockless" };
    if (first !== void 0 && period !== void 0 && decoded.samples.length) {
      continuity = prior === void 0 ? { kind: "first" } : {
        kind: first === prior ? "contiguous" : first > prior ? "gap" : "overlap",
        expectedSeconds: prior,
        deltaSeconds: first - prior
      };
      expected.set(
        key,
        Math.max(prior ?? 0, first + decoded.samples.length * period)
      );
    }
    return {
      source,
      sequence: sequence++,
      key,
      method,
      receivedTimeMs: Date.now(),
      decoded,
      continuity
    };
  };
  const receive = (key, bytes) => {
    if (closed) return;
    try {
      const r = reading(
        key,
        bytes,
        "periodSeconds" in movisensSpec(key, options.protocol) ? "indication" : "notification"
      ), size = r.decoded.raw.length + r.decoded.samples.length * (128 + movisensSpec(key, options.protocol).fields.length * 64) + 1024;
      if (waiter) {
        const w = waiter;
        waiter = void 0;
        notifications++;
        w.resolve(r);
        return;
      }
      if (queue.length >= maxCount || queuedBytes + size > maxBytes)
        throw new MovisensError("capacity");
      queue.push({ reading: r, bytes: size });
      queuedBytes += size;
      notifications++;
    } catch (e) {
      void close(
        e instanceof MovisensError ? e : new MovisensError("transport")
      );
    }
  };
  const ready = call(async () => {
    link = await (options.openLink ? options.openLink(life.signal, (e) => {
      void close(
        e instanceof MovisensError ? e : new MovisensError("transport")
      );
    }) : movisensGattLink(options, life.signal, (e) => {
      void close(
        e instanceof MovisensError ? e : new MovisensError("transport")
      );
    }));
    if (owners2.has(link)) throw new MovisensError("ownership");
    owners2.add(link);
    claimed = true;
    if (closed) {
      await release();
      throw failure ?? new MovisensError("closed");
    }
    if (link.id !== options.expectedDeviceId || !["unprotected", "host-authenticated"].includes(link.security) || options.protocol === "gattlib-5" && link.security !== "host-authenticated" || link.closed || typeof link.read !== "function" || typeof link.subscribe !== "function" || typeof link.close !== "function")
      throw new MovisensError("security");
    movisensInteger(link.maxWriteBytes, 1, 65536);
    await link.ready;
    check();
    for (let i = 0; i < options.subscriptions.length; i++) {
      check();
      const key = options.subscriptions[i], spec = specs[i];
      await link.subscribe(
        spec,
        "periodSeconds" in spec ? "indicate" : "notify",
        (bytes) => receive(key, bytes)
      );
    }
    initialized = true;
  });
  void ready.catch(() => {
  });
  const session = {
    source,
    protocol: options.protocol,
    subscriptions: Object.freeze([...options.subscriptions]),
    ready,
    get closed() {
      return closed;
    },
    async read(key) {
      const s = movisensSpec(key, options.protocol);
      if (!s.permissions.includes("read"))
        throw new MovisensError("unsupported");
      if (!initialized) {
        check();
        throw new MovisensError("busy");
      }
      return call(async () => {
        const bytes = await link.read(s);
        reads++;
        return reading(key, bytes, "read");
      });
    },
    async next() {
      check();
      if (!initialized || waiter) throw new MovisensError("busy");
      const item = queue.shift();
      if (item) {
        queuedBytes -= item.bytes;
        return item.reading;
      }
      return new Promise((resolve, reject) => {
        waiter = { resolve, reject };
      });
    },
    async pull() {
      check();
      if (!initialized || waiter) throw new MovisensError("busy");
      const item = queue.shift();
      if (!item) return null;
      queuedBytes -= item.bytes;
      return item.reading;
    },
    stats: () => ({
      queuedReadings: queue.length,
      queuedBytes,
      notifications,
      reads,
      ...failure ? { failure: failure.code } : {}
    }),
    close: () => close()
  };
  if (options.signal?.aborted) aborted();
  if (options.allowWrites === true)
    return Object.defineProperty(session, "write", {
      value: (key, values) => {
        const bytes = encodeMovisens(key, values, options.protocol), spec = movisensSpec(key, options.protocol);
        if (!initialized) {
          check();
          throw new MovisensError("busy");
        }
        if (bytes.length > link.maxWriteBytes)
          throw new MovisensError("capacity");
        return call(async () => {
          await link.write(spec, bytes);
          return {
            key,
            raw: bytes,
            transportAccepted: true,
            sensorOutcome: "not-confirmed"
          };
        }, true);
      }
    });
  return session;
}
async function openMovisens(options) {
  const c = createMovisens(options);
  try {
    await c.ready;
    return c;
  } catch (e) {
    await c.close();
    throw e;
  }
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

// src/api/callback.ts
var LocalDeviceError = class extends Error {
  constructor(code) {
    super(`Local source ${code}`);
    this.code = code;
    this.name = "LocalDeviceError";
  }
  code;
};

// src/api/pull.ts
var bounded = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new RangeError("Invalid pull source limits");
  return n;
};
function pullDevice(options) {
  options = { ...options };
  const firstWait = bounded(options.emptyPollMs ?? 10, 1, 1e3), maxWait = bounded(options.maxEmptyPollMs ?? 250, firstWait, 5e3), maxSkip = bounded(options.maxSkippedReadings ?? 64, 1, 4096);
  if (typeof options.connect !== "function" || options.validate !== void 0 && typeof options.validate !== "function" || options.isDone !== void 0 && typeof options.isDone !== "function")
    throw new TypeError("Invalid pull source");
  const routes = /* @__PURE__ */ new Map();
  for (const [key, value] of Object.entries(options.routes ?? {})) {
    if (!Object.hasOwn(healthGetters, key) || !value || typeof value.read !== "function" || typeof value.select !== "function" || value.raw !== void 0 && typeof value.raw !== "function" || value.readerKey !== void 0 && (typeof value.readerKey !== "string" || !value.readerKey.length || value.readerKey.length > 256 || value.readerKey.includes("\0")))
      throw new TypeError("Invalid pull route");
    routes.set(key, Object.freeze({ ...value }));
  }
  if (!routes.size) throw new TypeError("At least one pull route required");
  let current;
  function close(s, error = new LocalDeviceError("closed")) {
    if (s.closing) return s.closing;
    s.closed = true;
    s.error ??= error;
    s.closePending = true;
    s.closing = Promise.resolve().then(async () => {
      if (s.connection) s.lastClose = await s.connection.close();
    }).finally(() => {
      s.closePending = false;
    });
    s.life.abort();
    return s.closing;
  }
  const fail = (s, error) => {
    void close(
      s,
      error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error")
    ).catch(() => {
    });
  };
  const check = (s) => {
    if (s.closed || s.connection?.closed)
      throw s.error ?? new LocalDeviceError("closed");
  };
  function wait(s, ms) {
    return new Promise((resolve, reject) => {
      const abort = () => {
        clearTimeout(timer);
        s.life.signal.removeEventListener("abort", abort);
        reject(s.error ?? new LocalDeviceError("aborted"));
      };
      const timer = setTimeout(() => {
        s.life.signal.removeEventListener("abort", abort);
        resolve();
      }, ms);
      s.life.signal.addEventListener("abort", abort, { once: true });
      if (s.life.signal.aborted) abort();
    });
  }
  async function* consume(metric, _request, context) {
    const s = current, route = routes.get(metric);
    if (!s || s.connection !== context.session || !route)
      throw new LocalDeviceError("closed");
    check(s);
    const readerKey = route.readerKey ?? "";
    if (s.readers.has(readerKey)) throw new LocalDeviceError("busy");
    if (context.signal.aborted) throw new LocalDeviceError("aborted");
    s.readers.add(readerKey);
    const abort = () => fail(s, new LocalDeviceError("aborted"));
    context.signal.addEventListener("abort", abort, { once: true });
    try {
      let pause = firstWait, skipped = 0;
      for (; ; ) {
        check(s);
        s.pulls++;
        const raw = await route.read(s.connection);
        check(s);
        if (raw === null) {
          s.emptyPulls++;
          await wait(s, pause);
          pause = Math.min(pause * 2, maxWait);
          continue;
        }
        pause = firstWait;
        const end = options.isDone?.(raw);
        if (end !== void 0 && typeof end !== "boolean") {
          void Promise.resolve(end).catch(() => {
          });
          throw new LocalDeviceError("invalid-output");
        }
        const done = end === true;
        const data = route.select(raw, s.connection);
        if (data && typeof data.then === "function")
          throw new LocalDeviceError("invalid-output");
        if (data === void 0) {
          s.ignored++;
          if (done) return;
          if (++skipped > maxSkip) throw new LocalDeviceError("capacity");
          continue;
        }
        skipped = 0;
        s.delivered++;
        yield healthReading(data, route.raw ? route.raw(raw) : raw);
        if (done) return;
      }
    } catch (error) {
      fail(s, error);
      throw error;
    } finally {
      context.signal.removeEventListener("abort", abort);
      s.readers.delete(readerKey);
    }
  }
  const streams = {}, readers = {};
  for (const metric of routes.keys()) {
    streams[metric] = (request, context) => consume(metric, request, context);
    readers[healthGetters[metric]] = async (request, context) => {
      const iterator = consume(metric, request, context);
      try {
        const first = await iterator.next();
        if (first.done) throw new LocalDeviceError("closed");
        return first.value;
      } finally {
        await iterator.return(void 0);
      }
    };
  }
  const api = Object.freeze({
    connection() {
      if (!current?.connection) throw new LocalDeviceError("closed");
      check(current);
      return current.connection;
    },
    stats: () => Object.freeze({
      pulls: current?.pulls ?? 0,
      emptyPulls: current?.emptyPulls ?? 0,
      ignored: current?.ignored ?? 0,
      delivered: current?.delivered ?? 0
    }),
    get lastCloseResult() {
      return current?.lastClose;
    }
  });
  return Object.freeze({
    id: options.id,
    transport: options.transport,
    ...readers,
    streams: Object.freeze(streams),
    api,
    async setup(input, context) {
      if (current && (current.opening || current.closePending || !current.closed))
        throw new LocalDeviceError("busy");
      const s = {
        closed: false,
        readers: /* @__PURE__ */ new Set(),
        opening: true,
        closePending: false,
        life: new AbortController(),
        pulls: 0,
        emptyPulls: 0,
        ignored: 0,
        delivered: 0
      };
      current = s;
      const abort = () => fail(s, new LocalDeviceError("aborted"));
      context.signal.addEventListener("abort", abort, { once: true });
      try {
        if (context.signal.aborted) throw new LocalDeviceError("aborted");
        const result = options.connect(input, s.life.signal);
        s.connection = result && typeof result.then === "function" ? await result : result;
        if (s.closed || context.signal.aborted) {
          s.lastClose = await s.connection.close();
          throw s.error ?? new LocalDeviceError("aborted");
        }
        s.life.signal.addEventListener(
          "abort",
          () => {
            void close(s).catch(() => {
            });
          },
          { once: true }
        );
        await s.connection.ready;
        check(s);
        await options.validate?.(s.connection, input);
        check(s);
        return healthReady(s.connection);
      } catch (error) {
        if (!s.connection && error && typeof error === "object") {
          const receipt = Object.getOwnPropertyDescriptor(error, "closeResult");
          if (receipt && "value" in receipt) s.lastClose = receipt.value;
        }
        await close(s).catch(() => {
        });
        throw error;
      } finally {
        s.opening = false;
        context.signal.removeEventListener("abort", abort);
      }
    },
    async disconnect(context) {
      if (current?.connection === context.session) await close(current);
    }
  });
}

// src/integrations/movisens/device.ts
var allowed = {
  heartRate: ["hrMean", "hrMeanBuffered"],
  hrv: ["rmssd", "rmssdBuffered", "hrvIsValid", "hrvIsValidBuffered"],
  eda: ["edaSclMean", "edaSclMeanBuffered", "edaLola"],
  temperature: [
    "skinTemperature",
    "skinTemperatureBuffered",
    "skinTemperature1sBuffered",
    "sensorTemperature",
    "sensorTemperatureBuffered"
  ],
  steps: ["steps", "stepsBuffered"],
  activity: [
    "bodyPosition",
    "bodyPositionBuffered",
    "inclination",
    "inclinationBuffered",
    "movementAcceleration",
    "movementAccelerationBuffered",
    "met",
    "metBuffered",
    "metLevel",
    "metLevelBuffered",
    "light",
    "lightBuffered",
    "lightRgb",
    "lightRgbBuffered"
  ],
  respiration: ["respiratoryMovement"],
  events: ["tapMarker"]
};
function movisensDevice(mapping, options) {
  if (!mapping || typeof mapping !== "object" || Array.isArray(mapping))
    throw new MovisensError("input");
  const entries = Object.entries(mapping).map(([metric, value]) => {
    if (!Object.hasOwn(allowed, metric)) throw new MovisensError("input");
    const keys = typeof value === "string" ? [value] : Array.isArray(value) ? [...value] : [];
    if (!keys.length || keys.some(
      (k) => !allowed[metric].includes(k)
    ) || new Set(keys).size !== keys.length)
      throw new MovisensError("input");
    for (const k of keys) movisensSpec(k, options.protocol);
    return [metric, new Set(keys)];
  });
  if (!entries.length) throw new MovisensError("input");
  const subscriptions = [
    ...new Set(entries.flatMap(([, s]) => [...s]))
  ].sort(), pinned = {
    ...options,
    source: createSource(options.source),
    subscriptions
  };
  const routes = Object.fromEntries(
    entries.map(([metric, selected]) => [
      metric,
      {
        read: (c) => c.next(),
        select: (r) => !selected.has(r.key) ? void 0 : metric === "events" ? { data: { events: [] }, raw: [r], done: false } : r.decoded
      }
    ])
  );
  return pullDevice({
    id: "movisens:ble-attributes",
    transport: options.source.transport,
    connect: (_input, signal) => createMovisens({ ...pinned, signal }),
    routes
  });
}
export {
  MovisensError,
  createMovisens,
  decodeMovisens,
  encodeMovisens,
  movisensCharacteristics,
  movisensDevice,
  movisensServices,
  openMovisens,
  requestMovisensDevice
};
