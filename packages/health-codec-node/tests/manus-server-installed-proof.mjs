import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { manusServerModule } from "./manus-server-devices.mjs";
import { sdk } from "./flow.mjs";
export async function runServerProof(executable) {
  const selected = manusServerModule({
      host: { executable, args: ["--gateway"], sdk },
      selection: { gloves: [{ id: 42, familyType: 9, side: 1 }] },
      commands: ["output", "stop"],
    }),
    moduleUrl = new URL("./manus-admission-fixture.mjs", import.meta.url);
  moduleUrl.searchParams.set("source", String(selected.moduleUrl));
  const server = await startHealthDemoWorker({
      ...selected,
      moduleUrl,
      ownerId: "owner",
      deviceIds: ["hands"],
      sockets: false,
      cleanupTimeoutMs: 7000,
    }),
    pending = [];
  let client;
  const check = (v, m) => {
    if (!v) throw Error(m);
  };
  try {
    client = await connectHealthServer(server.url, { token: server.token });
    const hands = await client.start("hands");
    await hands.getActivity();
    check(
      (
        await hands.command("output", {
          gloveId: 42,
          holdMs: 1000,
          powers: [0.1, 0, 0, 0, 0],
        })
      ).data.accepted,
      "output",
    );
    pending.push(hands.getActivity().catch((e) => e));
    for (let i = 0; i < 3; i++)
      pending.push(hands.getProfile({ stall: true }).catch((e) => e));
    let full = false;
    for (let i = 0; i < 200; i++) {
      if ((await server.stats()).pending === 4) {
        full = true;
        break;
      }
      await new Promise((r) => setTimeout(r, 5));
    }
    check(full, "saturated remote reads");
    check(
      (await hands.command("stop", { gloveId: 42 })).data.outcome ===
        "sdk-zero-dispatched",
      "reserved remote stop",
    );
    await client.close();
    check(!(await server.close()).forced, "confirmed cleanup");
    await Promise.all(pending);
    return {
      offlineHttp: true,
      remoteReservedStop: true,
      terminalCleanup: true,
      simulatedSdkOnly: true,
    };
  } finally {
    await client?.close().catch(() => {});
    await server.close();
    await Promise.all(pending);
  }
}
