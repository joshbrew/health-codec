import {
  acceptTcpPort,
  adoptTcpPort,
  type TcpServer,
  type TcpSocket,
  type TcpBytePort,
} from "health-codec-node/ports";
import {
  sysmexCnDevice,
  connectSysmexCn,
  sysmexCnResults,
} from "health-codec/clinical/sysmex-cn";
import { createHealthApi } from "health-codec/api";
declare const server: TcpServer;
declare const native: TcpSocket & { readonly custom: () => number };
const port = adoptTcpPort(native, { readTimeoutMs: null });
const exact: number = port.api.socket().custom();
const c = await connectSysmexCn({
  model: "CN-6500",
  source: {
    targetUserId: "operator",
    connectionId: "selected-feed",
    deviceId: "configured-cn6500",
    transport: "tcp",
  },
  mode: "receiver",
  acceptFrame: async (frame) => {
    const bytes: Uint8Array = frame.raw;
    void bytes;
    return true;
  },
  openPort: () => port,
});
const exactNested: number = c.api.port().api.socket().custom();
const lab = createHealthApi({
  lab: sysmexCnDevice({
    model: "CN-6500",
    source: {
      targetUserId: "operator",
      connectionId: "feed",
      deviceId: "cn6500",
      transport: "tcp",
    },
    mode: "receiver",
    openPort: (signal) =>
      acceptTcpPort(server, { peerAddress: "127.0.0.1", signal }),
    acceptFrame: () => true,
  }),
}).device("lab");
const read = await lab.getEvents();
if (read.status === "ok") {
  const text: string | undefined = sysmexCnResults(read.data.events)[0].native
    .value.raw;
  const raw: Uint8Array = read.raw.rawMessage.raw;
  void [text, raw];
}
const remote: string | undefined = lab.api
  .connection()
  .api.port()
  .api.socket().remoteAddress;
const closed: boolean | undefined = lab.api.lastCloseResult?.portClosed;
void [exact, exactNested, remote, closed];
// @ts-expect-error Explicit peer selection is required.
acceptTcpPort(server, {});
// @ts-expect-error A native port cannot be passed where a socket is required.
adoptTcpPort({} as TcpBytePort);
