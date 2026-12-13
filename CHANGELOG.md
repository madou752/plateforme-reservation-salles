# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-12-13

### Added

- Reservation management: create, read, update and cancel a reservation from the API and from the page. Overlapping slots in the same room are rejected ([#5]).
- Availability search: find the free rooms for a date, a slot and an optional capacity, from the API and from the page ([#3]).
- Continuous integration: syntax check, tests and smoke test on every pull request and on `main` ([#1]).
- Unit and API tests ([#2], [#3], [#5]).
- The server port can be set with the `PORT` environment variable ([#2]).

### Changed

- The server is split into testable modules under `src/` ([#2]).
- `npm test` runs the files of the `tests/` directory ([#4]).
- An unexpected error returns a 500 response instead of stopping the server ([#5]).

### Fixed

- `/app.js` and `/style.css` returned 404, so the page stayed on "Chargement..." ([#2]).

## [1.0.0] - 2026-11-06

### Added

- Initial version: list of rooms and reservations.

[1.1.0]: https://github.com/madou752/plateforme-reservation-salles/releases/tag/v1.1.0
[1.0.0]: https://github.com/madou752/plateforme-reservation-salles/commit/4c811d1
[#1]: https://github.com/madou752/plateforme-reservation-salles/pull/1
[#2]: https://github.com/madou752/plateforme-reservation-salles/pull/2
[#3]: https://github.com/madou752/plateforme-reservation-salles/pull/3
[#4]: https://github.com/madou752/plateforme-reservation-salles/pull/4
[#5]: https://github.com/madou752/plateforme-reservation-salles/pull/5
