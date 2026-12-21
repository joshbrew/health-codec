# Read your first heart rate recording

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [1. Choose where to run it](#1-choose-where-to-run-it)
- [2. Read three samples](#2-read-three-samples)
- [3. Follow the code](#3-follow-the-code)
- [Choose a device](#choose-a-device)
- [A local browser device](#a-local-browser-device)
- [Build the local packages](#build-the-local-packages)

</details>
<!-- end guide navigation -->

You can run this example without a watch, account or internet connection. It reads three made-up heart rates from a short recording.

## 1. Choose where to run it

Use [Node.js](https://nodejs.org/en/download) 22.18 or newer.

- **In this repository**, open a terminal in `packages/health-codec`. The built files are already included.
- **In your own app**, copy the [release folder](#build-the-local-packages) into your app and run the install command below.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

## 2. Read three samples

Save this as `pulse.mjs` in the folder you chose. The first line in the sample file is its start time. The second line says there is one sample per second. The last three lines are heart rates in beats per minute.

~~~js
import { createHealthApi } from 'health-codec/api';
import { empaticaE4Device } from 'health-codec/files/empatica';

const csv = '1700000000\n1\n70\n71\n72\n';
const sensor = empaticaE4Device({ HR: () => csv });
const health = createHealthApi({ sensor });

try {
  const device = await health.start('sensor', {});
  const result = await device.getHeartRate();

  if (result.status !== 'ok') {
    throw new Error(result.status);
  }

  console.log(Array.from(result.data.heartRate.values));
} finally {
  await health.close();
}
~~~

Run the file.

~~~sh
node pulse.mjs
~~~

You should see **`[ 70, 71, 72 ]`**. Change `72` to `85` in the sample file and run it again to see the last value change.

One read returned three samples because this driver reads a block of the file at a time. A live strap usually sends one heart rate per update.

## 3. Follow the code

| Step | What happens |
| --- | --- |
| `empaticaE4Device({ HR: () => csv })` | The driver knows how to read this file format. It calls your function to get the heart rate file. |
| `createHealthApi({ sensor })` | You choose the name `sensor`. You can register other devices under different names. |
| `health.start('sensor', {})` | Open the source. This example needs no extra settings. |
| `device.getHeartRate()` | Ask for a reading and check its status before using the data. |
| `health.close()` | Release the resources, even if a step failed. |

To read a longer file, use the [Empatica recording example](../../src/integrations/empatica/README.md#subscribe-to-readings). To try a live sensor, continue below.

## Choose a device

Find your model in the [driver directory](../../src/integrations/README.md). Its page tells you what to install, what to pass to `start` and which fields to expect.

| I want to… | Start here |
| --- | --- |
| See every update from a Bluetooth strap | [Connect in the browser](#a-local-browser-device) |
| Wait for a group of readings | [Collect one batch](../api/RECORDING.md#wait-for-a-batch) |
| Keep a rolling history for a chart | [Record batches](../api/RECORDING.md#collect-samples-in-batches) |
| Read sleep records from an account | [Try Oura with sample data](../../src/integrations/oura/README.md#try-it-without-a-device-or-account) |
| Read an EEG stream | [LSL](../../src/integrations/lsl/README.md) or [BrainFlow](../../src/integrations/brainflow/README.md) |

## A local browser device

This example needs a heart rate strap and a browser that supports [Web Bluetooth](https://developer.mozilla.org/en-US/docs/Web/API/Web_Bluetooth_API). Use a secure page such as localhost or HTTPS. In your app’s browser module, use the imports below with your bundler.

~~~js
import { createHealthApi } from 'health-codec/api';
import { heartRateDevice } from 'health-codec/api/local/heart-rate';

export async function connectStrap(targetUserId) {
  const health = createHealthApi({ strap: heartRateDevice() });

  try {
    const strap = await health.start('strap', {
      targetUserId,
      connectionId: crypto.randomUUID(),
    });

    let count = 0;

    const live = strap.subscribe('heartRate', (reading) => {
      console.log(reading.hr, 'beats per minute');
      return ++count < 10;
    });

    const end = await live.done;

    if (end.reason === 'error') {
      throw end.error;
    }
  } finally {
    await health.close();
  }
}
~~~

Call `connectStrap(userId)` from your Connect button. Pass the ID your app uses for the wearer. Choose the strap when prompted. The callback returns `false` on the tenth reading and the connection closes.

For continuous readings and a Stop button, see [Show each reading](../api/RECORDING.md#show-each-reading).

## Build the local packages

Skip this step if you already have the archives. To create them, run these commands once from the repository root.

~~~sh
npm run setup
npm run build
npm run release:local
~~~

Copy the resulting `release/` folder into your app. The [installation guide](BACKENDS.md) explains which additional packages you need for native hardware or a phone.

[More runnable examples](../../examples/README.md) · [Device setup](../api/DEVICE-ACCESS.md) · [API reference](../api/API.md)
