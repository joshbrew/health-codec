import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { copyFile, mkdir, readFile, readdir, unlink } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
execFileSync(process.execPath, [join(dirname(require.resolve('typescript/package.json')), 'bin/tsc'), '-p', 'tsconfig.json'], { cwd: root, stdio: 'inherit' });
const shared = { absWorkingDir: root, bundle: true, format: 'esm', target: 'es2022', treeShaking: true, logLevel: 'warning' };
// Pure pinned Ultraleap SDK ABI snapshots;no native library,USB or emitter dependency.
await build({...shared,platform:'browser',entryPoints:['src/local/ultraleap-haptics.ts'],outbase:'src',outdir:'dist'});
// Pure pinned Novint Falcon firmware/FTDI tools;no native driver or firmware dependency.
await build({...shared,platform:'browser',entryPoints:['src/local/novint-falcon.ts'],outbase:'src',outdir:'dist'});
// Pure pinned OpenHaptics ABI/read tools;no SDK,OpenGL or scheduler dependency.
await build({...shared,platform:'browser',entryPoints:['src/local/openhaptics.ts'],outbase:'src',outdir:'dist'});
// Pure Force Dimension ABI/selected read tools;no native SDK dependency.
await build({...shared,platform:'browser',entryPoints:['src/local/force-dimension.ts'],outbase:'src',outdir:'dist'});
// Pure version-pinned Haply native protocol toolbox;no service or optional backend.
await build({...shared,platform:'browser',entryPoints:['src/local/haply.ts'],outbase:'src',outdir:'dist'});
// Pure pull-based Meta asset/DSP pipeline; no native SDK or global hardware acquisition.
await build({...shared,platform:'browser',entryPoints:['src/local/meta-haptics.ts'],outbase:'src',outdir:'dist'});
// Source ownership is by integration; compiled public entry locations stay stable.
// Resolve by canonical file identity so moved implementations still share error classes and worker URLs.
const publicExternal = mappings => ({name:'stable-public-imports',setup(builder){
  const targets = new Map(mappings.map(([source,output])=>[resolve(root,source),output]));
  const shims = new Map();
  builder.onResolve({filter:/^\./},args=>{if(args.kind==='entry-point')return;
    const absolute=resolve(args.resolveDir,args.path),target=targets.get(absolute)??targets.get(absolute.replace(/\.js$/,'.ts'));
    if(target&&args.importer){if(!shims.has(args.importer))shims.set(args.importer,readFileSync(args.importer,'utf8').startsWith('/** Compatibility entry.'));if(shims.get(args.importer))return;}
    return target?{path:target,external:true}:undefined;});
}});
// One canonical selected Haply connection and error identity across direct/common imports.
await build({...shared,platform:'browser',plugins:[publicExternal([['src/integrations/haply/error.ts','./haply.js'],['src/integrations/haply/ws.ts','./haply.js'],['src/integrations/haply/http.ts','./haply.js']])],entryPoints:['src/local/haply-connection.ts'],outbase:'src',outdir:'dist'});
await build({...shared,platform:'browser',plugins:[publicExternal([['src/integrations/haply/error.ts','./haply.js'],['src/integrations/haply/ws.ts','./haply.js'],['src/integrations/haply/connection.ts','./haply-connection.js'],['src/api/index.ts','../api/index.js'],['src/api/pull.ts','../api/pull.js']])],entryPoints:['src/local/haply-device.ts'],outbase:'src',outdir:'dist'});
// The combined entries re-export the same modules used by single-device apps.
// Derive the source list from public exports so each new entry is built and checked.
const exportsMap = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).exports;
const factoryEntries = Object.entries(exportsMap)
  .filter(([key, value]) =>
    key.startsWith('./api/') && value.import?.startsWith('./dist/integrations/'))
  .map(([, value]) => value.import.replace('./dist/', 'src/').replace(/\.js$/, '.ts'));
