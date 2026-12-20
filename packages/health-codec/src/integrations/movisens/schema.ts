/** Public wire facts only. Independent codec; see docs/biofeedback/MOVISENS.md for pinned references, protocol differences and security boundary. */
export const movisensServices = {
  ambient: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9",
  eda: "eb08670d-f244-4511-b43e-04bba968b693",
  hrv: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd",
  marker: "32062bba-7843-4ad6-94ea-95c66909edcf",
  battery: "27b66685-62e5-4e76-8c02-d625600ed2c6",
  user: "17e28d0f-5f44-421f-97d5-667655e24460",
  activity: "0302c2b2-ce64-4542-b819-666d20d415bd",
  respiration: "da87d1a7-749c-4711-bd54-c625043ecd83",
  control: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
  skin: "247af432-444c-4211-8b9d-2c8512cfdf4a",
} as const;
export const movisensCharacteristics = {
  light: {
    uuid: "375bf82c-41e8-4ca1-9b95-f8634b1ba2f8",
    service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9",
    fields: [
      {
        name: "clear",
        wire: "u32",
        scale: 1,
        unit: "",
      },
      {
        name: "ir",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read", "notify"],
  },
  lightBuffered: {
    uuid: "7e5dd77b-67b7-42dd-be7a-822373391b2f",
    service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9",
    fields: [
      {
        name: "clear",
        wire: "u32",
        scale: 1,
        unit: "",
      },
      {
        name: "ir",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["indicate"],
    periodSeconds: 60,
  },
  lightWaiting: {
    uuid: "d166790b-9531-44fd-8314-14f303280de1",
    service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
  },
  lightRgb: {
    uuid: "db32d0ca-fda0-4298-9d2f-1b109eb95a2f",
    service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9",
    fields: [
      {
        name: "red",
        wire: "u32",
        scale: 1,
        unit: "",
      },
      {
        name: "green",
        wire: "u32",
        scale: 1,
        unit: "",
      },
      {
        name: "blue",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read", "notify"],
  },
  lightRgbBuffered: {
    uuid: "2c4abbf8-8da6-4e47-afcd-18034d67c5ee",
    service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9",
    fields: [
      {
        name: "red",
        wire: "u32",
        scale: 1,
        unit: "",
      },
      {
        name: "green",
        wire: "u32",
        scale: 1,
        unit: "",
      },
      {
        name: "blue",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["indicate"],
    periodSeconds: 60,
  },
  lightRgbWaiting: {
    uuid: "c758f5a6-516d-4125-b8de-ae3ebcabeabc",
    service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
  },
  sensorTemperature: {
    uuid: "2c007893-37a4-473d-8c07-09c41324eea5",
    service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9",
    fields: [
      {
        name: "temperature",
        wire: "u16",
        scale: 0.1,
        unit: "degC",
      },
    ],
    permissions: ["read", "notify"],
  },
  sensorTemperatureBuffered: {
    uuid: "869c06de-f52a-4a90-9a3a-ca5fd35d6707",
    service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9",
    fields: [
      {
        name: "temperature",
        wire: "u16",
        scale: 0.1,
        unit: "degC",
      },
    ],
    permissions: ["indicate"],
    periodSeconds: 60,
  },
  sensorTemperatureWaiting: {
    uuid: "433a8af8-9839-4057-94aa-ef02fa0af106",
    service: "d0f0f790-66c9-4e1f-bf48-1628a7ad89f9",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
  },
  edaSclMean: {
    uuid: "a884dc4b-62d6-44ee-bcbf-d0f725d95213",
    service: "eb08670d-f244-4511-b43e-04bba968b693",
    fields: [
      {
        name: "edaSclMean",
        wire: "u16",
        scale: 0.0030518509475997192,
        unit: "uS",
      },
    ],
    permissions: ["read", "notify"],
  },
  edaSclMeanBuffered: {
    uuid: "663af1bc-2fa0-43c0-b452-2b8c1efb7f9d",
    service: "eb08670d-f244-4511-b43e-04bba968b693",
    fields: [
      {
        name: "edaSclMean",
        wire: "u16",
        scale: 0.0030518509475997192,
        unit: "uS",
      },
    ],
    permissions: ["indicate"],
    periodSeconds: 60,
  },
  edaSclMeanWaiting: {
    uuid: "47755955-966e-4b75-b79b-ef5c839cb191",
    service: "eb08670d-f244-4511-b43e-04bba968b693",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
  },
  hrMean: {
    uuid: "3b999d71-751b-48fa-8817-b7131f47c2da",
    service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd",
    fields: [
      {
        name: "hrMean",
        wire: "i16",
        scale: 1,
        unit: "1/min",
      },
    ],
    permissions: ["read", "notify"],
  },
  hrMeanBuffered: {
    uuid: "1d9533d1-8c6e-4b6a-b242-d0713be204f0",
    service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd",
    fields: [
      {
        name: "hrMean",
        wire: "i16",
        scale: 1,
        unit: "1/min",
      },
    ],
    permissions: ["indicate"],
    periodSeconds: 60,
  },
  hrMeanWaiting: {
    uuid: "c806ec67-00be-490a-aa79-1011396f38e8",
    service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
  },
  hrvIsValid: {
    uuid: "5d9724de-501e-475f-b8e6-d0e77ea4d0c1",
    service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd",
    fields: [
      {
        name: "hrvIsValid",
        wire: "bool",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read", "notify"],
  },
  hrvIsValidBuffered: {
    uuid: "0524f2f1-d8da-4ef6-9e3b-43d6ed0ec518",
    service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd",
    fields: [
      {
        name: "hrvIsValid",
        wire: "bool",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["indicate"],
    periodSeconds: 60,
  },
  hrvIsValidWaiting: {
    uuid: "b2734e22-5c9e-476c-a317-d3fb706df00c",
    service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
  },
  rmssd: {
    uuid: "f89edec1-9fea-e145-f614-8ff69aa7da66",
    service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd",
    fields: [
      {
        name: "rmssd",
        wire: "i16",
        scale: 1,
        unit: "ms",
      },
    ],
    permissions: ["read", "notify"],
  },
  rmssdBuffered: {
    uuid: "1bc36d57-595b-499e-8f2a-fa2275bcabc3",
    service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd",
    fields: [
      {
        name: "rmssd",
        wire: "i16",
        scale: 1,
        unit: "ms",
      },
    ],
    permissions: ["indicate"],
    periodSeconds: 60,
  },
  rmssdWaiting: {
    uuid: "f89edec0-b569-ee0d-9589-e4abd1f42693",
    service: "0bd51666-e7cb-469b-8e4d-2742f1ba77cd",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
  },
  charging: {
    uuid: "d34f2d52-5fcd-491c-b782-6b84e439687e",
    service: "27b66685-62e5-4e76-8c02-d625600ed2c6",
    fields: [
      {
        name: "charging",
        wire: "bool",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read", "notify"],
  },
  chargingBuffered: {
    uuid: "601d030e-b067-4f80-9a36-09aa9fb21670",
    service: "27b66685-62e5-4e76-8c02-d625600ed2c6",
    fields: [
      {
        name: "charging",
        wire: "bool",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["indicate"],
    periodSeconds: 60,
  },
  chargingWaiting: {
    uuid: "c1432e2e-aa2e-456b-9c4f-c16ddc449371",
    service: "27b66685-62e5-4e76-8c02-d625600ed2c6",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
  },
  batteryLevelBuffered: {
    uuid: "c7538ae7-b2ec-4905-8ebc-4a0581df4335",
    service: "27b66685-62e5-4e76-8c02-d625600ed2c6",
    fields: [
      {
        name: "level",
        wire: "u8",
        scale: 1,
        unit: "%",
      },
    ],
    permissions: ["indicate"],
    periodSeconds: 60,
  },
  batteryLevelWaiting: {
    uuid: "f84adb7d-a503-44d4-88ba-8583b981b5b2",
    service: "27b66685-62e5-4e76-8c02-d625600ed2c6",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
  },
  batteryVoltage: {
    uuid: "a66a585f-1cb5-4522-86c0-3e7334a75709",
    service: null,
    fields: [
      {
        name: "voltage",
        wire: "u16",
        scale: 1,
        unit: "mV",
      },
    ],
    permissions: ["read", "notify"],
    sdk5Only: true,
  },
  batteryVoltageBuffered: {
    uuid: "ec82cbdb-4375-4da3-9e90-c6362e4f86fd",
    service: null,
    fields: [
      {
        name: "voltage",
        wire: "u16",
        scale: 1,
        unit: "mV",
      },
    ],
    permissions: ["indicate"],
    periodSeconds: 60,
    sdk5Only: true,
  },
  batteryVoltageWaiting: {
    uuid: "b6db466f-e17d-4d0b-ab3e-728aaf23fc87",
    service: null,
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
    sdk5Only: true,
  },
  bodyPosition: {
    uuid: "2abf95be-7496-4e72-b880-f9f00aad553b",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "bodyPosition",
        wire: "u8",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read", "notify"],
  },
  bodyPositionBuffered: {
    uuid: "fda6f11e-a1d0-41da-b611-5ab3ec34f6ca",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "bodyPosition",
        wire: "u8",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["indicate"],
    periodSeconds: 60,
  },
  bodyPositionWaiting: {
    uuid: "8fbffb12-23ed-498b-b19c-9c9a67f14b75",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
  },
  inclination: {
    uuid: "e165b5d0-d83f-4a5c-86a6-306ca1ddf0ef",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "x",
        wire: "u8",
        scale: 1,
        unit: "degree",
      },
      {
        name: "y",
        wire: "u8",
        scale: 1,
        unit: "degree",
      },
      {
        name: "z",
        wire: "u8",
        scale: 1,
        unit: "degree",
      },
    ],
    permissions: ["read", "notify"],
  },
  inclinationBuffered: {
    uuid: "f89edebf-9b5b-486d-054f-b3ce3e226d49",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "x",
        wire: "u8",
        scale: 1,
        unit: "degree",
      },
      {
        name: "y",
        wire: "u8",
        scale: 1,
        unit: "degree",
      },
      {
        name: "z",
        wire: "u8",
        scale: 1,
        unit: "degree",
      },
    ],
    permissions: ["indicate"],
    periodSeconds: 60,
  },
  inclinationWaiting: {
    uuid: "f89edeb8-dda5-770a-e42d-005ed49f5e29",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
  },
  met: {
    uuid: "088133e4-bf36-4c10-943a-17e07734d4ba",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "met",
        wire: "u16",
        scale: 0.00390625,
        unit: "",
      },
    ],
    permissions: ["read", "notify"],
  },
  metBuffered: {
    uuid: "82e947c3-48a2-4106-8536-b3bdc6b10453",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "met",
        wire: "u16",
        scale: 0.00390625,
        unit: "",
      },
    ],
    permissions: ["indicate"],
    periodSeconds: 60,
  },
  metWaiting: {
    uuid: "e19aa0f5-da3d-4dbf-a4a2-6e8ad6c4d0ce",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
  },
  metLevel: {
    uuid: "114dc370-a5d0-4d86-a701-030282a0a271",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "sedentary",
        wire: "u8",
        scale: 1,
        unit: "s",
      },
      {
        name: "light",
        wire: "u8",
        scale: 1,
        unit: "s",
      },
      {
        name: "moderate",
        wire: "u8",
        scale: 1,
        unit: "s",
      },
      {
        name: "vigorous",
        wire: "u8",
        scale: 1,
        unit: "s",
      },
    ],
    permissions: ["read", "notify"],
  },
  metLevelBuffered: {
    uuid: "7ba991c9-dfa6-4776-9002-6c9696f90e14",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "sedentary",
        wire: "u8",
        scale: 1,
        unit: "s",
      },
      {
        name: "light",
        wire: "u8",
        scale: 1,
        unit: "s",
      },
      {
        name: "moderate",
        wire: "u8",
        scale: 1,
        unit: "s",
      },
      {
        name: "vigorous",
        wire: "u8",
        scale: 1,
        unit: "s",
      },
    ],
    permissions: ["indicate"],
    periodSeconds: 60,
  },
  metLevelWaiting: {
    uuid: "547729db-1f9b-422f-a581-ea377ffcadf9",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
  },
  movementAcceleration: {
    uuid: "d48d48e3-318f-4a11-8dd2-cb4a9051534f",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "movementAcceleration",
        wire: "i16",
        scale: 0.00390625,
        unit: "g",
      },
    ],
    permissions: ["read", "notify"],
  },
  movementAccelerationBuffered: {
    uuid: "9e2da811-041a-43ce-b703-013277f19ae6",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "movementAcceleration",
        wire: "i16",
        scale: 0.00390625,
        unit: "g",
      },
    ],
    permissions: ["indicate"],
    periodSeconds: 60,
  },
  movementAccelerationWaiting: {
    uuid: "20b6f034-50e5-4fad-92c8-fa20ee4203c6",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
  },
  steps: {
    uuid: "8ba3207b-6a87-424d-bde0-4f665f500f04",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "steps",
        wire: "u16",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read", "notify"],
  },
  stepsBuffered: {
    uuid: "58c6374e-9927-414a-b90e-475014af65ba",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "steps",
        wire: "u16",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["indicate"],
    periodSeconds: 60,
  },
  stepsWaiting: {
    uuid: "9b72b459-d1e5-48fe-9c91-2fb168261b21",
    service: "0302c2b2-ce64-4542-b819-666d20d415bd",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
  },
  skinTemperature: {
    uuid: "f89edec6-a336-5262-448d-400ca97a1c57",
    service: "247af432-444c-4211-8b9d-2c8512cfdf4a",
    fields: [
      {
        name: "temperature",
        wire: "i16",
        scale: 0.01,
        unit: "degC",
      },
    ],
    permissions: ["read", "notify"],
  },
  skinTemperatureBuffered: {
    uuid: "78663ddf-83c3-4665-9d04-003c990acf78",
    service: "247af432-444c-4211-8b9d-2c8512cfdf4a",
    fields: [
      {
        name: "temperature",
        wire: "i16",
        scale: 0.01,
        unit: "degC",
      },
    ],
    permissions: ["indicate"],
    periodSeconds: 60,
  },
  skinTemperatureWaiting: {
    uuid: "f89edeb7-0d8c-b529-baef-2f9ab82f6cc6",
    service: "247af432-444c-4211-8b9d-2c8512cfdf4a",
    fields: [
      {
        name: "samplesWaiting",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
  },
  skinTemperature1sBuffered: {
    uuid: "99ebde23-1b3e-4084-85c2-18bca6eb5a1a",
    service: "247af432-444c-4211-8b9d-2c8512cfdf4a",
    fields: [
      {
        name: "temperature",
        wire: "i16",
        scale: 0.01,
        unit: "degC",
      },
    ],
    permissions: ["indicate"],
    periodSeconds: 1,
  },
  tapMarker: {
    uuid: "207b171c-d7a5-48ef-8e60-6ccb5f0993f4",
    service: "32062bba-7843-4ad6-94ea-95c66909edcf",
    fields: [
      {
        name: "tapMarker",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read", "notify"],
  },
  ageFloat: {
    uuid: "7562060b-4aff-4422-aec7-77770d2a0530",
    service: "17e28d0f-5f44-421f-97d5-667655e24460",
    fields: [
      {
        name: "age",
        wire: "f32",
        scale: 1,
        unit: "a",
      },
    ],
    permissions: ["read", "write"],
  },
  sensorLocation: {
    uuid: "1ffb6b9d-52a7-4de2-a3bb-58ee97facd59",
    service: "17e28d0f-5f44-421f-97d5-667655e24460",
    fields: [
      {
        name: "sensorLocation",
        wire: "u8",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read", "write"],
  },
  activatedBufferedCharacteristics: {
    uuid: "f1cc0780-95e8-4a93-a1d1-6cfac6641b24",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "bytes",
        wire: "bytes",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
  },
  commandResult: {
    uuid: "3cd05e3a-4e2c-4d6c-bee8-f02ffdbc32ea",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "error",
        wire: "u8",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read", "notify"],
  },
  currentTime: {
    uuid: "f89edec4-d590-764d-530f-8fff5c181606",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "currentTime",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read", "write"],
  },
  currentTimeMs: {
    uuid: "8f717cee-030c-4628-9d76-4e3fd9d74fb6",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "time",
        wire: "i64",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read", "write"],
  },
  customData: {
    uuid: "0086b101-7f7d-4249-bfae-1999065a68c2",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "bytes",
        wire: "bytes",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read", "write"],
  },
  dataAvailable: {
    uuid: "10847e7a-d43f-4b9e-b2f2-3e8546215c3c",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "dataAvailable",
        wire: "bool",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read", "notify"],
  },
  deleteData: {
    uuid: "f89edec2-9fc2-c29e-ff29-da323b327e44",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "deleteData",
        wire: "bool",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["write"],
  },
  measurementEnabled: {
    uuid: "f89edec7-f7e0-94f2-747d-ee7acaa6d412",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "measurementEnabled",
        wire: "bool",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read", "write", "notify"],
    docsOnly: true,
  },
  measurementStartTime: {
    uuid: "2d81487d-08f7-47e1-a060-0659d9b4b766",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "time",
        wire: "i64",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
  },
  measurementStatus: {
    uuid: "66f1e70e-54ab-489c-8f5d-0008b67553c7",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "status",
        wire: "u8",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read", "notify"],
  },
  saveEnergy: {
    uuid: "f89edebf-9b5b-486d-054f-b3ce3e226d42",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "saveEnergy",
        wire: "bool",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["write"],
  },
  sendBufferedData: {
    uuid: "8b7446a0-372a-4841-aa5e-3b97d30a45b3",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "sendBufferedData",
        wire: "bool",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["write"],
  },
  startMeasurement: {
    uuid: "5936ef92-62e4-4759-9041-d3461130a4b5",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "duration",
        wire: "u32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["write"],
  },
  status: {
    uuid: "f89edec9-b0e0-d44f-45e8-d125177194d5",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "status",
        wire: "u8",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
  },
  storageLevel: {
    uuid: "8be8b5f3-03fe-4598-96b8-994e41f33979",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "level",
        wire: "u8",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read", "notify"],
  },
  timeZoneId: {
    uuid: "8c3adbfa-9218-419e-b809-6de9918ba8d5",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "bytes",
        wire: "bytes",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
  },
  timeZoneOffset: {
    uuid: "b9b5bd3a-475c-43a6-b25e-bc706eb016ca",
    service: "f89edeb6-e4e8-928b-4cfa-ebc07fce1768",
    fields: [
      {
        name: "zoneOffset",
        wire: "i32",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read", "write"],
  },
  stopMeasurement: {
    uuid: "8d9fb9cb-861c-4328-b42d-075efe8fa19f",
    service: null,
    fields: [
      {
        name: "stop",
        wire: "u8",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["write"],
    sdk5Only: true,
  },
  evaluationExpireTime: {
    uuid: "8738ddd8-7937-43a0-848a-3a91b264e3b5",
    service: null,
    fields: [
      {
        name: "time",
        wire: "i64",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
    sdk5Only: true,
  },
  securityCapabilities: {
    uuid: "266a3428-b284-4780-aafa-255c4233867a",
    service: null,
    fields: [
      {
        name: "version",
        wire: "i8",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
    sdk5Only: true,
  },
  encryptionEnabled: {
    uuid: "4d2ac3ec-5ae7-4d15-8f7c-3c1bd052c7a1",
    service: null,
    fields: [
      {
        name: "value",
        wire: "bool",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
    sdk5Only: true,
  },
  sensorSealed: {
    uuid: "d18cbddc-270c-4e6c-a53f-528636034187",
    service: null,
    fields: [
      {
        name: "value",
        wire: "bool",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read"],
    sdk5Only: true,
  },
  edaLola: {
    uuid: "ae8cfefd-2b6f-417d-999f-b315f3b1e15c",
    service: null,
    fields: [
      {
        name: "values0",
        wire: "i16",
        scale: 1,
        unit: "",
      },
      {
        name: "values1",
        wire: "i16",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read", "notify"],
    sdk5Only: true,
  },
  respiratoryMovement: {
    uuid: "aaabeb9a-abed-4a17-a764-0aaf0ac808fe",
    service: "da87d1a7-749c-4711-bd54-c625043ecd83",
    fields: [
      {
        name: "values0",
        wire: "i16",
        scale: 1,
        unit: "",
      },
      {
        name: "values1",
        wire: "i16",
        scale: 1,
        unit: "",
      },
      {
        name: "values2",
        wire: "i16",
        scale: 1,
        unit: "",
      },
      {
        name: "values3",
        wire: "i16",
        scale: 1,
        unit: "",
      },
    ],
    permissions: ["read", "notify"],
    sdk5Only: true,
  },
} as const;
