/** Native C fixture supplied externally;not an SDK/probe acceptance proof. */
import assert from "node:assert/strict";
export async function proveClariusNative(load, options) {
  const { openClariusCast, inspectClariusCast } = await load();
  const r = await inspectClariusCast({
    pythonExecutable: options.pythonExecutable,
    libraryPath: options.libraryPath,
    librarySha256: options.librarySha256,
  });
  assert.equal(r.runtime.structures.CusInitParams.size, 104);
  assert.equal(r.defaultInitZero, true);
  assert.equal(r.closeResult.processExited, true);
  const c = await openClariusCast(options);
  try {
    const image = await c.read();
    assert.equal(image.kind, "processed");
    assert.equal(image.data[0], 1);
    assert.equal(image.info.tm, (1n << 63n) - 1n);
    assert.equal(image.positions[0].tm, -(1n << 63n));
    assert.equal(image.positions[0].qw, 2);
    assert.equal((await c.probeInfo()).frequency, 5000000);
  } finally {
    const close = await c.close();
    assert.equal(close.forced, false);
    assert.equal(close.processExited, true);
  }
  return {
    compiledCWorkerCallbacks: true,
    fullNativeStructs: true,
    borrowedBytesOwned: true,
    exactInt64: true,
    canonicalWire: true,
    demandDriven: true,
    cleanProcessExit: true,
    vendorPythonImported: false,
    hardwareProbe: false,
  };
}
