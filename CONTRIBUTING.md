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
2. Update the package exports, build entries, [catalog](packages/health-codec/integration-catalog.json), [support table](packages/health-codec/SUPPORT.md) and [category list](scripts/categories.json) as applicable. Document hardware tests separately from fixture checks.
3. Edit the driver README notes after the overview and before the generated guide. The manifest's `guide` file supplies the detailed chapter. Shared guides stay linked and selected examples come from [recipes](packages/health-codec/RECIPES.md).
4. Run `npm run docs`, build and verify. Check the package archive from an application outside this checkout.
