/** Development-only actual module-worker harness. Host supplies Playwright/browser;no downloads. */
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { resolve, relative, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
export async function withBrowserMediaPage(
  { title, resources = {}, prepare, proof },
  exercise,
) {
  if (!process.env.HEALTH_CODEC_PLAYWRIGHT_PATH)
    throw Error(
      "Set HEALTH_CODEC_PLAYWRIGHT_PATH to a host-installed playwright-core/index.mjs",
    );
  const dist = fileURLToPath(new URL("../dist/", import.meta.url)),
    { chromium } = await import(
      pathToFileURL(resolve(process.env.HEALTH_CODEC_PLAYWRIGHT_PATH))
    );
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://127.0.0.1");
      if (Object.hasOwn(resources, url.pathname)) {
        res.setHeader(
          "content-type",
          /\.(?:m?js)$/.test(resources[url.pathname])
            ? "text/javascript"
            : "application/json",
        );
        res.end(await readFile(resources[url.pathname]));
        return;
      }
      if (url.pathname === "/proof-worker.js" && proof) {
        res.setHeader("content-type", "text/javascript");
        res.end(
          "(" +
            proof.toString() +
            ")().then(result=>postMessage({result}),error=>postMessage({error:String(error.stack??error)}));",
        );
        return;
      }
      if (url.pathname.startsWith("/core/")) {
        const file = resolve(dist, decodeURIComponent(url.pathname.slice(6))),
          scope = relative(dist, file);
        if (
          scope === ".." ||
          scope.startsWith(".." + sep) ||
          scope.includes(":")
        ) {
          res.writeHead(403).end();
          return;
        }
        res.setHeader("content-type", "text/javascript");
        res.end(await readFile(file));
        return;
      }
      res.setHeader("content-type", "text/html");
      res.end(
        "<!doctype html><title>" + title.replace(/[<>&]/g, "") + "</title>",
      );
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  let browser;
  try {
    await prepare?.({ origin: "http://127.0.0.1:" + server.address().port });
    browser = await chromium.launch({
      channel: process.env.HEALTH_CODEC_BROWSER_CHANNEL ?? "msedge",
      headless: true,
    });
    const page = await browser.newPage();
    await page.goto("http://127.0.0.1:" + server.address().port);
    return await exercise(page, browser);
  } finally {
    try {
      await browser?.close();
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  }
}

export async function runBrowserMediaProof({
  proof,
  title,
  validate,
  timeoutMs = 15000,
  resources,
  prepare,
}) {
  return withBrowserMediaPage({ title, resources, prepare, proof }, async (page, browser) => {
    const result = await page.evaluate(
      (timeoutMs) =>
        new Promise((resolve, reject) => {
          const worker = new Worker("/proof-worker.js", { type: "module" }),
            timer = setTimeout(() => {
              worker.terminate();
              reject(Error("Media proof deadline"));
            }, timeoutMs);
          worker.onerror = (error) => {
            clearTimeout(timer);
            worker.terminate();
            reject(Error(error.message));
          };
          worker.onmessage = (event) => {
            clearTimeout(timer);
            worker.terminate();
            event.data.error
              ? reject(Error(event.data.error))
              : resolve(event.data.result);
          };
        }),
      timeoutMs,
    );
    validate(result);
    const evidence = {
      ...result,
      browserVersion: await browser.version(),
      physicalNeon: false,
    };
    if (process.env.HEALTH_CODEC_BROWSER_EVIDENCE)
      await writeFile(
        resolve(process.env.HEALTH_CODEC_BROWSER_EVIDENCE),
        JSON.stringify(evidence, null, 2) + "\n",
      );
    console.log(JSON.stringify(evidence));
    return evidence;
  });
}
