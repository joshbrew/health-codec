import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const exec = promisify(execFile);
for (const [selected, other, factory] of [
  ["lsl", "brainflow", "lslDevice"],
  ["brainflow", "lsl", "brainFlowDevice"],
]) {
  test(`selected ${selected} entry leaves other devices and optional backends unloaded`, async () => {
    const code = `
   import assert from 'node:assert/strict';
   import {registerHooks} from 'node:module';
   const loaded=[];
   const hook=registerHooks({
    resolve(specifier,context,next){assert.ok(!/^(koffi|ws|zeromq|h5wasm|brainflow)(\\/|$)/.test(specifier),specifier);return next(specifier,context);},
    load(url,context,next){
     const path=url.replaceAll('\\\\','/');
     assert.ok(!path.includes('/integrations/${other}/'),path);
     assert.ok(!/\\/integrations\\/(lsl|brainflow)\\/native\\.mjs$/.test(path),path);
     assert.ok(!path.endsWith('/native/host.mjs'),path);
     assert.ok(!/\\/dist\\/(api\\/local|local\\/serial|integrations\\/banglejs\\/device)\\.js$/.test(path),path);
     loaded.push(path);return next(url,context);
    }
   });
   try{
    const api=await import('health-codec-node/${selected}');
    const definition=api.${factory}(${selected === "lsl" ? "['eeg']" : "{eeg:{preset:0}}"});
    assert.equal(typeof definition.setup,'function');assert.equal(typeof definition.api.connection,'function');
    assert.ok(loaded.some(p=>p.endsWith('/integrations/${selected}/device.mjs')));
    assert.throws(()=>definition.api.connection());
    console.log(JSON.stringify({selected:${JSON.stringify(selected)},optionalBackendsLoaded:0,openedDevices:0}));
   }finally{hook.deregister();}
  `;
    const { stdout } = await exec(
      process.execPath,
      ["--input-type=module", "-e", code],
      { cwd: new URL("../", import.meta.url), windowsHide: true },
    );
    assert.deepEqual(JSON.parse(stdout), {
      selected,
      optionalBackendsLoaded: 0,
      openedDevices: 0,
    });
  });
}
test("selected entries and aggregate facade share canonical factory functions", async () => {
  const aggregate = await import("../src/api.mjs");
  assert.strictEqual(
    (await import("health-codec-node/lsl")).lslDevice,
    aggregate.lslDevice,
  );
  assert.strictEqual(
    (await import("health-codec-node/brainflow")).brainFlowDevice,
    aggregate.brainFlowDevice,
  );
});

test('the binary gateway and common server imports stay in their own pipelines', async () => {
  const code = `
    import assert from 'node:assert/strict';
    import { registerHooks } from 'node:module';
    const forbidden = process.argv[1] === 'gateway'
      ? /\\/health-codec-node\\/src\\/(?:server(?:[-./])|native\\/|integrations\\/)/
      : /\\/health-codec-node\\/src\\/(?:gateway(?:[./])|native\\/|integrations\\/)/;
    const hook = registerHooks({
      resolve(specifier, context, next) {
        assert.ok(!/^(?:ws|koffi|h5wasm|zeromq|brainflow)(?:\\/|$)/.test(specifier), specifier);
        return next(specifier, context);
      },
      load(url, context, next) {
        assert.ok(!forbidden.test(url), url);
        return next(url, context);
      },
    });
    try {
      const module = await import('health-codec-node/' + process.argv[1]);
      assert.equal(typeof module[process.argv[2]], 'function');
    } finally {
      hook.deregister();
    }
  `;
  for (const [entry, factory] of [['gateway', 'startNativeGateway'], ['server', 'startHealthDemoWorker']]) {
    await exec(process.execPath, ['--input-type=module', '-e', code, entry, factory], {
      cwd: new URL('../', import.meta.url), windowsHide: true,
    });
  }
});
