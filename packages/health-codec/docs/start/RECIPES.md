# Examples by task

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Plain object branches](#plain-object-branches)
- [Cloud accounts](#cloud-accounts)
- [Local health stores](#local-health-stores)
- [Streaming signals](#streaming-signals)
- [Filter set](#filter-set)
- [Workers](#workers)
- [Supporting tools and heart rate](#supporting-tools-and-heart-rate)
- [Threaded serial](#threaded-serial)
- [Evidence and coverage](#evidence-and-coverage)

</details>
<!-- end guide navigation -->

Each example is independent. Start with one source, copy its imports and supply the values described above the code. For a complete first run with sample data, use the [offline quick start](QUICKSTART.md).

| What you want to do | Examples |
| --- | --- |
| Connect in a browser | [Heart rate strap](#browser-bluetooth-heart-rate-strap) · [Optical packets](#device-specific-bluetooth-optical-packets) · [USB serial](#usb-serial-with-worker-decoding) |
| Use a phone or watch | [Capacitor Bluetooth](#capacitor-bluetooth-on-a-phone) · [Wear OS](#wear-os-and-optional-samsung-sensors) · [Phone history](#healthkit-or-health-connect-history) · [Zepp and Sheets](#zepp-watch-to-google-drive-and-sheets) |
| Read a signal | [LSL](#native-lsl-inlet) · [BrainFlow](#native-brainflow-board) · [File playback](#recording-workers-and-finite-playback) |
| Connect across a network | [Browser gateway](#browser-binary-gateway-to-lsl-or-brainflow) · [Device server](#worker-hosted-http-or-websocket-api) · [TCP](#existing-tcp-hardware-feed) |
| Read synced records | [Cloud accounts](#cloud-oauth-refresh-polling-and-reads) · [FHIR](#clinic-or-hospital-fhir-records) |
| Work with samples | [Callbacks](../api/RECORDING.md#show-each-reading) · [Batches](../api/RECORDING.md#wait-for-a-batch) · [Filters and charts](#filters-processing-workers-and-charting) |

### Install selected packages

Use the [install command for your device](../../src/integrations/README.md). For native libraries and optional host packages, see [installation](BACKENDS.md).

In browser examples, use a bundler and open a device picker from a button click. Your app supplies the authorized user ID. Examples that use `consumeHealthStream` pass each complete result to your callback. Return `false` to stop.

### Browser Bluetooth heart-rate strap

[Web Bluetooth](https://developer.mozilla.org/en-US/docs/Web/API/Web_Bluetooth_API)

With a [connected strap](QUICKSTART.md#a-local-browser-device), pass your callback directly.

~~~js
const live = strap.subscribe('heartRate', (measurement) => {
  console.log(measurement.hr, 'beats per minute');
});
~~~

Call `await live.stop()` and then `await health.close()` when finished.

#### Inspect each result and cancel a pending read

Use this version when your app already manages an `AbortController`. Call
`readStrap` from Connect, pass `controller.signal`, and call `controller.abort()`
from Stop. Check each reading's status in `onReading`.

~~~js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { heartRateDevice } from 'health-codec/api/local/heart-rate';

export async function readStrap({ targetUserId, signal, onReading }) {
  const health = createHealthApi({ strap: heartRateDevice() });

  try {
    const strap = await health.start('strap', {
      targetUserId,
      connectionId: crypto.randomUUID(),
    });

    await consumeHealthStream(strap.stream('heartRate', { signal }), onReading);
  } finally {
    await health.close();
  }
}
~~~

For one pull use strap.getHeartRate(). The active local native session is available at strap.api.connection(). [Standard BLE formats](../sensors/STANDARD-BLE.md)

### Device-specific Bluetooth optical packets

This selects the registered Blueberry2 long optical stream. The packet retains native counts and raw fields. Select another device's own factory and stream names for its wire format.

~~~js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { profileBleDevice } from 'health-codec/api/local/profile-ble';

export async function readOptical({ targetUserId, signal, onReading }) {
  const health = createHealthApi({
    optical: profileBleDevice('blueberry2', { ppg: ['long'] }),
  });
  try {
    const optical = await health.start('optical', {
      targetUserId,
      connectionId: crypto.randomUUID(),
      streams: ['long'],
    });
    await consumeHealthStream(optical.stream('ppg', { signal }), onReading);
  } finally {
    await health.close();
  }
}
~~~

[Device profiles and native packet fields](../sensors/DEVICE-PROFILES.md)

### USB serial with worker decoding

[Web Serial API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API)

The serial worker owns acquisition and decoding. This explicitly opts into the Cyton profile's start command. Close the handle when acquisition is finished.

~~~js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { profileSerialDevice } from 'health-codec/api/local/profile-serial';

export async function readCyton({ targetUserId, signal, onReading }) {
  const health = createHealthApi({
    board: profileSerialDevice('cyton', ['eeg'], { startOnSetup: true }),
  });
  try {
    const board = await health.start('board', {
      targetUserId,
      connectionId: crypto.randomUUID(),
      signal,
    });
    await consumeHealthStream(board.stream('eeg', { signal }), onReading);
  } finally {
    await health.close();
  }
}
~~~

For custom firmware, serialDevice accepts an explicit baud rate, framing, channels, numeric layout and sample rate. Device-specific native controls stay on the connected .api. [Serial worker](#threaded-serial) · [Serial profiles](../sensors/DEVICE-PROFILES.md)

### Capacitor Bluetooth on a phone

[Capacitor](https://capacitorjs.com/docs/getting-started) · [Bluetooth plugin](https://github.com/capacitor-community/bluetooth-le)

Install and sync health-codec-capacitor-ble and its @capacitor-community/bluetooth-le peer in the native app. Initialize the transport, inject it into the selected device, then close acquisition before the native adapter.

~~~js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { heartRateDevice } from 'health-codec/api/local/heart-rate';
import { createNativeBluetooth } from 'health-codec-capacitor-ble';

export async function readPhoneStrap({ targetUserId, signal, onReading }) {
  const bluetooth = createNativeBluetooth();
  const health = createHealthApi({ strap: heartRateDevice() });
  try {
    await bluetooth.initialize();
    const strap = await health.start('strap', {
      bluetooth,
      targetUserId,
      connectionId: crypto.randomUUID(),
    });
    await consumeHealthStream(strap.stream('heartRate', { signal }), onReading);
  } finally {
    try {
      await health.close();
    } finally {
      await bluetooth.close();
    }
  }
}
~~~

[Native installation, permissions and platform limits](../sensors/CAPACITOR-BLE.md)

### Native LSL inlet

[Download liblsl](https://github.com/sccn/liblsl/releases) · [LSL quick start](https://labstreaminglayer.readthedocs.io/info/getting_started.html)

Install koffi@3.3.3 on the Node acquisition host. Supply the absolute liblsl path and intended publisher source ID. Select one exact stream. This example labels a host-verified EEG publisher as EEG.

~~~js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { lslDevice, resolveLslStreams } from 'health-codec-node/lsl';

export async function readLsl({
  libraryPath,
  publisherSourceId,
  targetUserId,
  signal,
  onReading,
}) {
  const matches = await resolveLslStreams({
    libraryPath,
    selector: { property: 'source_id', value: publisherSourceId },
  });
  if (matches.length !== 1) throw new Error('Select one exact LSL publisher');
  const uid = matches[0].id;
  const health = createHealthApi({
    inlet: lslDevice(['eeg'], { preserveRaw: true }),
  });
  try {
    const inlet = await health.start('inlet', {
      libraryPath,
      selector: { property: 'uid', value: uid },
      source: {
        targetUserId,
        connectionId: crypto.randomUUID(),
        deviceId: uid,
        transport: 'lsl',
      },
      includeXml: true,
      batchSamples: 128,
    });
    await consumeHealthStream(inlet.stream('eeg', { signal }), onReading);
  } finally {
    await health.close();
  }
}
~~~

Native inlets, clock correction and createLslOutlet are available from the same selected import. Outlet pushes use an explicit channel layout and timestamps from the outlet clock. The application chooses its clock-correction policy. Native acquisition executes in an isolated host.

[LSL inlet/outlet and clock contract](../api/BRIDGES.md)

### Native BrainFlow board

[Download BrainFlow](https://github.com/brainflow-dev/brainflow/releases/tag/5.23.0) · [Board settings](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html)

Install koffi@3.3.3 and supply the BoardController library path. Board -1 is synthetic. Hardware requires its exact board ID and documented transport params. Map verified EEG channels using row:N keys, or choose a named brainFlowProfileDevice that binds the actual native descriptors.

~~~js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { brainFlowDevice } from 'health-codec-node/brainflow';

export async function readBrainFlow({
  libraryPath,
  targetUserId,
  boardId = -1,
  params = {},
  eegChannels,
  signal,
  onReading,
}) {
  const eeg = {
    preset: 0,
    ...(eegChannels ? { channels: eegChannels } : {}),
  };
  const health = createHealthApi({
    board: brainFlowDevice({ eeg }, { preserveRaw: true }),
  });
  try {
    const board = await health.start('board', {
      libraryPath,
      boardId,
      params,
      presets: [0],
      batchSamples: 128,
      source: {
        targetUserId,
        connectionId: crypto.randomUUID(),
        deviceId: 'selected-brainflow-board',
        transport: 'brainflow',
      },
    });
    await consumeHealthStream(board.stream('eeg', { signal }), onReading);
  } finally {
    await health.close();
  }
}
~~~

Each preset retains its native rows, rate and clock. Full rows remain available through raw preservation. Native descriptors, markers and configuration remain on the connected .api. [Named profiles](../reference/SUPPORT.md#brainflow-model-profiles) · [BrainFlow guide](../eeg/BRAINFLOW-PROFILES.md)

The example's default mapping retains the whole synthetic preset. For hardware EEG, pass verified row:N keys through eegChannels or select the named profile's descriptor-bound mapping before assigning EEG semantics.

### Browser binary gateway to LSL or BrainFlow

Install koffi@3.3.3 and ws@8.22.0 on the acquisition host. Set HEALTH_CODEC_GATEWAY_TOKEN to a random secret of at least 32 characters and HEALTH_CODEC_GATEWAY_ORIGIN to the exact browser origin. LSL additionally requires HEALTH_CODEC_TARGET_USER.

Set the selected library paths and LSL UID in the host environment.

~~~powershell
# Choose one command. The BrainFlow form uses its synthetic board.
node node_modules/health-codec-node/examples/one-device-gateway.mjs --serve lsl "$env:LIBLSL_PATH" "$env:LSL_UID"
node node_modules/health-codec-node/examples/one-device-gateway.mjs --serve brainflow "$env:BOARD_CONTROLLER_PATH"
~~~

The host prints its URL and stream ID selected. Supply its token privately to the client. Stop the host with Ctrl+C.

~~~js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { gatewayDevice } from 'health-codec/api/bridges';

export async function readGateway({ url, token, signal, onReading }) {
  const health = createHealthApi({ inlet: gatewayDevice(['eeg']) });
  try {
    const inlet = await health.start('inlet', {
      url,
      token,
      streamId: 'selected',
    });
    await consumeHealthStream(inlet.stream('eeg', { signal }), onReading);
  } finally {
    await health.close();
  }
}
~~~

Use the EEG label with the synthetic board or a host-verified EEG publisher. The fixed demo serves native reads. Register your own board with the worker server for device-specific setup and command grants.

### Worker-hosted HTTP or WebSocket API

[Run the server demo](../api/SERVER.md#run-the-included-demo) · [WebSocket package](https://github.com/websockets/ws)

Install the core and Node packages on the host. Select koffi@3.3.3 for this native BrainFlow example. Save this trusted registration as devices.mjs in your Node app.

~~~js
import { brainFlowDevice } from 'health-codec-node/brainflow';
import { exposeHealthDevice } from 'health-codec-node/server';

export function createDevices(context) {
  return {
    board: exposeHealthDevice(brainFlowDevice({ eeg: { preset: 0 } }), {
      libraryPath: process.env.BOARD_CONTROLLER_PATH,
      boardId: -1,
      batchSamples: 128,
      source: context.source('synthetic-board', 'brainflow'),
    }),
  };
}
~~~

Save this as host.mjs. Set HEALTH_CODEC_DEMO_OWNER to the authorized owner and HEALTH_CODEC_DEMO_ORIGIN to the exact app origin, then run node host.mjs. The server and selected acquisition run through the owned backend workers.

~~~js
import { startHealthDemoWorker } from 'health-codec-node/server';

const server = await startHealthDemoWorker({
  moduleUrl: new URL('./devices.mjs', import.meta.url),
  deviceIds: ['board'],
  ownerId: process.env.HEALTH_CODEC_DEMO_OWNER,
  allowedOrigins: [process.env.HEALTH_CODEC_DEMO_ORIGIN],
  resourceKeys: { board: 'selected-physical-resource' },
});
console.log(server.url);
console.log(server.token); // Ephemeral local development handoff.

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, async () => {
    await server.close();
    process.exit(0);
  });
}
~~~

The client receives the printed URL and token. Setup paths, credentials, native parameters and participant authorization belong to the host registration.

~~~js
import { consumeHealthStream } from 'health-codec/api';
import { connectHealthServer } from 'health-codec/api/remote';

export async function readRemote({ url, token, signal, onReading }) {
  const health = await connectHealthServer(url, { token });
  try {
    const board = await health.start('board');
    await consumeHealthStream(board.stream('eeg', { signal }), onReading);
  } finally {
    await health.close();
  }
}
~~~

For persistent WebSocket, install ws@8.22.0 on the host, set sockets:true on the worker, and pass the ws:/wss: server address with /socket appended.

For a ready-made synthetic heart-rate server, run node packages/health-codec-node/examples/server.mjs from this repository and connect to demo with metric heartRate. Task Manager uses the active profile's user_pid as owner. [Registration, HTTP/socket embedding and grants](../api/SERVER.md)

### Existing TCP hardware feed

Select a protocol decoder and its byte transport separately. This reads a configured Nonin OEM III format 7 TCP feed. The same definition can be registered with the worker server.

~~~js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { noninDevice } from 'health-codec/local/nonin';
import { openTcpPort } from 'health-codec-node/ports';

export async function readNonin({ host, port, targetUserId, signal, onReading }) {
  const health = createHealthApi({
    pulse: noninDevice(7, {
      source: {
        targetUserId,
        connectionId: crypto.randomUUID(),
        deviceId: 'selected-nonin-oem3',
        transport: 'tcp',
      },
      openPort: () => openTcpPort({ host, port, readTimeoutMs: null }),
    }),
  });
  try {
    const pulse = await health.start('pulse', {});
    await consumeHealthStream(pulse.stream('ppg', { signal }), onReading);
  } finally {
    await health.close();
  }
}
~~~

UDP, OSC, native callback and file integrations keep their own source setup and backend choices. [Nonin routes and fields](../home-health/NONIN.md)

### Wear OS and optional Samsung sensors

[Wear OS Health Services](https://developer.android.com/health-and-fitness/guides/health-services) · [Samsung permissions](https://developer.samsung.com/health/sensor/guide/permission-request.html)

Install/sync health-codec-wear in the phone app and install/open the watch companion. Discover nodes with wear.devices(), let the user select one and inspect wear.capabilities(nodeId). This example requests Android SensorManager acceleration.

Samsung's selected tracker routes also require the approved AAR, supported watch and grants.

~~~js
import { createWearClient } from 'health-codec/local/wear';
import { createCapacitorWearBridge } from 'health-codec-wear';

export async function readWatch({ nodeId, targetUserId, signal, onBatch }) {
  const wear = createWearClient(createCapacitorWearBridge());
  const session = await wear.start({
    nodeId,
    source: {
      targetUserId,
      connectionId: crypto.randomUUID(),
      deviceId: nodeId,
      transport: 'wear-data-layer',
    },
    streams: ['android.accelerometer'],
    androidPeriodUs: 20_000,
  });
  try {
    while (!signal.aborted) {
      const batch = await session.read();
      if (batch && (await onBatch(batch)) === false) break;
      if (!batch) await new Promise((resolve) => setTimeout(resolve, 100));
    }
  } finally {
    await session.stop();
  }
}
~~~

Use one native reader and dispatch by stream when retaining every selected batch. The common wearDevice exposes selected getters and skipped-batch evidence. Keep original timestamps, presence masks and dropped-sample counters.

[Installation and sensor contracts](../wearables/WEAR.md) · [Samsung setup](../wearables/SAMSUNG-LIVE.md)

### HealthKit or Health Connect history

[Apple HealthKit](https://developer.apple.com/documentation/healthkit) · [Android Health Connect](https://developer.android.com/health-and-fitness/guides/health-connect)

Install/sync health-codec-native in your Capacitor app. Configure its HealthKit entitlement or Android metric-specific read permissions. Invoke the permission request from the user's access flow.

~~~js
import { Capacitor } from '@capacitor/core';
import { createHealthKit, createHealthConnect } from 'health-codec/local/health';
import { createCapacitorHealthBridge } from 'health-codec-native';

export async function importSteps({
  targetUserId,
  storeId,
  fromTimeMs,
  toTimeMs,
  signal,
  savePage,
}) {
  const platform = Capacitor.getPlatform();
  if (!['ios', 'android'].includes(platform))
    throw new Error('Open the native app');
  const createStore = platform === 'ios' ? createHealthKit : createHealthConnect;
  const store = createStore({
    bridge: createCapacitorHealthBridge(),
    targetUserId,
    deviceId: storeId,
    connectionId: crypto.randomUUID(),
  });
  try {
    await store.requestReadAccess(['steps'], { signal });
    for await (const page of store.history({
      metric: 'steps',
      fromTimeMs,
      toTimeMs,
      signal,
    })) {
      await savePage(page);
    }
  } finally {
    store.close();
  }
}
~~~

Keep the logical storeId stable. For Android, save beginChanges(metric) before backfill and later drain changes({metric, cursor}). For iOS, start changes({metric, fromTimeMs}) and retain the cursor with that predicate. Commit records, deletions and checkpoint together.

Apple Swift/Xcode acceptance remains pending. [Native setup and checkpoints](../../../health-codec-native/README.md)

### Recording workers and finite playback

Pass the browser-selected File to the selected format reader. The worker awaits each batch and closes at EOF, abort or failure. Stage an import until successful EOF establishes completion.

~~~js
import { readRecordingInWorker } from 'health-codec/files/recording-worker';

export function importRecording(file, saveBatch, signal) {
  return readRecordingInWorker(file, {
    format: 'xdf',
    signal,
    onBatch: (events) => saveBatch(events),
  });
}
~~~

Select each documented format for EDF/BDF, Apple Health XML, GPX, TCX, Avro or other files. edfDevice provides the common getter/stream workflow for an explicitly selected signal. Node readHealthFile exposes the format-selected iterator for your own worker/file owner.

Playback pacing remains source-specific. [Formats and workers](../files/FILES.md) · [Complete EDF recipe](../../examples/one-edf-recording.mjs)

### Cloud OAuth, refresh, polling and reads

[Google Health API](https://developers.google.com/health) · [Account setup and polling](../api/CLOUD.md)

Run this in Node 22.18+ with a dedicated SQLite path and stable 32-byte encryption key. Supply your host's authorization policy for the authenticated principal, account and target participant. Scheduled sync also checks the durable grant while no interactive principal is present.

The provider example selects Google Health steps.

~~~js
import { createCloudEngine } from 'health-codec/cloud';
import { createNodeCloudStore } from 'health-codec/cloud/node';
import { createGoogleHealthProvider } from 'health-codec/cloud/google-health';

export async function createCloudService({
  clientId,
  clientSecret,
  redirectUri,
  historyStart,
  databasePath,
  encryptionKey,
  authorize,
}) {
  const provider = createGoogleHealthProvider({
    clientId,
    clientSecret,
    redirectUri,
    historyStart,
    scopes: [
      'https://www.googleapis.com/auth/googlehealth.profile.readonly',
      'https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly',
    ],
    dataTypes: ['steps'],
  });
  const store = await createNodeCloudStore({
    path: databasePath,
    encryptionKey,
  });
  const cloud = createCloudEngine({
    providers: [provider],
    store,
    authorize,
  });
  cloud.start();

  return {
    // Authenticated link route. Redirect to the returned URL.
    async begin({ principalId, accountId, ownerId, targetUserId }) {
      const flow = await cloud.beginAuthorization({
        principalId,
        target: {
          id: accountId,
          providerId: provider.id,
          ownerId,
          targetUserId,
          environment: 'production',
        },
      });
      return flow.authorizationUrl;
    },

    // OAuth callback supplies the bound principal, code and one-use state.
    async complete({ principalId, state, code }) {
      const account = await cloud.completeAuthorization({
        principalId,
        providerId: provider.id,
        state,
        code,
      });
      await cloud.schedule({
        principalId,
        accountId: account.id,
        metric: 'steps',
        everyMs: 3_600_000,
      });
      return account.id;
    },

    // Persist the returned after cursor after committing the records.
    read({ principalId, accountId, after = 0 }) {
      return cloud.read({
        principalId,
        accountId,
        metric: 'steps',
        after,
        limit: 100,
      });
    },

    async close() {
      await cloud.stop();
      await store.close();
    },
  };
}
~~~

The app supplies historyStart as YYYY-MM-DD and registers the exact redirect URI. Its HTTP routes derive principalId from authenticated sessions. For API-key providers, cloud.link({principalId, target, credential}) takes that provider's documented credential shape.

A host scheduler can call enqueue() and bounded runDue() explicitly. Drain host operations before closing.

Other implemented cloud providers use the same engine with their own scopes, metric names, credentials and quota policy. Their source-specific clients stay available. Strava retains its transient own-account workflow.

[Cloud authorization and operations](../api/CLOUD.md) · [Google Health](../health-services/GOOGLE-HEALTH.md) · [Oura](../wearables/OURA.md)

### Zepp watch to Google Drive and Sheets

[Zepp OS](https://docs.zepp.com/) · [Drive setup](https://developers.google.com/drive/api/quickstart/nodejs) · [Sheets setup](https://developers.google.com/sheets/api/quickstart/nodejs)

Configure the host's Google web OAuth client and exact redirect http://127.0.0.1:8789/oauth/callback. Supply HC_GOOGLE_CLIENT_ID, HC_GOOGLE_CLIENT_SECRET and stable base64-encoded 32-byte HC_STORE_KEY through the host environment.

Select google-auth-library@11.3.1 for the login/refresh host route and enable the APIs used by your Drive/Sheets flow.

~~~powershell
npm --prefix packages/health-codec-zepp install
npm run zepp:build
npm run zepp:google

# Another terminal after setting your registered Zepp app ID.
npm run zepp:preview
~~~

Open the printed local dashboard, sign in and create/select a dataset. Pair the physical phone's Zepp settings with your authenticated HTTPS /snapshots ingress and install the app on the selected watch. Select sensors and start collection. Foreground delivery defaults to 60-second batches.

Opt-in background App Service uses passive snapshots at its selected minute interval. The phone companion carries watch Bluetooth to the host. [Physical setup and sharing](../../../health-codec-zepp/GOOGLE.md)

Read sparse rows using the recipient's authorized Google token. This bounded example requires a complete result window. Split a busy window or filter it before committing.

~~~js
import { readWearableSheet } from 'health-codec-zepp/google-sheets';

export async function importSheetWindow({
  spreadsheet,
  getAccessToken,
  fromTimeMs,
  toTimeMs,
  provider,
  deviceId,
  metric,
  signal,
  upsertRows,
}) {
  const result = await readWearableSheet({
    spreadsheet,
    getAccessToken,
    fromTimeMs,
    toTimeMs,
    provider,
    deviceId,
    metric,
    signal,
    limit: 2_000,
  });
  if (result.matches > result.rows.length) {
    throw new Error('Split the window or filter by device/metric');
  }
  await upsertRows(result.rows);
  return result;
}
~~~

Use windows up to seven days with inclusive start and exclusive end. Upsert by spreadsheet plus provider/deviceId/id. Store importer progress separately and revisit earlier observation windows for late uploads.

Google Health's createGoogleHealthSheetPublisher can publish into the same row format with its own durable publisher state. [Sheet and state contract](../../../health-codec-zepp/GOOGLE.md#spreadsheet-rows-and-import-state)

### Clinic or hospital FHIR records

[HL7 FHIR R4 specification](https://hl7.org/fhir/R4/)

Supply the site's approved FHIR R4 URL, authorized patient ID, source identity and token callback backed by your SMART flow. This reads one observation page. Native pagination and Bulk Data are explicit choices for larger authorized reads.

~~~js
import { createHealthApi } from 'health-codec/api';
import { createFhirClient, fhirDevice } from 'health-codec/clinical/fhir';

export async function readClinic({
  baseUrl,
  getAccessToken,
  patientId,
  source,
  date,
  onPage,
}) {
  const client = createFhirClient({ baseUrl, getAccessToken });
  const health = createHealthApi({
    clinic: fhirDevice(client, {
      patientId,
      metrics: { heartRate: { code: 'http://loinc.org|8867-4' } },
    }),
  });
  try {
    const clinic = await health.start('clinic', { source });
    const result = await clinic.getHeartRate({ date });
    if (result.status !== 'ok') throw new Error(result.code ?? result.status);
    await onPage(result.data.heartRate, result.raw);
  } finally {
    try {
      await health.close();
    } finally {
      client.close();
    }
  }
}
~~~

The code is an explicit site mapping. .api retains the native resource tools. Other hospital routes retain their HL7/ASTM/DICOMweb/SDC setup and site grants. [FHIR](../clinical/FHIR.md) · [SMART authorization](../clinical/SMART.md) · [Clinical inventory](../clinical/CLINICAL.md)

### Filters, processing workers and charting

The [signal example](#streaming-signals), [filter catalog](#filter-set) and [processing workers](#workers) below show the explicit DSP path. Convert dense quality-approved channels to a timed signal block while retaining source clocks, original irregular readings and loss evidence.

Charting examples select uplot-webgpu separately.

## Plain object branches

```js
import { createHealthCodec } from 'health-codec';
import { connectHeartRate } from 'health-codec/local';
import { SignalProcessor, filterPresets } from 'health-codec/processing';

const health = createHealthCodec({
  local: { bluetooth: { heartRate: { connect: connectHeartRate } } },
  processing: { SignalProcessor, presets: filterPresets },
});
// health.local.bluetooth.heartRate.connect(options)
```

Optional branches: `cloud`, `local.bluetooth`, `local.serial`, `local.native`, `bridges.lsl`, `bridges.brainflow`, `processing`. Supply only the modules you use, or import functions directly. The helper returns the same typed tree with its top level frozen.

It does not eagerly load vendors, infer permissions or force unrelated APIs into a common transport protocol.

| Entry | Implemented |
| --- | --- |
| `health-codec` | Composition tree and immutable source identity |
| `health-codec/api` | Typed common setup, named metric getters, grouped native data/raw, bounded streaming and host authorization |
| `health-codec/api/sources/oura` | One Oura account adapter. See the [driver directory](../../src/integrations/README.md) for other individual imports. |
| `health-codec/api/sources` | Combined account and phone health adapters |
| `health-codec/api/local` | Owned BLE HR/Bangle/threaded serial sessions and a reusable bounded callback bridge; [guide](../api/LOCAL-API.md) |
| `health-codec/cloud` | Storage-independent provider trees, verified account routing, OAuth/PKCE, bounded HTTP, durable history/object jobs, quotas, webhooks and provider-preserving JSON |
| `health-codec/cloud/node` | Worker-owned SQLite persistence and field encryption; Node 22.18+, host-managed key, zero external runtime dependencies |
| `health-codec/cloud/withings` | Independent Withings OAuth, health-read branches, optional contracted raw/survey/device reads, notification logs and explicit subscriptions; live API validation pending |
| `health-codec/cloud/oura` | Oura OAuth, all 19 data branches, durable object update/delete events, raw logs, explicit data/subscription clients and separate public sandbox; real OAuth validation pending |
| `health-codec/cloud/whoop` | WHOOP V2 OAuth, six data branches, raw event logs, exact sleep/cycle recovery routing, polling and explicit data/revocation helpers; fixtures only |
| `health-codec/cloud/garmin/business` | Public Business OAuth/account controls only; no Business sensor-feed or webhook support claimed |
| `health-codec/cloud/garmin/personal` | Personal key/token acquisition, 23 polling branches, all explicit JSON/file reads; live authentication smoke passed |
| `health-codec/cloud/polar` | Polar AccessLink cloud: 17 history/data branches, full declared raw fields, explicit registration/admin/earlier/export clients and signed events |
| `health-codec/cloud/whoop/partner` | Separate approved-partner token and metadata reads, optional controlled binary transport, independent signature helper; no automatic patient routing or workflow writes |
| `health-codec/cloud/nightscout` | User-owned v3 polling/raw reads, subject-token/JWT sessions, explicit v1/v2 compatibility and bounded CSV/XML bytes |
| `health-codec/cloud/nightscout-storage` | Optional host-injected Socket.IO storage stream, bounded queue, source-bound hints/previews and REST catch-up |
| `health-codec/cloud/google-health` | Google Health v4 OAuth/polling, raw/reconciled/rollup windows and explicit TCX; opt-in beta temperature |
| `health-codec/cloud/google-health-webhooks` | Bounded built-in Tink-prefix/ECDSA signature verification and source-bound notification hints; host range queue required |
| `health-codec/cloud/google-health-admin` | Separate project credential for explicit subscriber/subscription provisioning and reads |
| `health-codec/cloud/suunto` | Suunto current/explicit earlier data reads, 37 selectors, bounded history/sample snapshots, explicit exports and deauthorization |
| `health-codec/cloud/trainingpeaks` | TrainingPeaks pinned athlete/coach reads, 14 polling branches, sensor details, structured files, windows and explicit unlink |
| `health-codec/cloud/biostrap` | Current Sensor Bio raw data clients, selected-member OAuth/organization polling, native clocks/units and completed windows |
| `health-codec/cloud/biostrap-admin` | Explicit host-authorized earlier EVO export requests/status and backend-only single-use native SDK token issuance |
| `health-codec/cloud/biostrap-node` | Dependency-free pooled built-in Node HTTP/2 fetch transport, verified TLS, bounded queues/bytes/deadlines and close |
| `health-codec/cloud/dexcom` | Official v3 glucose, events, calibrations, alerts, devices/dataRange and region-bound OAuth/backfill polling |
| `health-codec/cloud/dexcom-node` | Optional built-in Node HTTPS transport with mandatory verified TLS1.3, pooled sockets and bounded jobs/bytes/deadlines |
| `health-codec/files/cronometer` | Lazy/incremental user-export CSV, exact-source recipe JSON and explicitly authorized staged import batches |
| `health-codec/files/cronometer-worker` | Dedicated worker facade/runtime with transferred owned bytes, one acknowledged batch and deadlines |
| `health-codec/cloud/myfitnesspal` | Typed approved-partner profile/diary/measurements/water/exercise/subscriptions and calendar polling |
| `health-codec/cloud/myfitnesspal-admin` | Explicit token/subscription controls and unverified typed callback hints |
| `health-codec/files/myfitnesspal` | Three user-export CSV categories, streaming/authorized staging and typed ownership |
| `health-codec/files/myfitnesspal-worker` | Optional worker transfer, acknowledged batches, deadlines and branded errors |
| `health-codec/workers/cronometer-browser` | Browser module-worker entry for explicit local export imports |
| `health-codec/cloud/trainingpeaks-admin` | Explicit subscription administration and existing upload status/logs with host permission callbacks |
| `health-codec/cloud/suunto-webhooks` | Built-in HMAC verification for five current notification types and signed earlier forms; hints require host authorization/re-query |
| `health-codec/files/fit` | Independent raw FIT wire iterator; integrity/limits, unknown fields, exact int64, developer metadata and clocks |
| `health-codec/files/fit/worker` | Bounded transferable imports with consumer acknowledgements; browser worker entry and explicit Node host runtime |
| `health-codec/local` | Web Bluetooth Heart Rate Service connection |
| `health-codec/local/capacitor` | Native BLE facade; optional `health-codec-capacitor-ble` binds the actual Capacitor plugin |
| `health-codec/local/devices` | Independent profile registry, complete declared packet fields/logs, streaming framers, BLE acquisition and explicit DSP conversion |
| `health-codec/local/devices/worker` | Bounded transferable decoding and worker-owned vendor serial acquisition |
| `health-codec/local/heart-rate` | Pure decoder, all runtimes |
| `health-codec/local/standard` | Eleven standard medical/fitness characteristics, explicit wire layouts, feature reads and bounded multi-profile GATT acquisition |
| `health-codec/processing` | Raw block processor, filters, presets, bounded utilities |
| `health-codec/browser` | Browser module Worker processing |
| `health-codec/node` | Node worker_threads processing (Node 20+) |
| `health-codec/local/serial` | Worker-owned Web Serial acquisition and explicit raw interleaved profiles |
| `health-codec/local/serial-worker` | Custom acquisition-worker initializer and codec object types |
| `health-codec/local/health` | SDK-independent HealthKit/Health Connect clients, raw history pages and change cursors |
| `health-codec/local/polar` | Independent PMD capability/settings negotiation and selected raw ECG/ACC/PPG streams |
| `health-codec/local/bangle` | Foreground Bangle companion, timestamped sensor batches, credited UART and explicit DSP timing checks |
| `health-codec/local/wear` | Native watch client, exact clocks, sparse fields, bounded pull/retry sessions and explicit DSP timing checks |
| `health-codec/bridges` | Typed binary batches, bounded pipe frames and timing-checked conversion to DSP blocks |
| `health-codec/bridges/browser` | Worker-owned local gateway socket, decoding and optional DSP |
| `health-codec/bridges/gateway` | Direct configured-stream listing/socket client for host-owned workers |

The cloud foundation plus [Withings](../health-services/WITHINGS.md), [Oura](../wearables/OURA.md), [WHOOP](../wearables/WHOOP.md) and [Polar AccessLink](../wearables/POLAR-ACCESSLINK.md) adapters are implemented with explicit validation limits; real provider credentials and access tiers still need validation.

The dated [cloud integration inventory](../../../../docs/cloud-integration-inventory.json) separates official APIs, access gates, native stores and research candidates.

HealthKit/Health Connect implementations are in `health-codec-native`; foreground Wear OS/Android sensors and an optional Samsung SDK adapter are in `health-codec-wear`.

The optional `health-codec-node` package adds independent native BrainFlow/liblsl acquisition, LSL outlets and a local browser gateway. A tree branch does not imply physical compatibility.

Acquisition, storage and cloud schedules require explicit host calls; importing modules does not upload/share health data or create task-manager check-ins.

Polar's browser/local API and exact format/clock/queue limits are documented in [POLAR.md](../wearables/POLAR.md). The [Polar lab](../../examples/polar.html) adds explicit connection controls and an independently labeled synthetic replay through the processing worker and uplot-webgpu chart.

Bangle's independent [companion/API](../wearables/BANGLE.md) and [lab](../../examples/bangle.html) preserve timestamped events through bounded, credited UART transport.

[Wear OS/Samsung](../wearables/WEAR.md) has a separate foreground watch/phone bridge; native sources compile and phone-emulator tests exercise the open route, while Samsung AAR/runtime and paired watch validation remain pending. Physical Polar and Bangle compatibility remains untested.

Native BrainFlow/LSL streams, clock/format limits and browser setup are documented in [BRIDGES.md](../api/BRIDGES.md), with an executable [native lab](../../examples/native.html).

Actual native SDK tests use synthetic signals; the browser lab uses real liblsl transport and a real browser processing worker. Physical device validation remains separate.

Standard blood pressure/cuff, scale, spot/continuous oximetry and six fitness-machine formats are documented in [STANDARD-BLE.md](../sensors/STANDARD-BLE.md). The [Bluetooth lab](../../examples/standard.html) has an explicit device path and synthetic eleven-profile replay.

Current and older vendor wire layouts are selected explicitly; no packet-length guessing, machine control or cloud calls. Physical BLE validation remains pending.

The [device migration guide](../sensors/DEVICE-PROFILES.md) covers every rebuilt earlier family, exact fields/units/clocks, explicit firmware choices, native/browser/worker setup and validation limits.

The [Capacitor BLE guide](../sensors/CAPACITOR-BLE.md) covers native permissions, discovery, MTU and ownership. Run `node examples/devices.mjs` for a fully synthetic packet/framing/DSP-conversion replay.

## Cloud accounts

See [CLOUD.md](../api/CLOUD.md) for engine/provider/storage contracts and the [Withings](../health-services/WITHINGS.md), [Oura](../wearables/OURA.md), [WHOOP](../wearables/WHOOP.md) and [Polar AccessLink](../wearables/POLAR-ACCESSLINK.md) guides for complete data/log surfaces, OAuth, access gates and notification security.

Run `node examples/cloud.mjs`, `node examples/withings.mjs`, `node examples/oura.mjs`, `node examples/whoop.mjs` or `node examples/polar-accesslink.mjs` after building for synthetic examples.

Oura's explicit `--public-sandbox` option tests generated service data and records current upstream by-ID failures. JSON/object APIs remain independent of storage; a future MongoDB adapter can replace SQLite.

Authenticated provider validation remains pending; Garmin [Personal cloud](../wearables/GARMIN-PERSONAL.md) now implements all 27 declared operations and 23 polling branches; live authentication/settings/numeric-subject smoke passed.

[FIT wire/worker imports](../files/FIT.md) remain separate. Business [account controls](../wearables/GARMIN-BUSINESS.md) follow its public OAuth reference; sensor feeds still need the approved portal reference.

Every subsequent integration must account for its whole documented sensor/history/log surface, permissions and limits before advancing; use the [coverage completion template](../../evidence/reports/cloud-provider-completion-template.json).

Tests must distinguish synthetic fixtures, authenticated service reads and physical hardware validation.

## Local health stores

Import `createHealthKit` or `createHealthConnect` from `health-codec/local/health` and inject a `NativeHealthBridge`. The client has no mobile SDK runtime dependency; an optional Capacitor implementation is in [health-codec-native](../../../health-codec-native/README.md).

Native mobile permissions stay explicit, and plain browsers report unsupported. Source identity, metric-specific units, irregular samples, native IDs, deletions, timezone metadata and provider-specific cursors stay intact.

Use `availability`, `readAccess`, `requestReadAccess`, `historyPage`/`history`, `changesPage`/`changes` and `close`. Health Connect also has `beginChanges`, obtained before historical backfill. HealthKit read permission remains unknown; its anchors have a fixed time predicate.

SDNN and RMSSD are distinct metrics. These are history/event records, not uniformly sampled `SignalBlock`s: do not waveform-filter stored BPM, steps or sleep records.

See the native package README for setup, checkpoint transactions, response budgets, cancellation and Android/Xcode validation limits.

## Streaming signals

```js
import { createSource } from 'health-codec';
import { SignalProcessor, filterPresets } from 'health-codec/processing';

const source = createSource({
  targetUserId: authorizedParticipantId,
  connectionId: crypto.randomUUID(),
  deviceId: 'sensor-01',
  transport: 'custom',
});
const config = {
  channels: {
    eeg1: filterPresets.eeg({ lowHz: 0.5, highHz: 40, mainsHz: 50 }),
    eeg2: [
      { type: 'affine', scale: 0.02235, outputUnit: 'uV' },
      ...filterPresets.eeg(),
    ],
  },
};
const processor = new SignalProcessor(config);
const result = processor.process({
  source,
  streamId: 'eeg',
  sequence: 0,
  sampleRateHz: 250,
  startTimeMs: 0,
  clockId: 'device:boot-session-01',
  channels: [
    { key: 'eeg1', unit: 'uV', values: new Float64Array([1, 2, 1, 0]) },
    {
      key: 'eeg2',
      unit: 'count',
      values: new Float64Array([100, 105, 103, 101]),
    },
  ],
});
// Next block: sequence 1, startTimeMs 16. State continues across blocks.
// processor.release(source, 'eeg') or processor.reset() frees state.
```

One block contains equally sized Float32/Float64 channels at one sample rate/clock. Different-rate IMU/PPG/EEG groups use separate streams. RR intervals remain irregular events; do not waveform-filter them. Device times are not assumed to be Unix.

Host receipt times do not recover missing samples or synchronize devices.

State is isolated by participant/connection/device/transport/stream. Duplicate or reordered sequences are rejected. Sequence gaps, timestamp gaps and changes to clock/rate/channel order/unit/precision reset state with a reported reason. Default clock tolerance is half a sample interval.

A new source creates new state; release finished streams. The host authorizes participant access; source identity alone is routing metadata.

`process()` copies raw arrays by default. `{ inPlace: true }` explicitly permits overwriting them. Nonfinite input becomes NaN, increments `invalidSamples`, and resets channel filters; arithmetic/Float32 overflow similarly increments `overflowSamples`. The next finite sample starts fresh.

Units change only through explicit affine calibration. No hidden clipping, interpolation or outlier replacement occurs.

Defaults: 32 live streams, 256 channels, 1,048,576 total samples per block, 32 stages per configured channel and 1,048,576 float64 state slots across streams (about 8 MiB, excluding object/config/input/output overhead). Configurable limits fail explicitly.

Shared buffers and overlapping channel views are rejected. Configuration is cloned; construct a new processor to change filters.

## Filter set

All stages are ordered, serializable objects. Frequencies use Hz, Q is dimensionless, gains use dB, windows use samples, and EMA uses milliseconds. Nothing is auto-applied.

| Type | Settings |
| --- | --- |
| `lowpass`, `highpass` | `frequencyHz`, optional `q` (default 1/âˆš2); second order |
| `bandpass` | `frequencyHz`, `q`; constant 0 dB peak |
| `notch`, `allpass` | `frequencyHz`, `q` |
| `peak`, `lowshelf`, `highshelf` | `frequencyHz`, `q`, `gainDb`; cookbook Q parameterization |
| `butterworth-lowpass`, `butterworth-highpass` | `frequencyHz`, even `order` 2â€“12 (default 4); distinct Q per SOS section |
| `bandpass-range` | `lowHz`, `highHz`, even `order` per edge; highpass/lowpass cascade, total order twice edge order |
| `mains` | `frequencyHz` 50/60, `harmonics` 1â€“16, `q` (default 30); harmonics strictly below Nyquist only |
| `dc-block` | `frequencyHz` sets exponential pole radius; first order with normalized Nyquist gain, not an exact -3 dB cutoff |
| `moving-average`, `moving-rms` | `samples` 1â€“65536; include current sample; startup divides by available samples |
| `median` | `samples` 1â€“101; trailing median, middle-pair average for even windows; explicitly alters spikes |
| `ema` | `timeConstantMs`; starts at first finite sample |
| `rectify` | Absolute value |
| `affine` | `scale`, optional `offset`, required `outputUnit`; zero scale is valid |
| `fir` | Explicit `coefficients`, 1â€“4096 taps; zero initial history |

`designFIRLowpass(cutoffHz, sampleRateHz, taps=63)` produces a normalized Hamming-windowed sinc. `designBiquad` returns normalized coefficients; `biquadResponse` reports magnitude/phase.

`createFilter(spec, rate)` exposes lower-level `step`/`reset`; invalid-data/lifecycle handling belongs to `SignalProcessor`.

Cutoffs must lie strictly between DC and Nyquist; unstable/numerically degenerate biquads are rejected. Invalid mains fundamentals fail; out-of-range harmonics are omitted. These are causal filters with delay and startup transients. Symmetric lowpass FIR delay is `(taps-1)/2` samples.

Other filters have their respective phase/window delays. `bandpass-range` is explicitly an edge cascade, not a transformed Butterworth bandpass.

`filterPresets` offers inspectable EEG, PPG, EMG, EMG RMS-envelope and accelerometer starting configurations. Tune to hardware/rate/analysis; they are not validated clinical pipelines. Accelerometer smoothing retains gravity/DC.

Offline zero-phase filters, anti-aliased resampling, spectral/coherence analysis, artifact classification, pulse detection and HRV are separate future processors.

## Workers

```js
import { createBrowserSignalProcessor } from 'health-codec/browser';

const processor = createBrowserSignalProcessor(config, { maxInFlight: 2 });
await processor.ready;

try {
  const result = await processor.process(block); // default clones input
  // await processor.process(nextBlock, { transfer: true }); // detaches input
} finally {
  processor.close();
}
```

Node uses `createNodeSignalProcessor` from `health-codec/node` with the same methods. Browser builds never import Node modules. Preserve the worker files' relative paths when copying `dist`; browser bundlers can supply `workerUrl`. CSP must permit the module worker.

No Blob worker, eval or code serialization is used.

Await `ready` first. One message contains one block. Default maximum outstanding work is two requests (1â€“32 configurable); excess requests reject with `BackpressureError` without detaching their input. The producer chooses to wait, reduce work, or explicitly drop/record gaps.

There is no unbounded queue. Default deadline is 30 seconds per outstanding request. Failure, timeout or `close()` rejects pending promises, removes listeners and terminates the worker. No idle timers run.

Transfer mode requires full, exclusively owned ArrayBuffers and detaches every alias. Partial views/shared buffers are rejected. Results transfer back from in-place worker processing. Low-rate BPM generally benefits from direct parsing; worker message costs can exceed the computation.

Serial acquisition should keep reads/decoding/DSP together where supported.

## Supporting tools and heart rate

`SampleRing`: fixed-capacity FIFO, overflow throws without dropping unread values. `FixedFrameDecoder`: fixed-size framing across arbitrary byte splits; at most one partial frame retained, no synchronization/checksum discovery. `readInt24`: slice-safe ADC decoding with explicit endianness.

`sampleTime`: clock-domain arithmetic. `signalStats`: mean/population variance/RMS/range/invalid count. `vectorMagnitude`: three same-unit axes.

Call `connectHeartRate` directly from a user gesture on a Web Bluetooth browser over HTTPS/localhost, supplying `targetUserId`, `connectionId`, `onMeasurement`, optional `signal`, `onError`, `onDisconnect`. It returns idempotent `close()`, immutable source metadata and connection state.

Chooser/GATT races and late resources are cleaned up. Notification shutdown has a 1000 ms default deadline (1â€“5000 configurable). An existing GATT session is rejected rather than taken over. AbortSignal cannot dismiss the chooser; a device returned after cancellation is not connected.

The decoder preserves unsigned UINT8/UINT16 BPM, contact flags, optional accumulated kJ, every RR interval in packet order (exact conversion from 1/1024 s to ms) and DataView offsets. `timestamp` is host Unix-ms receipt time.

Zero/implausible intervals remain visible for later quality analysis; RR is never fabricated from BPM.

## Threaded serial

```js
import { connectSerial } from 'health-codec/local/serial';

connectButton.onclick = async () => {
  connection = await connectSerial({
    targetUserId: authorizedParticipantId,
    connectionId: crypto.randomUUID(),
    deviceId: 'my-logical-sensor',
    filters: [{ usbVendorId: YOUR_USB_VENDOR_ID }],
    open: { baudRate: 115200, bufferSize: 65536 },
    profile: 'interleaved',
    settings: {
      sampleRateHz: 100,
      format: 'int16',
      littleEndian: true,
      channels: [{ key: 'ppg', unit: 'count' }],
    },
    batchSamples: 128,
    maxInFlight: 2,
    processing: { channels: { ppg: filterPresets.ppg() } },
    async onBlock(block) {
      await boundedRecorder.write(block);
    },
    onError: showError,
    onDisconnect: showDisconnected,
  });
};
// await connection.close(); an AbortSignal is also supported.
```

The chooser stays on the UI thread; the selected port is opened/read/framed/decoded/filtered/closed inside a dedicated worker. `interleaved` means one headerless fixed-width sample per channel per frame, explicitly configured as int16/int24/float32 and endian order.

It does not decode arbitrary vendor devices. Arbitrary read splits and DataView offsets are supported; partial frames are bounded. End-of-stream flushes a partial sample batch, but a truncated byte frame is an error. No device commands or auto-reconnects run.

USB vendor/product IDs are not unique physical identities. The worker uses `getPorts()` and requires exactly one authorized port matching the selection; ambiguity/unavailability fails without opening anything. Already-open ports are rejected.

`deviceId` is an application-assigned logical identity, not a discovered serial number. Web Serial requires a supported secure-context browser with dedicated-worker support. Node serial/Capacitor adapters remain separate work.

[Web Serial worker availability](https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API).

The session retains at most one input chunk (default maximum 1 MiB), one partial frame, one assembling batch and a bounded number of transferred batches (default two). Acknowledgments are sent after `onBlock` resolves; acquisition pauses when capacity is exhausted.

This bounds application queues but cannot stop every physical sensor or prevent OS/device buffer overflow. No dropped hardware samples can be detected from headerless data without device counters. Sequence numbers count emitted blocks.

The `host-estimated:<connectionId>` clock anchors the first complete frame to host time and extrapolates from the configured rate; it is not a device clock or clock synchronization.

Setup has a default 10-second worker deadline; close has a default 1-second deadline, then terminates the worker and reports a timeout. Close cancels blocked reads, releases the reader lock, and closes only a port opened by this session. Late opens are cleaned up.

As with Bluetooth, AbortSignal cannot dismiss the browser chooser. Async consumer failures stop acquisition. Already-running consumer work is owned by the host and must handle its own cancellation.

Custom codecs are ordinary imported object modules in an application-built worker:

```js
// my-serial-worker.js, built as an ESM worker
import {
  startSerialWorker,
  interleavedProfile,
} from 'health-codec/local/serial-worker';
import { mySensorProfile } from './my-sensor-profile.js';

startSerialWorker({
  interleaved: interleavedProfile,
  mySensor: mySensorProfile,
});
// Host: profile:'mySensor', settings:{...}, workerUrl:new URL('./my-serial-worker.js', import.meta.url)
```

A raw interleaved profile has `create(settings)` returning `frameBytes`, `sampleRateHz`, channel key/unit definitions, and `decodeFrame(view, offset, outputChannels, sampleIndex)`. Decode directly into the provided batch; do not retain buffers. Header/CRC validation can throw.

This seam supports fixed-size frames at one sample rate. The separate [device-profile worker API](../sensors/DEVICE-PROFILES.md) supplies declared vendor framing, variable payloads, sparse multi-rate fields and original counters/clocks.

Code stays in modules; no functions are shipped as strings. Physical serial hardware/driver behavior remains unverified.

## Evidence and coverage

Serve `examples/signals.html` and `examples/heart-rate.html` over localhost. Samples are labeled synthetic and neither saved nor uploaded. The signal example uses an actual browser module worker.

Android SDK/bridge emulator checks are recorded separately; physical sensors, iOS builds and authenticated partner APIs remain untested. Benchmarks state copy mode and startup policy; CPU/worker timings do not establish hardware throughput, battery use or network latency.

Signal plots use `uplot-webgpu` 0.2.0 with typed arrays, shared scales, native cursor/zoom, resize handling and explicit chart destruction. The chart bundle loads on the first plotted sample, separately from the API; there is no continuous animation loop.

A browser without WebGPU reports chart unavailability while processing can still complete. This version's npm tarball contains source entries rather than its advertised `dist` entry/CSS, so the example imports its published `index.js` and `scripts/uPlot.css` explicitly.

The detailed reference-tool audit and deferred capability map are in [reference-audit.json](../../evidence/audits/reference-audit.json). Market candidates are tracked separately in the workspace's `docs/device-coverage-inventory.json`.

Sources: [W3C/RBJ formulas](https://www.w3.org/TR/audio-eq-cookbook/), [SciPy Butterworth SOS guidance](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.butter.html), [FIR design](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.firwin.html), [Bluetooth Heart Rate Service](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/HRS_v1.0/out/en/index-en.html), [device-decoder](https://github.com/joshbrew/device-decoder).
