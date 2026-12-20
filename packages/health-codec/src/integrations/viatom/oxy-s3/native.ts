import { viatomGatt } from "../types.js";
import { createViatomAutomatic } from "../oxy-auto/native.js";
import type { ViatomS3Options, ViatomS3Connection } from "./types.js";
/** Independently audited model199 E8FB A5 selection;no discovery or fallback. */
export const viatomS3Gatt = viatomGatt.oxy2;
export const viatomS3Policy = Object.freeze({
  profile: "oxy-s3-sdk139-plaintext",
  model: "BBSM S3",
  sdkModelId: 199,
  family: "oxy-s3",
  gatt: viatomS3Gatt,
} as const);
/** Own selected S3 policy over the canonical automatic-feed engine. */
export function createViatomS3(input: ViatomS3Options): ViatomS3Connection {
  return createViatomAutomatic(input, viatomS3Policy);
}
