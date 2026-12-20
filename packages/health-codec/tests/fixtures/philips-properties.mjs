// Synthetic public-format examples. No patient card,credentials or vendor model acceptance implied.
export const philipsPropertyText =
  "\ufeffSN=synthetic-001\r\nMN=000X-test\nPT=0A\rDF=PRS1\nDFV=3\nF=xPAP\nFV=6\nSV=test-only\nFD=raw-first\nLD=raw-last\nBK=not-a-key\nDK=not-a-key\nEK=not-a-key\nFN=02\nPFN=003\nEFN=0\nDFN=00\nVC=opaque\n__proto__=native-text\nunknown=  untouched  \n";
export const philipsPropertyBytes = () =>
  new TextEncoder().encode(philipsPropertyText);
