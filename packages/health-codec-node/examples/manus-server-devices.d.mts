import type {
  ManusProcessOptions,
  createManusProcessHost,
} from "health-codec-node/manus";
import type { ManusSelection, manusDevice } from "health-codec/local/manus";
import type { HealthServerFactory } from "health-codec-node/server";
export interface ManusServerConfiguration {
  /** Host-only executable,SDK endpoint,coordinates,stream list and finite output policy. Never forwarded from a remote request. */
  readonly host: ManusProcessOptions;
  /** Exact selected native glove identities. Remote start() cannot replace them. */
  readonly selection: ManusSelection;
  /** Omit to deny remote commands. This does not create an SDK haptics policy. */
  readonly commands?: readonly ("output" | "stop" | "outputStatus")[];
}
/** Supply this schema to connectHealthServer<ManusServerDefinitions> for concrete remote data/command hints. Native .api stays local. */
export type ManusServerDefinitions = {
  hands: ReturnType<
    typeof manusDevice<ReturnType<typeof createManusProcessHost>>
  >;
};
/** Inert host snapshot. Pass moduleUrl/resourceKeys to createHealthService or startHealthDemoWorker. Raw SDK access is endpoint-wide,so every session leases the whole pinned endpoint. */
export function manusServerModule(config: ManusServerConfiguration): {
  moduleUrl: URL;
  resourceKeys: { hands: string };
};
export const createDevices: HealthServerFactory;
