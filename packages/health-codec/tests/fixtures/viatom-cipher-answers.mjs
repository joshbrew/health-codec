// Synthetic known answers generated with Node crypto; fixture lookup only, not a browser AES implementation.
const pairs = [
  ["00", "7577ecad036c3e92484ce7b060b3b5d4"],
  [
    "000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f2021222324252627",
    "9c54d571702cfa0f03f36215676bab78b7ad78216c5569d6da1aab87f6dbc56114277cdf686a4196f90a67d3fce5f269",
  ],
  [
    "41000500010100000053594e544830303101040004000100ea0701020304050002000000000953594e54484554494300000000000000000000000000",
    "0a6f215a5387b1fde689411bcd1b88830bc76caad152e7f5c7a7ef4ac301d6e834547ac265ed2eea936696d16f2f82ab40dae449f3f8dcbba8f4027680c5fd09",
  ],
  [
    "7b0000000201610f410080170055000000000000ffffffff04000a9cf614",
    "2b1a6735a548841229976c7e770259a5ab2e8ef36c1c8dbc1c21fbd45bedede7",
  ],
  ["03553412", "34c95802169ab097f3ebfbf8ca302c07"],
  [
    "0132303236303130323033303430350000",
    "d9895d0b80a3c79b9c7c73bdeba53cae7577ecad036c3e92484ce7b060b3b5d4",
  ],
  [
    "3230323630313032303330343035000000000000",
    "b77dc818a26c49aa8ab7f3bba117bf091ded447c97f8141e61bde154a9869c33",
  ],
  ["40000000060708", "e35a0ff5dab5aade2d9f52cd580403a7"],
  ["00000000", "1ded447c97f8141e61bde154a9869c33"],
  [
    "010300000000000004006141c3ffff80eb",
    "2ece76ca1613ad4b4f61a636cd8e16d1949a8c0a5945be9abde1edfd6af7415c",
  ],
  ["11000000", "ec5068fb595f155f4205b94525b2deb4"],
  [
    "03000048125ada00f15365020000000401",
    "25719914e35560fbca10d0c9738f5151dacc916568aada753f3254873b90510a",
  ],
  ["22000000", "7043b549769ad3f2de021709be17a42b"],
  [
    "0300000000000000000000000000070060",
    "535656427447c43a60796a8d3c107fabd642dbbb8f101d30db98e3c3deeecec5",
  ],
  ["33000000", "aacc5cdeedbebce7fbb7a7db3d2de5e9"],
  ["5a030201040002ffffffffff41", "9ab6c76e8510179e96fc1eb426bad989"],
];
const hex = (b) =>
  Array.from(b, (v) => v.toString(16).padStart(2, "0")).join("");
const bytes = (s) =>
  Uint8Array.from(s.match(/../g) ?? [], (v) => parseInt(v, 16));
export const fixtureCrypto = {
  encrypt(p) {
    const r = pairs.find(([v]) => v === hex(p));
    if (!r) throw Error("unknown fixture plaintext");
    return bytes(r[1]);
  },
  decrypt(w) {
    const r = pairs.find(([, v]) => v === hex(w));
    if (!r) throw Error("unknown fixture ciphertext");
    return bytes(r[0]);
  },
};
export function createFixtureCipher(key, { signal }) {
  if (hex(key) !== "101112131415161718191a1b1c1d1e1f")
    throw Error("synthetic key");
  let closed = false;
  const close = () => {
    closed = true;
    signal.removeEventListener("abort", close);
  };
  signal.addEventListener("abort", close, { once: true });
  return {
    algorithm: "aes-128-ecb-pkcs7",
    get closed() {
      return closed;
    },
    encrypt(p) {
      if (closed) throw Error("closed");
      return fixtureCrypto.encrypt(p);
    },
    decrypt(w) {
      if (closed) throw Error("closed");
      return fixtureCrypto.decrypt(w);
    },
    close,
  };
}
