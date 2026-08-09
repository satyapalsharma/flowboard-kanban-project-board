# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Placeholder for upcoming changes.

## [1.0.0] - 2025-08-26

### Added

- **GitHub integration**: connect a GitHub account, list repositories, and
  ingest commit activity via webhooks.
- **Team management**: create and manage teams, invite and assign members, and
  view team membership.
- **Activity feed**: aggregated commit and activity timeline across teams and
  members.
- **Velocity analytics**: per-member and team velocity charts with sprint
  progress tracking.
- **Sprint overview**: sprint progress dashboard with trend visualization.
- **Digest emails**: scheduled daily digest of team activity delivered via
  email (cron + SMTP).
- **Authentication**: user registration and session-based authentication with
  role-based access control.
- **Data export**: export team activity data to CSV.
- **Settings**: configurable team and application settings.
- **Structured logging**: JSON-line logger with configurable log levels.
- **Domain error handling**: typed error classes with consistent HTTP status
  mapping.

### Changed

- Initial release of the DevSync application.

### Fixed

- N/A (initial release).

[Unreleased]: https://github.com/your-org/devsync/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/your-org/devsync/releases/tag/v1.0.0
