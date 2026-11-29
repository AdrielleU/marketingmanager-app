# Changelog

All notable changes are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

### Changed
- Prisma 7 (pg driver adapter) and pg-boss 12. pg-boss 12 can't migrate pg-boss 10's tables: before
  starting the new worker on an existing database, rename or drop the old schema
  (`ALTER SCHEMA pgboss RENAME TO pgboss_v10_old;`). Publish jobs are rebuilt from the posts on startup.

### Fixed
- The worker now re-queues publish jobs for posts left in `PUBLISHING` (after a crash or a queue reset).
- The publish queue now enforces one job per target. `singletonKey` alone wasn't enforced on pg-boss's default queue policy.
- Serialization conflicts during slot reservation are retried again under Prisma 7.

### Added
- Structured logger (`src/lib/logger.ts`) used by the worker, publishing and OAuth
- Local-folder Postgres volume (`./data/postgres`) and `pnpm db:reset`
- Contributor docs, Claude Code project context, issue/PR templates and CI

## [0.1.0] - 2026-10-29

### Added
- Composer with per-channel limits, image uploads and preview
- Month calendar; schedule or publish now with per-channel retries (pg-boss worker)
- Bluesky, X and LinkedIn channels with encrypted credentials
- Workspaces, roles and invite links
- Analytics: likes, reposts, replies, X impressions, top posts
