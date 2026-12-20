import {
  decodeCephasonicsChcap12,
  type CephasonicsChcap12Frame,
} from "health-codec/local/cephasonics";
declare const bytes: Uint8Array;
const r: CephasonicsChcap12Frame = decodeCephasonicsChcap12(bytes, {
  beams: 3,
  samples: 10,
  output: new Int16Array(3 * 64 * 10),
});
const shape: readonly [number, 64, number] = r.shape;
const encoding: "native-adc-counts" = r.unit;
const raw: Uint8Array = r.raw;
void [shape, encoding, raw];
// @ts-expect-error A single-payload decoder cannot invent a native source timestamp.
r.timestamp;
// @ts-expect-error There is no guessed CuSDK/US-Server connection method.
r.connect();
decodeCephasonicsChcap12(bytes, {
  beams: 1,
  samples: 1,
  // @ts-expect-error Only signed16 decoded output holds sign-extended12-bit values.
  output: new Uint16Array(64),
});
