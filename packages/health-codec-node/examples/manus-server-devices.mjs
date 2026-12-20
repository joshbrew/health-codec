import { isIP } from "node:net";
import { createManusProcessHost } from "health-codec-node/manus";
import { manusDevice } from "health-codec/local/manus";
import { exposeHealthDevice } from "health-codec-node/server";
import { encodeHealthWire, decodeHealthWire } from "health-codec/rpc/wire";

/** Trusted host configuration only. No executable,SDK endpoint,selection or output policy comes from a remote request. */
export function manusServerModule(config) {
  if (
    !config ||
    Object.keys(config).some(
      (k) => !["host", "selection", "commands"].includes(k),
    ) ||
    !config.host
  )
    throw Error("Expected host-owned MANUS configuration");
  const snapshot = decodeHealthWire(
    encodeHealthWire(config, { maxBytes: 65536 }),
  );
  const commands = snapshot.commands ?? [];
  if (
    !Array.isArray(commands) ||
    new Set(commands).size !== commands.length ||
    commands.some((n) => !["output", "stop", "outputStatus"].includes(n))
  )
    throw Error("Invalid MANUS command allowlist");
  const host = createManusProcessHost(snapshot.host);
  manusDevice({
    host,
    expectedSdkVersion: snapshot.host.sdk.expectedSdkVersion,
  });
  const selection = snapshot.selection;
  if (
    !selection ||
    Object.keys(selection).some((k) => k !== "gloves") ||
    !Array.isArray(selection.gloves) ||
    !selection.gloves.length ||
    selection.gloves.length > 32 ||
    new Set(selection.gloves.map((g) => g?.id)).size !==
      selection.gloves.length ||
    selection.gloves.some(
      (g) =>
        !g ||
        Object.keys(g).some((k) => !["id", "familyType", "side"].includes(k)) ||
        !Number.isInteger(g.id) ||
        g.id < 1 ||
        g.id > 4294967295 ||
        !Number.isInteger(g.familyType) ||
        g.familyType < 0 ||
        g.familyType > 255 ||
        ![1, 2].includes(g.side),
    )
  )
    throw Error("Invalid MANUS selection");
  const sdk = snapshot.host.sdk;
  if (sdk.mode === "remote" && (!sdk.host || isIP(sdk.host.ipAddress) !== 4))
    throw Error("Pin the SDK IPv4 endpoint");
  const moduleUrl = new URL(import.meta.url);
  moduleUrl.searchParams.set(
    "config",
    new TextDecoder().decode(
      encodeHealthWire({ ...snapshot, commands }, { maxBytes: 65536 }),
    ),
  );
  return {
    moduleUrl,
    resourceKeys: {
      hands:
        sdk.mode === "remote"
          ? `manus:remote:${sdk.host.ipAddress}`
          : "manus:integrated",
    },
  };
}

/** One private acquisition worker per authorized session;the service broker owns endpoint exclusion. */
export function createDevices() {
  const text = new URL(import.meta.url).searchParams.get("config");
  if (!text) throw Error("Use manusServerModule to pin host configuration");
  const config = decodeHealthWire(text, { maxBytes: 65536 }),
    host = createManusProcessHost(config.host),
    device = manusDevice({
      host,
      expectedSdkVersion: config.host.sdk.expectedSdkVersion,
    });
  const supervised = {
    ...device,
    async disconnect(context) {
      await device.disconnect(context);
      const receipt = device.api.lastCloseResult;
      if (receipt?.status !== "reported" || receipt.native.forced)
        throw Object.assign(Error("MANUS cleanup unconfirmed"), {
          code: "source",
        });
    },
  };
  return {
    hands: exposeHealthDevice(supervised, config.selection, {
      commands: config.commands,
    }),
  };
}
