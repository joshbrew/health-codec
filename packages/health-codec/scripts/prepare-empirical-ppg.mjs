// Existing checkout can supply its optional WFDB reader.
process.env.WFDB_MODULE ||= new URL('../dist/files/wfdb.js', import.meta.url).href;
await import('../../dynamic-signal-filter/scripts/prepare-empirical-ppg.mjs');
