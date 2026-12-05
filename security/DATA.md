# Data classification and flow (rules 4.1–4.7)

Reviewed: 2026-12-05

The repo ships only a local development setup (`compose.yaml`: Postgres on localhost, data in `./data/postgres`).
How a production install is hosted, encrypted and backed up is up to the self-hoster and is **unconfirmed** here.

| Data | Class | Comes from | Stored in | Who can access (15.3) | Retention (21.4) |
|---|---|---|---|---|---|
| User accounts (email, name, bcrypt password hash) | PII | sign-up | Postgres `User` | the user; DB admins of the install | until deleted by hand; no schedule (unconfirmed) |
| Sessions (SHA-256 of token) | confidential | login | Postgres `Session`; token in `mm_session` httpOnly cookie | the user's browser | 30 days, deleted on logout |
| Social account credentials (OAuth tokens, app passwords, bot tokens, webhook URLs) | confidential | channel connect | Postgres `Channel`, AES-256-GCM encrypted | workspace OWNER/ADMIN (use only, never shown) | until channel removed |
| Mailbox app password | confidential | Inbox → Notification emails | Postgres `Feed.secret`, AES-256-GCM encrypted | workspace admins (use only) | until feed removed |
| Posts, drafts, schedules, per-channel results | internal (public once published) | users | Postgres `Post`, `PostTarget`; pg-boss queue in `pgboss` schema | workspace members | until deleted; queue rows per pg-boss defaults (unconfirmed) |
| Uploaded images | internal | users | disk under `UPLOAD_DIR/<orgId>/` | workspace members (served after membership check) | until deleted by hand; no cleanup job (unconfirmed) |
| Inbox items (replies, mentions, keyword matches incl. other people's usernames and text), reply drafts | PII (public origin) | social APIs, IMAP, Google Alerts | Postgres `InboxItem` | workspace members | no schedule (unconfirmed) |
| Analytics snapshots | internal | social APIs | Postgres `MetricSnapshot` | workspace members | no schedule (unconfirmed) |
| Invites (email, token) | PII | team page | Postgres `Invite` (token storage: see R-MMA-09) | workspace admins | until accepted/expired |
| Ban list (emails/domains) | PII | app admin | Postgres `Restriction` | DB admins | until removed |
| App logs | internal | web app and worker (stdout, JSON in production) | wherever the host collects stdout (unconfirmed) | install operator | per host; must not contain tokens |
| Org cookie `mm_org` | internal | app | browser | the user | session |

## Encryption per data store (rules 14.1–14.12)
| Store | At rest | In transit | In backup | Keys held by |
|---|---|---|---|---|
| Postgres (whole DB) | unconfirmed (host disk; dev data is a plain folder) | dev: same host, no TLS (allowed by 14.3); production: unconfirmed | unconfirmed (no backup in repo) | DB password in `.env` (self-hoster) |
| Token / secret columns (`Channel`, `Feed.secret`) | AES-256-GCM field-level (`src/lib/crypto.ts`) — met (14.6) | as Postgres | stay encrypted inside any DB backup | `ENCRYPTION_KEY` in env, kept apart from the DB (14.9 unconfirmed) |
| Session tokens | SHA-256 hash only | cookie over HTTPS in production | as Postgres | — |
| Passwords | bcrypt cost 12 — met (14.8) | HTTPS (unconfirmed, self-hoster's proxy) | as Postgres | — |
| Uploaded images (`UPLOAD_DIR`) | unconfirmed (host disk) | HTTPS (unconfirmed) | unconfirmed | — |
| browser ↔ app | — | TLS expected (`SECURITY.md`); app sets Secure cookies in production but no HSTS — unconfirmed | — | self-hoster's certificate |
| app → social APIs, IMAP, feeds | — | HTTPS / IMAPS only (`https://` URLs, `secure: true`) — met | — | — |

## Third-party services that receive data (rules 20.2, 20.3)
| Service | Data it receives | Agreement (SOC 2 report / BAA / DPA) |
|---|---|---|
| X, LinkedIn, Reddit, Bluesky, Mastodon (user-chosen server), Telegram, Discord, YouTube/Google | post text, images, replies; OAuth tokens/credentials for that account | each platform's API terms (user's own accounts); no agreement documented |
| User's mailbox provider (IMAP, e.g. Gmail) | mailbox app password; reads one folder read-only | provider terms (user's own account) |
| Google Alerts (RSS) | nothing sent but the feed URL fetch | — |
| Anthropic, via the Claude CLI on the worker host (only if `DRAFTS_WITH_CLAUDE_CLI=true`) | inbox item text, thread context, workspace reply guidelines | the CLI user's own Anthropic terms; no agreement documented |

Classes: public · internal · confidential · PHI/PII.

## Rules for this project
- Test data is synthetic: no real accounts, tokens or posts in tests or screenshots.
- `.gitignore` excludes `.env`, `data/`, `uploads/`; data file types (csv, xls*, pdf, db, sqlite, zip, logs) are not yet listed (4.4).
- No PHI is handled by this app.
