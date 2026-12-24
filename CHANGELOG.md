# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.3.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.3.0] - 2026-12-09

## [1.2.1] - 2026-12-09

## [1.2.0] - 2026-12-09

## [1.1.0] - 2026-12-09

### Added

- First version of the Snapmaker integration, created from the Gladys JavaScript template.
- Local monitoring of a Snapmaker 2.0 machine through its HTTP API: status, progress, nozzle and bed temperatures, remaining time, file name, enclosure door.
- Pairing and connection test actions in the Configuration screen.
- Scene triggers (job started, job finished, filament out), scene actions (refresh, pause, resume) and a dashboard widget.
- Descriptions and texts in English, French, German and Spanish.

### Changed

- The SDK `@gladysassistant/integration-sdk` is on its latest version (0.16.1).

### Removed

- The demo devices, weather driver and example scene entries of the template.

[Unreleased]: https://github.com/gboulvin/gladys-snapmaker/compare/v1.3.1...HEAD
[1.3.1]: https://github.com/gboulvin/gladys-snapmaker/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/gboulvin/gladys-snapmaker/compare/v1.2.1...v1.3.0
[1.2.1]: https://github.com/gboulvin/gladys-snapmaker/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/gboulvin/gladys-snapmaker/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/gboulvin/gladys-snapmaker/releases/tag/v1.1.0
