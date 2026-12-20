import {
  connectDatagramFeed,
  type DatagramFeed,
} from "../../local/datagrams.js";
import { EmotiBitError, type EmotiBitOptions } from "./types.js";
/** Native and OSC projections share the canonical feed lifecycle and cross-source ownership. */
export function connectEmotiBitFeed<B>(
  input: EmotiBitOptions,
  project: Parameters<typeof connectDatagramFeed<B, EmotiBitError>>[2],
): Promise<DatagramFeed<B>> {
  return connectDatagramFeed(input, EmotiBitError, project);
}
