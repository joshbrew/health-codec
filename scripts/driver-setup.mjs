import { readFileSync } from 'node:fs';

const tick = (value) => '`' + value + '`';
const pkg = (name) =>
  JSON.parse(
    readFileSync(
      new URL('../packages/' + name + '/package.json', import.meta.url),
    ),
  );
const archive = (name) =>
  './release/' + name + '-' + pkg(name).version + '.tgz';
const core = archive('health-codec');
const node = archive('health-codec-node');
const zepp = archive('health-codec-zepp');

const platform = {
  'apple-health':
    'For HealthKit, build the iOS app with HealthKit access and a usage description. Supply your bridge or install health-codec-native. Ask the wearer for read access to the requested data.',
  'health-connect':
    'Build the Android app with Health Connect permissions and your bridge or health-codec-native. Check availability and request access on the phone.',
  'wear-os':
    'Pair the watch, install the watch app and connect your phone bridge. Use health-codec-wear for the companion implementation.',
  samsung:
    'Choose phone history through Health Connect or the paired watch bridge. The watch route uses health-codec-wear. Check separate Samsung SDK access before enabling its sensors.',
  zepp: 'Install the watch app and pair the companion first for live uploads. For stored snapshots, connect the authorized account or archive reader. The optional Google OAuth host uses google-auth-library@11.3.1.',
  'capacitor-haptics':
    'Connect the Capacitor Haptics plugin in the native app and supply the plugin instance.',
  'android-haptics':
    'Build the Android host with health-codec-android-haptics or provide its bridge contract.',
  'apple-haptics':
    'Build the selected Apple target with health-codec-apple-haptics or supply a compatible host.',
  'windows-haptics':
    'Build the Windows host with health-codec-windows-haptics or supply a compatible host.',
  'meta-haptics':
    'Supply the OpenXR host and runtime. See health-codec-openxr for the bridge.',
  manus:
    'Use the MANUS runtime and a configured host. The companion package is health-codec-manus.',
  senseglove:
    'Connect the vendor runtime through your own bridge or health-codec-senseglove.',
  'pupil-core':
    'For the Node ZeroMQ transport install zeromq@6.8.0 and enable the remote endpoint in Pupil Capture.',
  emotiv:
    'The Node Cortex secure socket uses ws@8.22.0 and a running, authorized Cortex service.',
  neon: 'The optional Node status socket uses ws@8.22.0. The data socket can use a native WebSocket.',
  haptx:
    'For the Node ROS 2 host install rclnodejs@2.2.0, source ROS 2 and generate the matching haptx_interfaces.',
  teslasuit:
    'For the experimental Node SDK binding install koffi@3.3.3 and provide the approved vendor runtime.',
  snirf: 'For the Node HDF5 file worker install h5wasm@0.10.3.',
  nirs: 'The optional Node LSL inlet needs koffi@3.3.3, liblsl and a running publisher.',
  ismrmrd:
    'Only the optional Node HDF5 reader needs Python 3.11+ with h5py==3.15.1. Binary file and TCP routes are separate.',
  wfdb: 'For FLAC records supply Python with SoundFile, NumPy and libFLAC.',
};
const nodeInputs = {
  'brainaccess/sdk': 'Python and the matching BrainAccess SDK library',
  'dsi/sdk': 'the approved DSI SDK and its native library',
  'tmsi/saga': 'Python and the matching TMSi SAGA SDK',
  'tmsi/apex': 'Python and the matching TMSi APEX SDK',
  bertec: 'Python and the compatible Bertec library',
  clarius:
    'Python 3.11+, the Cast library and the authorized scanner endpoint',
  eyelink: 'the configured EyeLink host and Python with pylink',
  'heartmath/emdb': 'Python and the selected emWave database',
  openice: 'Python 3.11+ and RTI Connector 1.2.4',
  sdc: 'Python 3.10–3.14 and sdc11073==3.0.0',
  orbbec: 'Python with the matching Orbbec SDK',
  realsense: 'Python with pyrealsense2',
  'tobii-pro': 'Python with the compatible Tobii Pro SDK',
  plux: 'Python 3.10+ and a matching PLUX SDK module',
  powerlab:
    'Windows Python 3.10–3.15 with pywin32==312 and a running licensed LabChart 8',
  'force-dimension/device': 'Python and the Force Dimension runtime',
  'novint-falcon/device':
    'Python, the chosen backend library and matching firmware',
  'openhaptics/device': 'Python, the bridge library and OpenHaptics runtime',
  'ultraleap-haptics/device': 'Python and the matching Ultraleap library',
};
const lsl = new Set([
  'lsl',
  'artinis',
  'nirx',
  'obelab',
  'brainaccess',
  'dsi',
  'neuroelectrics/lsl',
  'smarting',
  'tmsi',
  'mentalab',
]);
export function routeSetup(h) {
  const route = h.import.replace(/^health-codec-node\//, '');
  if (route !== h.import) {
    let need = nodeInputs[route];
    if (lsl.has(route)) need = 'koffi@3.3.3, liblsl and a running publisher';
    if (['profiles', 'brainflow'].includes(route))
      need =
        'koffi@3.3.3 and the BrainFlow BoardController library for your platform';
    if (route.endsWith('/snirf'))
      need = 'h5wasm@0.10.3 and the selected SNIRF file';
    return (
      '**Node host** · ' +
      tick('health-codec-node') +
      (need ? ' requires ' + need : '') +
      '.'
    );
  }
  if (h.import.startsWith('health-codec-zepp/'))
    return (
      '**Watch data** · Use ' +
      tick('health-codec-zepp') +
      ' with the core package.'
    );
  if (h.import.startsWith('health-codec/files/'))
    return '**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.';
  if (h.usage.client)
    return '**Account data** · Run the client on a trusted host. Keep credentials there and handle renewals in the app.';
  if (h.name === 'profileSerialDevice')
    return '**Serial** · Request the port from a button on HTTPS or localhost, or supply a compatible adapter.';
  if (
    [
      'profileBleDevice',
      'heartRateDevice',
      'polarDevice',
      'polarPpiDevice',
      'bangleDevice',
      'standardBleDevice',
    ].includes(h.name)
  )
    return '**Bluetooth** · Use Web Bluetooth on HTTPS or localhost from a button, or inject a compatible adapter.';
  return '';
}

export function installation(m) {
  if (!m.commonHandles?.length && m.access?.kind === 'access-gated')
    return '';
  const all = [
    ...m.routes.flatMap((r) => r.entrypoints || []),
    ...(m.commonHandles || []).map((h) => h.import),
  ];
  const hasNode = all.some((s) => s.startsWith('health-codec-node'));
  const hasCore = all.some((s) => s.startsWith('health-codec/'));
  const hasZepp = m.id === 'zepp';
  const parts = [
    '## What to install',
    'Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy ' +
      tick('release/') + ' into your app folder and run ' +
      (hasNode && hasCore ? 'one of these commands there.' : 'this command there.'),
  ];
  const lines = [];
  if (hasCore && !hasZepp) lines.push('npm install ' + core);
  if (hasNode)
    lines.push(
      (lines.length ? '# For the Node host, use this instead\n' : '') +
        'npm install ' +
        core +
        ' ' +
        node,
    );
  if (hasZepp) lines.push('npm install ' + core + ' ' + zepp);
  if (!lines.length) throw Error(m.id);
  parts.push('~~~sh\n' + lines.join('\n\n') + '\n~~~');
  if (hasNode)
    parts.push(
      'Run ' +
        tick('health-codec-node') +
        ' imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).',
    );
  if (m.routes.some((r) => r.kind === 'bluetooth'))
    parts.push(
      'For browser Bluetooth, use HTTPS or localhost and start pairing from a user action. For a Capacitor app, follow the [Bluetooth plugin and permission setup](../../../docs/sensors/CAPACITOR-BLE.md).',
    );
  if (platform[m.id]) parts.push(platform[m.id]);
  return parts.join('\n\n');
}
