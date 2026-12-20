/** Real offline tarball install: no source symlinks, inherited workspace dependencies, or package install scripts. */
import assert from "node:assert/strict";
import {
  mkdir,
  readFile,
  writeFile,
  readdir,
  copyFile,
  lstat,
  realpath,
} from "node:fs/promises";
import { join, resolve, dirname, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { withPackageProofStage } from "./installed-package-proof.mjs";
import { boundaryPackages, checkPackedExportTargets, declarationResolutionModes, isBoundaryImport, packageExportInventory } from "../../health-codec/scripts/package-export-inventory.mjs";
import {metadata as arrusSyntheticMetadata} from '../../health-codec/tests/fixtures/arrus.mjs';
import {record as wfdbSyntheticRecord,cat as wfdbCat,annWord as wfdbAnnWord,annSkip as wfdbAnnSkip,aha as wfdbAha,flacPrefix as wfdbFlacPrefix} from '../../health-codec/tests/fixtures/wfdb.mjs';
const workspace = fileURLToPath(new URL("../../../", import.meta.url));
async function checkPackageBoundaries(stage) {
const consumer = join(stage, "consumer");
const fixtureTemp = join(stage, "fixture-temp");
await Promise.all([mkdir(consumer), mkdir(fixtureTemp)]);
await writeFile(join(consumer,'arrus-synthetic.json'),JSON.stringify(arrusSyntheticMetadata()));
const noninVectors=JSON.parse(await readFile(resolve(workspace,'packages/health-codec/tests/fixtures/nonin-reference.json'),'utf8'));
await writeFile(join(consumer,'nonin-format7.bin'),Uint8Array.from(noninVectors.packets[2].raw));
const atellicaVectors=JSON.parse(await readFile(resolve(workspace,'packages/health-codec/tests/fixtures/astm-reference.json'),'utf8'));
await writeFile(join(consumer,'atellica-capture.bin'),Uint8Array.from(atellicaVectors.capture));
await writeFile(join(consumer,'atellica-message.bin'),Uint8Array.from(atellicaVectors.bytes));
await copyFile(new URL('../tests/movesense-log-package-verify.mjs',import.meta.url),join(consumer,'movesense-log-package-verify.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/movesense-logs.json',import.meta.url),join(consumer,'movesense-logs.json'));
await copyFile(new URL('../tests/nonin-7500-proof.mjs',import.meta.url),join(consumer,'nonin-7500-proof.mjs'));
await copyFile(new URL('../tests/nonin-7500-server-fixture.mjs',import.meta.url),join(consumer,'nonin-7500-server-fixture.mjs'));
await copyFile(new URL('../tests/cobas-c311-proof.mjs',import.meta.url),join(consumer,'cobas-c311-proof.mjs'));
await copyFile(new URL('../tests/cobas-c311-server-fixture.mjs',import.meta.url),join(consumer,'cobas-c311-server-fixture.mjs'));
await copyFile(new URL('../tests/pupil-core-media-proof.mjs',import.meta.url),join(consumer,'pupil-core-media-proof.mjs'));
await copyFile(new URL('../tests/pupil-core-media-server-fixture.mjs',import.meta.url),join(consumer,'pupil-core-media-server-fixture.mjs'));
await copyFile(new URL('../tests/neon-h264-proof.mjs',import.meta.url),join(consumer,'neon-h264-proof.mjs'));
await copyFile(new URL('../tests/neon-h264-server-fixture.mjs',import.meta.url),join(consumer,'neon-h264-server-fixture.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/neon/h264-reference.json',import.meta.url),join(consumer,'neon-h264-reference.json'));
await copyFile(new URL('../../health-codec/tests/fixtures/neon/h264-pictures.json',import.meta.url),join(consumer,'neon-h264-pictures.json'));
await copyFile(new URL('../tests/neon-aac-proof.mjs',import.meta.url),join(consumer,'neon-aac-proof.mjs'));
await copyFile(new URL('../tests/neuroelectrics-proof.mjs',import.meta.url),join(consumer,'neuroelectrics-proof.mjs'));
await copyFile(new URL('../tests/neuroelectrics-server-fixture.mjs',import.meta.url),join(consumer,'neuroelectrics-server-fixture.mjs'));
await copyFile(new URL('../tests/nexus-proof.mjs',import.meta.url),join(consumer,'nexus-proof.mjs'));
await copyFile(new URL('../tests/movisens-proof.mjs',import.meta.url),join(consumer,'movisens-proof.mjs'));
await copyFile(new URL('../tests/vernier-proof.mjs',import.meta.url),join(consumer,'vernier-proof.mjs'));
await copyFile(new URL('../tests/unisens-proof.mjs',import.meta.url),join(consumer,'unisens-proof.mjs'));
await copyFile(new URL('../tests/unisens-server-fixture.mjs',import.meta.url),join(consumer,'unisens-server-fixture.mjs'));
const unisensReference=JSON.parse(await readFile(new URL('../../health-codec/tests/fixtures/unisens-reference.json',import.meta.url),'utf8')),unisensDirectory=join(consumer,'unisens-fixture');
await mkdir(unisensDirectory);
await writeFile(join(unisensDirectory,'unisens.xml'),unisensReference.header);
for(const [id,bytes]of Object.entries(unisensReference.files))await writeFile(join(unisensDirectory,id),Uint8Array.from(bytes));
await copyFile(new URL('../tests/vernier-server-fixture.mjs',import.meta.url),join(consumer,'vernier-server-fixture.mjs'));
await copyFile(new URL('../tests/movisens-server-fixture.mjs',import.meta.url),join(consumer,'movisens-server-fixture.mjs'));
await copyFile(new URL('../tests/nexus-server-fixture.mjs',import.meta.url),join(consumer,'nexus-server-fixture.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/reference-plus.edf',import.meta.url),join(consumer,'nexus-reference.edf'));
await copyFile(new URL('../tests/noraxon-proof.mjs',import.meta.url),join(consumer,'noraxon-proof.mjs'));
await copyFile(new URL('../tests/noraxon-server-fixture.mjs',import.meta.url),join(consumer,'noraxon-server-fixture.mjs'));
await copyFile(new URL('../tests/powerlab-proof.mjs',import.meta.url),join(consumer,'powerlab-proof.mjs'));
await copyFile(new URL('../tests/powerlab-server-fixture.mjs',import.meta.url),join(consumer,'powerlab-server-fixture.mjs'));
await copyFile(new URL('../tests/labchart-test-runtime.mjs',import.meta.url),join(consumer,'labchart-test-runtime.mjs'));
await copyFile(new URL('../tests/biopac-stream-proof.mjs',import.meta.url),join(consumer,'biopac-stream-proof.mjs'));
await copyFile(new URL('../tests/biopac-stream-server-fixture.mjs',import.meta.url),join(consumer,'biopac-stream-server-fixture.mjs'));
await copyFile(new URL('../tests/biopac-proof.mjs',import.meta.url),join(consumer,'biopac-proof.mjs'));
await copyFile(new URL('../tests/biopac-server-fixture.mjs',import.meta.url),join(consumer,'biopac-server-fixture.mjs'));
await copyFile(new URL('../tests/viatom-proof.mjs',import.meta.url),join(consumer,'viatom-proof.mjs'));
await copyFile(new URL('../tests/viatom-server-fixture.mjs',import.meta.url),join(consumer,'viatom-server-fixture.mjs'));
await copyFile(new URL('../tests/sensel-proof.mjs',import.meta.url),join(consumer,'sensel-proof.mjs'));
await copyFile(new URL('../tests/sensel-server-fixture.mjs',import.meta.url),join(consumer,'sensel-server-fixture.mjs'));
await copyFile(new URL('../tests/novel-proof.mjs',import.meta.url),join(consumer,'novel-proof.mjs'));
await copyFile(new URL('../tests/novel-server-fixture.mjs',import.meta.url),join(consumer,'novel-server-fixture.mjs'));
await copyFile(new URL('../tests/moticon-proof.mjs',import.meta.url),join(consumer,'moticon-proof.mjs'));
await copyFile(new URL('../tests/moticon-server-fixture.mjs',import.meta.url),join(consumer,'moticon-server-fixture.mjs'));
await copyFile(new URL('../tests/phidgets-proof.mjs',import.meta.url),join(consumer,'phidgets-proof.mjs'));
await copyFile(new URL('../tests/phidgets-server-fixture.mjs',import.meta.url),join(consumer,'phidgets-server-fixture.mjs'));
await copyFile(new URL('../tests/bertec-proof.mjs',import.meta.url),join(consumer,'bertec-proof.mjs'));
await copyFile(new URL('../tests/bertec-server-fixture.mjs',import.meta.url),join(consumer,'bertec-server-fixture.mjs'));
await copyFile(new URL('../tests/bertec_fixture.py',import.meta.url),join(consumer,'bertec_fixture.py'));
await copyFile(new URL('../tests/metawear-proof.mjs',import.meta.url),join(consumer,'metawear-proof.mjs'));
await copyFile(new URL('../tests/metawear-server-fixture.mjs',import.meta.url),join(consumer,'metawear-server-fixture.mjs'));
await copyFile(new URL('../tests/optitrack-proof.mjs',import.meta.url),join(consumer,'optitrack-proof.mjs'));
await copyFile(new URL('../tests/optitrack-server-fixture.mjs',import.meta.url),join(consumer,'optitrack-server-fixture.mjs'));
await copyFile(new URL('../tests/optitrack-source.mjs',import.meta.url),join(consumer,'optitrack-source.mjs'));
await copyFile(new URL('../tests/vicon-proof.mjs',import.meta.url),join(consumer,'vicon-proof.mjs'));
await copyFile(new URL('../tests/vicon-server-fixture.mjs',import.meta.url),join(consumer,'vicon-server-fixture.mjs'));
await copyFile(new URL('../tests/vicon-source.mjs',import.meta.url),join(consumer,'vicon-source.mjs'));
await copyFile(new URL('../tests/udp-source.mjs',import.meta.url),join(consumer,'udp-source.mjs'));
await copyFile(new URL('../tests/xsens-proof.mjs',import.meta.url),join(consumer,'xsens-proof.mjs'));
await copyFile(new URL('../tests/xsens-server-fixture.mjs',import.meta.url),join(consumer,'xsens-server-fixture.mjs'));
await copyFile(new URL('../tests/xsens-source.mjs',import.meta.url),join(consumer,'xsens-source.mjs'));
await copyFile(new URL('../tests/tobii-glasses3-proof.mjs',import.meta.url),join(consumer,'tobii-glasses3-proof.mjs'));
await copyFile(new URL('../tests/tobii-glasses3-server-fixture.mjs',import.meta.url),join(consumer,'tobii-glasses3-server-fixture.mjs'));
await copyFile(new URL('../tests/eeg-expansion-proof.mjs',import.meta.url),join(consumer,'eeg-expansion-proof.mjs'));
await copyFile(new URL('../tests/eeg-expansion-server-fixture.mjs',import.meta.url),join(consumer,'eeg-expansion-server-fixture.mjs'));
await copyFile(new URL('../tests/mentalab-proof.mjs',import.meta.url),join(consumer,'mentalab-proof.mjs'));
await copyFile(new URL('../tests/mentalab-server-fixture.mjs',import.meta.url),join(consumer,'mentalab-server-fixture.mjs'));
await copyFile(new URL('../tests/brainaccess-proof.mjs',import.meta.url),join(consumer,'brainaccess-proof.mjs'));
await copyFile(new URL('../tests/brainaccess-server-fixture.mjs',import.meta.url),join(consumer,'brainaccess-server-fixture.mjs'));
await copyFile(new URL('../tests/tmsi-proof.mjs',import.meta.url),join(consumer,'tmsi-proof.mjs'));
await copyFile(new URL('../tests/tmsi-server-fixture.mjs',import.meta.url),join(consumer,'tmsi-server-fixture.mjs'));
await copyFile(new URL('../tests/dsi-proof.mjs',import.meta.url),join(consumer,'dsi-proof.mjs'));
await copyFile(new URL('../tests/dsi-server-fixture.mjs',import.meta.url),join(consumer,'dsi-server-fixture.mjs'));
await copyFile(new URL('../tests/brainproducts-proof.mjs',import.meta.url),join(consumer,'brainproducts-proof.mjs'));
await copyFile(new URL('../tests/brainproducts-server-fixture.mjs',import.meta.url),join(consumer,'brainproducts-server-fixture.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/rda-reference.json',import.meta.url),join(consumer,'rda-reference.json'));
await copyFile(new URL('../tests/neon-websocket-proof.mjs',import.meta.url),join(consumer,'neon-websocket-proof.mjs'));
await copyFile(new URL('../tests/neon-websocket-server-fixture.mjs',import.meta.url),join(consumer,'neon-websocket-server-fixture.mjs'));

await copyFile(new URL('../tests/neon-aac-server-fixture.mjs',import.meta.url),join(consumer,'neon-aac-server-fixture.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/neon/aac-media.json',import.meta.url),join(consumer,'neon-aac-media.json'));
await copyFile(new URL('../../health-codec/tests/fixtures/cobas-c311-reference.json',import.meta.url),join(consumer,'cobas-c311-reference.json'));
await copyFile(new URL('../tests/gazepoint-biometrics-proof.mjs',import.meta.url),join(consumer,'gazepoint-biometrics-proof.mjs'));
await copyFile(new URL('../tests/gazepoint-biometrics-server-fixture.mjs',import.meta.url),join(consumer,'gazepoint-biometrics-server-fixture.mjs'));
await copyFile(new URL('../tests/gazepoint-package-verify.mjs',import.meta.url),join(consumer,'gazepoint-package-verify.mjs'));
await copyFile(new URL('../tests/gazepoint-server-fixture.mjs',import.meta.url),join(consumer,'gazepoint-devices.mjs'));
await copyFile(new URL('../tests/emotibit-package-verify.mjs',import.meta.url),join(consumer,'emotibit-package-verify.mjs'));
await copyFile(new URL('../tests/emotibit-server-fixture.mjs',import.meta.url),join(consumer,'emotibit-devices.mjs'));
await copyFile(new URL('../tests/emotibit-wifi-package-verify.mjs',import.meta.url),join(consumer,'emotibit-wifi-package-verify.mjs'));
await copyFile(new URL('../tests/emotibit-wifi-server-fixture.mjs',import.meta.url),join(consumer,'emotibit-wifi-devices.mjs'));
await copyFile(new URL('../tests/emotibit-firmware-fixture.mjs',import.meta.url),join(consumer,'emotibit-firmware-fixture.mjs'));
await copyFile(new URL('../tests/emotibit-osc-proof.mjs',import.meta.url),join(consumer,'emotibit-osc-proof.mjs'));
await copyFile(new URL('../tests/emotibit-osc-server-fixture.mjs',import.meta.url),join(consumer,'emotibit-osc-devices.mjs'));
await copyFile(new URL('../tests/emotibit-osc-fixture.mjs',import.meta.url),join(consumer,'emotibit-osc-fixture.mjs'));
await mkdir(join(consumer,'fixtures'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom.mjs',import.meta.url),join(consumer,'fixtures/viatom.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-files.mjs',import.meta.url),join(consumer,'fixtures/viatom-files.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-auth.mjs',import.meta.url),join(consumer,'fixtures/viatom-auth.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-hid.mjs',import.meta.url),join(consumer,'fixtures/viatom-hid.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-cipher.mjs',import.meta.url),join(consumer,'fixtures/viatom-cipher.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-ecg.mjs',import.meta.url),join(consumer,'fixtures/viatom-ecg.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-monitor.mjs',import.meta.url),join(consumer,'fixtures/viatom-monitor.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-pc80.mjs',import.meta.url),join(consumer,'fixtures/viatom-pc80.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-pc80-native.mjs',import.meta.url),join(consumer,'fixtures/viatom-pc80-native.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-pc80-recording.mjs',import.meta.url),join(consumer,'fixtures/viatom-pc80-recording.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-checkme-le.mjs',import.meta.url),join(consumer,'fixtures/viatom-checkme-le.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-checkme-le-native.mjs',import.meta.url),join(consumer,'fixtures/viatom-checkme-le-native.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-checkme-pod.mjs',import.meta.url),join(consumer,'fixtures/viatom-checkme-pod.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-checkme-pro-recordings.mjs',import.meta.url),join(consumer,'fixtures/viatom-checkme-pro-recordings.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-bp2-recordings.mjs',import.meta.url),join(consumer,'fixtures/viatom-bp2-recordings.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-bp2.mjs',import.meta.url),join(consumer,'fixtures/viatom-bp2.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-bp2-native.mjs',import.meta.url),join(consumer,'fixtures/viatom-bp2-native.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-checkme-pro-live.mjs',import.meta.url),join(consumer,'fixtures/viatom-checkme-pro-live.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-checkme-pro-native.mjs',import.meta.url),join(consumer,'fixtures/viatom-checkme-pro-native.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-checkme-pro.mjs',import.meta.url),join(consumer,'fixtures/viatom-checkme-pro.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-checkme-monitor.mjs',import.meta.url),join(consumer,'fixtures/viatom-checkme-monitor.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-ecg-logs.mjs',import.meta.url),join(consumer,'fixtures/viatom-ecg-logs.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-ecg-recording.mjs',import.meta.url),join(consumer,'fixtures/viatom-ecg-recording.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/viatom-monitor-session.mjs',import.meta.url),join(consumer,'fixtures/viatom-monitor-session.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/sensel.mjs',import.meta.url),join(consumer,'fixtures/sensel.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/novel.mjs',import.meta.url),join(consumer,'fixtures/novel.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/moticon.mjs',import.meta.url),join(consumer,'fixtures/moticon.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/phidgets.mjs',import.meta.url),join(consumer,'fixtures/phidgets.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/bertec-reference.json',import.meta.url),join(consumer,'fixtures/bertec-reference.json'));
await copyFile(new URL('../../health-codec/tests/fixtures/metawear.mjs',import.meta.url),join(consumer,'fixtures/metawear.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/optitrack-reference.mjs',import.meta.url),join(consumer,'fixtures/optitrack-reference.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/optitrack-reference.json',import.meta.url),join(consumer,'fixtures/optitrack-reference.json'));
await copyFile(new URL('../../health-codec/tests/fixtures/vicon-reference.mjs',import.meta.url),join(consumer,'fixtures/vicon-reference.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/vicon-reference.json',import.meta.url),join(consumer,'fixtures/vicon-reference.json'));
await copyFile(new URL('../../health-codec/tests/fixtures/xsens-reference.mjs',import.meta.url),join(consumer,'fixtures/xsens-reference.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/xsens-reference.json',import.meta.url),join(consumer,'fixtures/xsens-reference.json'));
await copyFile(new URL('../../health-codec/tests/fixtures/vernier.mjs',import.meta.url),join(consumer,'fixtures/vernier-source.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/vernier-reference.json',import.meta.url),join(consumer,'fixtures/vernier-reference.json'));
await copyFile(new URL('../../health-codec/tests/fixtures/neuroelectrics.mjs',import.meta.url),join(consumer,'fixtures/neuroelectrics-source.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/biopac-binary.mjs',import.meta.url),join(consumer,'fixtures/biopac-binary-source.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/biopac.mjs',import.meta.url),join(consumer,'fixtures/biopac-source.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/tobii-glasses3.mjs',import.meta.url),join(consumer,'fixtures/tobii-glasses3.mjs'));
await copyFile(new URL('../tests/fixtures/eeg-expansion.mjs',import.meta.url),join(consumer,'fixtures/eeg-expansion.mjs'));
await mkdir(join(consumer,'fixtures/eeg-expansion'));
await copyFile(new URL('../tests/fixtures/eeg-expansion/brainflow-5.23.0.json',import.meta.url),join(consumer,'fixtures/eeg-expansion/brainflow-5.23.0.json'));
await copyFile(new URL('../../health-codec/tests/fixtures/mentalab.mjs',import.meta.url),join(consumer,'fixtures/mentalab-source.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/brainaccess.mjs',import.meta.url),join(consumer,'fixtures/brainaccess-source.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/tmsi.mjs',import.meta.url),join(consumer,'fixtures/tmsi-source.mjs'));
await copyFile(new URL('../../health-codec/tests/fixtures/dsi.mjs',import.meta.url),join(consumer,'fixtures/dsi-source.mjs'));
await copyFile(new URL('../tests/fixtures/neon-simulator.mjs',import.meta.url),join(consumer,'fixtures/neon-simulator.mjs'));
await copyFile(new URL('../tests/fixtures/neon-websocket-simulator.mjs',import.meta.url),join(consumer,'fixtures/neon-websocket-simulator.mjs'));
await copyFile(new URL('../tests/fixtures/labchart-com.py',import.meta.url),join(consumer,'fixtures/labchart-com.py'));
await copyFile(new URL('../tests/fixtures/plux.py',import.meta.url),join(consumer,'fixtures/plux.py'));
await copyFile(new URL('../tests/plux-proof.mjs',import.meta.url),join(consumer,'plux-proof.mjs'));
await copyFile(new URL('../tests/plux-test-runtime.mjs',import.meta.url),join(consumer,'plux-test-runtime.mjs'));
await copyFile(new URL('../tests/plux-server-fixture.mjs',import.meta.url),join(consumer,'plux-devices.mjs'));
await copyFile(new URL('../tests/plux-replay-proof.mjs',import.meta.url),join(consumer,'plux-replay-proof.mjs'));
await copyFile(new URL('../tests/plux-replay-server-fixture.mjs',import.meta.url),join(consumer,'plux-replay-devices.mjs'));
await copyFile(new URL('../tests/plux-controls-proof.mjs',import.meta.url),join(consumer,'plux-controls-proof.mjs'));
await copyFile(new URL('../tests/plux-controls-server-fixture.mjs',import.meta.url),join(consumer,'plux-controls-devices.mjs'));
const wfdbSynthetic=wfdbSyntheticRecord();
await writeFile(join(consumer,'wfdb-header.hea'),wfdbSynthetic.header);
await writeFile(join(consumer,'wfdb-signal.dat'),wfdbSynthetic.files['synthetic.dat']);
await writeFile(join(consumer,'wfdb-notes.atr'),wfdbCat(wfdbAnnSkip(2147483647),wfdbAnnSkip(2147483647),wfdbAnnWord(1,1),wfdbAnnWord(0)));
await writeFile(join(consumer,'wfdb-notes.aha'),wfdbCat(wfdbAha({time:0x12345678}),Uint8Array.of(255)));
await writeFile(join(consumer,'wfdb-flac.hea'),'compressed 2 250 3\ncompressed.dat 516 200(0)/mV 16 0 0 0 0 A\ncompressed.dat 516 200(0)/mV 16 0 0 0 0 B\n');
await writeFile(join(consumer,'wfdb-flac.dat'),wfdbFlacPrefix());
const npmCli =
  process.env.npm_execpath ??
  join(dirname(process.execPath), "node_modules/npm/bin/npm-cli.js");
function run(command, args, cwd, env = {}) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    windowsHide: true,
    timeout: 120000,
    maxBuffer: 4 * 1024 * 1024,
    env: {
      ...process.env,
      NODE_COMPILE_CACHE: join(stage, "node-compile-cache"),
      NODE_PATH: "",
      npm_config_cache: join(stage, "npm-cache"),
      npm_config_audit: "false",
      npm_config_fund: "false",
      ...env,
    },
  });
  assert.equal(
    result.status,
    0,
    `${command} failed: ${result.error?.message ?? ""}\n${result.stdout}\n${result.stderr}`,
  );
  return result.stdout;
}
const tarballs = [];
const packedFiles = new Map();
for (const name of boundaryPackages) {
  const result = JSON.parse(
    run(
      process.execPath,
      [
        npmCli,
        "pack",
        "--offline",
        "--ignore-scripts",
        "--json",
        "--pack-destination",
        stage,
      ],
      resolve(workspace, "packages", name),
    ),
  )[0];
  assert.ok(
    !result.files.some(
      (f) =>
        /\.(dll|so|dylib|aar|apk|wasm)$/.test(f.path) ||
        /(^|\/)(node_modules|\.gradle|\.temp|\.local|__pycache__)\/|\.pyc$/.test(f.path),
    ),
    `${name}: bundled backend/artifact`,
  );
  packedFiles.set(name, result.files);
  tarballs.push(join(stage, result.filename));
}
await writeFile(
  join(consumer, "package.json"),
  JSON.stringify({
    name: "health-codec-isolated-consumer",
    private: true,
    type: "module",
  }),
);
run(
  process.execPath,
  [
    npmCli,
    "install",
    "--offline",
    "--ignore-scripts",
    "--omit=dev",
    "--omit=optional",
    "--no-audit",
    "--no-fund",
    ...tarballs,
  ],
  consumer,
);
const nodeModules = join(consumer, "node_modules");
const installed = (await readdir(nodeModules)).filter((name) => !name.startsWith(".")).sort();
assert.deepEqual(
  installed,
  boundaryPackages,
);
const exportInventory = {};
const verifiedExportTargets = {};
const declarationImports = [];
const declarationFiles = new Set();
const browserWorkerEntries = [];
for (const name of installed) {
  const target = join(nodeModules, name);
  assert.equal(await realpath(target), target, `${name} resolves outside its staged installation`);
  const manifest = JSON.parse(await readFile(join(target, "package.json"), "utf8"));
  exportInventory[name] = packageExportInventory(manifest.exports);
  for (const [subpath, target] of Object.entries(manifest.exports)) {
    if (target.import && !isBoundaryImport(target)) browserWorkerEntries.push(name + (subpath === '.' ? '' : subpath.slice(1)));
  }
  const targets = checkPackedExportTargets(name, manifest.exports, packedFiles.get(name));
  for (const path of new Set(targets.map(entry => entry.path))) {
    const file = join(target, path);
    assert.ok((await lstat(file)).isFile(), `${name} export is not an installed file: ${path}`);
    assert.equal(await realpath(file), file, `${name} export does not resolve to its own file: ${path}`);
  }
  verifiedExportTargets[name] = targets.length;
  for (const { subpath, condition, path } of targets) {
    if (condition !== 'types') continue;
    declarationImports.push(name + (subpath === '.' ? '' : subpath.slice(1)));
    declarationFiles.add(`node_modules/${name}/${path}`);
  }
}
const gatewayWorker = join(nodeModules, 'health-codec', 'dist/workers/gateway-browser.js');
const gatewayModule = await readFile(gatewayWorker, 'utf8');
assert.match(gatewayModule, /await import\("\.\.\/processing\/index\.js"\)/);
assert.doesNotMatch(gatewayModule, /\bclass SignalProcessor\b/);
assert.ok((await lstat(resolve(dirname(gatewayWorker), '../processing/index.js'))).isFile());

const cloudRoot = join(nodeModules, 'health-codec', 'dist/cloud');
assert.ok((await lstat(join(cloudRoot, 'helpers.js'))).isFile());
for (const file of ['oura.js', 'node.js', 'store-worker.js']) {
  const source = await readFile(join(cloudRoot, file), 'utf8');
  assert.match(source, /from "\.\/helpers\.js"/);
  assert.doesNotMatch(source, /from "\.\/index\.js"/);
}

const profileLoader = join(nodeModules, 'health-codec', 'dist/local/devices/profile-loader.js');
const profileModule = await readFile(profileLoader, 'utf8');
const profileImports = [...profileModule.matchAll(/import\("(\.\.\/\.\.\/integrations\/[\w-]+\/profile\.js)"\)/g)];
assert.ok(profileImports.length > 0, 'The decoder worker needs packaged profile imports');
for (const [, path] of profileImports) assert.ok((await lstat(resolve(dirname(profileLoader), path))).isFile());

const compiler = resolve(process.env.HEALTH_CODEC_TYPESCRIPT_PATH ?? join(workspace, 'packages/health-codec/node_modules/typescript/bin/tsc'));
await writeFile(join(consumer, 'public-declarations.mts'), declarationImports.sort().map(specifier => `import ${JSON.stringify(specifier)};`).join('\n') + '\n');
const config = join(consumer, 'tsconfig.json');
for (const mode of declarationResolutionModes) {
  await writeFile(config, JSON.stringify({
    compilerOptions: {
      target: 'ES2022', module: mode === 'NodeNext' ? 'NodeNext' : 'ESNext',
      moduleResolution: mode, lib: ['ES2022', 'DOM'], types: [],
      strict: true, skipLibCheck: false, noEmit: true, noUncheckedSideEffectImports: true,
    },
    files: ['public-declarations.mts'],
  }));
  const listed = run(process.execPath, [compiler, '-p', config, '--listFiles'], consumer);
  const loaded = new Set(listed.trim().split(/\r?\n/).map(file => relative(consumer, file).replaceAll('\\', '/')));
  for (const file of declarationFiles) assert.ok(loaded.has(file), `${mode} did not load the installed declaration: ${file}`);
}
await copyFile(new URL("../../health-codec/scripts/package-export-inventory.mjs", import.meta.url), join(consumer, "package-export-inventory.mjs"));
for (const name of ['installed-browser-worker-proof.mjs', 'mediapipe-worker-runtime-fixture.mjs']) {
  await copyFile(new URL(`../tests/${name}`, import.meta.url), join(consumer, name));
}
await copyFile(
  resolve(workspace, "packages/health-codec-node/tests/server-fixture.mjs"),
  join(consumer, "devices.mjs"),
);
// A home-directory node_modules may otherwise satisfy optional peers even with global search disabled.
// This test-only hook also reaches the actual worker/child process through NODE_OPTIONS.
await writeFile(
  join(consumer, "isolate.mjs"),
  String.raw`
import {registerHooks} from 'node:module';
const allowed=new URL('./',import.meta.url).href;
registerHooks({resolve(specifier,context,next){
 const result=next(specifier,context);
 if(result.url.startsWith('file:')&&!result.url.startsWith(allowed))throw Object.assign(new Error('Module outside isolated consumer'),{code:'MODULE_NOT_FOUND'});
 const driver=process.env.HEALTH_CODEC_BOUNDARY_DRIVER;
 if(driver==='brainflow'&&/\/(?:integrations\/lsl\/|lsl\.mjs$)/.test(result.url)||driver==='lsl'&&/\/(?:integrations\/brainflow\/|brainflow\.mjs$)/.test(result.url))throw Error('Unselected native driver loaded');
 if(driver&&specifier==='health-codec/processing')throw Error('Native signal processing loaded without a filter configuration');
 return result;
}});
`,
);
await writeFile(
  join(consumer, "verify.mjs"),
  String.raw`
import assert from 'node:assert/strict';
const {openBidsDataset,bidsBlobFile}=await import('health-codec/files/bids');
const bidsEntry=(path,value)=>bidsBlobFile(path,new Blob([JSON.stringify(value)]));
const bidsTarget='sub-01/func/sub-01_task-rest_bold.nii';
const bidsDataset=await openBidsDataset([
 bidsEntry('dataset_description.json',{Name:'Synthetic offline archive',BIDSVersion:'1.11.2'}),
 bidsEntry('task-rest_bold.json',{EchoTime:.03}),
 bidsEntry(bidsTarget,null)
]);
const bidsMetadata=await bidsDataset.metadata(bidsTarget);
assert.equal(bidsMetadata.data.EchoTime,.03);assert.equal(bidsMetadata.origins.EchoTime.path,'task-rest_bold.json');
assert.ok(bidsMetadata.sidecars[0].raw instanceof Uint8Array);await bidsDataset.close();
import {readFile,writeFile} from 'node:fs/promises';
import {boundaryPackages,isBoundaryImport} from './package-export-inventory.mjs';
import {nodeBackendStatus,nodeBackendRequirements,OptionalBackendError} from 'health-codec-node/backends';
const realFetch=globalThis.fetch;
globalThis.fetch=()=>{throw Error('Imports must not fetch/download');};
let imports=0;
for(const name of boundaryPackages){
 const pkg=JSON.parse(await readFile(new URL('./node_modules/'+name+'/package.json',import.meta.url),'utf8'));
 for(const [entry,target] of Object.entries(pkg.exports)){
  if(!isBoundaryImport(target))continue;
  await import(name+(entry==='.'?'':entry.slice(1)));imports++;
 }
}
const {parseIsmrmrdExperimentXml,parseIsmrmrdImageMeta,ismrmrdMetaAttribute}=await import('health-codec/clinical/ismrmrd/xml');
const xmlSpace='<matrixSize><x>1</x><y>1</y><z>1</z></matrixSize><fieldOfView_mm><x>1</x><y>1</y><z>1</z></fieldOfView_mm>';
const experimentXml='<ismrmrdHeader xmlns="http://www.ismrm.org/ISMRMRD"><experimentalConditions><H1resonanceFrequency_Hz>9007199254740993</H1resonanceFrequency_Hz></experimentalConditions><encoding><encodedSpace>'+xmlSpace+'</encodedSpace><reconSpace>'+xmlSpace+'</reconSpace><encodingLimits/><trajectory>other</trajectory></encoding></ismrmrdHeader>';
assert.equal((await parseIsmrmrdExperimentXml(experimentXml)).data.experimentalConditions.H1resonanceFrequency_Hz,9007199254740993n);
assert.equal(ismrmrdMetaAttribute(await parseIsmrmrdImageMeta('<ismrmrdMeta><meta><name>EchoTime</name><value>20.5</value></meta></ismrmrdMeta>'),'EchoTime'),20.5);
assert.match(await readFile(new URL('./node_modules/health-codec/src/integrations/ismrmrd/schema/LICENSE',import.meta.url),'utf8'),/ISMRMRD SOFTWARE LICENSE/);
globalThis.fetch=realFetch;
for(const id of Object.keys(nodeBackendRequirements)){
 const status=nodeBackendStatus(id);
 assert.equal(status.installed,false,id);
}
const {startHealthDemoServer,startHealthDemoWorker}=await import('health-codec-node/server');
const {openIceTypeModel,openIceSelection,openIceConnectorXml}=await import('health-codec/clinical/openice');
const {connectOpenIce,openIceRequirements}=await import('health-codec-node/openice');
assert.equal(Object.keys(openIceTypeModel.definitions).length,39);
const ddsSelection=openIceSelection({domainId:211,partitions:['codec-synthetic'],uniqueDeviceIdentifier:'synthetic-udi',readers:{heartRate:{topic:'Numeric'}}});
assert.ok(openIceConnectorXml(ddsSelection).includes('kind="builtin.sql"'));
assert.equal(openIceRequirements.implicitDownloads,false);
await assert.rejects(connectOpenIce({...ddsSelection,pythonPath:process.platform==='win32'?'C:/not-installed/health-codec-python.exe':'/not-installed/health-codec-python'}),error=>error.code==='backend-missing');
const {decodeSdcMessage,sdcNamespaces,sdcStateTypes}=await import('health-codec/clinical/sdc');
const {connectSdc,sdcRequirements}=await import('health-codec-node/sdc');
assert.ok(sdcStateTypes.includes('pm:NumericMetricState'));
const sdcXml='<msg:WaveformStream xmlns:msg="'+sdcNamespaces.msg+'" SequenceId="urn:synthetic" MdibVersion="9007199254740993"/>';
assert.equal((await decodeSdcMessage(sdcXml)).version.mdibVersion,9007199254740993n);
assert.equal(sdcRequirements.implicitDownloads,false);
assert.match(await readFile(new URL('./node_modules/health-codec/docs/clinical/SDC.md',import.meta.url),'utf8'),/BICEPS/);
assert.equal(JSON.parse(await readFile(new URL('./node_modules/health-codec/src/integrations/sdc/schema/model.json',import.meta.url),'utf8')).types['pm:NumericMetricState'].kind,'complex');
await assert.rejects(connectSdc({pythonPath:process.platform==='win32'?'C:/not-installed/health-codec-python.exe':'/not-installed/health-codec-python',providerUrl:'http://127.0.0.1:1/device',allowInsecureDemo:true}),e=>e.code==='backend-missing');
const {parsePcdReport,pcdWaveformSamples,pcdProfileOid}=await import('health-codec/clinical/ihe-pcd');
const {pcdDevice}=await import('health-codec-node/ihe-pcd');
const {buildHl7Ack,matchHl7Ack}=await import('health-codec/clinical/hl7-v2');
const pcdHeader=['MSH','^~'+String.fromCharCode(92)+'&','DOR','TEST','DOC','TEST','20261024120000+0000','','ORU^R01^ORU_R01','pcd-synthetic','T','2.6','','','NE','AL','','ASCII','','','PCD-01^^'+pcdProfileOid+'^ISO'];
const pcdBody=new TextEncoder().encode([pcdHeader.join('|'),'OBR|1||synthetic-order|69121^MDC_OBS_WAVE_CTS^MDC|||20261024120000+0000|20261024120001+0000','OBX|1|NA|131329^ECG^MDC|1.1.1.1|-0^9007199254740993||||||R'].join('\r')+'\r');
const pcdReport=parsePcdReport(pcdBody);
assert.deepEqual(pcdWaveformSamples(pcdReport.waveforms[0],{format:'bigint'}),[0n,9007199254740993n]);
assert.equal(matchHl7Ack(pcdReport.message,buildHl7Ack(pcdReport.message,{decision:{code:'AA',responsibility:'application-accepted'},controlId:'pcd-accepted',timestamp:'20261024120001+0000'})).successful,true);
assert.equal(pcdDevice().api.connection(),undefined);
assert.match(await readFile(new URL('./node_modules/health-codec/docs/clinical/IHE-PCD.md',import.meta.url),'utf8'),/WCM/);
const {decodeUltrasoundFrame,ultrasoundSamples,ultrasoundConnection,encodeUltrasoundFrame}=await import('health-codec/clinical/arrus');
const {arrusDevice,arrusExporterPath}=await import('health-codec-node/arrus');
const {openWfdbFiles,wfdbDevice,writeWfdbAnnotationsFile}=await import('health-codec-node/wfdb');
const {encodeWfdbAnnotations,encodeWfdbAhaAnnotations,copyWfdbAnnotations,readWfdbAnnotations,readWfdbAhaAnnotations}=await import('health-codec/files/wfdb');
const {fileURLToPath:wfdbFilePath}=await import('node:url');
const wfdbRecording=await openWfdbFiles({headerPath:wfdbFilePath(new URL('./wfdb-header.hea',import.meta.url)),signalFiles:{'synthetic.dat':wfdbFilePath(new URL('./wfdb-signal.dat',import.meta.url))},annotations:{atr:wfdbFilePath(new URL('./wfdb-notes.atr',import.meta.url)),aha:{path:wfdbFilePath(new URL('./wfdb-notes.aha',import.meta.url)),format:'aha-distribution'}}});
try{assert.deepEqual([...(await wfdbRecording.readSignals({startFrame:1n,frameCount:2})).parts[0].channels[0].digital],[2,3]);assert.ok((await wfdbRecording.verifyChecksums()).every(v=>v.status==='match'));const notes=await wfdbRecording.readAnnotations({annotator:'atr'});assert.equal(notes.raw[0].sample,4294967295n);assert.equal(notes.data.events[0].clock.index,4294967295n);assert.equal(notes.data.events[0].code.system,'wfdb');assert.equal(notes.raw.at(-1).complete,true);const aha=await wfdbRecording.readAnnotations({annotator:'aha'});assert.equal(aha.raw[0].time,0x12345678n);assert.equal(aha.raw[0].timeUnit,'milliseconds');assert.equal(aha.data.events[0].clock.kind,'device');assert.equal(aha.data.events[0].clock.value,0x12345678n);assert.equal(aha.data.events[0].clock.unit,'ms');assert.equal('events' in aha,false);}finally{await wfdbRecording.close();}
await assert.rejects(openWfdbFiles({headerPath:wfdbFilePath(new URL('./wfdb-flac.hea',import.meta.url)),signalFiles:{'compressed.dat':wfdbFilePath(new URL('./wfdb-flac.dat',import.meta.url))},flac:{pythonPath:wfdbFilePath(new URL('./absent-python.exe',import.meta.url))}}),e=>e.code==='unsupported');
assert.match(await readFile(new URL('./node_modules/health-codec-node/src/integrations/wfdb/flac_bridge.py',import.meta.url),'utf8'),/soundfile/);
const wfdbExportPath=wfdbFilePath(new URL('./wfdb-written.atr',import.meta.url));
const wfdbSaved=await writeWfdbAnnotationsFile({path:wfdbExportPath,chunks:encodeWfdbAnnotations([{sample:4294967295n,code:5,channel:7,num:-1}])});assert.equal(wfdbSaved.complete,true);assert.equal(wfdbSaved.cleanup,'complete');
const wfdbExportEvents=[];for await(const event of readWfdbAnnotations(await readFile(wfdbExportPath)))wfdbExportEvents.push(event);assert.equal(wfdbExportEvents[0].sample,4294967295n);assert.equal(wfdbExportEvents[0].channel,7);
await assert.rejects(writeWfdbAnnotationsFile({path:wfdbExportPath,chunks:encodeWfdbAnnotations([])}),e=>e.code==='exists');
const wfdbCopyPath=wfdbFilePath(new URL('./wfdb-copied.atr',import.meta.url)),wfdbOriginal=await readFile(new URL('./wfdb-notes.atr',import.meta.url));await writeWfdbAnnotationsFile({path:wfdbCopyPath,chunks:copyWfdbAnnotations(wfdbOriginal,{format:'wfdb'})});assert.deepEqual(await readFile(wfdbCopyPath),wfdbOriginal);
const wfdbAhaPath=wfdbFilePath(new URL('./wfdb-written.aha',import.meta.url));await writeWfdbAnnotationsFile({path:wfdbAhaPath,chunks:encodeWfdbAhaAnnotations([{format:'aha-distribution',timeUnit:'milliseconds',time:123n,code:78}],{format:'aha-distribution'})});for await(const event of readWfdbAhaAnnotations(await readFile(wfdbAhaPath),{format:'aha-distribution'})){if(event.kind==='aha-annotation')assert.equal(event.time,123n);}
assert.equal(wfdbDevice().api.connection(),undefined);
assert.match(await readFile(new URL('./node_modules/health-codec/docs/files/WFDB.md',import.meta.url),'utf8'),/checksum/);
const arrusNative=JSON.parse(await readFile(new URL('./arrus-synthetic.json',import.meta.url),'utf8'));
const arrusHeader={protocol:'health-codec-ultrasound/1',source:'arrus',sourceVersion:'synthetic',sequenceIndex:'0',droppedBefore:'0',kind:'rf',dtype:'i16',shape:[1,2,3],axes:['batch','channel','sample'],layout:'logical',native:arrusNative};
const arrusFrame=decodeUltrasoundFrame(new TextEncoder().encode(JSON.stringify(arrusHeader)),new Uint8Array(new Int16Array([-32768,-1,0,1,7,32767]).buffer));
assert.deepEqual([...ultrasoundSamples(arrusFrame)],[-32768,-1,0,1,7,32767]);
const arrusPacket=encodeUltrasoundFrame(arrusFrame);let arrusOffset=0;
const arrusCursor=ultrasoundConnection({async read(max){if(arrusOffset===arrusPacket.length)return null;const chunk=arrusPacket.slice(arrusOffset,arrusOffset+max);arrusOffset+=chunk.length;return chunk;},async close(){}});
assert.equal((await arrusCursor.read()).header.native.context.custom_data.counter.$integer,'9007199254740993');assert.equal(await arrusCursor.read(),null);
assert.equal(arrusDevice().api.connection(),undefined);
assert.match(await readFile(arrusExporterPath,'utf8'),/class ArrusSender/);
assert.match(await readFile(new URL('./node_modules/health-codec/docs/imaging/ARRUS.md',import.meta.url),'utf8'),/RF\/IQ/);
// The established MRD protocol remains functional in the installed archive,without HDF5/Python peers.
const {openIsmrmrdFile,connectIsmrmrd}=await import('health-codec-node/ismrmrd');
const {openIsmrmrdHdf5File,ismrmrdHdf5Requirements}=await import('health-codec-node/ismrmrd/hdf5');
const {IsmrmrdHdf5Error}=await import('health-codec/files/ismrmrd-hdf5');
assert.equal(ismrmrdHdf5Requirements.implicitDownloads,false);
await assert.rejects(openIsmrmrdHdf5File({path:process.platform==='win32'?'C:/not-installed/capture.mrd':'/not-installed/capture.mrd',pythonPath:process.platform==='win32'?'C:/not-installed/python.exe':'/not-installed/python'}),error=>error instanceof IsmrmrdHdf5Error&&error.code==='backend-missing');
let hdf5NativeContainers=0;
if(process.env.HEALTH_CODEC_TEST_HDF5_FIXTURE){
 const container=await openIsmrmrdHdf5File({path:process.env.HEALTH_CODEC_TEST_HDF5_FIXTURE,...(process.env.HEALTH_CODEC_TEST_PYTHON?{pythonPath:process.env.HEALTH_CODEC_TEST_PYTHON}:{}),maxReadBytes:80});
 try{const header=await container.readAcquisitionHeader(0);assert.equal(header.header.version,1);const readout=await container.readAcquisition(1);assert.equal(readout.data.length,48);assert.equal(readout.trajectory.length,24);assert.ok((await container.stats()).peakVlenBytes<=80);}finally{await container.close();}
 hdf5NativeContainers=1;
}
const {createServer}=await import('node:net');
const {fileURLToPath}=await import('node:url');
// Newer Yardl MRD is a separately installed entry,with no Python/YAML/native SDK runtime.
const {openMrdFile,connectMrd}=await import('health-codec-node/mrd');
const schemaText=await readFile(new URL('./node_modules/health-codec/src/integrations/mrd/schema/mrd.json',import.meta.url),'utf8');
const schemaBytes=new TextEncoder().encode(schemaText),lengthBytes=[];
let schemaLength=schemaBytes.length;do{const low=schemaLength&127;schemaLength=Math.floor(schemaLength/128);lengthBytes.push(low|(schemaLength?128:0));}while(schemaLength);
const yardlBytes=new Uint8Array(9+lengthBytes.length+schemaBytes.length+2);
yardlBytes.set([121,97,114,100,108,1,0,0,0]);yardlBytes.set(lengthBytes,9);yardlBytes.set(schemaBytes,9+lengthBytes.length);
const yardlPath=new URL('./synthetic-yardl.mrd',import.meta.url);await writeFile(yardlPath,yardlBytes);
const yardlJson=new TextEncoder().encode(JSON.stringify({yardl:{version:1,schema:JSON.parse(schemaText)}})+'\n'+JSON.stringify({header:null})+'\n');
const yardlServer=createServer(socket=>{socket.on('error',()=>{});socket.end(yardlJson);});
await new Promise((resolve,reject)=>{yardlServer.once('error',reject);yardlServer.listen(0,'127.0.0.1',resolve);});
try{
 for(const open of [()=>openMrdFile({path:fileURLToPath(yardlPath),format:'binary'}),()=>connectMrd({host:'127.0.0.1',port:yardlServer.address().port,format:'ndjson'})]){
  const recording=await open();try{const kinds=[];for await(const row of recording.messages)kinds.push(row.kind);assert.deepEqual(kinds,['schema','header','end']);}finally{await recording.close();}
 }
}finally{await new Promise(resolve=>yardlServer.close(resolve));}
const {encodeHealthWire,decodeHealthWire}=await import('health-codec/rpc/wire');
const metadataMap=new Map([['custom',9007199254740993n],['samples',new Float32Array([1,-0])]]);
const restoredMap=decodeHealthWire(encodeHealthWire(metadataMap));assert.ok(restoredMap instanceof Map);assert.equal(restoredMap.get('custom'),9007199254740993n);assert.ok(Object.is(restoredMap.get('samples')[1],-0));
const mrd=new Uint8Array(52),mrdView=new DataView(mrd.buffer);
mrdView.setUint16(0,1026,true);mrdView.setUint16(2,1,true);mrdView.setBigUint64(10,1n<<63n,true);mrdView.setUint16(30,2,true);mrdView.setUint16(32,1,true);mrdView.setFloat32(34,2500,true);mrdView.setUint16(38,1024,true);mrdView.setUint32(42,19,true);mrdView.setUint32(46,23,true);mrdView.setUint16(50,4,true);
const mrdPath=new URL('./synthetic-ismrmrd.bin',import.meta.url);await writeFile(mrdPath,mrd);
const mrdServer=createServer(socket=>{socket.on('error',()=>{});socket.end(mrd);});
await new Promise((resolve,reject)=>{mrdServer.once('error',reject);mrdServer.listen(0,'127.0.0.1',resolve);});
try{
 for(const open of [()=>openIsmrmrdFile({path:fileURLToPath(mrdPath)}),()=>connectIsmrmrd({host:'127.0.0.1',port:mrdServer.address().port})]){
  const stream=await open();try{const wave=(await stream.messages.next()).value;assert.equal(wave.header.flags,1n<<63n);assert.deepEqual(Array.from(wave.data),[19,0,0,0,23,0,0,0]);assert.equal((await stream.messages.next()).value.kind,'close');assert.equal((await stream.messages.next()).done,true);}finally{await stream.close();}
 }
}finally{await new Promise(resolve=>mrdServer.close(resolve));}
// Verify the packaged file worker and explicitly selected built-in gzip without test fixtures or optional peers.
const {openNiftiFile}=await import('health-codec-node/nifti');
const {gzipSync}=await import('node:zlib');
const file=new Uint8Array(548),view=new DataView(file.buffer);
view.setInt32(0,540,true);file.set([110,43,50,0,13,10,26,10],4);
view.setInt16(12,2,true);view.setInt16(14,8,true);view.setBigInt64(16,1n,true);view.setBigInt64(24,4n,true);view.setBigInt64(168,544n,true);file.set([3,5,7,11],544);
for(const compression of ['none','gzip']){
 const path=fileURLToPath(new URL('./synthetic-'+compression+'.nii',import.meta.url));
 await writeFile(path,compression==='gzip'?gzipSync(file):file);
 const recording=await openNiftiFile({path,compression});
 try{assert.deepEqual(Array.from((await recording.readVoxels({start:2n,count:2})).raw),[7,11]);}finally{await recording.close();}
}
const {connectHealthServer}=await import('health-codec/api/remote');
const options={moduleUrl:new URL('./devices.mjs',import.meta.url),ownerId:'fixture-owner',deviceIds:['sensor'],allowedOrigins:[]};
for(const start of [startHealthDemoServer,startHealthDemoWorker]){
 const host=await start(options);let client;
 try {
  client=await connectHealthServer(host.url,{token:host.token});
  const device=await client.start('sensor');const reading=await device.getEeg();
  assert.equal(reading.status,'ok');assert.equal(reading.raw.owner,'fixture-owner');
  assert.deepEqual(reading.raw.samples,new BigInt64Array([9223372036854775800n]));
 } finally {await client?.close();await host.close();}
 await assert.rejects(start({...options,sockets:true}),error=>error instanceof OptionalBackendError&&error.code==='BACKEND_MISSING'&&error.packageName==='ws'&&/npm install ws@8.22.0/.test(error.message));
}
for(const [driver,entry,factory] of [['brainflow','health-codec-node/brainflow','createBrainFlowSession'],['lsl','health-codec-node/lsl','createLslSession']]){
 process.env.HEALTH_CODEC_BOUNDARY_DRIVER=driver;
 const {[factory]:create}=await import(entry);
 const native=create({libraryPath:process.platform==='win32'?'C:/not-installed/library.dll':'/not-installed/library.so',boardId:-1,params:{},selector:{property:'uid',value:'fixture'},source:{targetUserId:'fixture-owner',connectionId:'fixture',deviceId:'synthetic',transport:driver}});
 delete process.env.HEALTH_CODEC_BOUNDARY_DRIVER;
 try {await assert.rejects(native.ready,error=>error.code==='BACKEND_MISSING'&&/npm install koffi@3.3.3/.test(error.message));}finally{await native.close();}
}
const {createGoogleSession}=await import('./node_modules/health-codec-zepp/server/google-session.mjs');
const session=createGoogleSession({clientId:'fixture',clientSecret:'fixture',redirectUri:'http://127.0.0.1/callback',store:{load:async()=>null,save:async()=>{}}});
assert.equal(await session.profile(),null);await session.disconnect();
assert.throws(()=>session.begin(),error=>error.code==='BACKEND_MISSING'&&/npm install google-auth-library@11.3.1/.test(error.message));
// Newly packed Nonin route: built-in raw TCP and decoder in a separate module worker, with no installed serial/vendor SDK.
const noninBytes=new Uint8Array(await readFile(new URL('./nonin-format7.bin',import.meta.url))),noninSockets=new Set();
const noninServer=createServer(socket=>{noninSockets.add(socket);socket.on('error',()=>{});socket.on('close',()=>noninSockets.delete(socket));socket.write(Buffer.concat([noninBytes,noninBytes]));});
await new Promise((resolve,reject)=>{noninServer.once('error',reject);noninServer.listen(0,'127.0.0.1',resolve);});
let noninHost,noninClient;
try{
 const noninModule=new URL('./nonin-devices.mjs',import.meta.url);
 await writeFile(noninModule,"import {noninDevice} from 'health-codec/local/nonin';\nimport {openTcpPort} from 'health-codec-node/ports';\nexport function createDevices(){const port=Number(new URL(import.meta.url).searchParams.get('port'));return {pulse:{device:noninDevice(7,{source:{targetUserId:'fixture-owner',connectionId:'nonin',deviceId:'oem3',transport:'tcp'},openPort:()=>openTcpPort({host:'127.0.0.1',port,readTimeoutMs:null})}),setup:{}}};}\n");
 noninModule.searchParams.set('port',String(noninServer.address().port));
 noninHost=await startHealthDemoWorker({moduleUrl:noninModule,ownerId:'fixture-owner',deviceIds:['pulse'],allowedOrigins:[],sockets:false});
 noninClient=await connectHealthServer(noninHost.url,{token:noninHost.token});const pulse=await noninClient.start('pulse'),reading=await pulse.getPpg();
 assert.equal(reading.status,'ok');assert.ok(reading.data.ppg.samples instanceof Uint16Array);assert.equal(reading.data.ppg.samples.length,25);assert.deepEqual(reading.raw.packet.raw,noninBytes);assert.equal(reading.raw.packet.pulseRate.standard4.value,130);
 const hr=await pulse.getHeartRate();assert.equal(hr.status,'ok');assert.equal(hr.data.heartRate.display4.missing,true);assert.equal(hr.raw.receivedPacketIndex,1);
 assert.match(await readFile(new URL('./node_modules/health-codec/docs/home-health/NONIN.md',import.meta.url),'utf8'),/4518-001-10 Rev J/);
}finally{await noninClient?.close();await noninHost?.close();for(const socket of noninSockets)socket.destroy();await new Promise(resolve=>noninServer.close(resolve));}
// Newly packed ASTM/Atellica receiver: stop-and-wait ACK traffic in a worker,without a vendor/Python/serial SDK.
const {createAstmWireDecoder}=await import('health-codec/clinical/astm');
const {atellicaResults}=await import('health-codec/clinical/atellica');
const atellicaFrames=[],atellicaDecoder=createAstmWireDecoder();atellicaDecoder.feed(new Uint8Array(await readFile(new URL('./atellica-capture.bin',import.meta.url))),event=>{if(event.kind==='frame')atellicaFrames.push(event.raw);});
const atellicaSockets=new Set(),atellicaServer=createServer(socket=>{atellicaSockets.add(socket);socket.on('error',()=>{});socket.on('close',()=>atellicaSockets.delete(socket));let index=-1;socket.on('data',data=>{for(const byte of data){assert.equal(byte,6);index++;if(index<atellicaFrames.length)socket.write(atellicaFrames[index]);else socket.write(Uint8Array.of(4));}});socket.write(Uint8Array.of(5));});
await new Promise((resolve,reject)=>{atellicaServer.once('error',reject);atellicaServer.listen(0,'127.0.0.1',resolve);});
let atellicaHost,atellicaClient;
try{
 const moduleUrl=new URL('./atellica-devices.mjs',import.meta.url);
 await writeFile(moduleUrl,"import {atellicaDevice} from 'health-codec/clinical/atellica';\nimport {openTcpPort} from 'health-codec-node/ports';\nexport function createDevices(){const port=Number(new URL(import.meta.url).searchParams.get('port'));return {lab:{device:atellicaDevice({source:{targetUserId:'fixture-owner',connectionId:'astm',deviceId:'atellica',transport:'tcp'},mode:'receiver',acceptFrame:()=>true,openPort:signal=>openTcpPort({host:'127.0.0.1',port,signal,readTimeoutMs:null})}),setup:{}}};}\n");
 moduleUrl.searchParams.set('port',String(atellicaServer.address().port));
 atellicaHost=await startHealthDemoWorker({moduleUrl,ownerId:'fixture-owner',deviceIds:['lab'],allowedOrigins:[],sockets:false});
 atellicaClient=await connectHealthServer(atellicaHost.url,{token:atellicaHost.token});const lab=await atellicaClient.start('lab'),reading=await lab.getEvents();assert.equal(reading.status,'ok');assert.deepEqual(reading.raw.rawMessage.raw,new Uint8Array(await readFile(new URL('./atellica-message.bin',import.meta.url))));const results=atellicaResults(reading.data.events);assert.deepEqual(results.map(r=>r.native.value.raw),['<0.050','9007199254740993','Negative','Valid']);assert.equal(results[2].sampleKind,'quality-control');assert.equal(results[3].sampleKind,'calibration');
 const inventory=JSON.parse(await readFile(new URL('./node_modules/health-codec/src/integrations/atellica/fields.json',import.meta.url),'utf8'));assert.equal(Object.keys(inventory.records).length,13);assert.equal(Object.values(inventory.records).reduce((n,v)=>n+v.fields.length,0),73);
}finally{await atellicaClient?.close();await atellicaHost?.close();for(const socket of atellicaSockets)socket.destroy();await new Promise(resolve=>atellicaServer.close(resolve));}
await import('./movesense-log-package-verify.mjs');
await (await import('./nonin-7500-proof.mjs')).verifyNonin7500();
await (await import('./cobas-c311-proof.mjs')).verifyCobasC311(JSON.parse(await readFile(new URL('./cobas-c311-reference.json',import.meta.url),'utf8')));
const pupilCoreMediaProof=await (await import('./pupil-core-media-proof.mjs')).verifyPupilCoreMedia();assert.equal(pupilCoreMediaProof.explicitYuvProfile,true);
await (await import('./neon-h264-proof.mjs')).verifyNeonH264(JSON.parse(await readFile(new URL('./neon-h264-reference.json',import.meta.url),'utf8')),JSON.parse(await readFile(new URL('./neon-h264-pictures.json',import.meta.url),'utf8')));
const neuroelectricsProof=await (await import('./neuroelectrics-proof.mjs')).verifyNeuroelectrics();assert.equal(neuroelectricsProof.optionalBackends,0);
const nexusProof=await (await import('./nexus-proof.mjs')).verifyNexus(fileURLToPath(new URL('./nexus-reference.edf',import.meta.url)));assert.equal(nexusProof.optionalBackends,0);
const movisensProof=await (await import('./movisens-proof.mjs')).verifyMovisens();assert.equal(movisensProof.optionalBackends,0);
const vernierProof=await (await import('./vernier-proof.mjs')).verifyVernier();assert.equal(vernierProof.optionalBackends,0);
const unisensProof=await (await import('./unisens-proof.mjs')).verifyUnisens(fileURLToPath(new URL('./unisens-fixture/',import.meta.url)));assert.equal(unisensProof.optionalBackends,0);
const noraxonProof=await (await import('./noraxon-proof.mjs')).verifyNoraxon();assert.equal(noraxonProof.optionalBackends,0);
const {pythonExecutable:labChartPython}=await import('./labchart-test-runtime.mjs');const powerLabProof=await (await import('./powerlab-proof.mjs')).verifyPowerLab(labChartPython);assert.equal(powerLabProof.optionalBackends,0);
const {openLabChart}=await import('health-codec-node/powerlab');await assert.rejects(openLabChart({pythonExecutable:process.platform==='win32'?'C:/not-installed/python.exe':'/not-installed/python',documentFullName:'C:/fixture/capture.adicht',channels:[1],recordNumber:1,source:{targetUserId:'u',connectionId:'c',deviceId:'d',transport:'labchart-com'}}),e=>e.code==='backend-missing');
const biopacStreamProof=await (await import('./biopac-stream-proof.mjs')).verifyBiopacStream();assert.equal(biopacStreamProof.optionalBackends,0);
const biopacProof=await (await import('./biopac-proof.mjs')).verifyBiopac();assert.equal(biopacProof.optionalBackends,0);
const viatomProof=await (await import('./viatom-proof.mjs')).verifyViatom();assert.equal(viatomProof.proCivilRecordingNames,true);assert.equal(viatomProof.proNamedNativeAcquisition,true);assert.equal(viatomProof.bp2StoredRecording,true);assert.equal(viatomProof.bp2NativeFileDownloads,true);assert.equal(viatomProof.bp2StoredBloodPressure,true);assert.equal(viatomProof.bp2StoredEcgRate,125);assert.equal(viatomProof.bp2NativeSession,true);assert.equal(viatomProof.bp2CommonHandles,true);assert.equal(viatomProof.bp2RawMarkers,true);assert.equal(viatomProof.bp2BloodPressure,true);assert.equal(viatomProof.ecgRecordingFamilies,2);assert.equal(viatomProof.ecgRecordingIntegrity,"unverified");assert.equal(viatomProof.ecgRecordingFiniteCursor,true);assert.equal(viatomProof.ecgLogProfiles,2);assert.equal(viatomProof.ecgLogFileIntegrity,"unverified");assert.equal(viatomProof.ecgLogRecordClock,true);assert.equal(viatomProof.checkmeProEcgRecording,true);assert.equal(viatomProof.checkmeProSleepPoints,true);assert.equal(viatomProof.checkmeProRecordingNativeAcquisition,true);assert.equal(viatomProof.checkmeProRecordingIndependentCursors,true);assert.equal(viatomProof.checkmeProStoredHrRate,null);assert.equal(viatomProof.checkmeProPassiveLive,true);assert.equal(viatomProof.checkmeProLiveEcgRate,125);assert.equal(viatomProof.checkmeProLivePpgRate,null);assert.equal(viatomProof.checkmeProLiveDefaultWrites,0);assert.equal(viatomProof.checkmeProNativeSession,true);assert.equal(viatomProof.checkmeProNativeDownloads,true);assert.equal(viatomProof.checkmeProNativeEndAcknowledged,true);assert.equal(viatomProof.checkmeProCompactAcquisition,true);assert.equal(viatomProof.checkmeProLogKinds,9);assert.equal(viatomProof.checkmeProDeviceUserScope,true);assert.equal(viatomProof.checkmeProFileIntegrity,"unverified");assert.equal(viatomProof.checkmeMonitorNativeStream,true);assert.equal(viatomProof.checkmeMonitorRawMixedWords,true);assert.equal(viatomProof.checkmeMonitorDefaultWrites,0);assert.equal(viatomProof.checkmeMonitorFrameIntegrity,"not-established");assert.equal(viatomProof.checkmePodNativeLive,true);assert.equal(viatomProof.checkmePodNativeLog,true);assert.equal(viatomProof.checkmePodBranchPin,true);assert.equal(viatomProof.checkmePodRawSignedWave,true);assert.equal(viatomProof.checkmeClassicSharedSession,true);assert.equal(viatomProof.checkmeLeNativeSession,true);assert.equal(viatomProof.checkmeLeNativeDownloads,true);assert.equal(viatomProof.checkmeLeNativeEndAcknowledged,true);assert.equal(viatomProof.checkmeLeCompactAcquisition,true);assert.equal(viatomProof.checkmeLeLogKinds,4);assert.equal(viatomProof.checkmeLeRecording,true);assert.equal(viatomProof.checkmeLeIndependentCursors,true);assert.equal(viatomProof.checkmeLeFileIntegrity,"unverified");assert.equal(viatomProof.pc80ScpNativeDownload,true);assert.equal(viatomProof.pc80ScpVerified,true);assert.equal(viatomProof.pc80ScpFiniteSamples,4500);assert.equal(viatomProof.pc80PacketFeed,true);assert.equal(viatomProof.pc80DirectRadio,true);assert.equal(viatomProof.pc80NativeAckOwner,true);assert.equal(viatomProof.pc80HeartbeatDefault,false);assert.equal(viatomProof.pc80HostAckOwner,true);assert.equal(viatomProof.optionalBackends,0);assert.equal(viatomProof.exactTypedWire,true);assert.equal(viatomProof.nativeFileDownloads,true);assert.equal(viatomProof.remoteEndAcknowledged,true);assert.equal(viatomProof.nativeNoReplyPreparation,true);assert.equal(viatomProof.nativeHidPipeline,true);assert.equal(viatomProof.hidNoBleMtu,true);assert.equal(viatomProof.encryptedKeyReplyPipeline,true);assert.equal(viatomProof.lazyNodeCipher,true);assert.equal(viatomProof.nativeEcgFamilies,4);assert.equal(viatomProof.ecgSignedCounts,true);assert.equal(viatomProof.monitorCodecFamilies,2);assert.equal(viatomProof.monitorRadioAdapter,true);assert.equal(viatomProof.monitorSessionFamilies,2);assert.equal(viatomProof.monitorKnownNameDownloads,true);
const senselProof=await (await import('./sensel-proof.mjs')).verifySensel();assert.equal(senselProof.optionalBackends,0);
const novelProof=await (await import('./novel-proof.mjs')).verifyNovel();assert.equal(novelProof.optionalBackends,0);
const moticonProof=await (await import('./moticon-proof.mjs')).verifyMoticon();assert.equal(moticonProof.optionalBackends,0);
const phidgetsProof=await (await import('./phidgets-proof.mjs')).verifyPhidgets();assert.equal(phidgetsProof.optionalBackends,0);
const {createPhidget,PhidgetError}=await import('health-codec/local/phidgets');const absentPhidget=createPhidget('VoltageRatioInput',{profile:'phidget22-js-3.26.1',source:{targetUserId:'u',connectionId:'absent-sdk',deviceId:'d',transport:'native'},address:{deviceSerialNumber:123456,hubPort:0,channel:0,isHubPortDevice:false},configuration:{dataIntervalMs:8},connection:{kind:'network',uri:'phid://127.0.0.1:5661'},sdk:()=>import('phidget22-net')});await assert.rejects(absentPhidget.ready,e=>e instanceof PhidgetError&&e.code==='backend');await absentPhidget.close();
const bertecProof=await (await import('./bertec-proof.mjs')).verifyBertec(labChartPython);assert.equal(bertecProof.optionalBackends,0);assert.equal(bertecProof.vendorDllExecuted,false);
const {createBertec}=await import('health-codec-node/bertec');const absentBertec=createBertec({profile:'bertec-2.57-le-pack8',pythonExecutable:process.platform==='win32'?'C:/not-installed/python.exe':'/not-installed/python',libraryPath:process.platform==='win32'?'C:/not-installed/BertecDevice.dll':'/not-installed/BertecDevice.dll',serialNumbers:['absent'],source:{targetUserId:'u',connectionId:'c',deviceId:'d',transport:'native'}});await assert.rejects(absentBertec.ready,e=>e.code==='backend-missing');await absentBertec.close();
const metawearProof=await (await import('./metawear-proof.mjs')).verifyMetaWear();assert.equal(metawearProof.optionalBackends,0);
const optitrackProof=await (await import('./optitrack-proof.mjs')).verifyOptiTrack();assert.equal(optitrackProof.optionalBackends,0);assert.equal(optitrackProof.actualMulticast,true);
const viconProof=await (await import('./vicon-proof.mjs')).verifyVicon();assert.equal(viconProof.optionalBackends,0);assert.equal(viconProof.exactNumericWire,true);
const mvnProof=await (await import('./xsens-proof.mjs')).verifyMvn();assert.equal(mvnProof.optionalBackends,0);assert.equal(mvnProof.actualUdp,true);
const glasses3Proof=await (await import('./tobii-glasses3-proof.mjs')).verifyGlasses3();assert.equal(glasses3Proof.optionalBackends,0);
const eegExpansionProof=await (await import('./eeg-expansion-proof.mjs')).verifyEegExpansion();assert.equal(eegExpansionProof.optionalBackends,0);
const {brainFlowProfileDevice:eegProfile}=await import('health-codec-node/profiles');const eegMissing=eegProfile('ironbci-32');await assert.rejects(eegMissing.setup({libraryPath:process.platform==='win32'?'C:/not-installed/library.dll':'/not-installed/library.so',source:{targetUserId:'fixture-owner',connectionId:'ironbci',deviceId:'selected',transport:'brainflow'},params:{serial_port:'NEVER-OPEN-THIS-PORT'}},{signal:new AbortController().signal}),error=>error.code==='BACKEND_MISSING');
const mentalabProof=await (await import('./mentalab-proof.mjs')).verifyMentalab();assert.equal(mentalabProof.optionalBackends,0);
const {mentalabDevice}=await import('health-codec-node/mentalab');const missingMentalab=mentalabDevice({kind:'markers',uid:'fixture',deviceName:'Explore_Test'},{libraryPath:process.platform==='win32'?'C:/not-installed/library.dll':'/not-installed/library.so',source:{targetUserId:'fixture-owner',connectionId:'mentalab',deviceId:'selected',transport:'lsl'}});await assert.rejects(missingMentalab.setup({},{signal:new AbortController().signal}),error=>error.code==='BACKEND_MISSING');
const brainAccessProof=await (await import('./brainaccess-proof.mjs')).verifyBrainAccess();assert.equal(brainAccessProof.optionalBackends,0);
const {brainAccessDevice}=await import('health-codec-node/brainaccess');const missingBrainAccess=brainAccessDevice({uid:'fixture',sourceId:'app-lifetime-id',eeg:['C3']},{libraryPath:process.platform==='win32'?'C:/not-installed/library.dll':'/not-installed/library.so',source:{targetUserId:'fixture-owner',connectionId:'brainaccess',deviceId:'selected',transport:'lsl'}});await assert.rejects(missingBrainAccess.setup({},{signal:new AbortController().signal}),error=>error.code==='BACKEND_MISSING');
const tmsiProof=await (await import('./tmsi-proof.mjs')).verifyTmsi();assert.equal(tmsiProof.optionalBackends,0);
const {tmsiDevice}=await import('health-codec-node/tmsi');const missingTmsi=tmsiDevice({uid:'fixture',sourceId:'tmsi-123456',emg:[{key:'channel:0',label:'UNI1',unit:'uV'}]},{libraryPath:process.platform==='win32'?'C:/not-installed/library.dll':'/not-installed/library.so',source:{targetUserId:'fixture-owner',connectionId:'tmsi',deviceId:'selected',transport:'lsl'}});await assert.rejects(missingTmsi.setup({},{signal:new AbortController().signal}),error=>error.code==='BACKEND_MISSING');
const dsiProof=await (await import('./dsi-proof.mjs')).verifyDsi();assert.equal(dsiProof.optionalBackends,0);
const {dsiDevice}=await import('health-codec-node/dsi');const missingDsi=dsiDevice({uid:'fixture',eeg:[{key:'channel:0',label:'C3'}]},{libraryPath:process.platform==='win32'?'C:/not-installed/library.dll':'/not-installed/library.so',source:{targetUserId:'fixture-owner',connectionId:'dsi',deviceId:'selected',transport:'lsl'}});await assert.rejects(missingDsi.setup({},{signal:new AbortController().signal}),error=>error.code==='BACKEND_MISSING');
const rdaProof=await (await import('./brainproducts-proof.mjs')).verifyBrainProducts(JSON.parse(await readFile(new URL('./rda-reference.json',import.meta.url),'utf8')).vectors);assert.equal(rdaProof.sourceWrites,0);
const rda16Proof=await (await import('./brainproducts-proof.mjs')).verifyBrainProducts(JSON.parse(await readFile(new URL('./rda-reference.json',import.meta.url),'utf8')).int16Vectors,'int16');assert.equal(rda16Proof.sourceWrites,0);assert.equal(rda16Proof.nativeTypedWire,true);
const neonWebSocketProof=await (await import('./neon-websocket-proof.mjs')).verifyNeonWebSocket();assert.equal(neonWebSocketProof.actualWebSocket,true);
const neonAacProof=await (await import('./neon-aac-proof.mjs')).verifyNeonAac(JSON.parse(await readFile(new URL('./neon-aac-media.json',import.meta.url),'utf8')));assert.equal(neonAacProof.streamingAudioDecoderInert,true);
await (await import('./gazepoint-biometrics-proof.mjs')).verifyGazepointBiometrics();
await import('./gazepoint-package-verify.mjs');
await import('./emotibit-package-verify.mjs');
await import('./emotibit-wifi-package-verify.mjs');
const {verifyEmotiBitOsc}=await import('./emotibit-osc-proof.mjs');await verifyEmotiBitOsc(new URL('./emotibit-osc-devices.mjs',import.meta.url));
const {verifyPlux}=await import('./plux-proof.mjs'),{pythonPath:pluxTestPython}=await import('./plux-test-runtime.mjs');await verifyPlux(new URL('./plux-devices.mjs',import.meta.url),pluxTestPython);
const {verifyPluxReplay}=await import('./plux-replay-proof.mjs');await verifyPluxReplay(new URL('./plux-replay-devices.mjs',import.meta.url),pluxTestPython);
const {verifyPluxControls}=await import('./plux-controls-proof.mjs');await verifyPluxControls(new URL('./plux-controls-devices.mjs',import.meta.url),pluxTestPython);
const {verifyInstalledBrowserWorkers}=await import('./installed-browser-worker-proof.mjs');
const browserWorkers=await verifyInstalledBrowserWorkers();
console.log(JSON.stringify({imports,browserWorkers,installedPackages:3,optionalBackends:0,httpHosts:46,viatomWorkerHttp:true,viatomProCivilRecordingNames:true,viatomProNamedNativeAcquisition:true,viatomBp2StoredRecording:true,viatomBp2NativeFileDownloads:true,viatomBp2StoredBloodPressure:true,viatomBp2StoredEcgRate:125,viatomBp2NativeSession:true,viatomBp2CommonHandles:true,viatomBp2RawMarkers:true,viatomBp2BloodPressure:true,viatomCheckmeProEcgRecording:true,viatomCheckmeProSleepPoints:true,viatomCheckmeProRecordingNativeAcquisition:true,viatomCheckmeProRecordingIndependentCursors:true,viatomCheckmeProStoredHrRate:null,viatomCheckmeProPassiveLive:true,viatomCheckmeProLiveEcgRate:125,viatomCheckmeProLivePpgRate:null,viatomCheckmeProLiveDefaultWrites:0,viatomCheckmeProNativeSession:true,viatomCheckmeProNativeDownloads:true,viatomCheckmeProNativeEndAcknowledged:true,viatomCheckmeProCompactAcquisition:true,viatomCheckmeProLogKinds:9,viatomCheckmeProDeviceUserScope:true,viatomCheckmeProFileIntegrity:"unverified",viatomCheckmeMonitorNativeStream:true,viatomCheckmeMonitorRawMixedWords:true,viatomCheckmeMonitorDefaultWrites:0,viatomCheckmeMonitorFrameIntegrity:"not-established",viatomCheckmePodNativeLive:true,viatomCheckmePodNativeLog:true,viatomCheckmePodBranchPin:true,viatomCheckmePodRawSignedWave:true,viatomCheckmeClassicSharedSession:true,viatomCheckmeLeNativeSession:true,viatomCheckmeLeNativeDownloads:true,viatomCheckmeLeNativeEndAcknowledged:true,viatomCheckmeLeCompactAcquisition:true,viatomCheckmeLeLogKinds:4,viatomCheckmeLeRecording:true,viatomCheckmeLeFileIntegrity:"unverified",viatomCheckmeLeIndependentCursors:true,viatomPc80ScpNativeDownload:true,viatomPc80ScpVerified:true,viatomPc80ScpFiniteSamples:4500,viatomPc80PacketFeed:true,viatomPc80DirectRadio:true,viatomPc80NativeAckOwner:true,viatomPc80HeartbeatDefault:false,viatomPc80HostAckOwner:true,viatomEcgLogProfiles:2,viatomEcgLogRecordClock:true,viatomEcgLogFileIntegrity:"unverified",viatomEcgRecordingFamilies:2,viatomEcgRecordingIntegrity:"unverified",viatomEcgRecordingFiniteCursor:true,viatomMonitorCodecFamilies:2,viatomMonitorRadioAdapter:true,viatomMonitorSessionFamilies:2,viatomMonitorKnownNameDownloads:true,viatomEcgFamilies:4,viatomEcgSignedCounts:true,viatomEncryptedKeyReply:true,viatomLazyNodeCipher:true,viatomNativeHidPipeline:true,viatomHidNoBleMtu:true,viatomNativeNoReplyPreparation:true,viatomNativeFileDownloads:true,viatomRemoteFileEnd:true,viatomBothFamilies:true,viatomNativeTypedWire:true,senselWorkerHttp:true,senselIndependentCodec:true,senselNativeTypedWire:true,novelWorkerHttp:true,novelPedar198Channels:true,novelIndependentLoadsolClocks:true,moticonWorkerHttp:true,moticonActualUdp:true,moticonRecordedFile:true,moticonSharedLease:true,phidgetsWorkerHttp:true,phidgetsCalibratedAndNative:true,phidgetsMissingSdkGate:true,bertecWorkerHttp:true,bertecCtypesBoundary:true,bertecVendorDllExecuted:false,bertecExactUInt64:true,metawearWorkerHttp:true,metawearNoBackend:true,optitrackNatNetWorkerHttp:true,optitrackNatNetMulticast:true,optitrackNatNetModels:true,optitrackNatNetExactWire:true,viconOscWorkerHttp:true,viconOscActualUdp:true,viconOscSharedLease:true,viconOscExactWire:true,xsensMvnWorkerHttp:true,xsensMvnActualUdp:true,xsensMvnNoBackend:true,tobiiGlasses3WorkerHttp:true,tobiiGlasses3NoBackend:true,eegExpansionWorkerHttp:true,eegExpansionModels:4,eegExpansionMissingBackendGate:true,mentalabWorkerHttp:true,mentalabOutletKinds:3,mentalabMissingBackendGate:true,unisensWorkerHttp:true,unisensNativeDirectory:true,unisensCanonicalEvents:true,vernierWorkerHttp:true,vernierNativeMetadata:true,movisensWorkerHttp:true,movisensNativeAttributes:true,nexusFileWorkerHttp:true,nexusCanonicalEvents:true,noraxonWorkerHttp:true,noraxonNativeHttp:true,powerLabWorkerHttp:true,powerLabPythonSta:true,powerLabMissingBackendGate:true,biopacStreamWorkerHttp:true,biopacReverseTcp:true,biopacWorkerHttp:true,biopacActualXmlRpcLoopback:true,brainAccessWorkerHttp:true,brainAccessMissingBackendGate:true,tmsiWorkerHttp:true,tmsiMissingBackendGate:true,neuroelectricsWorkerHttp:true,dsiWorkerHttp:true,dsiMissingBackendGate:true,brainProductsInt16:true,brainProductsWorkerHttp:true,brainProductsNativeTcp:true,neonWebSocketWorkerHttp:true,neonWebSocketNative:true,neonAudioDecoderInert:true,neonAacWorkerHttp:true,neonAacRtspUdp:true,neonH264WorkerHttp:true,neonH264RtspUdp:true,neonH264AccessUnits:true,pupilCoreMediaWorkerHttp:true,pupilCoreRawRgba:true,pupilCoreYuv:true,cobasC311WorkerHttp:true,cobasC311TypedFields:83,nonin7500WorkerHttp:true,nonin7500FoWorkerHttp:true,gazepointBiometricsWorkerHttp:true,gazepointPinnedTracker:true,movesenseNativeLogs:true,movesenseHeatshrink:true,pluxControlsWorkerHttp:true,pluxTerminalReset:true,pluxReplayWorkerHttp:true,pluxPythonWorkerHttp:true,emotiBitOscWorkerHttp:true,emotiBitDirectWifiWorkerHttp:true,emotiBitUdpWorkerHttp:true,gazepointTcpWorkerHttp:true,atellicaStopAndWaitWorkerHttp:true,atellicaTypedFields:73,noninTcpWorkerHttp:true,isolatedNativeDrivers:2,explicitMissingBackendChecks:17,niftiFileWorkers:2,ismrmrdFileWorkers:1,ismrmrdTcpWorkers:1,mrdFileWorkers:1,mrdTcpWorkers:1,wfdbFileWorker:true,wfdbNativeAnnotations:true,wfdbAhaClocks:true,wfdbExplicitFlacGate:true,wfdbAnnotationExport:true,wfdbNoOverwrite:true,wfdbByteExactCopy:true,wfdbCanonicalEvents:true,metadataMapTransport:true,bidsMetadataResolver:true,arrusRfIqBridge:true,arrusExporterBundled:true,pcdWaveformDecoder:true,pcd26Ack:true,sdcExactVersionCodec:true,sdcExplicitRuntimeGate:true,openIceModelDefinitions:39,openIceExplicitRuntimeGate:true,explicitHdf5RuntimeGate:true,hdf5NativeContainers,typedMrdXmlParsers:2,implicitDownloads:0}));
`,
);
const verified = JSON.parse(
  run(process.execPath, [join(consumer, "verify.mjs")], consumer, {
    NODE_OPTIONS: `--no-global-search-paths --import=${pathToFileURL(join(consumer, "isolate.mjs")).href}`,
    TMPDIR: fixtureTemp,
    TMP: fixtureTemp,
    TEMP: fixtureTemp,
  }).trim(),
);
assert.deepEqual(verified.browserWorkers.publicEntries, browserWorkerEntries.sort());
assert.equal(verified.imports, Object.values(exportInventory).reduce((sum, pkg) => sum + pkg.inertImports, 0));
return {
  ...verified,
  exportInventory,
  verifiedExportTargets,
  strictDeclarations: { imports: declarationImports.length, moduleResolution: declarationResolutionModes },
};
}

const evidence = await withPackageProofStage("boundaries", checkPackageBoundaries);
const evidencePath = process.argv[2];
if (evidencePath) await writeFile(evidencePath, JSON.stringify(evidence, null, 2) + "\n");
console.log(JSON.stringify(evidence));
