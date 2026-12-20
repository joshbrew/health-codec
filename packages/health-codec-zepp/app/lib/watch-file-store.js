import { statSync, readFileSync, writeFileSync } from '@zos/fs';
import { getSettings } from '@zos/display';
import { getScene, SCENE_AOD } from '@zos/app';
import { watchOutboxLimit } from './watch-outbox';

// Two alternating, checked slots preserve the preceding committed file if a write tears.
// This checksum detects storage damage, not malicious changes; device/phone pairing owns trust.
const table = Array.from({ length: 256 }, (_, value) => {
  for (let i = 0; i < 8; i++) value = value & 1 ? 0xedb88320 ^ value >>> 1 : value >>> 1;
  return value >>> 0;
});
function checksum(text) {
  let value = 0xffffffff;
  for (let i = 0; i < text.length; i++) {
    const unit = text.charCodeAt(i);
    value = table[(value ^ unit) & 255] ^ value >>> 8;
    value = table[(value ^ unit >>> 8) & 255] ^ value >>> 8;
  }
  return (value ^ 0xffffffff) >>> 0;
}

export function createWatchFileStore() {
  const paths = ['health-codec-outbox-a.json', 'health-codec-outbox-b.json'];
  let generation = 0, slot = -1, loaded = false;
  function decode(text) {
    const value = JSON.parse(text);
    if (!value || Object.keys(value).length !== 3 || !Number.isSafeInteger(value.generation) || value.generation < 1 ||
        typeof value.text !== 'string' || value.text.length > watchOutboxLimit || value.checksum !== checksum(value.text)) throw Error('invalid-watch-journal');
    return value;
  }
  return {
    load() {
      let selected, existing = 0;
      for (let i = 0; i < paths.length; i++) {
        const info = statSync({ path: paths[i] });if (!info) continue;existing++;
        try {
          if (!Number.isSafeInteger(info.size) || info.size < 1 || info.size > 524288) throw Error();
          const value = decode(readFileSync({ path: paths[i], options: { encoding: 'utf8' } }));
          if (!selected || value.generation > selected.generation) { selected = value;slot = i; }
          else if (value.generation === selected.generation && value.text !== selected.text) throw Error('ambiguous-watch-journal');
        } catch (error) { if (error.message === 'ambiguous-watch-journal') throw error; }
      }
      if (existing && !selected) throw Error('invalid-watch-journal');
      generation = selected?.generation ?? 0;loaded = true;return selected?.text ?? null;
    },
    save(text) {
      if (!loaded) throw Error('watch-journal-not-loaded');
      if (typeof text !== 'string' || text.length > watchOutboxLimit || generation >= Number.MAX_SAFE_INTEGER) throw Error('invalid-watch-journal');
      if (getSettings().screen.status !== 2 && getScene() !== SCENE_AOD) return false;
      const next = (slot + 1) % paths.length;
      const value = { generation: generation + 1, checksum: checksum(text), text };
      writeFileSync({ path: paths[next], data: JSON.stringify(value), options: { encoding: 'utf8' } });
      const committed = decode(readFileSync({ path: paths[next], options: { encoding: 'utf8' } }));
      if (committed.generation !== value.generation || committed.text !== text) throw Error('watch-journal-write-failed');
      generation = value.generation;slot = next;return true;
    },
  };
}
