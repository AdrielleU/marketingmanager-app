# Threat model (rule 1.6) — keep it to one page; review when the architecture changes

Reviewed: 2026-12-05

Self-hostable social media scheduler (Next.js web app + background worker, one Postgres). No production deployment is
described in this repo; hosting, TLS termination and backups are left to whoever self-hosts it (unconfirmed).

## What we protect
- Connected social accounts: OAuth access/refresh tokens, app passwords, bot tokens, webhook URLs (`Channel`), mailbox app passwords (`Feed.secret`)
- User accounts and sessions: email, name, bcrypt password hash, session tokens (`prisma/schema.prisma`)
- Each workspace's unpublished posts, drafts, uploaded images, inbox items and analytics
- `ENCRYPTION_KEY`, which decrypts every stored token

## Entry points
- Web UI and server actions (`src/actions/*`): register, login, invites, compose, channels, inbox, team
- Route handlers: `src/app/api/media/route.ts` (image upload), `src/app/media/[orgId]/[file]/route.ts` (image read),
  `src/app/api/oauth/[provider]/start|callback` (OAuth connect)
- Worker (`src/worker/index.ts`): outbound calls to social APIs, IMAP mailboxes, Google Alerts feeds; runs the local Claude CLI for reply drafts (`src/lib/drafts.ts`)

## Trust boundaries
- internet → (self-hoster's reverse proxy / TLS, unconfirmed) → Next.js app → Postgres
- worker → third-party APIs (user-supplied Mastodon server, IMAP host, Discord webhook, feed URL)
- worker → Claude CLI subprocess → Anthropic (inbox text and reply guidelines leave the host)
- workspace ↔ workspace: every query is scoped by org membership and role (`src/lib/auth.ts` `requireOrg`)

## Top threats and what stops them
| Threat | Mitigation | Rule |
|---|---|---|
| Database or backup leak exposes social tokens | tokens and mailbox passwords encrypted with AES-256-GCM (`src/lib/crypto.ts`); key only in env | 14.6, 14.8, 3.1 |
| Stolen session cookie / DB session table | random 32-byte tokens, only SHA-256 stored; httpOnly, SameSite=Lax, Secure in production; 30-day expiry | 14.2, 15.8 |
| Password guessing | tracked privately (R-MMA-01, acknowledged 2026-12-05) | 15.8 (partly) |
| Cross-workspace access to media/posts | membership check on every read; org id and file names validated against path traversal (`src/lib/storage.ts`) | 15.3 |
| SSRF via user-entered URLs/hosts | Discord webhook, Google Alerts feed, Mastodon server and IMAP host are pattern-checked (no IPs, ports, localhost) | 7.7 |
| OAuth login CSRF / code theft | `state` + PKCE verifier in a short-lived cookie, checked on callback | 14.2 |
| Malicious upload | only JPEG/PNG/GIF/WebP, 5 MB cap, random file names | 4.7 |
| Prompt injection from inbox text into reply drafts | drafts are suggestions only; nothing is posted without a person | 13.6 |
| Vulnerable dependency | lockfile + frozen install in CI (`.github/workflows/ci.yml`); no audit step or Dependabot yet | 5.1, 9.7 (7.1, 5.9 gaps) |
| Secrets or data in logs | structured logger (`src/lib/logger.ts`); tokens never logged by design (unconfirmed by test) | 11.4 |

## Open risks
Tracked privately in the company risk register while unfixed; security acknowledged them on 2026-12-05: R-MMA-01, R-MMA-02, R-MMA-03, R-MMA-04, R-MMA-05, R-MMA-06, R-MMA-07, R-MMA-08.
Details are not published until fixed (then they move to the changelog).
