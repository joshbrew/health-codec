# Movesense log test fragments

`movesense-logs.json` contains the descriptors and first three complete data chunks of six public test recordings from [Movesense sbem-tools](https://bitbucket.org/movesense/sbem-tools/src/0dad8d899debeabff7ebeac88ee47ebefacda6a9/tests/), commit `0dad8d899debeabff7ebeac88ee47ebefacda6a9`. Original complete-file SHA256 hashes are recorded in the fixture. These public vendor files are test evidence, not physical health-codec device acceptance or assumed clock accuracy.

Compression vectors were independently encoded with the C-based `heatshrink2` 0.15.0 encoder, using synthetic `SBEM0112`-prefixed bytes and explicit parameters. The synthetic payload is a compression test, not a valid sensor recording. No encoder or vendor runtime is loaded by health-codec.

Vendor test data license:

MIT License

Copyright (c) 2026 Petri Lipponen, Movesense Ltd

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
