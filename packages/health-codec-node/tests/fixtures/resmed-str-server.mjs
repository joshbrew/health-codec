import { createResmedCard } from "health-codec/files/resmed";
import {
  strFixture,
  strSource as source,
} from "../../../health-codec/tests/fixtures/resmed-str.mjs";
export function createDevices() {
  const input = strFixture(),
    card = createResmedCard(
      [{ path: "STR.edf", size: input.length, open: () => ({ input }) }],
      { source },
    );
  return { pap: { device: card.strDevice("STR.edf"), setup: undefined } };
}