await build({
  ...shared, platform: 'browser', entryPoints: factoryEntries,
  plugins: [publicExternal([
    ['src/api/index.ts', '../../api/index.js'],
    ['src/api/configured.ts', '../../api/configured.js'],
    ['src/api/callback.ts', '../../api/callback.js'],
    ['src/integrations/banglejs/bluetooth/index.ts', '../../local/bangle/index.js'],
    ['src/integrations/polar/bluetooth/index.ts', '../../local/polar/index.js'],
  ])],
  outbase: 'src', outdir: 'dist',
});
await build({
  ...shared, bundle: false, platform: 'browser',
  entryPoints: ['src/api/local.ts', 'src/api/sources.ts', 'src/api/configured.ts', 'src/api/native-health.ts'],
  outbase: 'src', outdir: 'dist',
});
// Pure shared callback bridge;one-device consumers need not import BLE/serial registrations.
await build({...shared,platform:'browser',plugins:[publicExternal([['src/api/index.ts','./index.js']])],entryPoints:['src/api/callback.ts'],outbase:'src',outdir:'dist'});
// One public pull engine;single-device users need not load the BLE/serial registration barrel.
await build({...shared,platform:'browser',plugins:[publicExternal([['src/api/index.ts','./index.js'],['src/api/callback.ts','./callback.js']])],entryPoints:['src/api/pull.ts'],outbase:'src',outdir:'dist'});
await build({...shared,platform:'browser',plugins:[publicExternal([['src/api/index.ts','../api/index.js'],['src/local/haptics-cue-session.ts','./haptics-cue-session.js'],['src/local/haptics-owner.ts','./haptics-owner.js']])],entryPoints:['src/local/openxr-pcm.ts','src/local/bhaptics.ts','src/local/senseglove.ts'],outbase:'src',outdir:'dist'});
const fileExternal = publicExternal([['src/files/edf-device.ts','./edf-device.js'],['src/files/snirf.ts','./snirf.js'],
  ['src/files/xml.ts','./xml.js'],['src/files/avro.ts','./avro.js'],['src/files/binary.ts','./binary.js'],['src/files/csv.ts','./csv.js'],['src/integrations/cronometer/files/cronometer.ts','./cronometer.js'],['src/integrations/myfitnesspal/files/myfitnesspal.ts','./myfitnesspal.js']
]);
const cloudExternal = publicExternal([['src/cloud/helpers.ts','./helpers.js']]);
await build({ ...shared, platform: 'browser', entryPoints: ['src/cloud/helpers.ts'], outbase: 'src', outdir: 'dist' });
await build({ ...shared, platform: 'browser', plugins: [cloudExternal], entryPoints: ['src/cloud/index.ts'], outbase: 'src', outdir: 'dist' });
const localExternal = publicExternal([['src/integrations/polar/bluetooth-device.ts','../integrations/polar/bluetooth-device.js'],['src/integrations/wear-os/device.ts','../local/wear/device.js'],['src/api/pull.ts','./pull.js'],['src/api/callback.ts','./callback.js'],['src/transports/bluetooth/command-gatt.ts','./command-gatt.js'],
  ['src/integrations/banglejs/bluetooth/index.ts','../local/bangle/index.js'],['src/integrations/polar/bluetooth/index.ts','../local/polar/index.js'],['src/integrations/wear-os/native/index.ts','../local/wear/index.js']
]);
const files = await build({ ...shared, plugins:[fileExternal], platform: 'browser', metafile: true, entryPoints: ['src/files/telemed.ts','src/files/clarius.ts','src/files/openlifu.ts','src/files/kistler.ts','src/files/amti.ts','src/files/tekscan.ts','src/files/nirx.ts','src/files/artinis.ts','src/files/obelab.ts','src/files/heartmath-emdb.ts','src/files/biograph.ts','src/files/neuroelectrics-nedf.ts','src/files/philips-pap.ts','src/files/resmed.ts','src/files/unisens.ts','src/files/wfdb.ts','src/files/bids.ts','src/files/ismrmrd-hdf5.ts','src/files/nifti.ts','src/files/empatica.ts','src/files/avro.ts','src/files/fit.ts', 'src/files/fit-worker.ts', 'src/files/cronometer.ts', 'src/files/cronometer-worker.ts', 'src/files/csv.ts', 'src/files/myfitnesspal.ts', 'src/files/myfitnesspal-worker.ts','src/files/binary.ts','src/files/edf-device.ts','src/files/edf.ts','src/files/xdf.ts','src/files/xml.ts','src/files/health-xml.ts','src/files/recording-worker.ts'], external: ['./fit.js', './cronometer.js', './myfitnesspal.js', './csv.js','./binary.js','./edf.js','./xdf.js','./xml.js','./health-xml.js','./avro.js','./empatica.js'], outbase: 'src', outdir: 'dist' });
if (Object.keys(files.metafile.inputs).some(p => /node_modules|device.decoder|garmin.fit/.test(p))) throw new Error('File readers must have no runtime dependencies');
await build({ ...shared, platform: 'browser', plugins:[publicExternal([['src/integrations/cronometer/files/cronometer-worker.ts','../files/cronometer-worker.js'],['src/integrations/myfitnesspal/files/myfitnesspal-worker.ts','../files/myfitnesspal-worker.js']])], entryPoints: ['src/workers/fit-browser.ts', 'src/workers/cronometer-browser.ts', 'src/workers/myfitnesspal-browser.ts','src/workers/recording-browser.ts'], external: ['../files/fit-worker.js', '../files/cronometer-worker.js', '../files/myfitnesspal-worker.js','../files/recording-worker.js'], outbase: 'src', outdir: 'dist' });
// The main thread keeps synchronous profile lookup. Worker startup imports a single packaged decoder.
await build({ ...shared, platform: 'browser',
  entryPoints: (await readdir(new URL('../src/integrations/', import.meta.url), { withFileTypes: true }))
    .filter(entry => entry.isDirectory())
    .map(entry => `src/integrations/${entry.name}/profile.ts`)
    .filter(path => existsSync(resolve(root, path))),
  outbase: 'src', outdir: 'dist' });
const devices = await build({ ...shared, platform: 'browser', metafile: true,
  entryPoints: ['src/local/capacitor.ts', 'src/local/devices/index.ts', 'src/local/devices/profiles.ts',
    'src/local/devices/client.ts', 'src/local/devices/stream.ts', 'src/local/devices/worker.ts',
    'src/local/devices/worker-client.ts', 'src/local/devices/worker-runtime.ts', 'src/local/devices/profile-loader.ts',
    'src/workers/device-browser.ts', 'src/workers/pupil-core-image-browser.ts'],
  external: ['./profiles.js', './client.js', './stream.js', './worker-client.js', './worker-runtime.js', './profile-loader.js',
    '../local/devices/worker-runtime.js', '../../integrations/*/profile.js'],
  outbase: 'src', outdir: 'dist' });
