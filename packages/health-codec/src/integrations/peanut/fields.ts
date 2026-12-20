export const peanutFields: Readonly<Record<number, { key: string; bytes: number }>> = Object.freeze({
  0x02: { key: 'poorSignal', bytes: 1 }, 0x90: { key: 'hegRaw', bytes: 4 }, 0x91: { key: 'filteredHegRaw', bytes: 4 },
  0x93: { key: 'rawData4', bytes: 16 }, 0x94: { key: 'rawData6', bytes: 24 }, 0xa0: { key: 'sampleNumber', bytes: 4 },
  0xb0: { key: 'debug0', bytes: 4 }, 0xb1: { key: 'debug1', bytes: 4 }, 0xb2: { key: 'debug2', bytes: 4 }, 0xb3: { key: 'debug3', bytes: 4 },
  0xb4: { key: 'debug4', bytes: 24 }, 0xb5: { key: 'debug5', bytes: 24 }, 0xb6: { key: 'rawData27', bytes: 105 }
});
