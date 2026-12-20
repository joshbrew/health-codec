import { openTcpPort } from "health-codec-node/ports";
import {
  brainProductsDevice,
  type RdaPort,
} from "health-codec/local/brainproducts";
const openPort = (signal: AbortSignal) =>
  openTcpPort({ host: "127.0.0.1", port: 51244, signal, readTimeoutMs: null });
const port: RdaPort = openPort(new AbortController().signal);
const definition = brainProductsDevice({
  source: {
    targetUserId: "u",
    connectionId: "c",
    deviceId: "recorder",
    transport: "tcp",
  },
  openPort,
});
void [definition, port];
const integerDefinition = brainProductsDevice({
  format: "int16",
  source: {
    targetUserId: "u",
    connectionId: "c",
    deviceId: "recorder",
    transport: "tcp",
  },
  openPort,
});
const format: "int16" = integerDefinition.api.connection().format;
void format;
