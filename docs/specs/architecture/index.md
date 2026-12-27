# Architecture and distribution

## Overview

@fx/ui provides React components for bundled applications and plain web pages.
The [cells plugin](../cells/index.md) serves a separate terminal environment.
The [API reference](../../../llms.txt) lists exports and types.

## Requirements

### Independent entry points

The package MUST expose typed ES module and CommonJS entry points for
`@fx/ui`, `@fx/ui/charts` and `@fx/ui/markdown`. The root supplies components,
patterns and helpers. All three use the application's React 19 environment.
Only [charts](../charts/index.md) requires the optional Recharts peer. Only
[Markdown](../markdown/index.md) loads the web Markdown parser.

#### Scenario: Install only the essentials

**GIVEN** a React application without Recharts, **WHEN** it imports a button and a resource list from the root, **THEN** both resolve without loading either optional entry.

### Browser delivery

The browser distribution MUST provide the corresponding `core.js`, `charts.js`
and `markdown.js` modules, declarations, shared code, fonts and one compiled
`index.css`. The page maps React imports and serves the assets together.
Chart parts and the parser come with their respective modules. Components work
under the [documented policy](../../browser-modules.md#content-security-policy)
without injecting inline style elements.

#### Scenario: Load a plain page

**GIVEN** an import map and the compiled stylesheet, **WHEN** a page renders a core component, **THEN** the browser can load shared code without downloading charts or Markdown or compiling CSS.

### Published versions

A browser release tag `v<version>` MUST identify a build commit containing
the source, browser assets and versioned tx manifest, excluding workflow files.
For stable releases the corresponding `ui-v<version>` names the source release.
The manifest on main directs tx to recorded releases, newest first. Prereleases
are available by explicit version. Existing build tags cannot be reused.

#### Scenario: Pin a prerelease

**GIVEN** a stable version followed by a prerelease build, **WHEN** a consumer requests the latest recorded release, **THEN** the prerelease does not displace the stable version.

### Verification

Published interfaces MUST agree with their declarations and generated references.
The [CI workflow](../../../.github/workflows/ci.yml) checks lint, types, generated
files, unit tests, package contents and built artifacts on applicable changes.
Browser checks cover size records, consumer types, the web face example,
Chromium, Firefox, WebKit and creation of a local build tag.

#### Scenario: Detect stale reference data

**GIVEN** a changed token and unchanged generated files, **WHEN** the generated-file check runs, **THEN** the mismatch fails the check.

## References

[Package manifest](../../../package.json) · [Browser guide](../../browser-modules.md) ·
[Release guide](../../releasing.md) · [Package checks](../../../scripts/test-package.mjs) ·
[Release tests](../../../scripts/__tests__/release-build.test.ts)

## Changelog

| Date | Change | Document |
| --- | --- | --- |
| 2026-12-27 | Documented the shipped behaviour in 2.6.0 | — |
