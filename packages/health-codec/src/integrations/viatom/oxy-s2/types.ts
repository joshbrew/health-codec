import type {
  ViatomAutomaticOptions,
  ViatomAutomaticConnection,
  ViatomAutomaticMetadata,
  ViatomAutomaticFrame,
  ViatomAutomaticInfo,
  ViatomAutomaticReading,
} from "../oxy-auto/types.js";
/** Own SDK65 policy;not an alias for BBSM S3/model199 or a claim every firmware accepts plaintext. */
export interface ViatomS2Options extends ViatomAutomaticOptions<
  "oxy-s2-sdk139-plaintext",
  "BBSM S2"
> {}
export interface ViatomS2Connection extends ViatomAutomaticConnection<
  "oxy-s2-sdk139-plaintext",
  "BBSM S2",
  65,
  "oxy-s2"
> {}
export interface ViatomS2Metadata extends ViatomAutomaticMetadata<
  "oxy-s2-sdk139-plaintext",
  "BBSM S2",
  65,
  "oxy-s2"
> {}
export interface ViatomS2Info extends ViatomAutomaticInfo<"oxy-s2"> {}
export interface ViatomS2Reading extends ViatomAutomaticReading<"oxy-s2"> {}
export type ViatomS2Frame = ViatomAutomaticFrame<"oxy-s2">;
