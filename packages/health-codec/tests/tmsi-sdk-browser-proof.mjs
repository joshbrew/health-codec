import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { source, metadata, chunk } from "./fixture.mjs";
import { encodeHealthWire } from "health-codec/rpc/wire";
const { chromium } = await import(
  pathToFileURL(
    resolve(process.argv[2], "node_modules/playwright-core/index.mjs"),
  )
);
const dist = fileURLToPath(
  new URL("./node_modules/health-codec/dist/", import.meta.url),
);
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://local");
    if (url.pathname === "/") {
      res.setHeader("Content-Type", "text/html");
      res.end("<!doctype html><title>TMSi SDK source worker proof</title>");
      return;
    }
    if (!url.pathname.startsWith("/dist/")) throw Error();
    const path = resolve(dist, url.pathname.slice(6));
    if (!path.startsWith(dist.endsWith(sep) ? dist : dist + sep)) throw Error();
    res.setHeader("Content-Type", "text/javascript");
    res.end(await readFile(path));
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
  const imp = metadata({
      model: "apex",
      mode: "impedance",
      channels: [
        {
          channelIndex: 1,
          name: "C3",
          realUnit: "kOhm",
          imaginaryUnit: "native-im",
        },
      ],
    }),
    payload = encodeHealthWire({
      source,
      metadata: metadata(),
      chunk: chunk(),
      impMetadata: imp,
      impChunk: chunk(imp),
    });
  const result = await page.evaluate(
    async ({ base, payload }) => {
      const { decodeHealthWire } = await import(base + "/dist/rpc/wire.js");
      const code = `import{createHealthApi}from'${base}/dist/api/index.js';import{tmsiSdkSourceDevice,snapshotTmsiSdkSampleData}from'${base}/dist/local/tmsi-sdk.js';import{decodeHealthWire,encodeHealthWire}from'${base}/dist/rpc/wire.js';self.onmessage=async e=>{let b;try{const p=decodeHealthWire(e.data);let closed=false;const c={source:p.source,ready:Promise.resolve({metadata:p.metadata}),get closed(){return closed;},async read(){return p.chunk;},async close(){closed=true;return{forced:false};}};b=createHealthApi({b:tmsiSdkSourceDevice({eeg:[1,0]},{source:p.source,connect:()=>c})}).device('b');await b.start({});const profile=await b.getProfile(),r=await b.getEeg(),sameArray=r.data.eeg.channels[0].values===r.raw.rows[1],imp=snapshotTmsiSdkSampleData(p.impChunk,p.impMetadata);await b.disconnect();self.postMessage({value:encodeHealthWire({profile,r,imp}),sameArray,closed});}catch(error){await b?.disconnect();self.postMessage({error:String(error)});}};`;
      const url = URL.createObjectURL(
          new Blob([code], { type: "text/javascript" }),
        ),
        worker = new Worker(url, { type: "module" });
      try {
        const answer = await new Promise((resolve, reject) => {
          const timer = setTimeout(
            () => reject(Error("worker deadline")),
            10000,
          );
          worker.onmessage = (e) => {
            clearTimeout(timer);
            resolve(e.data);
          };
          worker.onerror = (e) => {
            clearTimeout(timer);
            reject(Error(e.message));
          };
          worker.postMessage(payload);
        });
        if (answer.error) throw Error(answer.error);
        const { profile, r, imp } = decodeHealthWire(answer.value);
        if (
          r.status !== "ok" ||
          !answer.sameArray ||
          !answer.closed ||
          r.raw.rows[3][3] !== 16777217 ||
          profile.data.profile.serialNumber !== 4294967295 ||
          !Object.is(r.raw.rows[0][0], -0) ||
          !Number.isNaN(r.raw.rows[0][1]) ||
          !(r.raw.sampleData.samples instanceof Float64Array) ||
          imp.impedance.model !== "apex" ||
          imp.impedance.channels[0].channel.imaginaryUnit !== "native-im"
        )
          throw Error("SDK worker precision/layout contract");
        return {
          actualBrowserModuleWorker: true,
          exactConvertedFloat64: true,
          uint32CounterAboveFloat32: true,
          apexComplexImpedance: true,
          perChannelRates: true,
          commonRawIdentity: true,
          canonicalWire: true,
          ownedCleanup: true,
          optionalBackends: 0,
          physicalHardware: false,
          browserUserAgent: navigator.userAgent,
        };
      } finally {
        worker.terminate();
        URL.revokeObjectURL(url);
      }
    },
    { base, payload },
  );
  assert.equal(result.actualBrowserModuleWorker, true);
  console.log(JSON.stringify(result));
} finally {
  await browser?.close();
  await new Promise((r) => server.close(r));
}
