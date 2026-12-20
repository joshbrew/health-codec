import { createCorosHttpClient, createCorosOAuth } from 'health-codec/cloud/coros';
import { createHealthApi } from 'health-codec/api';
import { corosDevice } from 'health-codec/api/sources';
const native = createCorosHttpClient({ accessToken: async () => 'host-token', region: 'eu' }),
  watch = createHealthApi({ watch: corosDevice(native) }).device('watch');
void watch.getSleep({ startDate: '20261022' }).then((r) => {
  if (r.status === 'ok') {
    const content = r.data.sleep.content;
    for (const item of content)
      if (item.type === 'text') {
        const text: string = item.text;
        void text;
      }
  }
});
void watch.getActivity({ limit: 5 });
void watch.api.tools.querySleepHrv({ startDate: '', endDate: '', days: 7 });
// @ts-expect-error Writes are excluded from the native read tree.
watch.api.tools.createTrainingPlan({});
// @ts-expect-error Native required arguments stay visible; the common HRV wrapper supplies defaults.
native.tools.querySleepHrv({ days: 7 });
// @ts-expect-error Fixed endpoints do not accept arbitrary account-supplied URLs.
createCorosHttpClient({ accessToken: 'host-token', endpoint: 'https://foreign.test' });
// @ts-expect-error Native COROS dates are strings; no invented universal date coercion.
watch.getSleep({ startDate: 20261022 });
void createCorosOAuth({ region: 'us' }).authorizationUrl({
  clientId: 'registered',
  redirectUri: 'https://app.test/cb',
  state: 'host-state',
  verifier: 'a'.repeat(43),
});
