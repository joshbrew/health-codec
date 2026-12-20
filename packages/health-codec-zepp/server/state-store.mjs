import { readFile, writeFile, rename, mkdir, stat } from 'node:fs/promises';
import { dirname } from 'node:path';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

/** Optional encrypted, atomic local persistence. The host supplies a 32-byte key from its secret store/environment. */
export function createEncryptedStateFile(path, key) {
  if (!(key instanceof Uint8Array) || key.length !== 32) throw Error('32-byte-state-key-required');
  const secret = Buffer.from(key), aad = Buffer.from('health-codec.zepp.state.v1');
  return {
    async load() {
      let bytes;
      try { if ((await stat(path)).size > 16 * 1024 * 1024) throw Error('state-limit');bytes = await readFile(path); }
      catch (error) { if (error.code === 'ENOENT') return null;throw Error('state-unavailable'); }
      try {
        if (bytes.subarray(0, 4).toString() !== 'HCZ1' || bytes.length < 32) throw Error();
        const cipher = createDecipheriv('aes-256-gcm', secret, bytes.subarray(4, 16));
        cipher.setAAD(aad);cipher.setAuthTag(bytes.subarray(16, 32));
        return JSON.parse(Buffer.concat([cipher.update(bytes.subarray(32)), cipher.final()]).toString('utf8'));
      } catch { throw Error('state-unavailable'); }
    },
    async save(value) {
      const data = Buffer.from(JSON.stringify(value));if (data.length > 8 * 1024 * 1024) throw Error('state-limit');
      const nonce = randomBytes(12), cipher = createCipheriv('aes-256-gcm', secret, nonce);cipher.setAAD(aad);
      const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
      const temporary = path + '.' + randomBytes(8).toString('hex') + '.tmp';
      await mkdir(dirname(path), { recursive: true });
      await writeFile(temporary, Buffer.concat([Buffer.from('HCZ1'), nonce, cipher.getAuthTag(), encrypted]), { mode: 0o600, flag: 'wx' });
      await rename(temporary, path);
    },
  };
}
export function createMemoryState() {
  let data = null;return { async load() { return structuredClone(data); }, async save(value) { data = structuredClone(value); } };
}
