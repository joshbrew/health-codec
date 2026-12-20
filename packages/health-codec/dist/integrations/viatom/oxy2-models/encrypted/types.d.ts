import type { ViatomAutomaticOptions, ViatomAutomaticConnection, ViatomAutomaticMetadata } from "../../oxy-auto/types.js";
import type { ViatomCipherFactory, ViatomOxy2NativeAccess } from "../../types.js";
import type { ViatomOxy2Model } from "../types.js";
import type { viatomOxy2ModelProfiles } from "../profiles.js";
/** Exact caller-declared encrypted payload commands;mask ACK16 defaults opaque/plaintext,never inferred from alignment. */
export type ViatomOxy2AutomaticEncryptedCommand = 16 | 17 | 18 | 19 | 20 | 225;
export interface ViatomOxy2AutomaticAuthentication {
    /** Explicit established token encoding. Native branch/firmware/serial pins come from the one expectedInfoPayload snapshot. */
    readonly authEncoding: "sdk-bit-shifts" | "desktop-u32le";
    readonly transport: ViatomOxy2NativeAccess["transport"];
    /** Own provider lease;temporary key input is erased after the factory settles. No backend is loaded unless selected. */
    readonly createCipher: ViatomCipherFactory;
    /** Key-reply command deadline,default1000ms,max10000ms;no-reply is a failure. */
    readonly authTimeoutMs?: number;
    readonly unixSeconds?: number;
    readonly serialPrefix?: string;
    /** Unique declared subset;default E1 and17..20. Empty payloads are preserved and data parsers enforce their own shape. */
    readonly encryptedReplyCommands?: readonly ViatomOxy2AutomaticEncryptedCommand[];
}
/** Explicit versioned XOR key-reply/AES128-ECB-PKCS7 streaming contract,not automatic encrypted firmware/model detection. */
export interface ViatomOxy2EncryptedAutomaticOptions<M extends ViatomOxy2Model = ViatomOxy2Model> extends ViatomAutomaticOptions<"oxy2-automatic-sdk139-key-reply", M> {
    readonly authentication: ViatomOxy2AutomaticAuthentication;
    /** Pending cipher input admission includes the in-flight frame. Default32,max4096;overflow closes without eviction. */
    readonly maxPendingCipherFrames?: number;
    /** Independent raw cipher input budget,default1MiB,max64MiB;decoded FIFO keeps its own existing budget. */
    readonly maxPendingCipherBytes?: number;
}
export interface ViatomOxy2AutomaticSecurity {
    readonly mode: "key-reply";
    readonly auth: "key-reply-observed";
    readonly cipher: "aes-128-ecb-pkcs7";
    readonly authEncoding: "sdk-bit-shifts" | "desktop-u32le";
    readonly encryptedReplyCommands: readonly ViatomOxy2AutomaticEncryptedCommand[];
    readonly transport: {
        readonly kind: "ble";
        readonly deviceId: string;
        readonly attMtu: number;
        readonly notificationMode: "notification";
    };
    readonly completedTimeMs: number;
}
export interface ViatomOxy2EncryptedAutomaticMetadata<M extends ViatomOxy2Model = ViatomOxy2Model> extends ViatomAutomaticMetadata<"oxy2-automatic-sdk139-key-reply", M, (typeof viatomOxy2ModelProfiles)[M]["sdkModelId"], "oxy2"> {
    readonly security: ViatomOxy2AutomaticSecurity;
}
type Native<M extends ViatomOxy2Model> = ViatomAutomaticConnection<"oxy2-automatic-sdk139-key-reply", M, (typeof viatomOxy2ModelProfiles)[M]["sdkModelId"], "oxy2">;
/** Same automatic read/mask/INFO workflow;frames retain native ciphertext plus explicit decodedPayload for selected commands. */
export interface ViatomOxy2EncryptedAutomaticConnection<M extends ViatomOxy2Model = ViatomOxy2Model> extends Omit<Native<M>, "metadata" | "close" | "stats"> {
    metadata(): ViatomOxy2EncryptedAutomaticMetadata<M>;
    stats(): ReturnType<Native<M>["stats"]> & {
        readonly pendingTransformFrames: number;
        readonly pendingTransformBytes: number;
    };
    /** null=no provider factory attempted;false=factory/cleanup not fully acknowledged. Forced receipts retain uncertainty;no physical sensor-stop claim. */
    close(): Promise<Awaited<ReturnType<Native<M>["close"]>> & {
        readonly cipherClosed: boolean | null;
    }>;
}
export {};
