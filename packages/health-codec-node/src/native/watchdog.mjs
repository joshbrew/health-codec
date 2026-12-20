import { workerData } from 'node:worker_threads';
// This thread expires a blocked FFI call even if the parent JavaScript worker disappears.
const deadline = new BigInt64Array(workerData);
while (true) {
  const value = Atomics.load(deadline, 0);
  if (value === 0n) break;
  const remaining = Number(value - process.hrtime.bigint()) / 1000000;
  if (remaining <= 0) {
    process.kill(process.pid, 'SIGKILL');
    break;
  }
  Atomics.wait(deadline, 0, value, Math.min(remaining, 1000));
}
