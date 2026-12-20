import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
execFileSync(process.execPath, ['--test', 'tests/api-recording.test.mjs'], {cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['--test','tests/ringconn.test.mjs','tests/circular.test.mjs','tests/samsung-history.test.mjs','tests/wear-lifecycle.test.mjs','tests/samsung-running.test.mjs','tests/helio-strap.test.mjs','tests/xiaomi.test.mjs','tests/xiaomi-heart-rate.test.mjs','tests/xiaomi-wear-route.test.mjs','tests/tcx.test.mjs','tests/honor.test.mjs','tests/honor-account.test.mjs','tests/honor-records.test.mjs','tests/oneplus.test.mjs','tests/oppo.test.mjs','tests/aranet.test.mjs','tests/aranet-history.test.mjs','tests/aranet-advertisement.test.mjs','tests/aranet-notification.test.mjs','tests/aranet-settings.test.mjs','tests/airthings.test.mjs','tests/airthings-local.test.mjs','tests/airthings-cloud.test.mjs','tests/airthings-cloud-engine.test.mjs','tests/airthings-push.test.mjs','tests/airthings-push-engine.test.mjs'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['scripts/check-viatom-inventory.mjs'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['--test','--test-reporter=spec','tests/tobii-pro-controls.test.mjs','tests/eyelink-controls.test.mjs','tests/brainaccess-sdk.test.mjs','tests/mentalab-native.test.mjs','tests/mentalab-wire.test.mjs','tests/webgazer.test.mjs','tests/mediapipe.test.mjs','tests/orbbec.test.mjs','tests/realsense.test.mjs','tests/eyelink.test.mjs','tests/tobii-pro.test.mjs','tests/philips-sessions.test.mjs','tests/philips-ventilator-events.test.mjs','tests/philips-ventilator-reports.test.mjs','tests/philips-asv-events.test.mjs','tests/philips-asv-reports.test.mjs','tests/philips-fixed-reports.test.mjs','tests/philips-events.test.mjs','tests/philips-reports.test.mjs','tests/philips-signals.test.mjs','tests/philips-card.test.mjs','tests/philips-prs1.test.mjs','tests/resmed-integrity.test.mjs','tests/resmed-sessions.test.mjs','tests/resmed-str.test.mjs','tests/resmed-identification.test.mjs','tests/resmed-card.test.mjs','tests/resmed.test.mjs','tests/masimo.test.mjs','tests/ihealth-sdk.test.mjs','tests/ihealth.test.mjs','tests/and-medical.test.mjs','tests/omron.test.mjs','tests/viatom-checkme-pro-names.test.mjs','tests/viatom-bp2-recordings.test.mjs','tests/viatom-bp2-native.test.mjs','tests/viatom-s2-si-files.test.mjs','tests/viatom-s3-recording.test.mjs','tests/viatom-oxy-a5.test.mjs','tests/viatom-oxy2-ppg-file.test.mjs','tests/viatom-oxy2-encrypted.test.mjs','tests/viatom-oxy-expansion.test.mjs','tests/viatom-oxy2-automatic.test.mjs','tests/viatom-oxy2-models.test.mjs','tests/viatom-oxy-fe60.test.mjs','tests/viatom-oxy-si.test.mjs','tests/viatom-oxy-s2.test.mjs','tests/viatom-oxy-s3.test.mjs','tests/viatom-raw-ppg.test.mjs','tests/viatom-oxy-models.test.mjs','tests/viatom-sp20.test.mjs','tests/viatom-oxysmart.test.mjs','tests/viatom-pf10aw1.test.mjs','tests/viatom-pf-pod.test.mjs','tests/viatom-pc68.test.mjs','tests/viatom-pc66.test.mjs','tests/viatom-pc60.test.mjs','tests/viatom-bpm188.test.mjs','tests/viatom-bp3.test.mjs','tests/viatom-airbp.test.mjs','tests/viatom-lpbp2w.test.mjs','tests/viatom-bp2w.test.mjs','tests/viatom-bp2.test.mjs','tests/viatom-monitor-session.test.mjs','tests/viatom-monitor.test.mjs','tests/viatom-checkme-pro-recordings.test.mjs','tests/viatom-checkme-pro-live.test.mjs','tests/viatom-checkme-pro-native.test.mjs','tests/viatom-checkme-pro.test.mjs','tests/viatom-checkme-monitor.test.mjs','tests/viatom-checkme-pod.test.mjs','tests/viatom-checkme-le-native.test.mjs','tests/viatom-checkme-le.test.mjs','tests/viatom-pc80-recording.test.mjs','tests/viatom-pc80-native.test.mjs','tests/viatom-pc80.test.mjs','tests/viatom-ecg-logs.test.mjs','tests/viatom-ecg-recording.test.mjs','tests/viatom-pulsebit-native.test.mjs','tests/viatom-pulsebit.test.mjs','tests/viatom-ecn-stream.test.mjs','tests/viatom-bs1-access.test.mjs','tests/viatom-bs1-records.test.mjs','tests/viatom-bs1.test.mjs','tests/viatom-ventilator-access.test.mjs','tests/viatom-ventilator-records.test.mjs','tests/viatom-ventilator-metadata.test.mjs','tests/viatom-ventilator.test.mjs','tests/viatom-lpm311.test.mjs','tests/viatom-lem.test.mjs','tests/viatom-vtm20f.test.mjs','tests/viatom-vcomin.test.mjs','tests/viatom-fhr666.test.mjs','tests/viatom-md1000.test.mjs','tests/viatom-ad5.test.mjs','tests/viatom-poctor.test.mjs','tests/viatom-pc300-models.test.mjs','tests/viatom-pc300.test.mjs','tests/viatom-pc100.test.mjs','tests/viatom-bioland.test.mjs','tests/viatom-ap20.test.mjs','tests/viatom-aoj20a.test.mjs','tests/viatom-ecn.test.mjs','tests/viatom-ecg-config.test.mjs','tests/viatom-ecg-axis.test.mjs','tests/viatom-ecg-models.test.mjs','tests/viatom-ecg.test.mjs','tests/viatom-hid.test.mjs','tests/viatom-auth.test.mjs','tests/viatom-files.test.mjs','tests/viatom.test.mjs','tests/sensel.test.mjs','tests/novel.test.mjs','tests/moticon.test.mjs','tests/phidgets.test.mjs','tests/bertec.test.mjs','tests/metawear.test.mjs','tests/optitrack.test.mjs','tests/vicon.test.mjs','tests/xsens.test.mjs','tests/tobii-glasses3.test.mjs','tests/mentalab.test.mjs','tests/mrd.test.mjs','tests/ismrmrd-xml.test.mjs','tests/dicomweb.test.mjs','tests/fhir-bulk.test.mjs','tests/hl7-v2.test.mjs','tests/hl7-latin1.test.mjs','tests/fhir.test.mjs','tests/smart.test.mjs','tests/safe-eeg.test.mjs','tests/ads1299.test.mjs','tests/huawei.test.mjs','tests/polar-extended.test.mjs','tests/nirs.test.mjs','tests/snirf.test.mjs','tests/trigno.test.mjs','tests/shimmer.test.mjs'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['--test','--test-reporter=spec','tests/neurosky.test.mjs'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['--test','--test-reporter=spec','tests/emotiv.test.mjs'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['--test','--test-reporter=spec','tests/movesense.test.mjs'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['--test','--test-reporter=spec','tests/bitalino.test.mjs','tests/bitalino-tcp.test.mjs'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['--test','--test-reporter=spec','tests/neurosity.test.mjs'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['--test','--test-reporter=spec','tests/coros.test.mjs'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['--test','--test-reporter=spec','tests/ultrahuman.test.mjs'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath, ['--test', '--test-reporter=spec', 'tests/api-long-stream.test.mjs','tests/api.test.mjs','tests/api-stream-callback.test.mjs','tests/api-workflow.test.mjs','tests/api-remote-workflow.test.mjs', 'tests/api-sources.test.mjs', 'tests/api-local.test.mjs', 'tests/api-local-wire.test.mjs','tests/api-pull.test.mjs','tests/api-local-sources.test.mjs'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, ['--test','--test-reporter=spec','tests/standard-sensors.test.mjs'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['--test','--test-reporter=spec','tests/health-history.test.mjs'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['--test','--test-reporter=spec','tests/recording-files.test.mjs'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['--test','--test-reporter=spec','tests/ports.test.mjs','tests/rpc.test.mjs'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath, ['--test', '--test-reporter=spec', 'tests/myfitnesspal.test.mjs'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, ['--test', '--test-reporter=spec', 'tests/cronometer.test.mjs'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, ['--test', '--test-reporter=spec', 'tests/dexcom.test.mjs', 'tests/dexcom-tls.test.mjs'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, ['--test', '--test-reporter=spec', 'tests/biostrap.test.mjs', 'tests/biostrap-http2.test.mjs'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, ['--test', '--test-reporter=spec', 'tests/trainingpeaks.test.mjs'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, ['--test', '--test-reporter=spec', 'tests/suunto.test.mjs'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, ['--test', '--test-reporter=spec', 'tests/google-health.test.mjs'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, ['--test', '--test-reporter=spec', 'tests/nightscout.test.mjs'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, ['--test', '--test-reporter=spec', 'tests/ridewithgps.test.mjs'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, ['--test', '--test-reporter=spec', 'tests/intervals.test.mjs'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, ['--test', '--test-reporter=spec', 'tests/concept2.test.mjs'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, ['--test', '--test-reporter=spec', 'tests/wahoo.test.mjs'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, ['--test', '--test-reporter=spec', 'tests/strava.test.mjs'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, ['--test', '--test-reporter=spec', 'tests/garmin-business.test.mjs'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, ['--test', '--test-reporter=spec', 'tests/garmin-personal.test.mjs'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, ['--test', '--test-reporter=spec', 'tests/fit.test.mjs'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, ['--test', '--test-reporter=spec', 'tests/polar-accesslink.test.mjs'], { cwd: root, stdio: 'inherit' });
execFileSync(process.execPath, ['scripts/test-devices.mjs'], { cwd: root, stdio: 'inherit' });
await build({ absWorkingDir: root, entryPoints: ['tests/heart-rate.test.ts', 'tests/standard.test.ts', 'tests/processing.test.ts', 'tests/serial.test.ts', 'tests/health-store.test.ts', 'tests/polar.test.ts', 'tests/bangle.test.ts', 'tests/wear.test.ts', 'tests/bridges.test.ts'], outdir: '.temp/tests', outExtension: { '.js': '.mjs' }, bundle: true, platform: 'node', format: 'esm', target: 'node20', logLevel: 'warning' });
execFileSync(process.execPath, ['--test', '--test-reporter=dot', '.temp/tests/heart-rate.test.mjs', '.temp/tests/standard.test.mjs', '.temp/tests/processing.test.mjs', '.temp/tests/serial.test.mjs', '.temp/tests/health-store.test.mjs', '.temp/tests/polar.test.mjs', '.temp/tests/bangle.test.mjs', '.temp/tests/wear.test.mjs', '.temp/tests/bridges.test.mjs', 'tests/workers.test.mjs', 'tests/cloud.test.mjs', 'tests/withings.test.mjs', 'tests/oura.test.mjs', 'tests/whoop.test.mjs'], { cwd: root, stdio: 'inherit' });

execFileSync(process.execPath,['--test','--test-reporter=spec',"tests/nirx.test.mjs","tests/nirx-routes.test.mjs","tests/nirx-final.test.mjs"],{cwd:root,stdio:'inherit'});

execFileSync(process.execPath,['--test','--test-reporter=spec','tests/tekscan.test.mjs'],{cwd:root,stdio:'inherit'});

execFileSync(process.execPath,['--test','--test-reporter=spec','tests/tekscan-device.test.mjs'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['--test','--test-reporter=spec','tests/tekscan-final.test.mjs'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['--test','--test-reporter=spec','tests/bertec-final.test.mjs'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['--test','--test-reporter=spec','tests/amti.test.mjs'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['--test','--test-reporter=spec','tests/amti-device.test.mjs'],{cwd:root,stdio:'inherit'});

execFileSync(process.execPath,['--test','--test-reporter=spec','tests/amti-final.test.mjs'],{cwd:root,stdio:'inherit'});

execFileSync(process.execPath,['--test','--test-reporter=spec','tests/kistler.test.mjs'],{cwd:root,stdio:'inherit'});

execFileSync(process.execPath,['--test','--test-reporter=spec','tests/kistler-device.test.mjs'],{cwd:root,stdio:'inherit'});

execFileSync(process.execPath,['--test','--test-reporter=spec','tests/kistler-final.test.mjs'],{cwd:root,stdio:'inherit'});

execFileSync(process.execPath,['--test','--test-reporter=spec','tests/moticon-endpoint.test.mjs'],{cwd:root,stdio:'inherit'});

execFileSync(process.execPath,['--test','--test-reporter=spec','tests/intellivue.test.mjs'],{cwd:root,stdio:'inherit'});

execFileSync(process.execPath,['--test','--test-reporter=spec','tests/intellivue-metadata.test.mjs'],{cwd:root,stdio:'inherit'});

execFileSync(process.execPath,['--test','--test-reporter=spec','tests/intellivue-active.test.mjs','tests/intellivue-final.test.mjs','tests/datagrams-duplex.test.mjs','tests/intellivue-control.test.mjs','tests/intellivue-device.test.mjs'],{cwd:root,stdio:'inherit'});

execFileSync(process.execPath,['--test','--test-reporter=spec','tests/datex.test.mjs','tests/datex-physiology.test.mjs','tests/datex-device.test.mjs','tests/datex-control.test.mjs','tests/datex-active.test.mjs','tests/datex-final.test.mjs'],{cwd:root,stdio:'inherit'});

execFileSync(process.execPath,['--test','--test-reporter=spec','tests/mindray-a-series.test.mjs','tests/mindray-a-series-observations.test.mjs','tests/mindray-a-series-alerts.test.mjs','tests/mindray-a-series-device.test.mjs','tests/mindray-a-series-serial-feed.test.mjs','tests/mindray-a-series-final.test.mjs'],{cwd:root,stdio:'inherit'});
