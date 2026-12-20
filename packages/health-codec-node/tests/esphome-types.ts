import { connectEsphomeNative } from "health-codec-node/esphome";
import type {
  EsphomeNativeOptions,
  EsphomeClientMessageName,
} from "health-codec-node/esphome";
const options: EsphomeNativeOptions = {
  host: "127.0.0.1",
  targetUserId: "participant",
  connectionId: "native",
  encryption: { mode: "noise", psk: "host-supplied-secret" },
};
async function hints() {
  const c = await connectEsphomeNative(options);
  await c.send("SubscribeStatesRequest", {});
  await c.send("BluetoothGATTReadRequest", {
    address: 18446744073709551615n,
    handle: 1,
  });
  const expected: EsphomeClientMessageName = "SubscribeLogsRequest";
  void expected;
  // @ts-expect-error Server-only measurements are not client commands.
  await c.send("SensorStateResponse", { state: 1 });
  // @ts-expect-error Removed password login is not a current session workflow.
  await c.send("AuthenticationRequest", { password: "not supported" });
  // @ts-expect-error Native uint64 values require bigint.
  await c.send("BluetoothGATTReadRequest", { address: 123 });
  for await (const r of c.messages) {
    if (r.event.kind === "message" && r.event.name === "SensorStateResponse") {
      const state: number | undefined = r.event.message.data.state;
      const wire: Uint8Array = r.wireBytes;
      const source: string = r.source.connectionId;
      void [state, wire, source];
      break;
    }
  }
  const version: number | undefined =
      c.peer.hello.event.message.data.api_version_minor,
    model: string | undefined = c.peer.deviceInfo.event.message.data.model;
  void [version, model];
  const receipt = await c.close();
  const forced: boolean = receipt.forced;
  void forced;
}
void hints;
const insecure: EsphomeNativeOptions = {
  ...options,
  // @ts-expect-error Plaintext must be explicitly chosen and enabled for a local route.
  encryption: { mode: "plaintext" },
};
void insecure;
