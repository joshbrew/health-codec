import {createHealthApi} from 'health-codec/api';
import {createAds1299Decoder,ads1299Device} from 'health-codec/local/ads1299';
const decoder=createAds1299Decoder({channels:8,scale:{referenceVolts:4.5,gain:24}});
const frame=decoder.decode(new Uint8Array(27));const channels:8=frame.channels;const raw:Int32Array=frame.counts;const volts:Float64Array|undefined=frame.nominalVolts;void [channels,raw,volts];
const device=ads1299Device('eog',{channels:4,async connect(input:{spi:string},callbacks,signal){void [input,callbacks,signal];return{closed:false,close(){},async readRegister(address:number){return address;}};}});
const head=createHealthApi({head:device}).device('head');await head.setup({spi:'host-owned-bridge'});const result=await head.getEog();if(result.status==='ok'){const counts:Int32Array=result.data.eog.counts;const clock:null=result.raw.nativeClock;void [counts,clock];}const value:number=await head.api.connection().readRegister(1);void value;
// @ts-expect-error Each decoder represents one4/6/8-channel chip, not an inferred dual-chip frame.
createAds1299Decoder({channels:16});
// @ts-expect-error Only supported programmed PGA gains are accepted.
createAds1299Decoder({channels:8,scale:{referenceVolts:4.5,gain:3}});
// @ts-expect-error Host setup shape is retained.
head.setup({});
