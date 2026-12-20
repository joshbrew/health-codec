import { inspectTelemedWrapper } from "health-codec-node/telemed-inspect";
// Pass an explicit absolute DLL path. This prints metadata;it cannot start scanning.
try {
  console.log(
    JSON.stringify(
      await inspectTelemedWrapper({
        libraryPath: process.argv[2],
        ...(process.argv[3] ? { expectedSha256: process.argv[3] } : {}),
      }),
      null,
      2,
    ),
  );
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
