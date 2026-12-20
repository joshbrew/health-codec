import { defineHealthDevice } from '../../api/index.js';
import { configured, reading } from '../../api/configured.js';
import type { createRideWithGpsDataClient } from './cloud/ridewithgps.js';

/** Activate a configured Ride with GPS client. Trip pages remain activities, calendar events remain events;
 * route plans, polylines, collections and other native operations remain available on handle.api.
 * This neither grants asset access nor broadens the supplied client's account/organization policy.
 */
export function rideWithGpsDevice(client: ReturnType<typeof createRideWithGpsDataClient>) {
  return defineHealthDevice({
    ...configured('ridewithgps', client),
    getActivity: (query: Parameters<typeof client.trips.list>[0] = {}) => reading(client.trips.list(query)),
    getEvents: (query: Parameters<typeof client.events.list>[0] = {}) => reading(client.events.list(query)),
    getProfile: () => reading(client.user()),
  });
}
