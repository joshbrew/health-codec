// Zeus 1.9.3 assumes a global install when registering its private module alias.
// Register its own alias explicitly so workspace-local installs work from any cwd.
const path = require('node:path');
const root = path.dirname(require.resolve('@zeppos/zeus-cli/package.json'));
const { createRequire } = require('node:module');
const fromZeus = createRequire(path.join(root, 'package.json'));
fromZeus('module-alias').addAlias('zeppos-app-utils', path.join(root, 'private-modules/zeppos-app-utils'));
require(path.join(root, 'bin/main.js'));
