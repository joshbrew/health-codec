// src/integrations/viatom/types.ts
var viatomHid = Object.freeze({
  vendorId: 6421,
  productId: 62268,
  reportId: 0,
  reportBytes: 64,
  payloadBytes: 63
});
var ViatomError = class extends Error {
  constructor(code, nativeStatus) {
    super(`Viatom ${code}`);
    this.code = code;
    this.nativeStatus = nativeStatus;
    this.name = "ViatomError";
  }
  code;
  nativeStatus;
};
var viatomGatt = Object.freeze({
  oxy: Object.freeze({
    service: "14839ac4-7d7e-415c-9a42-167340cf2339",
    command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3",
    response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57",
    maxWriteBytes: 20,
    maxNotifyBytes: 65536
  }),
  oxy2: Object.freeze({
    service: "e8fb0001-a14b-98f9-831b-4e2941d01248",
    command: "e8fb0002-a14b-98f9-831b-4e2941d01248",
    response: "e8fb0003-a14b-98f9-831b-4e2941d01248",
    maxWriteBytes: 20,
    maxNotifyBytes: 65536
  })
});
export {
  ViatomError,
  viatomGatt,
  viatomHid
};
