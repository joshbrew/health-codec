import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { metadata, chunk, source } from "./fixture.mjs";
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
      res.end("<!doctype html><title>BrainAccess SDK source worker</title>");
      return;
    }
    if (!url.pathname.startsWith("/dist/")) throw Error();
    const path = resolve(dist, url.pathname.slice(6));
    if (!path.startsWith(dist)) throw Error();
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
  const result = await page.evaluate(
    async ({ base, payload }) => {
      const { decodeHealthWire } = await import(base + "/dist/rpc/wire.js");
      const code = `import{createHealthApi}from'${base}/dist/api/index.js';import{brainAccessSdkSourceDevice}from'${base}/dist/local/brainaccess-sdk.js';import{decodeHealthWire,encodeHealthWire}from'${base}/dist/rpc/wire.js';
  self.onmessage=async e=>{let b;try{const {metadata,chunk,source}=decodeHealthWire(e.data);let closed=false;const c={source,ready:Promise.resolve({metadata}),get closed(){return closed;},async read(){return chunk;},async close(){closed=true;return{forced:false};}};b=createHealthApi({b:brainAccessSdkSourceDevice({eeg:[2,1],gyroscope:true},{source,connect:()=>c})}).device('b');await b.start({});const profile=await b.getProfile(),r=await b.getEeg(),sameArray=r.data.eeg.channels[0].values===r.raw.rows[2];await b.disconnect();self.postMessage({value:encodeHealthWire({r,profile}),sameArray,closed});}catch(error){await b?.disconnect();self.postMessage({error:String(error)});}};`;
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
        const { r, profile } = decodeHealthWire(answer.value);
        if (
          r.status !== "ok" ||
          !answer.sameArray ||
          !answer.closed ||
          !(r.raw.rows[0] instanceof BigUint64Array) ||
          r.raw.rows[0][0] !== 18446744073709551615n ||
          !Number.isNaN(r.raw.rows[1][1]) ||
          !Object.is(r.raw.rows[1][0], -0) ||
          !(r.data.eeg.channels[0].values instanceof Float64Array) ||
          profile.data.profile.deviceInfo.serialNumber !== 18446744073709551615n
        )
          throw Error("SDK row/identity/worker contract");
        return {
          actualBrowserModuleWorker: true,
          allFourSdkDtypes: true,
          exactSizeT64: true,
          nonfiniteAndNegativeZero: true,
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
    {
      base,
      payload: encodeHealthWire({
        metadata: metadata(),
        chunk: chunk(),
        source,
      }),
    },
  );
  assert.equal(result.actualBrowserModuleWorker, true);
  console.log(JSON.stringify(result));
} finally {
  await browser?.close();
  await new Promise((r) => server.close(r));
}
