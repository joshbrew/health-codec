import { runInstalledPackageProof } from './installed-package-proof.mjs';
import { writeFile } from 'node:fs/promises';
const result = await runInstalledPackageProof({ name: 'haptx-ros', typecheck: true, files: [
  ['haptx-ros-installed.mjs', 'proof.mjs'], ['haptx-ros-proof.mjs', 'haptx-ros-proof.mjs'],
  ['haptx-rcl-fixture.mjs', 'haptx-rcl-fixture.mjs'], ['haptx-ros-types.ts', 'consumer.ts'],
  ['haptx-ros-server-proof.mjs', 'haptx-ros-server-proof.mjs'],
  ['haptx-ros-server-types.ts', 'haptx-ros-server-types.ts'],
] });
if (process.env.HEALTH_CODEC_HAPTX_ROS_INSTALLED_EVIDENCE) await writeFile(process.env.HEALTH_CODEC_HAPTX_ROS_INSTALLED_EVIDENCE, JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result));
