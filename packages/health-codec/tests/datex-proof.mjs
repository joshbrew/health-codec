import assert from "node:assert/strict";
import {
  decodeDatexRecord,
  createDatexFramer,
} from "health-codec/clinical/datex";
import { options, record, serial } from "./datex-fixture.mjs";
const raw = record(),
  f = createDatexFramer(options),
  frames = f.push(serial(raw));
f.finish();
assert.equal(frames.length, 1);
assert.deepEqual(frames[0].record.raw, raw);
assert.ok(
  decodeDatexRecord(raw, options).subrecords[0].samples instanceof Int16Array,
);
console.log(
  JSON.stringify({
    nativeRecord: true,
    serialFraming: true,
    ownedRaw: true,
    signedWords: true,
    physicalHardware: false,
  }),
);
