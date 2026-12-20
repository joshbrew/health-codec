import { createHealthApi } from 'health-codec/api';
import { ouraDevice } from 'health-codec/api/sources/oura';
import { createOuraDataClient } from 'health-codec/cloud/oura';

// The injected request returns a sample page locally. For account data,
// create the client on the server with the account's authorized request.
const client = createOuraDataClient({
  sandbox: true,
  async request() {
    return {
      headers: {},
      data: {
        data: [{ id: 'demo-night', total_sleep_duration: 27000 }],
        next_token: null,
      },
    };
  },
});

const health = createHealthApi({ ring: ouraDevice(client) });

try {
  const ring = await health.start('ring');
  const result = await ring.getSleep();

  if (result.status !== 'ok') throw new Error(result.status);

  // getSleep is shared. This page format and its seconds field belong to Oura.
  const page = result.data.sleep;

  for (const night of page.data) {
    if (night.total_sleep_duration == null) continue;
    console.log(night.id, night.total_sleep_duration / 3600, 'hours');
  }
} finally {
  await health.close();
}
