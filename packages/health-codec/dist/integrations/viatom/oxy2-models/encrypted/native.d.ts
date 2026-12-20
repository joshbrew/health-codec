import { viatomOxy2ModelProfiles } from "../profiles.js";
import type { ViatomAutomaticPolicy } from "../../oxy-auto/types.js";
import type { ViatomOxy2Model } from "../types.js";
import type { ViatomOxy2EncryptedAutomaticOptions, ViatomOxy2EncryptedAutomaticConnection } from "./types.js";
export declare function oxy2EncryptedPolicy<M extends ViatomOxy2Model>(input: ViatomOxy2EncryptedAutomaticOptions<M>): ViatomAutomaticPolicy<"oxy2-automatic-sdk139-key-reply", M, (typeof viatomOxy2ModelProfiles)[M]["sdkModelId"], "oxy2">;
export declare function snapshotOxy2Encrypted<M extends ViatomOxy2Model>(input: ViatomOxy2EncryptedAutomaticOptions<M>): ViatomOxy2EncryptedAutomaticOptions<M>;
/**
 * Open an explicitly pinned OxyII key-reply streaming session. Startup validates plaintext INFO,host transport,FF key reply and encrypted INFO before any requested mask.
 * Async providers run through one ordered bounded stage;ciphertext/frame clocks and decodedPayload both survive.
 * Always await ready and close in finally. No no-reply fallback,key/firmware guessing,clock/config/file or backend installation.
 */
export declare function createViatomOxy2EncryptedAutomatic<const M extends ViatomOxy2Model>(input: ViatomOxy2EncryptedAutomaticOptions<M>): ViatomOxy2EncryptedAutomaticConnection<M>;
