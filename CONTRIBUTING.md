# Build and verify

[Home](README.md) · [Packages](packages/README.md) · [Drivers](packages/health-codec/src/integrations/README.md)

Use Node 22.18+ and npm. From the repository root run

~~~sh
npm run setup
npm run build
npm run check
npm run release:local
npm run check:release
~~~

Setup uses each package's lockfile for the JavaScript toolchain. The build compiles the signal library before the core, then builds the Capacitor plugins. The Node and Zepp hosts use their JavaScript sources directly. The [Zepp developer tools](packages/health-codec-zepp/README.md), physical hardware, cloud accounts and native builds have separate setup.

The check validates the integration registry, route pointers, public imports and generated documentation. Run the individual package checks for the drivers you change. For example, `npm --prefix packages/health-codec run check:package` inspects the core archive. Rebuild before committing changes to shipped code. Commit the updated distributions with their sources. Keep local credentials, vendor runtimes and release archives out of Git.

## Add or edit a driver

1. Open its folder under [src/integrations](packages/health-codec/src/integrations/README.md). Keep the source, protocol notes and `integration.json` there. Put optional host implementations in the appropriate sibling package.
2. Update the package exports, build entries, [catalog](packages/health-codec/integration-catalog.json), [support table](packages/health-codec/docs/reference/SUPPORT.md) and [category list](scripts/categories.json) as applicable. Document hardware tests separately from fixture checks.
3. Put the chapter in the relevant [docs topic](packages/health-codec/docs/README.md) and point the manifest's `guide` at it. Keep supporting JSON under `evidence/audits`, `evidence/coverage` or `evidence/reports`. Add the paths to the package's `files` list.
4. For each factory in `commonHandles`, supply an `example`. The generator uses `args` for the factory arguments, `start` for the start input, `fields` for required settings and `read` for the getter call. Omit `read` when the user chooses metrics at runtime. For a protocol or decoder without a factory, describe the actual workflow under `access`.
5. List the factory’s methods in `usage`. Use `reads` for getter calls, `streams` for stream names, `commands` for controls and `api` and `connection` for native methods. Use `"selected"` for a list determined by the caller’s mapping. Put host requirements in `scripts/driver-setup.mjs`.
6. In `usage.delivery`, name the data source. List callback or response fields by metric in `payloads`. When the mapping controls the output, describe the choices in `layout`. Choose a numeric example from `scripts/driver-recordings.mjs` only when the data has a usable clock. Otherwise show how to retain the complete reading.
7. Edit driver notes after the overview and before the generated guide. Run `npm run docs`, build and run `npm run check`. The checks compile driver examples against the public declarations and run selected examples with synthetic streams. Run the applicable [application examples](packages/health-codec/examples/README.md) from the packed library.
