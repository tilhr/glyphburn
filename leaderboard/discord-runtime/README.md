# Discord ranked runtime

This adapter connects a verified Discord Activity to the same replay-verified score service used by the browser. The live public leaderboard and GitHub mirror continue to read the existing standings. No schema migration is needed.

- `worker.mjs` is the deployable score Worker with the original browser handler included. The Discord adapter uses signed proxy requests, a separate rate limiter, and the same run tickets and replay rules.
- `proxy-auth.mjs` and `discord-entry.mjs` are the readable adapter modules.
- `pages-gate.mjs` is the guarded Activity asset handler. It is not the score Worker.
- Discord score writes are disabled unless the configured release flag is enabled. Secrets and environment values belong in the hosting configuration, never in this repository.

Only initials and verified public game statistics appear in standings. See the [Activity Privacy Policy](../../PRIVACY.md).
