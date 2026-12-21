# Glyphburn v0.1.0-rc.3
Public prerelease snapshot. Includes restyled launch and game-over menus, per-difficulty world-record views, and improved ranked timing. The hosted game may include later patches.

Glyphburn is a browser typing arcade: lock incoming contacts by typing their words, break armor, conserve three Gravity Breaker charges, and stop at the service dock after each third wave.

- The leaderboard labels the selected difficulty and clears stale results when it changes. Brief frame delays catch up in ranked play; a long interruption makes the result local-only. Existing records and the scoring rules are unchanged.
- 30 destinations, four cockpit themes, four cosmetic hulls, and selectable projectile styles, colors, and trails.
- Translucent command deck and hangar preview, three distinct service animations, and an original five-track score. Both sound controls are opt-in.
- Flight Atlas and Incoming Contacts open with active flight paused. Contacts are readable as a list, including the current lock and remaining armor. Resume explicitly to continue.
- Touch devices hold the next wave after undocking until the player taps **Type & resume**.
- Compact weapon bench with distinct previews and in-flight cues for all four projectile styles. Decorative asteroid silhouettes approach behind gameplay and stop during pause; reduced motion suppresses them.

## Play and verify
Serve the `dist/` directory with a static web server, then open its index page. The runtime is self-contained. Run `node --test` from the source root.

## Distribution notes
- Verify **Type & resume** and the software keyboard on physical iPhone Safari; check sound, pause, and viewport changes on a physical Android browser as well. Layout and a simulated touch gesture do not substitute for those tests.
- This archive preserves the no-index policy of the original candidate.
- Choose the game code and original asset distribution terms. The bundled Raleway typeface retains its SIL Open Font License in `dist/font/OFL.txt`.
- This package deliberately excludes the private hosting configuration, Git history, credentials, and local QA fixtures.


### Ranked stat display: additive rollout
- For a fresh isolated database, use `leaderboard/schema.sql`. For the existing pre-stats database, inspect `PRAGMA table_info(scores)` and run `leaderboard/migrate-ranked-stats.sql` once, before updating the Worker. Do not run the migration against a fresh or already-updated schema. Preserve existing rows; added fields are nullable and there is no backfill.
- Build `leaderboard/worker.bundle.mjs` with `node leaderboard/build-worker.mjs`. Pair with the same versioned engine and ranking rules. No change to score ordering, ticket formats, or original record timestamps.
- Validate on an isolated database before production. In production, compare GET snapshots before/after without submitting a fake record; existing rows should only gain nullable field keys. Old frontend retains backward compatibility; new frontend tolerates an old API. Rollback can restore the old Worker and website without dropping added columns.
