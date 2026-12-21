# Glyphburn v0.1.0-rc.2
Public prerelease snapshot. The hosted game may include newer patches that are not in this archive.

Glyphburn is a browser typing arcade: lock incoming contacts by typing their words, break armor, conserve three Gravity Breaker charges, and stop at the service dock after each third wave.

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
