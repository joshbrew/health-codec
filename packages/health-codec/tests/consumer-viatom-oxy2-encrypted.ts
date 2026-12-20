import { createHealthApi } from "../dist/api/index.js";
import {
  createViatomOxy2EncryptedAutomatic,
  viatomOxy2EncryptedAutomaticDevice,
  type ViatomOxy2EncryptedAutomaticOptions,
} from "../dist/local/viatom/oxy2-models.js";
declare const options: ViatomOxy2EncryptedAutomaticOptions<"O2Ring S">;
const d = createHealthApi({
  ring: viatomOxy2EncryptedAutomaticDevice(
    { ppg: "raw-optical", sleep: true, accelerometer: true, profile: true },
    options,
  ),
}).device("ring");
await d.start({});
const c = d.api.connection(),
  m = c.metadata();
const id: 124 = m.sdkModelId,
  model: "O2Ring S" = m.model,
  profile: "oxy2-automatic-sdk139-key-reply" = m.profile,
  cipher: "aes-128-ecb-pkcs7" = m.security.cipher;
void [id, model, profile, cipher];
const p = await d.getProfile();
if (p.status === "ok") {
  const auth: "key-reply-observed" = p.data.profile.security.auth;
  void auth;
}
const r = await c.read();
if (r) {
  const decoded: Uint8Array | undefined = r.frame.decodedPayload,
    wire: Uint8Array = r.frame.payload;
  void [decoded, wire];
  if (r.data.kind === "ppg") {
    const ir: Uint32Array = r.data.infrared;
    void ir;
  }
}
const counts: number = c.stats().pendingTransformFrames;
void counts;
const receipt = await c.close(),
  cleanup: boolean | null = receipt.cipherClosed;
void cleanup;
createViatomOxy2EncryptedAutomatic({ ...options, model: "SHQO2Pro" });
createViatomOxy2EncryptedAutomatic({
  ...options,
  // @ts-expect-error No automatic no-reply/plaintext fallback profile.
  profile: "oxy2-automatic-sdk139-plaintext",
});
createViatomOxy2EncryptedAutomatic({
  ...options,
  // @ts-expect-error Explicit authentication provider/transport required.
  authentication: undefined,
});
// @ts-expect-error Not selected by this common definition.
d.getHeartRate();
// @ts-expect-error Files belong to the separate native demand workflow.
c.listFiles();
// @ts-expect-error No implicit demand raw getter on queued streaming connections.
c.getRawPpg();
