import { defineHealthDevice } from '../../api/index.js';
import type { createConcept2DataClient, Concept2ResultQuery } from './cloud/concept2.js';
import { configured, reading } from '../../api/configured.js';

/** Concept2 result/stroke history; stroke t/d/p keep their documented tenth-unit scale and interval resets. */
export function concept2Device(client: ReturnType<typeof createConcept2DataClient>) {
  return defineHealthDevice({
    ...configured('concept2', client),
    getActivity: (query: Concept2ResultQuery = {}) => reading(client.results(query)),
    getProfile: () => reading(client.user()),
  });
}
