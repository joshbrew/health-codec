import { createHealthApi } from "../dist/api/index.js";
import {
  tmsiSagaSourceDevice,
  snapshotTmsiSagaStructure,
  createTmsiSagaConfiguration,type TmsiSagaDescriptor,
  type TmsiSagaConnection,
} from "../dist/local/tmsi-saga.js";
declare const c: TmsiSagaConnection & {
  getSensors(): Promise<readonly { SensorMetaData: Uint8Array }[]>;
};
const board = createHealthApi({
  b: tmsiSagaSourceDevice({ eeg: [0] }, { source: c.source, connect: () => c }),
}).device("b");
async function hints() {
  declareDescriptorHints();
  const r = await board.getEeg();
  if (r.status === "ok") {
    const v: Float32Array = r.data.eeg.channels[0].values;
    const words: Uint32Array = r.data.eeg.channels[0].words;
    const unit: "device-native" = r.data.eeg.unit;
    void [v, words, unit];
  }
  const sensors = await board.api.connection().getSensors();
  const bytes: Uint8Array = sensors[0].SensorMetaData;
  void bytes;
  const status = snapshotTmsiSagaStructure({}, "TMSiDevStatReport");
  const serial: number = status.DRSerialNr;
  void serial;
  // @ts-expect-error Exact structure fields are visible,not a generic Record.
  status.Unknown;
  // @ts-expect-error Only selected generic getters are typed.
  await board.getEmg();
}
void hints;
declare const descriptor:TmsiSagaDescriptor;
function declareDescriptorHints(){const write=createTmsiSagaConfiguration(descriptor,{PinKey:new Uint8Array(4),StoreAsDefault:0,PerformFactoryReset:0,WebIfCtrl:0,SetBaseSampleRateHz:4096});const pin:Uint8Array=write.configuration.PinKey;const name:Uint8Array=write.channels[0].AltChanName;
// @ts-expect-error Unreadable native choices must all be explicit.
createTmsiSagaConfiguration(descriptor,{SetBaseSampleRateHz:4096});void[pin,name];}
