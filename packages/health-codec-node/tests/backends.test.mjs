import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
test("public backend inventory is immutable and independent of loaders and optional packages", async () => {
  const hook = registerHooks({
    load(url, context, next) {
      assert.ok(
        !/node_modules\/(ws|koffi|zeromq|h5wasm|rclnodejs)\//.test(url),
        "status must not evaluate backends",
      );
      assert.ok(!url.endsWith("/src/backends/load.mjs"), "inventory must not import the loader");
      return next(url, context);
    },
  });
  try {
    const { nodeBackendRequirements, nodeBackendStatus, OptionalBackendError } = await import("health-codec-node/backends");
    assert.ok(Object.isFrozen(nodeBackendRequirements));
    for (const id of Object.keys(nodeBackendRequirements)) {
      const status = nodeBackendStatus(id);
      assert.equal(status.backend, id);
      assert.equal(typeof status.installed, "boolean");
      assert.ok(Object.isFrozen(status));
      assert.strictEqual(status.requirement, nodeBackendRequirements[id]);
      assert.ok(Object.isFrozen(status.requirement.usedBy));
    }
    assert.throws(() => nodeBackendStatus("__proto__"), TypeError);
    assert.throws(() => nodeBackendStatus("untrusted/package"), TypeError);
    const missing = new OptionalBackendError("native-ffi", "BACKEND_MISSING");
    assert.equal(missing.code, "BACKEND_MISSING");
    assert.equal(missing.packageName, "koffi");
    assert.match(missing.message, /npm install koffi@3\.3\.3/);
  } finally {
    hook.deregister();
  }
});

test("the public TCP port loads the shared implementation independently of UDP and listener modules", async () => {
  const hook = registerHooks({
    resolve(specifier, context, next) {
      assert.notEqual(specifier, "node:dgram");
      const resolved = next(specifier, context);
      assert.doesNotMatch(resolved.url, /\/transports\/network\/(udp|tcp-listener)\.mjs$/);
      return resolved;
    },
  });
  try {
    const ports = await import("health-codec-node/ports");
    const shared = await import("../src/transports/network/tcp-port.mjs");
    assert.equal(ports.openTcpPort, shared.openTcpPort);
    assert.equal(ports.adoptTcpPort, shared.adoptTcpPort);
    assert.equal(ports.acceptTcpPort, shared.acceptTcpPort);
  } finally {
    hook.deregister();
  }
});

test("all public Node entries import without resolving any optional runtime", async () => {
  const optional = new Set([
    "ws",
    "koffi",
    "zeromq",
    "h5wasm",
    "h5wasm/node",
    "brainflow",
    "rclnodejs",
  ]);
  const hook = registerHooks({
    resolve(specifier, context, next) {
      assert.ok(!optional.has(specifier), `eager backend: ${specifier}`);
      return next(specifier, context);
    },
  });
  try {
    const pkg = JSON.parse(
      await readFile(new URL("../package.json", import.meta.url), "utf8"),
    );
    for (const entry of Object.values(pkg.exports))
      await import(new URL("../" + entry.import, import.meta.url));
  } finally {
    hook.deregister();
  }
});

test("separate package manifests exclude eager backend dependencies", async () => {
  const { nodeBackendRequirements } = await import("health-codec-node/backends");
  for (const name of [
    "health-codec",
    "health-codec-node",
    "health-codec-zepp",
    "health-codec-native",
    "health-codec-capacitor-ble",
    "health-codec-wear",
  ]) {
    const pkg = JSON.parse(
      await readFile(
        new URL(`../../${name}/package.json`, import.meta.url),
        "utf8",
      ),
    );
    assert.deepEqual(pkg.dependencies ?? {}, {}, name);
    assert.deepEqual(pkg.optionalDependencies ?? {}, {}, name);
    if (name === "health-codec-node")
      for (const entry of Object.values(nodeBackendRequirements))
        assert.equal(pkg.peerDependenciesMeta[entry.package].optional, true);
    if (name === "health-codec-zepp")
      assert.equal(
        pkg.peerDependenciesMeta["google-auth-library"].optional,
        true,
      );
  }
});
