import { moticonEndpointDeviceNode } from "health-codec-node/moticon/endpoint";
import { phone, frame, destroy } from "./moticon-endpoint-fixture.mjs";
/** Test-only synthetic phone. All native ingress/framing/common/worker/wire paths are production. */
export function createDevices(context) {
  const base = moticonEndpointDeviceNode(
    { activity: true, profile: true },
    {
      profile: "opengo-guide-3.4-u16be",
      source: context.source("insole", "tcp"),
      tcp: {
        localAddress: "127.0.0.1",
        localPort: Number(
          new URL(import.meta.url).searchParams.get("port") ?? 0,
        ),
        remote: { address: "127.0.0.1" },
      },
      timeoutMs: 2000,
    },
  );
  let sender;
  return {
    insole: {
      setup: {},
      device: {
        ...base,
        async setup(input, ctx) {
          const result = await base.setup(input, ctx);
          sender = await phone(result.session.tcp().address().port);
          sender.write(
            Buffer.concat([frame([8, 1]), frame(), frame([255, 128, 0, 7])]),
          );
          return result;
        },
        async disconnect(ctx) {
          try {
            return await base.disconnect(ctx);
          } finally {
            await destroy(sender);
          }
        },
      },
    },
  };
}