if (Object.keys(devices.metafile.inputs).some(p => /node_modules|device.decoder|graphscript/.test(p))) throw new Error('Device protocols must have no runtime dependencies');
const serialExternal = publicExternal([['src/integrations/viatom/types.ts','./viatom-types.js'],['src/integrations/viatom/ownership.ts','./viatom-ownership.js'],['src/local/viatom/bp2w.ts','./viatom/bp2w.js'],['src/local/viatom/lpbp2w.ts','./viatom/lpbp2w.js'],['src/local/viatom/airbp.ts','./viatom/airbp.js'],['src/local/viatom/bp3.ts','./viatom/bp3.js'],['src/local/viatom/bpm188.ts','./viatom/bpm188.js'],['src/local/viatom/pc60.ts','./viatom/pc60.js'],['src/local/viatom/pc66.ts','./viatom/pc66.js'],['src/local/viatom/pc68.ts','./viatom/pc68.js'],['src/local/viatom/pf-pod.ts','./viatom/pf-pod.js'],['src/local/viatom/pf10aw1.ts','./viatom/pf10aw1.js'],['src/local/viatom/oxysmart.ts','./viatom/oxysmart.js'],['src/local/viatom/sp20.ts','./viatom/sp20.js'],['src/local/viatom/pulsebit.ts','./viatom/pulsebit.js'],['src/local/viatom/ecg-models.ts','./viatom/ecg-models.js'],['src/local/viatom/ecn.ts','./viatom/ecn.js'],['src/local/viatom/bbsm-bs1.ts','./viatom/bbsm-bs1.js'],['src/local/viatom/ventilator.ts','./viatom/ventilator.js'],['src/local/viatom/lpm311.ts','./viatom/lpm311.js'],['src/local/viatom/lem.ts','./viatom/lem.js'],['src/local/viatom/vtm20f.ts','./viatom/vtm20f.js'],['src/local/viatom/vcomin.ts','./viatom/vcomin.js'],['src/local/viatom/fhr666.ts','./viatom/fhr666.js'],['src/local/viatom/md1000.ts','./viatom/md1000.js'],['src/local/viatom/ad5.ts','./viatom/ad5.js'],['src/local/viatom/poctor.ts','./viatom/poctor.js'],['src/local/viatom/pc300.ts','./viatom/pc300.js'],['src/local/viatom/pc100.ts','./viatom/pc100.js'],['src/local/viatom/bioland.ts','./viatom/bioland.js'],['src/local/viatom/ap20.ts','./viatom/ap20.js'],['src/local/viatom/aoj20a.ts','./viatom/aoj20a.js'],['src/local/viatom/oxy-models.ts','./viatom/oxy-models.js'],['src/local/viatom/oxy-s3.ts','./viatom/oxy-s3.js'],['src/local/viatom/oxy-s2.ts','./viatom/oxy-s2.js'],['src/local/viatom/oxy-si.ts','./viatom/oxy-si.js'],['src/local/viatom/oxy2-models.ts','./viatom/oxy2-models.js'],['src/local/viatom/oxy-fe60.ts','./viatom/oxy-fe60.js'],['src/local/byte-session.ts','./byte-session.js'],['src/transports/serial/byte-port.ts','./serial-port.js'],['src/local/ports.ts','./ports.js']]);
const browser = await build({ ...shared, plugins:[serialExternal,publicExternal([['src/transports/serial/worker.ts','../local/serial-worker.js'],['src/transports/bluetooth/command-gatt.ts','./command-gatt.js'],['src/local/osc.ts','./osc.js'],['src/local/datagrams.ts','./datagrams.js'],['src/bridges/lsl-profile.ts','../bridges/lsl-profile.js'],['src/files/edf-device.ts','../files/edf-device.js']])], platform: 'browser', metafile: true, entryPoints: ['src/local/interson.ts','src/local/cephasonics.ts','src/local/clarius.ts','src/local/moticon-endpoint.ts','src/local/nirx.ts','src/local/artinis.ts','src/local/moxy.ts','src/local/mendi.ts','src/local/obelab.ts','src/local/smarting.ts','src/local/neuroelectrics-lsl.ts','src/local/neuroelectrics-tcp.ts','src/local/dsi-sdk.ts','src/local/tmsi-apex.ts','src/local/tmsi-saga.ts','src/local/tmsi-sdk.ts','src/local/brainaccess-sdk.ts','src/local/mentalab-wire.ts','src/local/webgazer.ts','src/local/webgazer-frame.ts','src/local/mediapipe.ts','src/workers/mediapipe-browser.ts','src/clinical/arrus.ts','src/clinical/openice.ts','src/clinical/sdc.ts','src/clinical/ihe-pcd.ts','src/clinical/mrd.ts','src/clinical/ismrmrd-xml.ts','src/clinical/ismrmrd.ts','src/clinical/openigtlink.ts','src/clinical/dicomweb.ts','src/clinical/bulk.ts','src/clinical/hl7-v2.ts','src/clinical/fhir.ts','src/clinical/smart.ts','src/clinical/epic.ts','src/local/neuroelectrics.ts','src/local/vernier.ts','src/local/movisens.ts','src/local/nexus.ts','src/local/noraxon.ts','src/local/powerlab.ts','src/local/biopac.ts','src/local/viatom.ts','src/local/sensel.ts','src/local/novel.ts','src/local/moticon.ts','src/local/phidgets.ts','src/local/bertec.ts','src/local/metawear.ts','src/local/command-gatt.ts','src/local/optitrack.ts','src/local/vicon.ts','src/local/osc.ts','src/local/xsens.ts','src/local/datagrams.ts','src/local/orbbec.ts','src/local/realsense.ts','src/local/eyelink.ts','src/local/tobii-pro.ts','src/local/tobii-glasses3.ts','src/local/mentalab.ts','src/local/brainaccess.ts','src/local/tmsi.ts','src/bridges/lsl-profile.ts','src/local/dsi.ts','src/local/brainproducts.ts','src/local/brainalive.ts','src/local/aavaa.ts','src/local/ads1299.ts','src/local/shimmer.ts','src/local/trigno.ts','src/files/snirf.ts','src/local/nirs.ts','src/local/pupil-core.ts','src/local/neon.ts','src/local/serial-port.ts','src/local/openlifu.ts','src/local/nonin.ts','src/local/masimo.ts','src/local/gazepoint.ts','src/local/emotibit.ts','src/local/neurosky.ts','src/local/emotiv.ts','src/local/movesense.ts','src/local/bitalino.ts','src/local/neurosity.ts', 'src/core/index.ts', 'src/api/index.ts', 'src/api/remote.ts', 'src/rpc/wire.ts', 'src/rpc/types.ts', 'src/bridges/index.ts', 'src/bridges/browser.ts', 'src/bridges/gateway-client.ts', 'src/local/index.ts', 'src/local/heart-rate.ts', 'src/local/ports.ts', 'src/local/ant.ts', 'src/local/health/index.ts', 'src/local/polar/index.ts', 'src/local/bangle/index.ts', 'src/local/wear/index.ts', 'src/local/serial.ts', 'src/local/serial-worker.ts', 'src/processing/index.ts', 'src/workers/browser.ts', 'src/workers/signal-browser.ts', 'src/workers/serial-browser.ts', 'src/workers/serial-simulator.ts'], outbase: 'src', outdir: 'dist' });
if (Object.keys(browser.metafile.inputs).some(p => /node_modules|device.decoder|graphscript/.test(p))) throw new Error('Browser modules must have no runtime dependencies');
// The browser gateway loads the canonical processor only when configured for worker-side DSP.
await build({ ...shared, platform: 'browser', entryPoints: ['src/bridges/gateway-worker.ts'],
  external: ['../processing/index.js'], outfile: 'dist/workers/gateway-browser.js' });
