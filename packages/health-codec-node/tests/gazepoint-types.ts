import { openTcpPort } from "health-codec-node/ports";
import {
  gazepointDevice,
  connectGazepoint,
  type GazepointPort,
} from "health-codec/local/gazepoint";
const source = {
  targetUserId: "u",
  connectionId: "c",
  deviceId: "gp3",
  transport: "tcp",
};
const port: GazepointPort = await openTcpPort({
  host: "127.0.0.1",
  port: 4242,
  readTimeoutMs: null,
});
gazepointDevice(["gaze", "pupil"], { source, openPort: () => port });
const c = await connectGazepoint({ source, openPort: () => port });
const freq: bigint = (await c.get("TIME_TICK_FREQUENCY")).data.FREQ;
await c.close();
void freq;
