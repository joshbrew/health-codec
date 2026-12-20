import{execFileSync}from'node:child_process';import assert from'node:assert/strict';
const cwd=new URL('../',import.meta.url),report=JSON.parse(process.platform==='win32'?execFileSync('cmd.exe',['/d','/s','/c','npm pack --dry-run --json'],{cwd,encoding:'utf8'}):execFileSync('npm',['pack','--dry-run','--json'],{cwd,encoding:'utf8'}))[0];
assert.ok(!report.files.some(f=>/buttplug|intiface/i.test(f.path)),'User-excluded intimate-device integration must not ship');console.log(JSON.stringify({package:'health-codec-node',excludedIntegrationsAbsent:true,published:false}));
