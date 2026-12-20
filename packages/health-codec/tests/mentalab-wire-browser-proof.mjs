/** Explicit real module-worker proof of the offline installed core;no SDK/model/camera/native runtime. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const toolsRoot = resolve(process.argv[2]);
const { chromium } = await import(
  pathToFileURL(resolve(toolsRoot, "node_modules/playwright-core/index.mjs"))
);
let distRoot = fileURLToPath(
  new URL("./node_modules/health-codec/dist", import.meta.url),
);
try {
  await stat(distRoot);
} catch {
  distRoot = fileURLToPath(new URL("../dist", import.meta.url));
}
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, "http://local").pathname;
    if (path === "/") {
      res.setHeader("Content-Type", "text/html");
      res.end("<!doctype html><title>Mentalab packet worker proof</title>");
      return;
    }
    if (path === "/favicon.ico") {
      res.writeHead(204);
      res.end();
      return;
    }
    const file = resolve(distRoot, path.slice("/dist/".length));
    if (!path.startsWith("/dist/") || !file.startsWith(distRoot + sep))
      throw Error();
    res.setHeader("Content-Type", "text/javascript");
    res.end(await readFile(file));
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.HEALTH_CODEC_BROWSER_CHANNEL ?? "msedge",
    headless: true,
  });
  const page = await browser.newPage();
  await page.goto(base);
  const report = await page.evaluate(async (base) => {
    const { decodeHealthWire } = await import(base + "/dist/rpc/wire.js");
    const body = `import{createHealthApi}from${JSON.stringify(base + "/dist/api/index.js")};import{mentalabRecordingDevice}from${JSON.stringify(base + "/dist/local/mentalab-wire.js")};import{encodeHealthWire}from${JSON.stringify(base + "/dist/rpc/wire.js")};
   self.onmessage=async e=>{try{const board=createHealthApi({board:mentalabRecordingDevice({exgPacketId:151,eeg:[0,7]},{profile:'explorepy-e0263d7',timestampBytes:8,source:{targetUserId:'owner',connectionId:'worker',deviceId:'file',transport:'file'},bytes:new Uint8Array(e.data)})}).device('board');await board.start({});try{const r=await board.getEeg();self.postMessage({value:encodeHealthWire(r),sameArray:r.data.eeg.channels[0]===r.raw.packet.data.microvolts[0]});}finally{await board.disconnect();}}catch(e){self.postMessage({error:String(e)});}};`;
    const url = URL.createObjectURL(
        new Blob([body], { type: "text/javascript" }),
      ),
      worker = new Worker(url, { type: "module" });
    const bytes = new Uint8Array(40),
      v = new DataView(bytes.buffer);
    bytes[0] = 151;
    bytes[1] = 255;
    v.setUint16(2, 36, true);
    v.setBigUint64(4, 18446744073709551615n, true);
    for (let i = 0; i < 8; i++) bytes.set([0x80, 0, 0], 12 + i * 3);
    bytes.set([175, 190, 173, 222], 36);
    try {
      const result = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(Error("worker deadline")), 10000);
        worker.onmessage = (e) => {
          clearTimeout(timer);
          resolve(e.data);
        };
        worker.onerror = (e) => {
          clearTimeout(timer);
          reject(Error(e.message));
        };
        worker.postMessage(bytes.buffer, [bytes.buffer]);
      });
      if (result.error) throw Error(result.error);
      const r = decodeHealthWire(result.value);
      if (
        r.status !== "ok" ||
        !result.sameArray ||
        !(r.data.eeg.channels[0] instanceof Float64Array) ||
        !(r.raw.packet.data.wireCounts instanceof Int32Array) ||
        r.raw.packet.clock.ticks !== 18446744073709551615n ||
        r.raw.packet.data.counts[7][0] !== -8388608 ||
        !r.raw.done ||
        bytes.byteLength !== 0
      )
        throw Error("worker/native/wire contract");
      const liveBody = `import{createHealthApi}from${JSON.stringify(base + "/dist/api/index.js")};import{mentalabNativeDevice}from${JSON.stringify(base + "/dist/local/mentalab-wire.js")};import{encodeHealthWire}from${JSON.stringify(base + "/dist/rpc/wire.js")};
       const packet=(id,data)=>{const b=new Uint8Array(16+data.length),v=new DataView(b.buffer);b[0]=id;v.setUint16(2,12+data.length,true);v.setBigUint64(4,18446744073709551615n,true);b.set(data,12);b.set([175,190,173,222],b.length-4);return b;};
       let closed=false,waiting;const ib=new Uint8Array(22);ib.set(new TextEncoder().encode('Explore_Test123'));ib[16]=210;ib[17]=4;ib[18]=6;ib[19]=255;ib[20]=1;const queue=[packet(99,ib)],push=b=>{if(waiting){const w=waiting;waiting=undefined;w.resolve({bytes:b,receivedTimeMs:12});}else queue.push(b);};
       const p={ready:Promise.resolve(),get closed(){return closed;},async read(){if(queue.length)return{bytes:queue.shift(),receivedTimeMs:12};return new Promise((resolve,reject)=>waiting={resolve,reject});},async write(b){push(packet(192,Uint8Array.of(b[8])));const adc=new Uint8Array(24);for(let i=0;i<8;i++)adc.set([0x80,0,0],i*3);push(packet(151,adc));push(packet(193,Uint8Array.of(b[8],0,0,0,0,255)));},async close(){closed=true;waiting?.reject(Error('closed'));waiting=undefined;return{forced:false};}};
       self.onmessage=async()=>{let board;try{board=createHealthApi({board:mentalabNativeDevice({exgPacketId:151,eeg:[0,7]},{profile:'explorepy-e0263d7',timestampBytes:8,source:{targetUserId:'owner',connectionId:'live-worker',deviceId:'selected',transport:'native'},transport:{kind:'host',protocol:'ble',openPort:()=>p},controls:['samplingRate'],timeoutMs:5000})}).device('board');await board.start({});const receipt=await board.api.connection().setSamplingRate(500),r=await board.getEeg(),sameArray=r.data.eeg.channels[0]===r.raw.packet.data.microvolts[0];await board.disconnect();self.postMessage({value:encodeHealthWire({receipt,r,close:board.api.lastCloseResult}),sameArray});}catch(e){await board?.disconnect();self.postMessage({error:String(e)});}};`;
      const liveUrl = URL.createObjectURL(
          new Blob([liveBody], { type: "text/javascript" }),
        ),
        liveWorker = new Worker(liveUrl, { type: "module" });
      try {
        const observed = await new Promise((resolve, reject) => {
          const timer = setTimeout(
            () => reject(Error("native worker deadline")),
            10000,
          );
          liveWorker.onmessage = (e) => {
            clearTimeout(timer);
            resolve(e.data);
          };
          liveWorker.onerror = (e) => {
            clearTimeout(timer);
            reject(Error(e.message));
          };
          liveWorker.postMessage(null);
        });
        if (observed.error) throw Error(observed.error);
        const v = decodeHealthWire(observed.value);
        if (
          v.r.status !== "ok" ||
          !observed.sameArray ||
          v.r.raw.native.protocol !== "ble" ||
          v.r.raw.packet.clock.ticks !== 18446744073709551615n ||
          !(v.r.data.eeg.channels[0] instanceof Float64Array) ||
          v.receipt.applied !== "not-established" ||
          v.receipt.status.data.status !== 255 ||
          v.close.forced
        )
          throw Error("native worker command/data/cleanup contract");
      } finally {
        liveWorker.terminate();
        URL.revokeObjectURL(liveUrl);
      }
      return {
        actualBrowserModuleWorker: true,
        nativeAcquisitionWorker: true,
        grantedCommandWithInterleavedData: true,
        commandStatusRemainsUninterpreted: true,
        cleanNativeClose: true,
        typedOwnedAdcAndVoltages: true,
        exact64BitClock: true,
        rawCommonIdentityBeforeTransport: true,
        canonicalWire: true,
        finiteEof: true,
        inputTransfer: true,
        optionalBackends: 0,
        physicalHardware: false,
        browserUserAgent: navigator.userAgent,
      };
    } finally {
      worker.terminate();
      URL.revokeObjectURL(url);
    }
  }, base);
  assert.equal(report.actualBrowserModuleWorker, true);
  console.log(JSON.stringify(report));
} finally {
  await browser?.close();
  await new Promise((r) => server.close(r));
}