await build({...shared,platform:'browser',plugins:[publicExternal([['src/local/ports.ts','./ports.js']])],entryPoints:['src/local/byte-session.ts'],outbase:'src',outdir:'dist'});
// Brand aggregate and isolated BP2W/LP-BP2W/AirBP/BP3/BPM188/PC60/PC66/PC68 entries share error identity and native-link leases.
await build({...shared,platform:'browser',entryPoints:['src/integrations/viatom/types.ts'],outfile:'dist/local/viatom-types.js'});
await build({...shared,platform:'browser',entryPoints:['src/integrations/viatom/ownership.ts'],outfile:'dist/local/viatom-ownership.js'});
await build({...shared,platform:'browser',plugins:[publicExternal([['src/integrations/viatom/types.ts','../viatom-types.js'],['src/integrations/viatom/ownership.ts','../viatom-ownership.js'],['src/transports/bluetooth/command-gatt.ts','../command-gatt.js']])],entryPoints:['src/local/viatom/bbsm-bs1.ts','src/local/viatom/ventilator.ts','src/local/viatom/lpm311.ts','src/local/viatom/lem.ts','src/local/viatom/vtm20f.ts','src/local/viatom/vcomin.ts','src/local/viatom/fhr666.ts','src/local/viatom/md1000.ts','src/local/viatom/ad5.ts','src/local/viatom/poctor.ts','src/local/viatom/pc300.ts','src/local/viatom/pc100.ts','src/local/viatom/bioland.ts','src/local/viatom/ap20.ts','src/local/viatom/aoj20a.ts','src/local/viatom/ecn.ts','src/local/viatom/pulsebit.ts','src/local/viatom/ecg-models.ts','src/local/viatom/bp2w.ts','src/local/viatom/lpbp2w.ts','src/local/viatom/airbp.ts','src/local/viatom/bp3.ts','src/local/viatom/bpm188.ts','src/local/viatom/pc60.ts','src/local/viatom/pc66.ts','src/local/viatom/pc68.ts','src/local/viatom/pf-pod.ts','src/local/viatom/pf10aw1.ts','src/local/viatom/oxysmart.ts','src/local/viatom/sp20.ts','src/local/viatom/oxy-models.ts','src/local/viatom/oxy-s3.ts','src/local/viatom/oxy-s2.ts','src/local/viatom/oxy-si.ts','src/local/viatom/oxy2-models.ts','src/local/viatom/oxy-fe60.ts'],outbase:'src',outdir:'dist'});
// Direct and common registrations use the same standard BLE connection owner.
await build({ ...shared, platform: 'browser', entryPoints: ['src/local/standard/client.ts'], outbase: 'src', outdir: 'dist' });
await build({ ...shared, platform: 'browser', entryPoints: ['src/local/standard/index.ts'], external: ['./client.js'], outbase: 'src', outdir: 'dist' });
// iHealth SDK transport is injected;reuse the canonical callback bridge without a second registry.
await build({...shared,platform:'browser',plugins:[publicExternal([['src/api/local.ts','../api/local.js']])],entryPoints:['src/local/ihealth.ts'],outbase:'src',outdir:'dist'});
// A&D reuses public standard BLE ownership and callback buffering;no duplicate runtime or optional backend.
await build({...shared,platform:'browser',plugins:[publicExternal([['src/local/standard/index.ts','./standard/index.js'],['src/api/local.ts','../api/local.js']])],entryPoints:['src/local/and-medical.ts'],outbase:'src',outdir:'dist'});
// Clinical entries keep shared port errors at their actual local output location.
await build({...shared,platform:'browser',plugins:[publicExternal([['src/local/ports.ts','../local/ports.js']])],entryPoints:['src/clinical/astm.ts'],outbase:'src',outdir:'dist'});
// Atellica reuses the canonical public ASTM runtime/error class rather than bundling a second protocol implementation.
await build({...shared,platform:'browser',plugins:[publicExternal([...['types','codec','application','client','message-client'].map(file=>['src/integrations/astm/'+file+'.ts','./astm.js']),['src/api/pull.ts','../api/local.js']])],entryPoints:['src/clinical/atellica.ts','src/clinical/cobas-c311.ts','src/clinical/sysmex-cs2500.ts','src/clinical/sysmex-cn.ts'],outbase:'src',outdir:'dist'});
// Remote errors retain public class identity across client and server consumers.
await build({...shared,platform:'browser',entryPoints:['src/api/remote.ts'],external:['./index.js','./recording.js','../rpc/wire.js','../rpc/types.js'],outbase:'src',outdir:'dist'});
// Local and remote handles share a single recorder and typed-array implementation.
await build({...shared,platform:'browser',entryPoints:['src/api/index.ts','src/api/recording.ts','src/api/sample-buffer.ts'],external:['./recording.js','./sample-buffer.js'],outbase:'src',outdir:'dist'});
// Keep native entries external: preserve their worker URLs and error-class identity.
const localApi = await build({ ...shared, plugins:[localExternal], platform: 'browser', metafile: true, entryPoints: ['src/api/local-heart-rate.ts','src/api/local-serial.ts','src/api/local-standard-ble.ts','src/api/local-profile-ble.ts','src/api/local-profile-serial.ts','src/api/bridges.ts','src/api/local-sources.ts'], external: ['./index.js','./local.js','./local-heart-rate.js','./local-serial.js','./local-standard-ble.js','./local-profile-ble.js','./local-profile-serial.js','../local/standard/client.js','../local/devices/client.js','../local/devices/profiles.js','../local/devices/worker-client.js', '../bridges/browser.js', '../local/bangle/index.js', '../local/index.js', '../local/serial.js','../local/polar/index.js','../local/standard/index.js','../local/devices/index.js','../local/devices/worker.js','../local/wear/index.js'], outbase: 'src', outdir: 'dist' });
if (Object.keys(localApi.metafile.inputs).some(p => /node_modules|device.decoder|graphscript/.test(p))) throw new Error('Local API bindings must have no runtime dependencies');
const cloudProviders = await build({ ...shared, plugins:[cloudExternal], platform: 'browser', metafile: true, entryPoints: ['src/cloud/ihealth.ts','src/cloud/omron.ts','src/cloud/huawei.ts','src/cloud/empatica.ts','src/cloud/coros.ts','src/cloud/ultrahuman.ts','src/cloud/withings.ts', 'src/cloud/oura.ts', 'src/cloud/whoop.ts', 'src/cloud/whoop-partner.ts', 'src/cloud/polar-accesslink.ts', 'src/cloud/garmin-personal.ts', 'src/cloud/garmin-business.ts', 'src/cloud/strava.ts', 'src/cloud/wahoo.ts', 'src/cloud/concept2.ts', 'src/cloud/intervals.ts', 'src/cloud/ridewithgps.ts', 'src/cloud/nightscout.ts', 'src/cloud/nightscout-storage.ts', 'src/cloud/google-health.ts', 'src/cloud/google-health-webhooks.ts', 'src/cloud/google-health-admin.ts', 'src/cloud/suunto.ts', 'src/cloud/suunto-webhooks.ts', 'src/cloud/trainingpeaks.ts', 'src/cloud/trainingpeaks-admin.ts', 'src/cloud/biostrap.ts', 'src/cloud/biostrap-admin.ts', 'src/cloud/dexcom.ts', 'src/cloud/myfitnesspal.ts', 'src/cloud/myfitnesspal-admin.ts'], external: ['./index.js', './nightscout.js', './google-health.js'], outbase: 'src', outdir: 'dist' });
if (Object.keys(cloudProviders.metafile.inputs).some(p => /node_modules|device.decoder|fitbit.api/.test(p))) throw new Error('Cloud adapters must have no runtime dependencies');
await build({ ...shared, platform: 'node', entryPoints: ['src/node/index.mjs', 'src/node/signal-node.mjs'], outbase: 'src', outdir: 'dist' });
await build({ ...shared, platform: 'node', plugins:[cloudExternal], entryPoints: ['src/cloud/node.mjs', 'src/cloud/store-worker.mjs', 'src/cloud/biostrap-node.mjs', 'src/cloud/dexcom-node.mjs'], external: ['./index.js'], outbase: 'src', outdir: 'dist' });
// Deliberately outside the dependency-free API build. Only the demo loads the GPU chart library.
await build({ ...shared, platform: 'browser', entryPoints: ['examples/signal-chart.js'], outdir: 'dist/examples', minify: true });
await mkdir(new URL('../dist/node/', import.meta.url), { recursive: true });
await copyFile(new URL('../src/node/index.d.ts', import.meta.url), new URL('../dist/node/index.d.ts', import.meta.url));
await copyFile(new URL('../src/cloud/node.d.ts', import.meta.url), new URL('../dist/cloud/node.d.ts', import.meta.url));
await copyFile(new URL('../src/cloud/biostrap-node.d.ts', import.meta.url), new URL('../dist/cloud/biostrap-node.d.ts', import.meta.url));
await copyFile(new URL('../src/cloud/dexcom-node.d.ts', import.meta.url), new URL('../dist/cloud/dexcom-node.d.ts', import.meta.url));
for (const vendor of ['biostrap','dexcom']) {
  await mkdir(new URL(`../dist/integrations/${vendor}/cloud/`,import.meta.url),{recursive:true});
  await copyFile(new URL(`../src/integrations/${vendor}/cloud/${vendor}-node.d.ts`,import.meta.url),new URL(`../dist/integrations/${vendor}/cloud/${vendor}-node.d.ts`,import.meta.url));
}
await build({...shared,platform:'browser',plugins:[publicExternal([['src/api/pull.ts','../api/local.js'],['src/local/byte-session.ts','../local/byte-session.js']])],entryPoints:['src/clinical/mindray-a-series.ts'],outfile:'dist/clinical/mindray-a-series.js'});
// Passive Datex record/framing imports no serial/native backend.
await build({...shared,platform:'browser',plugins:[publicExternal([['src/local/byte-session.ts','../local/byte-session.js'],['src/api/pull.ts','../api/local.js']])],entryPoints:['src/clinical/datex.ts'],outfile:'dist/clinical/datex.js'});
// Clinical feed shares the canonical local datagram owner at its stable relative URL.
const intellivue = await build({...shared,metafile:true,platform:'browser',plugins:[publicExternal([['src/local/datagrams.ts','../local/datagrams.js']])],entryPoints:['src/clinical/intellivue.ts'],outfile:'dist/clinical/intellivue.js'});
if(Object.keys(intellivue.metafile.inputs).some(p=>/node_modules|device.decoder|graphscript/.test(p)))throw new Error('IntelliVue must have no runtime dependencies');
execFileSync(process.execPath, [join(dirname(require.resolve('typescript/package.json')), 'bin/tsc'), '-p', 'tests/tsconfig.cloud.json'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, [join(dirname(require.resolve('typescript/package.json')), 'bin/tsc'), '-p', 'tests/tsconfig.devices.json'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, [join(dirname(require.resolve('typescript/package.json')), 'bin/tsc'), '-p', 'tests/tsconfig.safe-eeg.json'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, [join(dirname(require.resolve('typescript/package.json')), 'bin/tsc'), '-p', 'tests/tsconfig.clinical.json'], { cwd: root, stdio: 'inherit' });
for (const entry of ['cloud/index', 'cloud/withings', 'cloud/oura', 'cloud/whoop', 'cloud/whoop-partner', 'cloud/node', 'cloud/store-worker', 'core/index', 'bridges/index', 'local/index', 'local/health/index', 'local/polar/index', 'local/bangle/index', 'local/wear/index', 'local/serial', 'local/serial-worker', 'processing/index', 'workers/browser', 'node/index']) {
  const bytes = await readFile(new URL(`../dist/${entry}.js`, import.meta.url));
  console.log(`${entry}: ${bytes.length} bytes ESM / ${gzipSync(bytes).length} gzip`);
}
await build({...shared,platform:'browser',plugins:[publicExternal([['src/local/health/catalog.ts','../local/health/index.js'],['src/api/index.ts','./index.js']])],entryPoints:['src/api/health-store-profile.ts'],outbase:'src',outdir:'dist'});
await build({...shared,platform:'browser',plugins:[publicExternal([['src/api/health-store-profile.ts','../api/health-store-profile.js'],['src/local/health/client.ts','./health/index.js']])],entryPoints:['src/local/ringconn.ts','src/local/circular.ts','src/local/samsung.ts','src/local/xiaomi.ts'],outbase:'src',outdir:'dist'});
await build({...shared,platform:'browser',plugins:[publicExternal([['src/integrations/wear-os/native/index.ts','./wear/index.js'],['src/local/wear/index.ts','./wear/index.js'],['src/api/index.ts','../api/index.js']])],entryPoints:['src/local/samsung-running.ts'],outbase:'src',outdir:'dist'});
await build({...shared,platform:'browser',plugins:[publicExternal([['src/api/local.ts','../api/local.js'],['src/api/index.ts','../api/index.js']])],entryPoints:['src/local/helio-strap.ts'],outbase:'src',outdir:'dist'});


// Xiaomi broadcast is isolated from its phone-store profile;reuse the public canonical HR/API runtime.
await build({...shared,platform:'browser',plugins:[publicExternal([['src/api/local.ts','../../api/local.js'],['src/api/index.ts','../../api/index.js']])],entryPoints:['src/local/xiaomi/heart-rate.ts'],outbase:'src',outdir:'dist'});
await build({...shared,platform:'browser',plugins:[publicExternal([['src/api/pull.ts','../../api/pull.js']])],entryPoints:['src/local/wear/device.ts'],outbase:'src',outdir:'dist'});
await build({...shared,platform:'browser',plugins:[publicExternal([['src/api/index.ts','../api/index.js']])],entryPoints:['src/files/tcx.ts'],outbase:'src',outdir:'dist'});
await build({...shared,platform:'browser',plugins:[publicExternal([['src/cloud/helpers.ts','./helpers.js'],['src/api/index.ts','../api/index.js']])],entryPoints:['src/cloud/honor.ts'],outbase:'src',outdir:'dist'});
await build({...shared,platform:'browser',plugins:[publicExternal([['src/cloud/helpers.ts','./helpers.js'],['src/integrations/honor/cloud/client.ts','./honor.js']])],entryPoints:['src/cloud/honor-account.ts'],outbase:'src',outdir:'dist'});
await build({...shared,platform:'browser',plugins:[publicExternal([['src/api/health-store-profile.ts','../api/health-store-profile.js'],['src/local/health/client.ts','./health/index.js']])],entryPoints:['src/local/oneplus.ts'],outbase:'src',outdir:'dist'});
await build({...shared,platform:'browser',plugins:[publicExternal([['src/api/health-store-profile.ts','../api/health-store-profile.js'],['src/local/health/client.ts','./health/index.js']])],entryPoints:['src/local/oppo.ts'],outbase:'src',outdir:'dist'});
console.log('health-codec built and typechecked; no runtime dependencies.');

// Aranet selects only canonical command-GATT leases and pull coordination;no native backend.
await build({...shared,platform:'browser',plugins:[publicExternal([['src/transports/bluetooth/command-gatt.ts','./command-gatt.js'],['src/api/pull.ts','../api/local.js'],['src/api/index.ts','../api/index.js']])],entryPoints:['src/local/aranet.ts'],outbase:'src',outdir:'dist'});

// Airthings reuses the canonical read-only GATT ownership and common pull layers.
await build({...shared,platform:'browser',entryPoints:['src/integrations/airthings/error.ts'],outfile:'dist/local/airthings-error.js'});
await build({...shared,platform:'browser',plugins:[publicExternal([['src/transports/bluetooth/command-gatt.ts','./command-gatt.js'],['src/integrations/airthings/error.ts','./airthings-error.js']])],entryPoints:['src/integrations/airthings/session.ts'],outfile:'dist/local/airthings-session.js'});
await build({...shared,platform:'browser',plugins:[publicExternal([['src/integrations/airthings/error.ts','./airthings-error.js'],['src/integrations/airthings/session.ts','./airthings-session.js'],['src/api/pull.ts','../api/local.js'],['src/api/index.ts','../api/index.js']])],entryPoints:['src/local/airthings.ts'],outbase:'src',outdir:'dist'});
await build({...shared,platform:'browser',plugins:[publicExternal([['src/integrations/airthings/error.ts','../airthings-error.js'],['src/integrations/airthings/session.ts','../airthings-session.js'],['src/api/pull.ts','../../api/local.js'],['src/api/index.ts','../../api/index.js']])],entryPoints:['src/local/airthings/atom.ts'],outbase:'src',outdir:'dist'});

await build({...shared,platform:'browser',plugins:[publicExternal([['src/cloud/helpers.ts','./helpers.js'],['src/api/index.ts','../api/index.js']])],entryPoints:['src/cloud/airthings-consumer.ts'],outbase:'src',outdir:'dist'});

await build({...shared,platform:'browser',plugins:[publicExternal([['src/cloud/helpers.ts','./helpers.js'],['src/api/index.ts','../api/index.js']])],entryPoints:['src/cloud/airthings-business.ts'],outbase:'src',outdir:'dist'});

await build({...shared,platform:'browser',plugins:[publicExternal([['src/cloud/helpers.ts','./helpers.js'],['src/api/index.ts','../api/index.js'],['src/api/callback.ts','../api/local.js']])],entryPoints:['src/cloud/airthings-push.ts'],outbase:'src',outdir:'dist'});

await build({...shared,platform:'browser',plugins:[publicExternal([['src/api/index.ts','../api/index.js'],['src/api/callback.ts','../api/local.js']])],entryPoints:['src/local/home-assistant.ts'],outbase:'src',outdir:'dist'});

await build({...shared,platform:'browser',plugins:[publicExternal([['src/api/index.ts','../../api/index.js']])],entryPoints:['src/local/home-assistant/rest.ts'],outbase:'src',outdir:'dist'});

await build({...shared,platform:'browser',entryPoints:['src/integrations/esphome/web-types.ts'],outfile:'dist/local/esphome/error.js'});
await build({...shared,platform:'browser',plugins:[publicExternal([['src/integrations/esphome/web-types.ts','./error.js'],['src/api/index.ts','../../api/index.js']])],entryPoints:['src/local/esphome/web.ts'],outbase:'src',outdir:'dist'});
await build({...shared,platform:'browser',plugins:[publicExternal([['src/integrations/esphome/web-types.ts','./error.js'],['src/api/index.ts','../../api/index.js'],['src/api/callback.ts','../../api/local.js']])],entryPoints:['src/local/esphome/events.ts'],outbase:'src',outdir:'dist'});
await build({...shared,platform:'browser',entryPoints:['src/local/esphome/native.ts'],outbase:'src',outdir:'dist'});

// Ordinary gamepad output is independently selected and uses the canonical common runtime.
await build({...shared,platform:'browser',plugins:[publicExternal([['src/api/index.ts','../api/index.js'],['src/local/haptics-owner.ts','./haptics-owner.js']])],entryPoints:['src/local/gamepad.ts','src/local/webxr.ts','src/local/web-vibration.ts','src/local/capacitor-haptics.ts'],outbase:'src',outdir:'dist'});

// One private actuator lease pool and bounded owner for independently selected haptic protocols.
await build({...shared,platform:'browser',entryPoints:['src/local/haptics-owner.ts'],outbase:'src',outdir:'dist'});
await build({...shared,platform:'browser',plugins:[publicExternal([['src/local/haptics-owner.ts','./haptics-owner.js']])],entryPoints:['src/local/haptics-lifecycle.ts'],outbase:'src',outdir:'dist'});

// Native AHAP JSON only; no haptics owner, Apple SDK, playback or asset loader.
await build({...shared,platform:'browser',entryPoints:['src/integrations/apple-haptics/json.ts'],outfile:'dist/files/ahap-json.js'});
await build({...shared,platform:'browser',plugins:[publicExternal([['src/integrations/apple-haptics/json.ts','./ahap-json.js']])],entryPoints:['src/files/ahap.ts'],outbase:'src',outdir:'dist'});

// Core Haptics selects the canonical AHAP codec/common runtime/lease; native source remains optional.
await build({...shared,platform:'browser',plugins:[publicExternal([['src/api/index.ts','../api/index.js'],['src/local/haptics-owner.ts','./haptics-owner.js'],['src/integrations/apple-haptics/ahap.ts','../files/ahap.js'],['src/integrations/apple-haptics/json.ts','../files/ahap-json.js']])],entryPoints:['src/local/apple-haptics.ts'],outbase:'src',outdir:'dist'});

// Discrete cue ownership is shared privately;UIKit selects no Core Haptics or file codec runtime.
await build({...shared,platform:'browser',plugins:[publicExternal([['src/local/haptics-owner.ts','./haptics-owner.js']])],entryPoints:['src/local/haptics-cue-session.ts'],outbase:'src',outdir:'dist'});
await build({...shared,platform:'browser',plugins:[publicExternal([['src/api/index.ts','../api/index.js'],['src/local/haptics-cue-session.ts','./haptics-cue-session.js']])],entryPoints:['src/local/apple-uikit.ts','src/local/apple-watchkit.ts','src/local/apple-appkit.ts'],outbase:'src',outdir:'dist'});

// Controller locality engines use the canonical Core player/codec/owner and error identity.
await build({...shared,platform:'browser',plugins:[publicExternal([['src/api/index.ts','../api/index.js'],['src/integrations/apple-haptics/native-client.ts','./apple-haptics.js'],['src/integrations/apple-haptics/native-types.ts','./apple-haptics.js']])],entryPoints:['src/local/apple-gamecontroller.ts'],outbase:'src',outdir:'dist'});

// Android UI feedback selects only common API and the canonical native discrete-cue owner.
await build({...shared,platform:'browser',entryPoints:['src/integrations/android-haptics/vibrator-types.ts'],outfile:'dist/local/android-haptics-error.js'});
await build({...shared,platform:'browser',entryPoints:['src/local/haptics-port.ts'],outfile:'dist/local/haptics-port.js'});
await build({...shared,platform:'browser',plugins:[publicExternal([['src/api/index.ts','../api/index.js'],['src/local/haptics-cue-session.ts','./haptics-cue-session.js'],['src/integrations/android-haptics/vibrator-types.ts','./android-haptics-error.js'],['src/local/haptics-port.ts','./haptics-port.js']])],entryPoints:['src/local/android-view-feedback.ts','src/local/android-vibrator.ts','src/local/android-vibrator-manager.ts','src/local/android-actuator-transport.ts'],outbase:'src',outdir:'dist'});

// Windows input haptics selects the common owner only;native WinRT source and app dispatch stay optional.
await build({...shared,platform:'browser',plugins:[publicExternal([['src/api/index.ts','../api/index.js'],['src/local/haptics-cue-session.ts','./haptics-cue-session.js'],['src/local/haptics-port.ts','./haptics-port.js']])],entryPoints:['src/local/windows-input-haptics.ts'],outbase:'src',outdir:'dist'});

// Remove retired private outputs from incremental builds after source moves.
for(const p of ['dist/local/android-haptics-port.js','dist/integrations/android-haptics/port-core.d.ts','dist/local/serial-profile.d.ts','dist/local/serial-session.d.ts','dist/workers/gateway-browser.d.ts'])await unlink(resolve(root,p)).catch(e=>{if(e.code!=='ENOENT')throw e;});

// WEART native protocol codec only; no socket, SDK, worker, haptics owner or common device.
await build({...shared,platform:'browser',entryPoints:['src/local/weart.ts'],outbase:'src',outdir:'dist'});
// Pure Senso source protocol toolbox;no vendor SDK,transport or other integration selected.
await build({...shared,platform:'browser',entryPoints:['src/local/senso.ts'],outbase:'src',outdir:'dist'});
// MANUS named-field snapshots only;the native executor is never bundled into these entries.
await build({...shared,platform:'browser',entryPoints:['src/local/manus.ts','src/local/manus-catalog.ts'],outbase:'src',outdir:'dist'});

// Research ROS2 codec/passive host;reuse the canonical common callback/API runtime,never a ROS/native backend.
// One private owned-record engine shared by selected DTO codecs;no device/backend registry.
await build({...shared,platform:'browser',entryPoints:['src/local/native-record.ts'],outbase:'src',outdir:'dist'});
await build({...shared,platform:'browser',plugins:[publicExternal([['src/api/callback.ts','../api/callback.js'],['src/api/index.ts','../api/index.js'],['src/local/native-record.ts','./native-record.js']])],entryPoints:['src/local/haptx.ts'],outbase:'src',outdir:'dist'});

// Actronika copied SDK records and independently selected declaration catalog;no native backend.
await build({...shared,platform:'browser',plugins:[publicExternal([['src/local/native-record.ts','./native-record.js'],['src/api/callback.ts','../api/callback.js'],['src/api/index.ts','../api/index.js']])],entryPoints:['src/local/actronika.ts','src/local/actronika-catalog.ts'],outbase:'src',outdir:'dist'});

// Teslasuit copied functional records and optional declaration catalog;no native SDK or acquisition runtime.
await build({...shared,platform:'browser',plugins:[publicExternal([['src/local/native-record.ts','./native-record.js'],['src/api/callback.ts','../api/callback.js'],['src/api/index.ts','../api/index.js']])],entryPoints:['src/local/teslasuit.ts','src/local/teslasuit-catalog.ts'],outbase:'src',outdir:'dist'});

// Selected event analysis entry points, workers and optional example; no runtime download.
await import('./build-analysis.mjs');
// Only the synthetic recording used by the offline EEG example ships with Core.
await copyFile(join(root, 'tests/fixtures/reference.edf'), join(root, 'dist/examples/sample.edf'));
