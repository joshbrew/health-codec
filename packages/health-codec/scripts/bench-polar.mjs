import { readFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { decodePolarPacket } from '../dist/local/polar/index.js';
const fixtures = JSON.parse(await readFile(new URL('../tests/fixtures/polar-synthetic.json', import.meta.url), 'utf8'));
const iterations = 10000;
let checksum = 0;
console.log('Synthetic decoder CPU only; owned output arrays allocated; median of 5 runs after warmup. Not BLE throughput or battery use.');
for (const fixture of fixtures.cases) {
  const bytes = Uint8Array.from(Buffer.from(fixture.hex, 'hex')), view = new DataView(bytes.buffer), times = [];
  for (let pass = 0; pass < 6; pass++) {
    const start = performance.now();
    for (let i = 0; i < iterations; i++) checksum += decodePolarPacket(view, { factor: fixture.factor }).channels[0].values[0];
    if (pass) times.push(performance.now() - start);
  }
  times.sort((a,b) => a-b);
  console.log(`${fixture.name}: ${(times[2] * 1000 / iterations).toFixed(3)} microseconds / packet (${bytes.length} bytes, ${fixture.expected.length} channels)`);
}
console.log(`checksum ${checksum}`);
