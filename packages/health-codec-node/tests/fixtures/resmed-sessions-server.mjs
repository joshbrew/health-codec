import {
  selectedCard,
  sessionOptions,
} from "../../../health-codec/tests/fixtures/resmed-sessions.mjs";
export function createDevices() {
  const good = selectedCard(),
    forced = selectedCard(undefined, {
      closeHook: (path) => (path === "STR.edf" ? { forced: true } : undefined),
    });
  return {
    pap: { device: good.card.sessionsDevice(sessionOptions), setup: undefined },
    rejected: {
      device: forced.card.sessionsDevice(sessionOptions),
      setup: undefined,
    },
  };
}
