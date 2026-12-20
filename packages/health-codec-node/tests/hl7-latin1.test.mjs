import test from "node:test";
import { proveLatin1Link } from "./hl7-latin1-proof.mjs";
test(
  "explicit Latin1 over owned real TCP/MLLP retains exact bytes and same-encoding ACKs",
  proveLatin1Link,
);
